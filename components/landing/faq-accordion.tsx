'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FaqItem {
  q: string;
  a: React.ReactNode;
}

/** Button-driven accordion (brief §3: buttons with aria-expanded). */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const baseId = useId();

  return (
    <div className="divide-y divide-nexus-border rounded-xl border border-nexus-border bg-white">
      {items.map((item, i) => {
        const open = openIndex === i;
        const buttonId = `${baseId}-q${i}`;
        const panelId = `${baseId}-a${i}`;
        return (
          <div key={item.q}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenIndex(open ? null : i)}
                className="flex min-h-11 w-full items-center justify-between gap-4 px-5 py-5 text-left text-base font-semibold text-nexus-navy focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nexus-action sm:px-6"
              >
                {item.q}
                <ChevronDown
                  className={cn(
                    'h-5 w-5 flex-none text-nexus-muted transition-transform duration-200',
                    open && 'rotate-180',
                  )}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!open}
              className="px-5 pb-5 text-sm leading-relaxed text-nexus-muted sm:px-6 sm:text-base"
            >
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}
