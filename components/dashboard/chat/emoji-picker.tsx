'use client';

import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { EMOJI_GROUPS, QUICK_REACTIONS } from '@/lib/chat/emoji';
import { cn } from '@/lib/utils';

function EmojiGrid({ onPick }: { onPick: (emoji: string) => void }) {
  return (
    <div className="max-h-64 space-y-2 overflow-y-auto">
      {EMOJI_GROUPS.map((g) => (
        <div key={g.label}>
          <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{g.label}</p>
          <div className="grid grid-cols-8 gap-0.5">
            {g.emoji.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => onPick(e)}
                aria-label={e}
                className="flex h-8 w-8 items-center justify-center rounded-md text-xl hover:bg-tenant-gray"
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Composer emoji button: the grouped grid, closing after each pick. */
export function EmojiPicker({ onPick, children }: { onPick: (emoji: string) => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-72 p-2" aria-label="Emoji">
        <EmojiGrid
          onPick={(e) => {
            onPick(e);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * WhatsApp-style reaction bar: six one-tap emoji, and "+" swaps the bar for
 * the full grid in the same popup (a second, nested popup would close the
 * first one on click).
 */
export function ReactionPicker({
  current,
  onPick,
  children,
  align,
}: {
  current: string | null;
  onPick: (emoji: string) => void;
  children: React.ReactNode;
  align: 'start' | 'end';
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const pick = (e: string) => {
    onPick(e);
    setOpen(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setExpanded(false);
      }}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="top"
        align={align}
        className={cn('w-auto p-1', expanded ? 'w-72 rounded-md p-2' : 'rounded-full')}
        aria-label="React to message"
      >
        {expanded ? (
          <EmojiGrid onPick={pick} />
        ) : (
          <div className="flex items-center gap-0.5">
            {QUICK_REACTIONS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => pick(e)}
                aria-label={`React ${e}`}
                aria-pressed={current === e}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-full text-xl transition-transform hover:scale-110 hover:bg-tenant-gray',
                  current === e && 'bg-tenant-accent/15',
                )}
              >
                {e}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="More reactions"
              className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-muted-foreground hover:bg-tenant-gray"
            >
              +
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
