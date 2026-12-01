'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { AETARIX } from '@/lib/branding';
import { PRODUCT } from '@/lib/landing/config';
import { cn } from '@/lib/utils';
import { BookDemoLink } from './tracked-link';
import { buttonStyles } from './button-styles';

const NAV = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const navLink =
    'rounded-md px-3 py-2 text-sm font-medium text-nexus-muted transition hover:text-nexus-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-nexus-action';

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b bg-white transition-shadow',
        scrolled || open ? 'border-nexus-border shadow-sm' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-6">
        <Link
          href="/"
          className="flex flex-none items-center gap-2 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-nexus-action sm:gap-3"
          aria-label={PRODUCT.fullName}
        >
          <Image
            src={AETARIX.wordmark}
            alt=""
            width={295}
            height={96}
            priority
            className="h-6 w-auto sm:h-8"
          />
          <span aria-hidden="true" className="h-6 w-px bg-nexus-border" />
          <span className="font-heading text-lg font-bold tracking-tight text-nexus-navy sm:text-xl">
            {PRODUCT.name}
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} className={navLink}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/login" className={cn(navLink, 'hidden sm:inline-flex')}>
            Sign in
          </Link>
          <BookDemoLink
            section="header"
            className={cn(buttonStyles.onLight, 'min-h-10 px-3 text-sm sm:px-4 sm:text-sm')}
          />
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-nexus-navy hover:bg-nexus-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-nexus-action lg:hidden"
          >
            {open ? (
              <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {open && (
        // Overlay, not in flow: closing an in-flow panel would shift the page
        // up after the anchor scroll had already been computed.
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="absolute inset-x-0 top-full border-y border-nexus-border bg-white shadow-md lg:hidden"
        >
          <ul className="mx-auto flex max-w-[1200px] flex-col px-5 py-3 sm:px-6">
            {NAV.map((n) => (
              <li key={n.href}>
                <a
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center text-base font-medium text-nexus-navy"
                >
                  {n.label}
                </a>
              </li>
            ))}
            <li className="border-t border-nexus-border pt-2 sm:hidden">
              <Link href="/login" className="flex min-h-11 items-center text-base font-medium text-nexus-action">
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
