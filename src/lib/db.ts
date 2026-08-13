import mongoose, { type Mongoose } from 'mongoose';

/**
 * Next.js reloads modules on every request in development, which would open a
 * new database connection each time. Caching the connection (and the in-flight
 * promise) on `globalThis` keeps a single pooled connection across reloads.
 */
interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = globalThis._mongooseCache ?? { conn: null, promise: null };
globalThis._mongooseCache = cache;

/**
 * Connects to MongoDB, reusing an existing connection when one is available.
 *
 * @throws If `MONGODB_URI` is not configured.
 */
export async function dbConnect(): Promise<Mongoose> {
  if (cache.conn) return cache.conn;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Copy .env.example to .env.local and provide a connection string.',
    );
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, { bufferCommands: false }).catch((error) => {
      // Clear the cached promise so the next request retries instead of
      // permanently reusing a rejected promise.
      cache.promise = null;
      throw error;
    });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

export default dbConnect;
