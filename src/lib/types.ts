import type { AccessLevel, PostType } from '@/lib/models/Post';
import type { RequestStatus } from '@/lib/models/AccessRequest';
import type { UserRole } from '@/lib/models/User';

/**
 * Serialised shapes returned by the API. Mongoose documents never cross the
 * network directly — these are the contract the client codes against.
 */

export interface UserSummary {
  id: string;
  username: string;
  role: UserRole;
}

export interface UserProfile extends UserSummary {
  email: string;
  interests: string[];
  createdAt: string;
}

export interface DataLinkDto {
  id: string;
  /** `null` when the viewer has not been granted access to this link. */
  url: string | null;
  /** Whether the viewer may see `url`. Drives the "request access" affordance. */
  unlocked: boolean;
}

export interface PostSummary {
  id: string;
  heading: string;
  content: string;
  type: PostType;
  accessLevel: AccessLevel;
  author: UserSummary;
  tags: string[];
  createdAt: string;
}

export interface PostDetail extends PostSummary {
  dataSample: string | null;
  dataLinks: DataLinkDto[];
  /** True when the viewer wrote this post. */
  isAuthor: boolean;
  /** Status of the viewer's own access request, if they have made one. */
  requestStatus: RequestStatus | null;
}

export interface AccessRequestDto {
  id: string;
  status: RequestStatus;
  message: string;
  createdAt: string;
  counterparty: UserSummary;
  post: { id: string; heading: string };
}

export interface ChatMessageDto {
  id: string;
  body: string;
  sentAt: string;
  senderId: string;
}

export interface ChatSummary {
  id: string;
  participants: UserSummary[];
  lastMessage: ChatMessageDto | null;
  updatedAt: string;
}
