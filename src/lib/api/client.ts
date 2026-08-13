'use client';

import type {
  AccessRequestDto,
  ChatMessageDto,
  ChatSummary,
  PostDetail,
  PostSummary,
  UserProfile,
} from '@/lib/types';
import type { PostType, AccessLevel } from '@/lib/models/Post';
import type { UserRole } from '@/lib/models/User';

/** Error carrying the HTTP status and the server's message, for UI display. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (payload as { error?: string } | null)?.error ?? `Request failed (${response.status})`;
    throw new ApiRequestError(response.status, message);
  }

  return payload as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

const patch = <T>(path: string, body: unknown) =>
  request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });

/** Typed wrappers around the REST API. Keeps `fetch` calls out of components. */
export const api = {
  completeOnboarding: (input: { interests: string; role: UserRole }) =>
    post<{ ok: true }>('/api/onboarding', input),

  getMe: () => request<{ onboarded: boolean; user: UserProfile | null }>('/api/me'),

  getMyPosts: () => request<{ posts: PostSummary[] }>('/api/me/posts'),

  getUser: (userId: string) =>
    request<{ user: UserProfile; posts: PostSummary[] }>(`/api/users/${userId}`),

  getFeed: (tags: string[] = []) =>
    request<{ posts: PostSummary[] }>(
      tags.length > 0 ? `/api/posts?tags=${encodeURIComponent(tags.join(','))}` : '/api/posts',
    ),

  getPost: (postId: string) => request<{ post: PostDetail }>(`/api/posts/${postId}`),

  createPost: (input: {
    heading: string;
    content: string;
    type: PostType;
    tags: string;
    accessLevel?: AccessLevel;
    dataLink?: string;
    dataSample?: string | null;
  }) => post<{ post: PostSummary }>('/api/posts', input),

  contributeLink: (postId: string, url: string) =>
    post<{ post: PostDetail }>(`/api/posts/${postId}/links`, { url }),

  search: (query: string) => post<{ tags: string[]; semantic: boolean }>('/api/search', { query }),

  getRequests: () =>
    request<{ received: AccessRequestDto[]; sent: AccessRequestDto[] }>('/api/requests'),

  createRequest: (postId: string, message: string) =>
    post<{ request: AccessRequestDto }>('/api/requests', { postId, message }),

  decideRequest: (requestId: string, status: 'accepted' | 'rejected') =>
    patch<{ request: AccessRequestDto }>(`/api/requests/${requestId}`, { status }),

  getChats: () => request<{ chats: ChatSummary[] }>('/api/chats'),

  startChat: (userId: string) =>
    post<{ chat: ChatSummary; created: boolean }>('/api/chats', { userId }),

  getMessages: (chatId: string) =>
    request<{ chat: ChatSummary; messages: ChatMessageDto[]; viewerId: string }>(
      `/api/chats/${chatId}/messages`,
    ),

  sendMessage: (chatId: string, body: string) =>
    post<{ message: ChatMessageDto }>(`/api/chats/${chatId}/messages`, { body }),

  getRoomToken: (chatId: string) => post<{ token: string }>(`/api/chats/${chatId}/token`),
};
