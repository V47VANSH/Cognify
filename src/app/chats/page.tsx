'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessagesSquare } from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import type { ChatSummary } from '@/lib/types';

function formatWhen(iso: string): string {
  const date = new Date(iso);
  const isToday = new Date().toDateString() === date.toDateString();
  return isToday
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export default function ChatsPage() {
  const [chats, setChats] = useState<ChatSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getChats()
      .then(({ chats: results }) => setChats(results))
      .catch((caught: unknown) =>
        setError(caught instanceof ApiRequestError ? caught.message : 'Could not load your chats'),
      );
  }, []);

  return (
    <AppShell title="Chats" description="Conversations with data owners and requesters.">
      {error ? (
        <ErrorState message={error} />
      ) : chats === null ? (
        <LoadingState label="Loading chats…" />
      ) : chats.length === 0 ? (
        <EmptyState
          icon={<MessagesSquare className="h-6 w-6" />}
          title="No conversations yet"
          description="Start a conversation from someone's profile or from an access request."
          action={
            <Link href="/feed">
              <Button variant="outline">Browse the feed</Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {chats.map((chat) => {
            const names = chat.participants.map((participant) => participant.username).join(', ');
            return (
              <li key={chat.id}>
                <Link href={`/chats/${chat.id}`} className="block">
                  <Card className="flex items-center gap-4 p-4 transition-colors hover:bg-muted/50">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
                    >
                      {names.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{names}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {chat.lastMessage?.body ?? 'No messages yet'}
                      </p>
                    </div>
                    <time
                      dateTime={chat.updatedAt}
                      className="shrink-0 text-xs text-muted-foreground"
                    >
                      {formatWhen(chat.lastMessage?.sentAt ?? chat.updatedAt)}
                    </time>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
