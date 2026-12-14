'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';

/**
 * Dashboard month: the current month unless ?month=YYYY-MM picks another.
 * Future months are blocked — there's nothing to show yet.
 */
export function MonthPicker({ value, current }: { value: string; current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <Input
        type="month"
        aria-label="Month"
        value={value}
        max={current}
        className="h-9 w-[170px]"
        onChange={(e) => {
          const v = e.target.value;
          if (!v) return;
          start(() => router.push(v === current ? pathname : `${pathname}?month=${v}`));
        }}
      />
      {value !== current && (
        <Link href={pathname} className="text-sm text-tenant-accent hover:underline">
          This month
        </Link>
      )}
      {pending && <span className="text-xs text-muted-foreground">Loading…</span>}
    </div>
  );
}
