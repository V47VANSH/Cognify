import { NextResponse } from 'next/server';
import { parseObjectId, requireUser } from '@/lib/auth';
import { handleRoute, readJson, requireString } from '@/lib/api/http';
import { requireChatMembership } from '@/lib/chats';
import { toChatMessageDto, toChatSummary } from '@/lib/api/serialize';

interface Context {
  params: Promise<{ chatId: string }>;
}

/** Returns the full message history for a conversation the user belongs to. */
export const GET = handleRoute(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { chatId } = await params;

  const chat = await requireChatMembership(parseObjectId(chatId, 'chatId'), user._id, {
    populateParticipants: true,
  });

  return NextResponse.json({
    chat: toChatSummary(chat),
    messages: chat.messages.map(toChatMessageDto),
    viewerId: user._id.toString(),
  });
});

interface SendMessageBody {
  body?: unknown;
}

/** Appends a message to a conversation, attributed to the session user. */
export const POST = handleRoute(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { chatId } = await params;

  const chat = await requireChatMembership(parseObjectId(chatId, 'chatId'), user._id);

  const payload = await readJson<SendMessageBody>(request);
  const messageBody = requireString(payload.body, 'body', 4000);

  chat.messages.push({ sender: user._id, body: messageBody, sentAt: new Date() });
  await chat.save();

  const saved = chat.messages.at(-1);
  if (!saved) throw new Error('Message was not persisted');

  return NextResponse.json({ message: toChatMessageDto(saved) }, { status: 201 });
});
