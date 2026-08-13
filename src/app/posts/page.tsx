'use client';

import { useEffect, useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { AppShell } from '@/components/layout/AppShell';
import { PostCard } from '@/components/posts/PostCard';
import { CreatePostForm } from '@/components/posts/CreatePostForm';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import type { PostSummary } from '@/lib/types';

/** Everything the signed-in user has published. */
export default function MyPostsPage() {
  const [posts, setPosts] = useState<PostSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  useEffect(() => {
    api
      .getMyPosts()
      .then(({ posts: results }) => setPosts(results))
      .catch((caught: unknown) =>
        setError(caught instanceof ApiRequestError ? caught.message : 'Could not load your posts'),
      );
  }, []);

  return (
    <AppShell
      title="My posts"
      description="Datasets you have published and requests you have raised."
      actions={
        <Button onClick={() => setComposerOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New post
        </Button>
      }
    >
      {error ? (
        <ErrorState message={error} />
      ) : posts === null ? (
        <LoadingState label="Loading your posts…" />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="You have not posted yet"
          description="Share a dataset you have collected, or ask the community for one you need."
          action={<Button onClick={() => setComposerOpen(true)}>Create your first post</Button>}
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {posts.map((post) => (
            <li key={post.id}>
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title="Create a post"
        className="max-w-2xl"
      >
        <CreatePostForm
          onCancel={() => setComposerOpen(false)}
          onCreated={(post) => {
            setComposerOpen(false);
            setPosts((current) => [post, ...(current ?? [])]);
          }}
        />
      </Dialog>
    </AppShell>
  );
}
