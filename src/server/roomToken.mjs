import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Short-lived, signed permission slips for Socket.IO rooms.
 *
 * The Socket.IO server runs as a separate process with no access to the Clerk
 * session, so it cannot decide on its own whether a connection may join a chat.
 * Instead the authenticated Next.js API — which *can* check membership against
 * the database — issues one of these tokens, and the socket server only has to
 * verify the signature. Both sides share `SOCKET_SHARED_SECRET`.
 */

const TOKEN_TTL_SECONDS = 5 * 60;

function getSecret() {
  const secret = process.env.SOCKET_SHARED_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'SOCKET_SHARED_SECRET must be set to a random string of at least 32 characters.',
    );
  }
  return secret;
}

const base64url = (input) => Buffer.from(input).toString('base64url');

function sign(payload) {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

/**
 * Issues a token proving that `userId` may participate in `chatId`.
 *
 * @param {string} chatId
 * @param {string} userId
 * @returns {string}
 */
export function signRoomToken(chatId, userId) {
  const body = base64url(
    JSON.stringify({ chatId, userId, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS }),
  );
  return `${body}.${sign(body)}`;
}

/**
 * Verifies a token and returns its claims, or `null` when it is malformed,
 * tampered with, or expired.
 *
 * @param {unknown} token
 * @returns {{ chatId: string, userId: string, exp: number } | null}
 */
export function verifyRoomToken(token) {
  if (typeof token !== 'string') return null;

  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;

  const body = token.slice(0, separator);
  const provided = Buffer.from(token.slice(separator + 1));
  const expected = Buffer.from(sign(body));

  // Constant-time compare; lengths must match before timingSafeEqual is legal.
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  try {
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof claims?.chatId !== 'string' || typeof claims?.userId !== 'string') return null;
    if (typeof claims.exp !== 'number' || claims.exp < Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch {
    return null;
  }
}
