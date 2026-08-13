import { NextResponse, type NextRequest } from 'next/server';
import Post, { ACCESS_LEVELS, POST_TYPES } from '@/lib/models/Post';
import Tag from '@/lib/models/Tag';
import { requireUser } from '@/lib/auth';
import { handleRoute, readJson, requireEnum, requireString, badRequest } from '@/lib/api/http';
import { toPostSummary } from '@/lib/api/serialize';
import { parseTagInput, resolveTagIds } from '@/lib/tags';

const MAX_SAMPLE_BYTES = 2 * 1024 * 1024; // 2 MB as a data URL

/**
 * Lists posts for the feed.
 *
 * With `?tags=a,b` the results are restricted to those topics and ordered by
 * how early each topic appears in the list — the search endpoint returns tags
 * ranked by relevance, so this preserves that ranking. Without `tags`, returns
 * the most recent posts.
 */
export const GET = handleRoute(async (request: NextRequest) => {
  await requireUser();

  const tagParam = request.nextUrl.searchParams.get('tags');
  const tagNames = tagParam ? parseTagInput(tagParam) : [];

  const filter: Record<string, unknown> = {};

  if (tagNames.length > 0) {
    const tagDocs = await Tag.find({ name: { $in: tagNames } })
      .select('_id')
      .lean();

    if (tagDocs.length === 0) return NextResponse.json({ posts: [] });
    filter.tags = { $in: tagDocs.map((tag) => tag._id) };
  }

  const posts = await Post.find(filter)
    .populate('author', 'username role')
    .populate('tags', 'name')
    .sort({ createdAt: -1 })
    .limit(100);

  if (tagNames.length === 0) {
    return NextResponse.json({ posts: posts.map(toPostSummary) });
  }

  // Rank by the best-matching (earliest) requested tag; recency breaks ties,
  // which `sort` preserves because the query already ordered by createdAt.
  const rankOf = new Map(tagNames.map((name, index) => [name, index]));
  const bestRank = (post: (typeof posts)[number]): number =>
    post.tags.reduce<number>((best, tag) => {
      const name = (tag as unknown as { name?: string }).name;
      const rank = name === undefined ? Infinity : (rankOf.get(name) ?? Infinity);
      return Math.min(best, rank);
    }, Infinity);

  const ranked = [...posts].sort((a, b) => bestRank(a) - bestRank(b));

  return NextResponse.json({ posts: ranked.map(toPostSummary) });
});

interface CreatePostBody {
  heading?: unknown;
  content?: unknown;
  type?: unknown;
  tags?: unknown;
  accessLevel?: unknown;
  dataSample?: unknown;
  dataLink?: unknown;
}

/**
 * Creates a post authored by the signed-in user.
 *
 * The author is taken from the session; the previous implementation trusted an
 * `authorID` field from the body, which let a caller post as anyone.
 */
export const POST = handleRoute(async (request: Request) => {
  const user = await requireUser();
  const body = await readJson<CreatePostBody>(request);

  const heading = requireString(body.heading, 'heading', 200);
  const content = requireString(body.content, 'content', 5000);
  const type = requireEnum(body.type, 'type', POST_TYPES);
  const tagNames = parseTagInput(requireString(body.tags, 'tags', 500));

  if (tagNames.length === 0) throw badRequest('At least one tag is required');

  // Only dataset announcements carry links and an access level; requests do not.
  const accessLevel =
    type === 'announcement'
      ? requireEnum(body.accessLevel, 'accessLevel', ACCESS_LEVELS)
      : 'public';

  const dataSample = typeof body.dataSample === 'string' ? body.dataSample : null;
  if (dataSample && dataSample.length > MAX_SAMPLE_BYTES) {
    throw badRequest('Data sample must be smaller than 2 MB');
  }

  const dataLinks =
    type === 'announcement' && typeof body.dataLink === 'string' && body.dataLink.trim()
      ? [{ url: body.dataLink.trim(), allowedUsers: [user._id] }]
      : [];

  const tags = await resolveTagIds(tagNames);

  const post = await Post.create({
    heading,
    content,
    type,
    author: user._id,
    tags,
    accessLevel,
    ...(dataSample ? { dataSample } : {}),
    dataLinks,
  });

  await post.populate([
    { path: 'author', select: 'username role' },
    { path: 'tags', select: 'name' },
  ]);

  return NextResponse.json({ post: toPostSummary(post) }, { status: 201 });
});
