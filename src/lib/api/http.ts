import { NextResponse } from 'next/server';

/**
 * An error carrying an HTTP status code. Route handlers throw these and
 * `handleRoute` turns them into clean JSON responses, so handlers never need
 * their own try/catch boilerplate.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const badRequest = (message = 'Bad request') => new ApiError(400, message);
export const unauthorized = (message = 'Authentication required') => new ApiError(401, message);
export const forbidden = (message = 'You do not have access to this resource') =>
  new ApiError(403, message);
export const notFound = (message = 'Not found') => new ApiError(404, message);
export const conflict = (message = 'Already exists') => new ApiError(409, message);

/**
 * Wraps a route handler so thrown `ApiError`s become JSON responses and any
 * other failure becomes a generic 500 — internal messages and stack traces are
 * logged server-side but never sent to the client.
 */
export function handleRoute<Args extends unknown[]>(
  handler: (...args: Args) => Promise<NextResponse> | NextResponse,
) {
  return async (...args: Args): Promise<NextResponse> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error('Unhandled API error:', error);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}

/** Parses a JSON body, rejecting malformed payloads with a 400 rather than a 500. */
export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw badRequest('Request body must be valid JSON');
  }
}

/** Reads a required, non-empty string field from an unknown payload. */
export function requireString(value: unknown, field: string, maxLength = 10_000): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw badRequest(`"${field}" is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw badRequest(`"${field}" must be at most ${maxLength} characters`);
  }
  return trimmed;
}

/** Reads a field that must be one of a fixed set of values. */
export function requireEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw badRequest(`"${field}" must be one of: ${allowed.join(', ')}`);
  }
  return value as T;
}
