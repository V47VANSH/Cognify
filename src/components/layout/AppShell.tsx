'use client';

import type { ReactNode } from 'react';
import { Navbar, type NavbarProps } from '@/components/layout/Navbar';

export interface AppShellProps extends NavbarProps {
  title?: string;
  description?: string;
  /** Rendered on the right of the page header, e.g. a primary action. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Shared frame for every signed-in page: navigation, page header, content. */
export function AppShell({
  title,
  description,
  actions,
  children,
  onSearch,
  initialQuery,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar onSearch={onSearch} initialQuery={initialQuery} />
      <main id="main" className="container flex-1 py-8">
        {title && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
