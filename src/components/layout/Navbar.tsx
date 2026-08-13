'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';

const NAV_ITEMS = [
  { label: 'Feed', href: '/feed' },
  { label: 'My posts', href: '/posts' },
  { label: 'Requests', href: '/requests' },
  { label: 'Chats', href: '/chats' },
] as const;

export interface NavbarProps {
  /** When provided, renders the search field and calls this on submit. */
  onSearch?: (query: string) => void;
  initialQuery?: string;
}

export function Navbar({ onSearch, initialQuery = '' }: NavbarProps) {
  const pathname = usePathname();
  const [query, setQuery] = useState(initialQuery);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch?.(query.trim());
    setMobileOpen(false);
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <nav className="container flex h-16 items-center gap-4" aria-label="Main">
        <Link href="/feed" className="flex shrink-0 items-center gap-2">
          <Image src="/logo.png" alt="" width={32} height={32} className="rounded" />
          <span className="text-lg font-semibold tracking-tight">Cognify</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive(item.href)
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        {onSearch && (
          <form onSubmit={handleSubmit} className="ml-auto hidden max-w-sm flex-1 md:block">
            <label htmlFor="feed-search" className="sr-only">
              Search datasets
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="feed-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Describe the data you need…"
                className="w-full rounded-md border border-input bg-card py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground"
              />
            </div>
          </form>
        )}

        <div className={cn('flex items-center gap-2', !onSearch && 'ml-auto')}>
          <div className="hidden md:block">
            <UserButton />
          </div>
          <button
            type="button"
            className="rounded-md p-2 text-muted-foreground hover:bg-muted md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-border md:hidden"
          >
            <div className="container space-y-3 py-4">
              {onSearch && (
                <form onSubmit={handleSubmit}>
                  <label htmlFor="feed-search-mobile" className="sr-only">
                    Search datasets
                  </label>
                  <input
                    id="feed-search-mobile"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Describe the data you need…"
                    className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
                  />
                </form>
              )}
              <ul className="space-y-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'block rounded-md px-3 py-2 text-sm font-medium',
                        isActive(item.href)
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted',
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <UserButton showName />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
