import { auth, currentUser } from '@clerk/nextjs/server';
import { Types } from 'mongoose';
import { dbConnect } from '@/lib/db';
import User, { type UserDocument } from '@/lib/models/User';
import { badRequest, notFound, unauthorized } from '@/lib/api/http';

export type SessionUser = UserDocument & { _id: Types.ObjectId };

/**
 * Returns the Clerk user id for the current session.
 *
 * This is the single source of truth for "who is calling". Handlers must never
 * take an actor id from the request body — a client could put anyone's id there.
 *
 * @throws 401 when there is no signed-in session.
 */
export async function requireClerkId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) throw unauthorized();
  return userId;
}

/**
 * Returns the database record for the signed-in user.
 *
 * @throws 401 when signed out, 404 when the account has not completed onboarding.
 */
export async function requireUser(): Promise<SessionUser> {
  const clerkId = await requireClerkId();
  await dbConnect();
  const user = await User.findOne({ clerkId });
  if (!user) throw notFound('Your profile has not been set up yet');
  return user as SessionUser;
}

/** Returns the signed-in user's record, or `null` if they have not onboarded. */
export async function getOptionalUser(): Promise<SessionUser | null> {
  const { userId } = await auth();
  if (!userId) return null;
  await dbConnect();
  return (await User.findOne({ clerkId: userId })) as SessionUser | null;
}

/** Profile fields Clerk owns, used to seed or refresh the local user record. */
export async function getClerkProfile() {
  const user = await currentUser();
  if (!user) throw unauthorized();

  const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress;
  if (!email) throw badRequest('Your account has no email address');

  return {
    clerkId: user.id,
    email,
    username:
      user.username ??
      [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ??
      email.split('@')[0],
    firstName: user.firstName ?? undefined,
    lastName: user.lastName ?? undefined,
  };
}

/** Validates a path parameter that must be a Mongo ObjectId. */
export function parseObjectId(value: string, field = 'id'): Types.ObjectId {
  if (!Types.ObjectId.isValid(value)) throw badRequest(`"${field}" is not a valid id`);
  return new Types.ObjectId(value);
}
