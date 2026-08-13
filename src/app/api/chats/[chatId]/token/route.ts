import { NextResponse } from 'next/server';
import { parseObjectId, requireUser } from '@/lib/auth';
import { handleRoute } from '@/lib/api/http';
import { requireChatMembership } from '@/lib/chats';
import { signRoomToken } from '@/server/roomToken.mjs';

interface Context {
  params: Promise<{ chatId: string }>;
}

/**
 * Issues a short-lived token letting the browser join this chat's realtime room.
 *
 * The Socket.IO server has no database access and cannot check membership
 * itself, so it trusts this signed token instead. Membership is verified here,
 * where the session and the database are both available.
 */
export const POST = handleRoute(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { chatId } = await params;

  const chat = await requireChatMembership(parseObjectId(chatId, 'chatId'), user._id);

  return NextResponse.json({
    token: signRoomToken(chat._id.toString(), user._id.toString()),
  });
});
