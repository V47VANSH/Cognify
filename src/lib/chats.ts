import type { Types } from 'mongoose';
import Chat, { type ChatDocument } from '@/lib/models/Chat';
import { forbidden, notFound } from '@/lib/api/http';
import type { HydratedDocument } from 'mongoose';

/**
 * Loads a chat, asserting that `userId` is one of its participants.
 *
 * Every chat endpoint goes through this, so membership is checked in exactly
 * one place instead of being re-implemented (or forgotten) per route.
 *
 * @throws 404 if the chat does not exist, 403 if the user is not a participant.
 */
export async function requireChatMembership(
  chatId: Types.ObjectId,
  userId: Types.ObjectId,
  options: { populateParticipants?: boolean } = {},
): Promise<HydratedDocument<ChatDocument>> {
  const query = Chat.findById(chatId);
  if (options.populateParticipants) query.populate('participants', 'username role');

  const chat = await query;
  if (!chat) throw notFound('Chat not found');

  const isParticipant = chat.participants.some(
    (participant) =>
      String((participant as { _id?: unknown })?._id ?? participant) === userId.toString(),
  );
  if (!isParticipant) throw forbidden('You are not a participant in this conversation');

  return chat;
}
