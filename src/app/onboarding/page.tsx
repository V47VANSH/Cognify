'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { Building2, User } from 'lucide-react';
import { api, ApiRequestError } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { FormError } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';
import type { UserRole } from '@/lib/models/User';

const ROLES = [
  {
    value: 'individual' as const,
    icon: User,
    title: 'Individual',
    body: 'A student, researcher or developer sharing and seeking data.',
  },
  {
    value: 'organization' as const,
    icon: Building2,
    title: 'Organization',
    body: 'A company, lab or institution publishing data at scale.',
  },
];

/** First-run setup: pick a role and seed the feed with topics of interest. */
export default function OnboardingPage() {
  const router = useRouter();
  const { user } = useUser();
  const [role, setRole] = useState<UserRole>('individual');
  const [interests, setInterests] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await api.completeOnboarding({ interests, role });
      router.replace('/feed');
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiRequestError ? caught.message : 'Could not save your preferences',
      );
      setSubmitting(false);
    }
  };

  return (
    <main id="main" className="container flex min-h-screen items-center justify-center py-12">
      <Card className="w-full max-w-lg p-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome{user?.firstName ? `, ${user.firstName}` : ''}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Two quick questions and your feed is ready.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <fieldset>
            <legend className="mb-3 text-sm font-medium">I am joining as…</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {ROLES.map(({ value, icon: Icon, title, body }) => (
                <label
                  key={value}
                  className={cn(
                    'cursor-pointer rounded-lg border p-4 transition-colors',
                    role === value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-muted-foreground/40',
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    className="sr-only"
                  />
                  <Icon
                    className={cn(
                      'h-5 w-5',
                      role === value ? 'text-primary' : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span className="mt-2 block text-sm font-semibold">{title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{body}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <Input
            label="What topics are you interested in?"
            value={interests}
            onChange={(event) => setInterests(event.target.value)}
            placeholder="climate, genomics, urban mobility"
            hint="Comma separated. These decide what shows up in your feed — you can post about anything later."
            maxLength={500}
            required
          />

          <FormError message={error} />

          <Button
            type="submit"
            className="w-full"
            loading={submitting}
            disabled={!interests.trim()}
          >
            Continue to my feed
          </Button>
        </form>
      </Card>
    </main>
  );
}
