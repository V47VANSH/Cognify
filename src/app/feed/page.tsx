'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Sparkles } from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { AppShell } from '@/components/layout/AppShell';
import { PostCard } from '@/components/posts/PostCard';
import { CreatePostForm } from '@/components/posts/CreatePostForm';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import type { PostSummary } from '@/lib/types';

interface SearchState {
  query: string;
  tags: string[];
  semantic: boolean;
}

/** Personalised feed with semantic search over the platform's topics. */
export default function FeedPage() {
  const [posts, setPosts] = useState<PostSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<SearchState | null>(null);
  const [searching, setSearching] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

  /** Loads the default feed, seeded from the user's interests. */
  const loadDefaultFeed = useCallback(async () => {
    setError(null);
    setPosts(null);
    try {
      const { user } = await api.getMe();
      const { posts: results } = await api.getFeed(user?.interests ?? []);
      setPosts(results);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : 'Could not load your feed');
    }
  }, []);

  useEffect(() => {
    void loadDefaultFeed();
  }, [loadDefaultFeed]);

  const handleSearch = async (query: string) => {
    if (!query) {
      setSearch(null);
      void loadDefaultFeed();
      return;
    }

    setSearching(true);
    setError(null);
    try {
      const { tags, semantic } = await api.search(query);
      setSearch({ query, tags, semantic });

      if (tags.length === 0) {
        setPosts([]);
        return;
      }
      const { posts: results } = await api.getFeed(tags);
      setPosts(results);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : 'Search failed');
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setSearch(null);
    void loadDefaultFeed();
  };

  return (
    <AppShell
      title={search ? 'Search results' : 'Your feed'}
      description={
        search
          ? `Matching “${search.query}”`
          : 'Datasets and requests matching the topics you follow.'
      }
      onSearch={handleSearch}
      actions={
        <Button onClick={() => setComposerOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New post
        </Button>
      }
    >
      {search && (
        <Card className="mb-6 flex flex-wrap items-center gap-3 p-4">
          <Badge variant={search.semantic ? 'accent' : 'muted'}>
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {search.semantic ? 'Semantic match' : 'Keyword match'}
          </Badge>
          {search.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {search.tags.map((tag) => (
                <li key={tag}>
                  <Badge variant="muted">{tag}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-sm text-muted-foreground">No matching topics</span>
          )}
          <Button variant="ghost" size="sm" className="ml-auto" onClick={clearSearch}>
            Clear
          </Button>
        </Card>
      )}

      {error ? (
        <ErrorState
          message={error}
          action={
            <Button variant="outline" onClick={clearSearch}>
              Try again
            </Button>
          }
        />
      ) : searching || posts === null ? (
        <LoadingState label={searching ? 'Searching…' : 'Loading your feed…'} />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title={search ? 'Nothing matched that search' : 'Your feed is empty'}
          description={
            search
              ? 'Try describing the data differently, or browse everything by clearing the search.'
              : 'No one has posted about your topics yet. Be the first to share something.'
          }
          action={
            search ? (
              <Button variant="outline" onClick={clearSearch}>
                Browse everything
              </Button>
            ) : (
              <Button onClick={() => setComposerOpen(true)}>Create the first post</Button>
            )
          }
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
        description="Share a dataset you have, or ask the community for one you need."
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
