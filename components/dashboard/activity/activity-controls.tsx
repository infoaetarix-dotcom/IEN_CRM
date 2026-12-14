'use client';

import { useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Select } from '@/components/ui/select';
import { updateActivityStatus } from '@/app/(admin)/activity/actions';
import { monthLabel, statusTone, withCurrent } from '@/lib/activity/types';
import { cn } from '@/lib/utils';

const TONE_CLASS = {
  done: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  ready: 'border-tenant-accent/40 bg-tenant-accent/10 text-tenant-ink',
  working: 'border-amber-300 bg-amber-50 text-amber-900',
  waiting: 'border-tenant-ink/15 bg-tenant-gray text-tenant-ink',
  other: 'border-tenant-ink/15 bg-white text-tenant-ink',
} as const;

/** Status dropdown on each row — the one field the consultancy's admin can change. */
export function ActivityStatusSelect({
  entryId,
  current,
  statuses,
}: {
  entryId: string;
  current: string | null;
  statuses: string[];
}) {
  const router = useRouter();
  const [value, setValue] = useState(current ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div>
      <Select
        aria-label="Status"
        value={value}
        disabled={pending || statuses.length === 0}
        className={cn('h-8 w-auto min-w-[10rem] py-1 text-xs', TONE_CLASS[statusTone(value)])}
        onChange={(e) => {
          const next = e.target.value;
          const before = value;
          setValue(next);
          setError(null);
          start(async () => {
            const res = await updateActivityStatus(entryId, next);
            if (!res.ok) {
              setValue(before);
              setError(res.error);
            } else {
              router.refresh();
            }
          });
        }}
      >
        {!value && <option value="">—</option>}
        {withCurrent(statuses, current).map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Select>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** "All months" or one month — kept in the URL (?month=YYYY-MM | all). */
export function ActivityMonthFilter({ value, months, total }: { value: string; months: string[]; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label="Month"
        value={value}
        className="h-9 w-[190px]"
        onChange={(e) => start(() => router.push(`${pathname}?month=${e.target.value}`))}
      >
        <option value="all">All months ({total})</option>
        {months.map((m) => (
          <option key={m} value={m}>
            {monthLabel(m)}
          </option>
        ))}
      </Select>
      {pending && <span className="text-xs text-muted-foreground">Loading…</span>}
    </div>
  );
}
