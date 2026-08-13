'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, CalendarDays, Mail, User } from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { AppShell } from '@/components/layout/AppShell';
import { PostCard } from '@/components/posts/PostCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import type { PostSummary, UserProfile } from '@/lib/types';

export default function ProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = use(params);
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    Promise.all([api.getUser(userId), api.getMe()])
      .then(([{ user, posts: authored }, { user: me }]) => {
        setProfile(user);
        setPosts(authored);
        setViewerId(me?.id ?? null);
      })
      .catch((caught: unknown) =>
        setError(
          caught instanceof ApiRequestError ? caught.message : 'Could not load this profile',
        ),
      );
  }, [userId]);

  const startChat = async () => {
    setStartingChat(true);
    try {
      const { chat } = await api.startChat(userId);
      router.push(`/chats/${chat.id}`);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : 'Could not open a chat');
      setStartingChat(false);
    }
  };

  if (error) {
    return (
      <AppShell>
        <ErrorState message={error} />
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <LoadingState label="Loading profile…" />
      </AppShell>
    );
  }

  const isOwnProfile = viewerId === profile.id;
  const isOrganization = profile.role === 'organization';

  return (
    <AppShell>
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start gap-5">
          <span
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-2xl font-semibold text-primary"
          >
            {profile.username.charAt(0).toUpperCase()}
          </span>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{profile.username}</h1>
              <Badge variant={isOrganization ? 'accent' : 'muted'}>
                {isOrganization ? (
                  <Building2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <User className="h-3 w-3" aria-hidden="true" />
                )}
                {isOrganization ? 'Organization' : 'Individual'}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Mail className="h-4 w-4" aria-hidden="true" />
                {profile.email}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                Joined {new Date(profile.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          {!isOwnProfile && (
            <Button onClick={startChat} loading={startingChat}>
              Start a conversation
            </Button>
          )}
        </div>

        {profile.interests.length > 0 && (
          <div className="mt-6 border-t border-border pt-5">
            <h2 className="text-sm font-medium text-muted-foreground">Interests</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {profile.interests.map((interest) => (
                <li key={interest}>
                  <Badge variant="muted">{interest}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">
          {isOwnProfile ? 'Your posts' : `Posts by ${profile.username}`}
        </h2>

        {posts.length === 0 ? (
          <EmptyState title="Nothing published yet" />
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {posts.map((post) => (
              <li key={post.id}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
