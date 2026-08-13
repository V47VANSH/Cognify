import { NextResponse } from 'next/server';
import Post from '@/lib/models/Post';
import { requireUser } from '@/lib/auth';
import { handleRoute } from '@/lib/api/http';
import { toPostSummary } from '@/lib/api/serialize';

/** Lists posts authored by the signed-in user, newest first. */
export const GET = handleRoute(async () => {
  const user = await requireUser();

  const posts = await Post.find({ author: user._id })
    .populate('author', 'username role')
    .populate('tags', 'name')
    .sort({ createdAt: -1 })
    .limit(100);

  return NextResponse.json({ posts: posts.map(toPostSummary) });
});
