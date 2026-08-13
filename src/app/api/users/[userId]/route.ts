import { NextResponse } from 'next/server';
import User from '@/lib/models/User';
import Post from '@/lib/models/Post';
import { parseObjectId, requireUser } from '@/lib/auth';
import { handleRoute, notFound } from '@/lib/api/http';
import { toPostSummary, toUserProfile } from '@/lib/api/serialize';
import { getTagNames } from '@/lib/tags';

interface Context {
  params: Promise<{ userId: string }>;
}

/**
 * Returns another user's public profile and their posts.
 *
 * Requires a session — profiles are not exposed anonymously — but any signed-in
 * user may view any profile. Only fields safe to publish are serialised.
 */
export const GET = handleRoute(async (_request: Request, { params }: Context) => {
  await requireUser();

  const { userId } = await params;
  const id = parseObjectId(userId, 'userId');

  const user = await User.findById(id);
  if (!user) throw notFound('User not found');

  const [interests, posts] = await Promise.all([
    getTagNames(user.tags ?? []),
    Post.find({ author: user._id })
      .populate('author', 'username role')
      .populate('tags', 'name')
      .sort({ createdAt: -1 })
      .limit(50),
  ]);

  return NextResponse.json({
    user: toUserProfile(user, interests),
    posts: posts.map(toPostSummary),
  });
});
