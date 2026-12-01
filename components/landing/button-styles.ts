// Plain module (not 'use client') so server components get the strings,
// not a client reference.
const BUTTON_BASE =
  'inline-flex min-h-11 items-center whitespace-nowrap justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-base';

/** Visual variants for CTA buttons, shared by every section. */
export const buttonStyles = {
  // Cyan on navy — hero and dark bands.
  onDark: `${BUTTON_BASE} bg-nexus-cyan text-nexus-navy hover:bg-[#5fd0f7] focus-visible:outline-nexus-cyan`,
  // Action blue on light backgrounds.
  onLight: `${BUTTON_BASE} bg-nexus-action text-white hover:bg-[#1259a8] focus-visible:outline-nexus-action`,
  outlineDark: `${BUTTON_BASE} border border-white/30 text-white hover:bg-white/10 focus-visible:outline-nexus-cyan`,
  outlineLight: `${BUTTON_BASE} border border-nexus-border bg-white text-nexus-navy hover:border-nexus-action hover:text-nexus-action focus-visible:outline-nexus-action`,
} as const;
