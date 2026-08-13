import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import User, { USER_ROLES } from '@/lib/models/User';
import { getClerkProfile } from '@/lib/auth';
import { handleRoute, readJson, requireEnum, requireString } from '@/lib/api/http';
import { parseTagInput, resolveTagIds } from '@/lib/tags';

interface OnboardingBody {
  interests?: unknown;
  role?: unknown;
}

/**
 * Completes first-time setup for the signed-in user.
 *
 * Identity comes from the Clerk session, never from the request body, so a
 * caller cannot create or overwrite someone else's profile.
 */
export const POST = handleRoute(async (request: Request) => {
  const body = await readJson<OnboardingBody>(request);
  const role = requireEnum(body.role, 'role', USER_ROLES);
  const interests = parseTagInput(requireString(body.interests, 'interests', 500));

  const profile = await getClerkProfile();
  await dbConnect();

  const tags = await resolveTagIds(interests);

  await User.findOneAndUpdate(
    { clerkId: profile.clerkId },
    { $set: { ...profile, role, tags } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  return NextResponse.json({ ok: true });
});
