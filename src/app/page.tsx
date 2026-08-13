import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { SignInButton, SignUpButton } from '@clerk/nextjs';
import { ArrowRight, KeyRound, MessagesSquare, Search, Share2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getOptionalUser } from '@/lib/auth';

const FEATURES = [
  {
    icon: Search,
    title: 'Semantic discovery',
    body: 'Describe the data you need in plain language. Cognify embeds your query and ranks every topic on the platform by meaning, not keywords.',
  },
  {
    icon: KeyRound,
    title: 'Access you control',
    body: 'Publish a dataset as open, or keep the link restricted and approve each requester individually. Locked links are never sent to the browser.',
  },
  {
    icon: MessagesSquare,
    title: 'Talk before you share',
    body: 'Real-time chat lets owners and requesters agree on terms, formats and attribution before any data changes hands.',
  },
  {
    icon: Share2,
    title: 'Ask for what is missing',
    body: 'Cannot find a dataset? Post a request and let the community contribute links that answer it.',
  },
] as const;

const STEPS = [
  {
    step: '01',
    title: 'Tell us your interests',
    body: 'Your topics seed a feed of relevant datasets from day one.',
  },
  {
    step: '02',
    title: 'Publish or search',
    body: 'Share a dataset with an access policy, or search for one in plain English.',
  },
  {
    step: '03',
    title: 'Request and approve',
    body: 'Ask an owner for access, chat it through, and get the link the moment they approve.',
  },
] as const;

/**
 * Public landing page.
 *
 * Signed-in visitors never see this: they are routed to onboarding if their
 * profile is incomplete, and to their feed otherwise.
 */
export default async function LandingPage() {
  const { userId } = await auth();

  if (userId) {
    const user = await getOptionalUser();
    redirect(user ? '/feed' : '/onboarding');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <nav className="container flex h-16 items-center justify-between" aria-label="Main">
          <span className="flex items-center gap-2">
            <Image src="/logo.png" alt="" width={32} height={32} className="rounded" />
            <span className="text-lg font-semibold tracking-tight">Cognify</span>
          </span>
          <div className="flex items-center gap-2">
            <SignInButton mode="modal">
              <Button variant="ghost">Sign in</Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button>Get started</Button>
            </SignUpButton>
          </div>
        </nav>
      </header>

      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="bg-grid absolute inset-0 opacity-40" aria-hidden="true" />
          <div
            className="absolute inset-0 bg-gradient-to-b from-transparent via-background/60 to-background"
            aria-hidden="true"
          />
          <div className="container relative py-24 text-center sm:py-32">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Access-controlled data sharing
            </span>

            <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">
              Find the data you need. Share the data you have.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-muted-foreground">
              Cognify is a marketplace for datasets. Publish what you have collected, discover what
              others have, and decide exactly who gets to open the link.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <SignUpButton mode="modal">
                <Button size="lg">
                  Create an account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </SignUpButton>
              <Link href="#how-it-works">
                <Button size="lg" variant="outline">
                  See how it works
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="container py-20 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">Built around consent</h2>
            <p className="mt-4 text-muted-foreground">
              Most data platforms treat access as an afterthought. Cognify makes it the primary
              object: every link carries an explicit policy and an audit of who was granted it.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <Card key={title} className="p-6">
                <div className="mb-4 inline-flex rounded-md bg-primary/10 p-2.5 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-y border-border bg-muted/40 py-20 sm:py-24">
          <div className="container">
            <h2 className="text-center text-3xl font-bold tracking-tight">How it works</h2>
            <ol className="mt-14 grid gap-8 md:grid-cols-3">
              {STEPS.map(({ step, title, body }) => (
                <li key={step} className="relative">
                  <span className="font-mono text-sm font-semibold text-accent">{step}</span>
                  <h3 className="mt-2 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Call to action */}
        <section className="container py-20 text-center sm:py-24">
          <h2 className="text-3xl font-bold tracking-tight">
            Start sharing in a couple of minutes
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Tell Cognify what you are interested in and your feed fills up immediately.
          </p>
          <div className="mt-8">
            <SignUpButton mode="modal">
              <Button size="lg">
                Get started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SignUpButton>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Cognify</p>
          <a
            href="https://github.com/v47vansh/Cognify"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            Source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
