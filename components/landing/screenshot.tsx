import Image from 'next/image';
import { ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Todo } from './todo';

// Every screenshot in public/images/landing was captured at this size.
const SHOT_WIDTH = 1568;
const SHOT_HEIGHT = 659;

/** A real product screenshot inside a minimal browser frame. */
export function Screenshot({
  src,
  alt,
  priority = false,
  sizes = '(min-width: 1024px) 560px, 100vw',
  className,
}: {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        'overflow-hidden rounded-xl border border-nexus-border bg-white shadow-xl shadow-nexus-navy/10',
        className,
      )}
    >
      <BrowserBar />
      <Image
        src={src}
        alt={alt}
        width={SHOT_WIDTH}
        height={SHOT_HEIGHT}
        sizes={sizes}
        priority={priority}
        className="h-auto w-full"
      />
    </figure>
  );
}

/**
 * Stand-in for a screenshot not captured yet (eligibility shortlist, AI
 * assistant). Same aspect ratio as the real ones, so swapping in
 * <Screenshot src=… /> later causes no layout change.
 */
export function ScreenshotPlaceholder({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        'overflow-hidden rounded-xl border border-nexus-border bg-white shadow-xl shadow-nexus-navy/10',
        className,
      )}
    >
      <BrowserBar />
      <div
        className="flex flex-col items-center justify-center gap-3 bg-nexus-surface p-6 text-center text-sm text-nexus-muted"
        style={{ aspectRatio: `${SHOT_WIDTH} / ${SHOT_HEIGHT}` }}
      >
        <ImageIcon className="h-7 w-7 text-nexus-blue" strokeWidth={1.75} aria-hidden="true" />
        <Todo>{label}</Todo>
      </div>
    </figure>
  );
}

function BrowserBar() {
  return (
    <div aria-hidden="true" className="flex items-center gap-1.5 border-b border-nexus-border bg-white px-3 py-2">
      <span className="h-2 w-2 rounded-full bg-nexus-border" />
      <span className="h-2 w-2 rounded-full bg-nexus-border" />
      <span className="h-2 w-2 rounded-full bg-nexus-border" />
    </div>
  );
}
