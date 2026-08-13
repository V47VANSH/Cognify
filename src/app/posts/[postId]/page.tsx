'use client';

import { use, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Clock,
  Database,
  ExternalLink,
  Lock,
  MessageSquareQuote,
  Unlock,
  User,
} from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { AppShell } from '@/components/layout/AppShell';
import { RequestAccessDialog } from '@/components/posts/RequestAccessDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { ErrorState, FormError, LoadingState } from '@/components/ui/Feedback';
import type { PostDetail } from '@/lib/types';

export default function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = use(params);

  const [post, setPost] = useState<PostDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getPost(postId)
      .then(({ post: result }) => setPost(result))
      .catch((caught: unknown) =>
        setError(caught instanceof ApiRequestError ? caught.message : 'Could not load this post'),
      );
  }, [postId]);

  if (error) {
    return (
      <AppShell>
        <ErrorState
          message={error}
          action={
            <Link href="/feed">
              <Button variant="outline">Back to feed</Button>
            </Link>
          }
        />
      </AppShell>
    );
  }

  if (!post) {
    return (
      <AppShell>
        <LoadingState label="Loading post…" />
      </AppShell>
    );
  }

  const isRequest = post.type === 'request';
  const hasLockedLinks = post.dataLinks.some((link) => !link.unlocked);

  return (
    <AppShell>
      <article className="mx-auto max-w-3xl">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge variant={isRequest ? 'warning' : 'accent'}>
            {isRequest ? (
              <MessageSquareQuote className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Database className="h-3 w-3" aria-hidden="true" />
            )}
            {isRequest ? 'Data request' : 'Dataset'}
          </Badge>
          {!isRequest && (
            <Badge variant={post.accessLevel === 'public' ? 'success' : 'muted'}>
              {post.accessLevel === 'public' ? (
                <Unlock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Lock className="h-3 w-3" aria-hidden="true" />
              )}
              {post.accessLevel === 'public' ? 'Public' : 'Restricted'}
            </Badge>
          )}
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{post.heading}</h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <User className="h-4 w-4" aria-hidden="true" />
            <Link href={`/profile/${post.author.id}`} className="hover:text-foreground">
              {post.author.username}
            </Link>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString()}</time>
          </span>
        </div>

        <p className="mt-8 whitespace-pre-line leading-relaxed">{post.content}</p>

        {post.tags.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-1.5">
            {post.tags.filter(Boolean).map((tag) => (
              <li key={tag}>
                <Badge variant="muted">{tag}</Badge>
              </li>
            ))}
          </ul>
        )}

        {post.dataSample && <DataSample sample={post.dataSample} />}

        <section className="mt-10">
          <h2 className="text-lg font-semibold">
            {isRequest ? 'Contributed links' : 'Dataset links'}
          </h2>

          {post.dataLinks.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {isRequest
                ? 'No one has contributed a link yet.'
                : 'This post does not include any links.'}
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {post.dataLinks.map((link) => (
                <li key={link.id}>
                  <Card className="flex items-center gap-3 p-4">
                    {link.unlocked && link.url ? (
                      <>
                        <ExternalLink
                          className="h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate text-sm text-primary hover:underline"
                        >
                          {link.url}
                        </a>
                      </>
                    ) : (
                      <>
                        <Lock
                          className="h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="text-sm text-muted-foreground">
                          Hidden until the author grants you access
                        </span>
                      </>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}

          {hasLockedLinks && !post.isAuthor && (
            <div className="mt-6">
              <RequestAccessDialog
                postId={post.id}
                status={post.requestStatus}
                onRequested={(status) =>
                  setPost((current) => (current ? { ...current, requestStatus: status } : current))
                }
              />
            </div>
          )}
        </section>

        {isRequest && (
          <ContributeLink postId={post.id} onContributed={(updated) => setPost(updated)} />
        )}
      </article>
    </AppShell>
  );
}

/** Renders an image sample inline, and anything else as a download link. */
function DataSample({ sample }: { sample: string }) {
  const isImage = sample.startsWith('data:image/');

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">Sample preview</h2>
      <Card className="mt-3 overflow-hidden p-4">
        {isImage ? (
          <Image
            src={sample}
            alt="Preview of the dataset contents"
            width={800}
            height={480}
            unoptimized
            className="h-auto max-w-full rounded"
          />
        ) : (
          <a
            href={sample}
            download="cognify-sample"
            className="text-sm text-primary hover:underline"
          >
            Download the sample file
          </a>
        )}
      </Card>
    </section>
  );
}

/** Lets any signed-in user answer a data request with a link. */
function ContributeLink({
  postId,
  onContributed,
}: {
  postId: string;
  onContributed: (post: PostDetail) => void;
}) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { post } = await api.contributeLink(postId, url);
      setUrl('');
      onContributed(post);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : 'Could not add the link');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Have this data?</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Share a link and the requester will be able to open it straight away.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <Input
          label="Dataset link"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://…"
          required
        />
        <FormError message={error} />
        <Button type="submit" loading={submitting} disabled={!url.trim()}>
          Contribute link
        </Button>
      </form>
    </section>
  );
}
