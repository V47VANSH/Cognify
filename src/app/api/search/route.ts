import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { handleRoute, readJson, requireString } from '@/lib/api/http';
import { rankTagsForQuery } from '@/lib/search';

interface SearchBody {
  query?: unknown;
}

/**
 * Ranks the platform's tags by semantic similarity to a free-text query.
 *
 * The client feeds the resulting tags to `GET /api/posts?tags=...`, which is
 * what turns "datasets about rainfall" into relevant posts.
 */
export const POST = handleRoute(async (request: Request) => {
  await requireUser();

  const body = await readJson<SearchBody>(request);
  const query = requireString(body.query, 'query', 300);

  const { tags, semantic } = await rankTagsForQuery(query);
  return NextResponse.json({ tags, semantic });
});
