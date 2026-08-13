import { NextResponse } from 'next/server';
import AccessRequest from '@/lib/models/AccessRequest';
import Post from '@/lib/models/Post';
import { parseObjectId, requireUser } from '@/lib/auth';
import {
  badRequest,
  forbidden,
  handleRoute,
  notFound,
  readJson,
  requireEnum,
} from '@/lib/api/http';
import { toAccessRequestDto } from '@/lib/api/serialize';

interface Context {
  params: Promise<{ requestId: string }>;
}

interface DecisionBody {
  status?: unknown;
}

/**
 * Accepts or rejects an access request.
 *
 * Two checks matter here, and neither existed before: only the *recipient* of
 * the request may decide it, and granting access is done server-side as part of
 * the same decision. Previously the status update and the permission grant were
 * separate unauthenticated endpoints, so any caller could approve any request
 * and add themselves to any dataset's allow-list.
 */
export const PATCH = handleRoute(async (request: Request, { params }: Context) => {
  const user = await requireUser();

  const { requestId } = await params;
  const id = parseObjectId(requestId, 'requestId');

  const body = await readJson<DecisionBody>(request);
  const status = requireEnum(body.status, 'status', ['accepted', 'rejected'] as const);

  const accessRequest = await AccessRequest.findById(id);
  if (!accessRequest) throw notFound('Request not found');

  if (accessRequest.toUser.toString() !== user._id.toString()) {
    throw forbidden('Only the recipient can decide this request');
  }
  if (accessRequest.status !== 'pending') {
    throw badRequest(`This request has already been ${accessRequest.status}`);
  }

  const post = await Post.findById(accessRequest.post);
  if (!post) throw notFound('The post for this request no longer exists');

  // Defence in depth: the post must still belong to the approver.
  if (post.author.toString() !== user._id.toString()) {
    throw forbidden('Only the post author can grant access');
  }

  if (status === 'accepted') {
    await Post.updateOne(
      { _id: post._id },
      { $addToSet: { 'dataLinks.$[].allowedUsers': accessRequest.fromUser } },
    );
  }

  accessRequest.status = status;
  await accessRequest.save();

  await accessRequest.populate([
    { path: 'fromUser', select: 'username role' },
    { path: 'toUser', select: 'username role' },
    { path: 'post', select: 'heading' },
  ]);

  return NextResponse.json({ request: toAccessRequestDto(accessRequest, 'received') });
});
