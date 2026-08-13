import Tag from '@/lib/models/Tag';
import { dbConnect } from '@/lib/db';

const HF_MODEL = 'sentence-transformers/paraphrase-xlm-r-multilingual-v1';
const HF_URL = `https://api-inference.huggingface.co/models/${HF_MODEL}`;

/** Tags scoring below this are treated as unrelated to the query. */
const SIMILARITY_THRESHOLD = 0.1;
const MAX_RESULTS = 12;
const REQUEST_TIMEOUT_MS = 8000;

export interface TagRanking {
  tags: string[];
  /** False when the semantic model was unavailable and we fell back to matching. */
  semantic: boolean;
}

/** Substring matching, used when no API key is configured or the model is down. */
function keywordMatch(query: string, tags: string[]): string[] {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 2);

  return tags
    .map((tag) => ({
      tag,
      score: terms.filter((term) => tag.includes(term) || term.includes(tag)).length,
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((entry) => entry.tag);
}

/**
 * Asks the Hugging Face inference API to score each tag against the query.
 *
 * Returns `null` on any failure — missing key, timeout, cold model, bad shape —
 * so the caller can fall back rather than surfacing an error to the user.
 */
async function semanticScores(query: string, tags: string[]): Promise<number[] | null> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch(HF_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs: { source_sentence: query, sentences: tags } }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`Hugging Face search unavailable (HTTP ${response.status}); using fallback.`);
      return null;
    }

    const scores: unknown = await response.json();
    if (!Array.isArray(scores) || scores.length !== tags.length) return null;
    if (!scores.every((score) => typeof score === 'number')) return null;

    return scores as number[];
  } catch (error) {
    console.warn('Hugging Face search failed; using keyword fallback.', error);
    return null;
  }
}

/**
 * Ranks every known tag against a free-text query, best match first.
 *
 * Prefers semantic similarity and degrades to keyword matching, so search keeps
 * working without a Hugging Face token.
 */
export async function rankTagsForQuery(query: string): Promise<TagRanking> {
  await dbConnect();

  const allTags = (await Tag.find().select('name').lean()).map((tag) => tag.name);
  if (allTags.length === 0) return { tags: [], semantic: false };

  const scores = await semanticScores(query, allTags);
  if (!scores) return { tags: keywordMatch(query, allTags), semantic: false };

  const ranked = allTags
    .map((tag, index) => ({ tag, score: scores[index] ?? 0 }))
    .filter((entry) => entry.score >= SIMILARITY_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((entry) => entry.tag);

  // A semantic run that matched nothing still beats showing an empty page.
  if (ranked.length === 0) return { tags: keywordMatch(query, allTags), semantic: false };

  return { tags: ranked, semantic: true };
}
