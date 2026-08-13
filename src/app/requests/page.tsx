'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Inbox, Send } from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { AppShell } from '@/components/layout/AppShell';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';
import type { RequestStatus } from '@/lib/models/AccessRequest';
import type { AccessRequestDto } from '@/lib/types';

const STATUS_STYLE: Record<RequestStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Pending', variant: 'warning' },
  accepted: { label: 'Accepted', variant: 'success' },
  rejected: { label: 'Declined', variant: 'destructive' },
};

type Tab = 'received' | 'sent';

/**
 * Access requests, split into received and sent.
 *
 * The previous version switched tabs by calling `document.getElementById` and
 * toggling classes at module scope, which crashed during server rendering.
 * Tab state is now ordinary React state.
 */
export default function RequestsPage() {
  const [tab, setTab] = useState<Tab>('received');
  const [received, setReceived] = useState<AccessRequestDto[] | null>(null);
  const [sent, setSent] = useState<AccessRequestDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getRequests()
      .then(({ received: inbox, sent: outbox }) => {
        setReceived(inbox);
        setSent(outbox);
      })
      .catch((caught: unknown) =>
        setError(caught instanceof ApiRequestError ? caught.message : 'Could not load requests'),
      );
  }, []);

  const items = tab === 'received' ? received : sent;

  return (
    <AppShell
      title="Access requests"
      description="Decide who can open your restricted datasets, and track your own requests."
    >
      <div
        role="tablist"
        aria-label="Request direction"
        className="mb-6 inline-flex rounded-md border border-border bg-card p-1"
      >
        {(
          [
            { id: 'received', label: 'Received', icon: Inbox, count: received?.length },
            { id: 'sent', label: 'Sent', icon: Send, count: sent?.length },
          ] as const
        ).map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors',
              tab === id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
            {typeof count === 'number' && count > 0 && (
              <span className="text-xs opacity-80">({count})</span>
            )}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} />
      ) : items === null ? (
        <LoadingState label="Loading requests…" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={tab === 'received' ? <Inbox className="h-6 w-6" /> : <Send className="h-6 w-6" />}
          title={tab === 'received' ? 'No requests yet' : 'You have not asked for access'}
          description={
            tab === 'received'
              ? 'When someone asks for access to one of your restricted datasets, it will appear here.'
              : 'Find a restricted dataset in the feed and request access from its author.'
          }
          action={
            tab === 'sent' ? (
              <Link href="/feed">
                <Button variant="outline">Browse the feed</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-4">
          {items.map((request) => (
            <li key={request.id}>
              <RequestCard
                request={request}
                direction={tab}
                onDecided={(updated) =>
                  setReceived(
                    (current) =>
                      current?.map((item) => (item.id === updated.id ? updated : item)) ?? null,
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}

function RequestCard({
  request,
  direction,
  onDecided,
}: {
  request: AccessRequestDto;
  direction: Tab;
  onDecided: (request: AccessRequestDto) => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<RequestStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startingChat, setStartingChat] = useState(false);

  const status = STATUS_STYLE[request.status];

  const decide = async (decision: 'accepted' | 'rejected') => {
    setError(null);
    setPending(decision);
    try {
      const { request: updated } = await api.decideRequest(request.id, decision);
      onDecided(updated);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : 'Could not update the request');
    } finally {
      setPending(null);
    }
  };

  const startChat = async () => {
    setStartingChat(true);
    try {
      const { chat } = await api.startChat(request.counterparty.id);
      router.push(`/chats/${chat.id}`);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : 'Could not open a chat');
      setStartingChat(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">
            {direction === 'received' ? 'From' : 'To'}{' '}
            <Link
              href={`/profile/${request.counterparty.id}`}
              className="font-medium text-foreground hover:underline"
            >
              {request.counterparty.username}
            </Link>
          </p>
          <p className="text-sm text-muted-foreground">
            On{' '}
            <Link href={`/posts/${request.post.id}`} className="text-primary hover:underline">
              {request.post.heading}
            </Link>
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <blockquote className="mt-4 rounded-md border-l-2 border-border bg-muted/50 px-4 py-3 text-sm">
        {request.message}
      </blockquote>

      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {direction === 'received' && request.status === 'pending' && (
          <>
            <Button
              size="sm"
              onClick={() => decide('accepted')}
              loading={pending === 'accepted'}
              disabled={pending !== null}
            >
              Grant access
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => decide('rejected')}
              loading={pending === 'rejected'}
              disabled={pending !== null}
            >
              Decline
            </Button>
          </>
        )}
        <Button size="sm" variant="ghost" onClick={startChat} loading={startingChat}>
          Message
        </Button>
      </div>
    </Card>
  );
}
