import type { Types } from 'mongoose';
import type { PostDocument } from '@/lib/models/Post';
import type { UserDocument } from '@/lib/models/User';
import type { AccessRequestDocument, RequestStatus } from '@/lib/models/AccessRequest';
import type { ChatDocument } from '@/lib/models/Chat';
import type {
  AccessRequestDto,
  ChatMessageDto,
  ChatSummary,
  DataLinkDto,
  PostDetail,
  PostSummary,
  UserProfile,
  UserSummary,
} from '@/lib/types';

type WithId<T> = T & { _id: Types.ObjectId };

const idOf = (value: unknown): string => String((value as { _id?: unknown })?._id ?? value);

export function toUserSummary(user: WithId<UserDocument>): UserSummary {
  return { id: user._id.toString(), username: user.username, role: user.role ?? 'individual' };
}

export function toUserProfile(user: WithId<UserDocument>, interests: string[]): UserProfile {
  return {
    ...toUserSummary(user),
    email: user.email,
    interests,
    createdAt: (user as { createdAt?: Date }).createdAt?.toISOString() ?? new Date(0).toISOString(),
  };
}

/**
 * Decides whether `viewerId` may see a given data link.
 *
 * Access is granted when the post is public, when the viewer is the author, or
 * when the viewer has been explicitly added to the link's allow-list. This is
 * the one place that rule lives, so the API and the UI cannot disagree.
 */
export function canViewLink(
  post: Pick<PostDocument, 'accessLevel' | 'author'>,
  link: { allowedUsers?: Types.ObjectId[] },
  viewerId: Types.ObjectId | null,
): boolean {
  if (post.accessLevel === 'public') return true;
  if (!viewerId) return false;
  if (idOf(post.author) === viewerId.toString()) return true;
  return (link.allowedUsers ?? []).some((id) => idOf(id) === viewerId.toString());
}

export function toPostSummary(post: WithId<PostDocument>): PostSummary {
  const author = post.author as unknown as WithId<UserDocument>;
  return {
    id: post._id.toString(),
    heading: post.heading,
    content: post.content,
    type: post.type,
    accessLevel: post.accessLevel ?? 'public',
    author:
      author && typeof author === 'object' && 'username' in author
        ? toUserSummary(author)
        : { id: idOf(post.author), username: 'Unknown', role: 'individual' },
    tags: (post.tags ?? []).map((tag) => (tag as unknown as { name?: string })?.name ?? ''),
    createdAt: (post as { createdAt?: Date }).createdAt?.toISOString() ?? new Date(0).toISOString(),
  };
}

export function toPostDetail(
  post: WithId<PostDocument>,
  viewerId: Types.ObjectId | null,
  requestStatus: RequestStatus | null,
): PostDetail {
  const dataLinks: DataLinkDto[] = (post.dataLinks ?? []).map((link) => {
    const unlocked = canViewLink(post, link, viewerId);
    return {
      id: idOf(link),
      // Redacted server-side: a locked URL never reaches the browser at all.
      url: unlocked ? link.url : null,
      unlocked,
    };
  });

  return {
    ...toPostSummary(post),
    dataSample: post.dataSample ?? null,
    dataLinks,
    isAuthor: viewerId ? idOf(post.author) === viewerId.toString() : false,
    requestStatus,
  };
}

export function toAccessRequestDto(
  request: WithId<AccessRequestDocument>,
  direction: 'received' | 'sent',
): AccessRequestDto {
  const counterparty = (direction === 'received'
    ? request.fromUser
    : request.toUser) as unknown as WithId<UserDocument>;
  const post = request.post as unknown as WithId<{ heading: string }>;

  return {
    id: request._id.toString(),
    status: request.status ?? 'pending',
    message: request.message,
    createdAt:
      (request as { createdAt?: Date }).createdAt?.toISOString() ?? new Date(0).toISOString(),
    counterparty:
      counterparty && 'username' in counterparty
        ? toUserSummary(counterparty)
        : { id: idOf(counterparty), username: 'Unknown', role: 'individual' },
    post: {
      id: idOf(post),
      heading: (post as { heading?: string })?.heading ?? 'Untitled post',
    },
  };
}

export function toChatMessageDto(message: ChatDocument['messages'][number]): ChatMessageDto {
  return {
    id: idOf(message),
    body: message.body,
    sentAt: (message.sentAt ?? new Date()).toISOString(),
    senderId: idOf(message.sender),
  };
}

export function toChatSummary(chat: WithId<ChatDocument>): ChatSummary {
  const messages = chat.messages ?? [];
  const last = messages.at(-1);
  return {
    id: chat._id.toString(),
    participants: (chat.participants as unknown as WithId<UserDocument>[]).map((participant) =>
      participant && 'username' in participant
        ? toUserSummary(participant)
        : { id: idOf(participant), username: 'Unknown', role: 'individual' },
    ),
    lastMessage: last ? toChatMessageDto(last) : null,
    updatedAt: (chat as { updatedAt?: Date }).updatedAt?.toISOString() ?? new Date(0).toISOString(),
  };
}
