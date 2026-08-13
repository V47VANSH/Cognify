import { NextResponse } from 'next/server';
import { getOptionalUser } from '@/lib/auth';
import { handleRoute } from '@/lib/api/http';
import { toUserProfile } from '@/lib/api/serialize';
import { getTagNames } from '@/lib/tags';

/**
 * Returns the signed-in user's profile, or `onboarded: false` when they have
 * authenticated with Clerk but not yet chosen a role and interests.
 */
export const GET = handleRoute(async () => {
  const user = await getOptionalUser();
  if (!user) return NextResponse.json({ onboarded: false, user: null });

  const interests = await getTagNames(user.tags ?? []);
  return NextResponse.json({ onboarded: true, user: toUserProfile(user, interests) });
});
