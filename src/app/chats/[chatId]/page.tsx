'use client';

import { use, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, SendHorizontal } from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { getSocket } from '@/lib/socketClient';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { ErrorState, LoadingState } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';
import type { ChatMessageDto, ChatSummary } from '@/lib/types';

export default function ChatPage({ params }: { params: Promise<{ chatId: string }> }) {
  const { chatId } = use(params);

  const [chat, setChat] = useState<ChatSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    api
      .getMessages(chatId)
      .then(({ chat: summary, messages: history, viewerId: me }) => {
        if (cancelled) return;
        setChat(summary);
        setMessages(history);
        setViewerId(me);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setError(caught instanceof ApiRequestError ? caught.message : 'Could not open this chat');
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [chatId]);

  // Join the realtime room using a server-issued token that proves membership.
  useEffect(() => {
    if (!viewerId) return;

    const socket = getSocket();
    let joined = false;

    const receive = (message: { body: string; senderId: string; sentAt: string }) => {
      setMessages((current) => [
        ...current,
        { id: `${message.sentAt}-${message.senderId}`, ...message },
      ]);
    };

    api
      .getRoomToken(chatId)
      .then(({ token }) => {
        socket.emit('join_chat', { chatId, token }, (response: { ok: boolean }) => {
          joined = response?.ok ?? false;
        });
        socket.on('receive_message', receive);
      })
      .catch(() => {
        // Realtime is an enhancement; the conversation still works over HTTP.
        console.warn('Realtime chat unavailable; messages will not stream live.');
      });

    return () => {
      socket.off('receive_message', receive);
      if (joined) socket.emit('leave_chat', chatId);
    };
  }, [chatId, viewerId]);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;

    setSendError(null);
    setSending(true);

    try {
      const { message } = await api.sendMessage(chatId, body);
      setMessages((current) => [...current, message]);
      setDraft('');
      getSocket().emit('send_message', {
        chatId,
        body: message.body,
        senderId: message.senderId,
        sentAt: message.sentAt,
      });
    } catch (caught) {
      setSendError(caught instanceof ApiRequestError ? caught.message : 'Message failed to send');
    } finally {
      setSending(false);
    }
  };

  const others = chat?.participants.filter((participant) => participant.id !== viewerId) ?? [];
  const title = others.map((participant) => participant.username).join(', ') || 'Conversation';

  return (
    <div className="flex h-screen flex-col">
      <Navbar />

      {loading ? (
        <main id="main" className="container flex-1">
          <LoadingState label="Loading conversation…" />
        </main>
      ) : error ? (
        <main id="main" className="container flex-1 py-8">
          <ErrorState
            message={error}
            action={
              <Link href="/chats">
                <Button variant="outline">Back to chats</Button>
              </Link>
            }
          />
        </main>
      ) : (
        <main id="main" className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-border bg-card">
            <div className="container flex items-center gap-3 py-3">
              <Link
                href="/chats"
                aria-label="Back to chats"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate font-semibold">{title}</h1>
                {others[0] && (
                  <Link
                    href={`/profile/${others[0].id}`}
                    className="text-xs text-muted-foreground hover:underline"
                  >
                    View profile
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="container space-y-3 py-6">
              {messages.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No messages yet. Say hello.
                </p>
              ) : (
                messages.map((message) => {
                  const mine = message.senderId === viewerId;
                  return (
                    <div
                      key={message.id}
                      className={cn('flex', mine ? 'justify-end' : 'justify-start')}
                    >
                      <div
                        className={cn(
                          'max-w-[75%] rounded-lg px-4 py-2 text-sm sm:max-w-[60%]',
                          mine
                            ? 'rounded-br-sm bg-primary text-primary-foreground'
                            : 'rounded-bl-sm border border-border bg-card',
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{message.body}</p>
                        <time
                          dateTime={message.sentAt}
                          className={cn(
                            'mt-1 block text-[11px]',
                            mine ? 'text-primary-foreground/70' : 'text-muted-foreground',
                          )}
                        >
                          {new Date(message.sentAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </time>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          <div className="border-t border-border bg-card">
            <form onSubmit={handleSend} className="container flex items-center gap-2 py-4">
              <label htmlFor="message-input" className="sr-only">
                Message
              </label>
              <input
                id="message-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Type a message…"
                maxLength={4000}
                className="flex-1 rounded-full border border-input bg-background px-4 py-2 text-sm"
              />
              <Button
                type="submit"
                className="rounded-full"
                loading={sending}
                disabled={!draft.trim()}
              >
                <SendHorizontal className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Send</span>
              </Button>
            </form>
            {sendError && (
              <p role="alert" className="container pb-3 text-sm text-destructive">
                {sendError}
              </p>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
