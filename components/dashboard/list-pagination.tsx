import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** "Page X of Y" + Prev/Next for the /leads and /applications tables. */
export function ListPagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  const button = (disabled: boolean) =>
    `inline-flex h-9 items-center gap-1 rounded-md border border-tenant-ink/15 px-3 text-sm ${
      disabled ? 'pointer-events-none opacity-40' : 'hover:bg-tenant-gray'
    }`;

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Link href={hrefFor(Math.max(1, page - 1))} aria-disabled={page <= 1} className={button(page <= 1)}>
          <ChevronLeft className="h-4 w-4" /> Prev
        </Link>
        <Link
          href={hrefFor(Math.min(totalPages, page + 1))}
          aria-disabled={page >= totalPages}
          className={button(page >= totalPages)}
        >
          Next <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
