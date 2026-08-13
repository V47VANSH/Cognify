import Link from 'next/link';
import { Clock, Database, Lock, MessageSquareQuote, Unlock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { PostSummary } from '@/lib/types';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Compact post preview used in the feed and profile listings. */
export function PostCard({ post }: { post: PostSummary }) {
  const isRequest = post.type === 'request';

  return (
    <Card className="p-5 transition-shadow hover:shadow-md">
      <div className="mb-3 flex flex-wrap items-center gap-2">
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

        <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" aria-hidden="true" />
          <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
        </span>
      </div>

      <h3 className="text-lg font-semibold leading-snug">
        <Link href={`/posts/${post.id}`} className="hover:text-primary">
          {post.heading}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{post.content}</p>

      {post.tags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {post.tags.filter(Boolean).map((tag) => (
            <li key={tag}>
              <Badge variant="muted">{tag}</Badge>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
        <Link
          href={`/profile/${post.author.id}`}
          className="font-medium text-muted-foreground hover:text-foreground"
        >
          {post.author.username}
        </Link>
        <Link href={`/posts/${post.id}`} className="font-medium text-primary hover:underline">
          View details
        </Link>
      </div>
    </Card>
  );
}
