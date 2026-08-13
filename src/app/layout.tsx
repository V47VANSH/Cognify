import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

const sans = Geist({ variable: '--font-sans', subsets: ['latin'], display: 'swap' });
const mono = Geist_Mono({ variable: '--font-mono', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'Cognify — share and discover datasets',
    template: '%s · Cognify',
  },
  description:
    'Cognify is a data-sharing marketplace where individuals and organizations publish, discover and request datasets under explicit access control.',
  keywords: ['datasets', 'data sharing', 'open data', 'data marketplace', 'research data'],
  openGraph: {
    title: 'Cognify — share and discover datasets',
    description:
      'Publish datasets, discover them with semantic search, and control exactly who can access what.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f8fa' },
    { media: '(prefers-color-scheme: dark)', color: '#0a1020' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${sans.variable} ${mono.variable}`}>
        <body>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
          >
            Skip to content
          </a>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
