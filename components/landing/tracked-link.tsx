'use client';

import { bookDemoUrl, CONTACT, track } from '@/lib/landing/config';
import { cn } from '@/lib/utils';

/** Every "Book a demo" CTA — one destination, one analytics event. */
export function BookDemoLink({
  section,
  className,
  children = 'Book a demo',
}: {
  section: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <a
      href={bookDemoUrl(section)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track('book_demo_click', { section })}
      className={className}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function CallLink({
  section,
  className,
  children,
}: {
  section: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <a
      href={CONTACT.phoneHref}
      onClick={() => track('call_click', { section })}
      className={cn(className)}
    >
      {children ?? `Call ${CONTACT.phoneDisplay}`}
    </a>
  );
}
