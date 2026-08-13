import { NextResponse } from 'next/server';
import AccessRequest from '@/lib/models/AccessRequest';
import Post from '@/lib/models/Post';
import { requireUser } from '@/lib/auth';
import {
  badRequest,
  conflict,
  handleRoute,
  notFound,
  readJson,
  requireString,
} from '@/lib/api/http';
import { parseObjectId } from '@/lib/auth';
import { toAccessRequestDto } from '@/lib/api/serialize';

const populate = [
  { path: 'fromUser', select: 'username role' },
  { path: 'toUser', select: 'username role' },
  { path: 'post', select: 'heading' },
];

/**
 * Lists the signed-in user's access requests, split by direction.
 *
 * Scoped to the session user on both sides — the previous implementation took
 * the user id from the request body, so anyone could read anyone's inbox.
 */
export const GET = handleRoute(async () => {
  const user = await requireUser();

  const [received, sent] = await Promise.all([
    AccessRequest.find({ toUser: user._id }).populate(populate).sort({ createdAt: -1 }).limit(100),
    AccessRequest.find({ fromUser: user._id })
      .populate(populate)
      .sort({ createdAt: -1 })
      .limit(100),
  ]);

  return NextResponse.json({
    received: received.map((request) => toAccessRequestDto(request, 'received')),
    sent: sent.map((request) => toAccessRequestDto(request, 'sent')),
  });
});

interface CreateRequestBody {
  postId?: unknown;
  message?: unknown;
}

/** Asks a post's author for access to its restricted data links. */
export const POST = handleRoute(async (request: Request) => {
  const user = await requireUser();
  const body = await readJson<CreateRequestBody>(request);

  const postId = parseObjectId(requireString(body.postId, 'postId', 64), 'postId');
  const message = requireString(body.message, 'message', 1000);

  const post = await Post.findById(postId).select('author accessLevel');
  if (!post) throw notFound('Post not found');

  if (post.author.toString() === user._id.toString()) {
    throw badRequest('You already own this post');
  }
  if (post.accessLevel !== 'restricted') {
    throw badRequest('This post is public — no request is needed');
  }

  try {
    const created = await AccessRequest.create({
      fromUser: user._id,
      toUser: post.author,
      post: post._id,
      message,
    });
    await created.populate(populate);
    return NextResponse.json({ request: toAccessRequestDto(created, 'sent') }, { status: 201 });
  } catch (error) {
    // Unique index on (fromUser, post) — one request per user per post.
    if ((error as { code?: number }).code === 11000) {
      throw conflict('You have already requested access to this post');
    }
    throw error;
  }
});
