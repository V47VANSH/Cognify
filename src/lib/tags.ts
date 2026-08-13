import type { Types } from 'mongoose';
import Tag from '@/lib/models/Tag';

/** Splits user input like "AI, climate ,health" into normalised tag names. */
export function parseTagInput(input: string, limit = 20): string[] {
  const names = input
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag.length > 0 && tag.length <= 40);
  return [...new Set(names)].slice(0, limit);
}

/**
 * Resolves tag names to ids, creating any that do not exist yet.
 *
 * Uses a single bulk upsert rather than a find-then-create per tag, which
 * avoids duplicate-key races when two users post the same new tag at once.
 */
export async function resolveTagIds(names: string[]): Promise<Types.ObjectId[]> {
  if (names.length === 0) return [];

  await Tag.bulkWrite(
    names.map((name) => ({
      updateOne: { filter: { name }, update: { $setOnInsert: { name } }, upsert: true },
    })),
  );

  const tags = await Tag.find({ name: { $in: names } })
    .select('_id')
    .lean();
  return tags.map((tag) => tag._id as Types.ObjectId);
}

/** Looks up tag names for a list of ids, preserving no particular order. */
export async function getTagNames(ids: readonly unknown[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const tags = await Tag.find({ _id: { $in: ids } })
    .select('name')
    .lean();
  return tags.map((tag) => tag.name);
}
