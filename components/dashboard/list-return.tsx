'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * "Back to the list where I was." A list page records its full URL (page,
 * filters, stage) for this tab, and the detail page's back link returns
 * there instead of to page 1. sessionStorage, not the URL, so detail links
 * stay clean and a list reached any other way still resets to the start.
 */

const keyFor = (list: string) => `list-return:${list}`;

export function RememberListUrl({ list }: { list: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();

  useEffect(() => {
    try {
      sessionStorage.setItem(keyFor(list), query ? `${pathname}?${query}` : pathname);
    } catch {
      // Storage blocked (private mode etc.) — the back link falls back to page 1.
    }
  }, [list, pathname, query]);

  return null;
}

export function BackToListLink({
  list,
  fallbackHref,
  className,
  children,
}: {
  list: string;
  /** The list's own path; also the only path a remembered URL may point at. */
  fallbackHref: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [href, setHref] = useState(fallbackHref);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(keyFor(list));
      if (saved && (saved === fallbackHref || saved.startsWith(`${fallbackHref}?`))) setHref(saved);
    } catch {
      // Keep the fallback.
    }
  }, [list, fallbackHref]);

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
