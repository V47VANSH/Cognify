import { NextResponse } from 'next/server';
import Post from '@/lib/models/Post';
import AccessRequest from '@/lib/models/AccessRequest';
import { parseObjectId, requireUser } from '@/lib/auth';
import { handleRoute, notFound } from '@/lib/api/http';
import { toPostDetail } from '@/lib/api/serialize';

interface Context {
  params: Promise<{ postId: string }>;
}

/**
 * Returns a single post with its data links filtered for the current viewer.
 *
 * Restricted URLs are stripped server-side rather than hidden with CSS, so a
 * user without access never receives the link in the first place.
 */
export const GET = handleRoute(async (_request: Request, { params }: Context) => {
  const user = await requireUser();

  const { postId } = await params;
  const id = parseObjectId(postId, 'postId');

  const post = await Post.findById(id).populate('author', 'username role').populate('tags', 'name');
  if (!post) throw notFound('Post not found');

  const existingRequest = await AccessRequest.findOne({ post: post._id, fromUser: user._id })
    .select('status')
    .lean();

  return NextResponse.json({
    post: toPostDetail(post, user._id, existingRequest?.status ?? null),
  });
});
