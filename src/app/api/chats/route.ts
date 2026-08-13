import { NextResponse } from 'next/server';
import Chat from '@/lib/models/Chat';
import User from '@/lib/models/User';
import { parseObjectId, requireUser } from '@/lib/auth';
import { badRequest, handleRoute, notFound, readJson, requireString } from '@/lib/api/http';
import { toChatSummary } from '@/lib/api/serialize';

/** Lists the signed-in user's conversations, most recently active first. */
export const GET = handleRoute(async () => {
  const user = await requireUser();

  const chats = await Chat.find({ participants: user._id })
    .populate('participants', 'username role')
    .sort({ updatedAt: -1 })
    .limit(100);

  return NextResponse.json({ chats: chats.map(toChatSummary) });
});

interface CreateChatBody {
  userId?: unknown;
}

/**
 * Opens (or reuses) a direct conversation with another user.
 *
 * The first participant is always the session user, so a caller cannot create a
 * conversation between two other people and then read it.
 */
export const POST = handleRoute(async (request: Request) => {
  const user = await requireUser();
  const body = await readJson<CreateChatBody>(request);

  const otherId = parseObjectId(requireString(body.userId, 'userId', 64), 'userId');
  if (otherId.toString() === user._id.toString()) {
    throw badRequest('You cannot start a conversation with yourself');
  }

  const other = await User.findById(otherId).select('_id');
  if (!other) throw notFound('User not found');

  const participants = [user._id, other._id];

  const existing = await Chat.findOne({
    participants: { $all: participants, $size: 2 },
  }).populate('participants', 'username role');

  if (existing) {
    return NextResponse.json({ chat: toChatSummary(existing), created: false });
  }

  const chat = await Chat.create({ participants, messages: [] });
  await chat.populate('participants', 'username role');

  return NextResponse.json({ chat: toChatSummary(chat), created: true }, { status: 201 });
});
