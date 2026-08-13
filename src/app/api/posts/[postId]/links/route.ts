import { NextResponse } from 'next/server';
import Post from '@/lib/models/Post';
import { parseObjectId, requireUser } from '@/lib/auth';
import { badRequest, handleRoute, notFound, readJson, requireString } from '@/lib/api/http';
import { toPostDetail } from '@/lib/api/serialize';

interface Context {
  params: Promise<{ postId: string }>;
}

interface AddLinkBody {
  url?: unknown;
}

/** Rejects anything that is not a plain http(s) URL. */
function parseUrl(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw badRequest('Provide a valid URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw badRequest('Only http and https links are allowed');
  }
  return parsed.toString();
}

/**
 * Contributes a dataset link in answer to a `request` post.
 *
 * Only valid on posts of type `request`; announcements are curated by their
 * author alone. The contributor and the post's author both get access.
 */
export const POST = handleRoute(async (request: Request, { params }: Context) => {
  const user = await requireUser();

  const { postId } = await params;
  const id = parseObjectId(postId, 'postId');

  const body = await readJson<AddLinkBody>(request);
  const url = parseUrl(requireString(body.url, 'url', 2000));

  const post = await Post.findById(id);
  if (!post) throw notFound('Post not found');
  if (post.type !== 'request') {
    throw badRequest('Links can only be contributed to data request posts');
  }

  post.dataLinks.push({ url, allowedUsers: [user._id, post.author], contributedBy: user._id });
  await post.save();

  await post.populate([
    { path: 'author', select: 'username role' },
    { path: 'tags', select: 'name' },
  ]);

  return NextResponse.json({ post: toPostDetail(post, user._id, null) }, { status: 201 });
});
