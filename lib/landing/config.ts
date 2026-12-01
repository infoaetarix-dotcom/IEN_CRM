/**
 * Nexus landing page configuration — one place for every outbound
 * destination and the analytics hook, so CTAs can't drift apart.
 *
 * Client-safe: imported by both the server page and client components.
 */

export const PRODUCT = {
  name: 'Nexus',
  fullName: 'Nexus by Aetarix',
} as const;

// Demo booking is the Google Form for now (brief §6, option C). Set
// NEXT_PUBLIC_BOOK_DEMO_URL; falls back to Google Forms' own site rather
// than a broken link if it hasn't been configured.
const BOOK_DEMO_BASE =
  process.env.NEXT_PUBLIC_BOOK_DEMO_URL || 'https://forms.google.com/';

/** The single demo destination, tagged so form responses show which CTA. */
export function bookDemoUrl(section: string): string {
  try {
    const url = new URL(BOOK_DEMO_BASE);
    url.searchParams.set('utm_source', 'nexus_site');
    url.searchParams.set('utm_medium', 'cta');
    url.searchParams.set('utm_content', section);
    return url.toString();
  } catch {
    return BOOK_DEMO_BASE;
  }
}

export const CONTACT = {
  phoneDisplay: '+92 326 0590466',
  phoneHref: 'tel:+923260590466',
  email: 'talha@aetarix.com',
  hours: 'Mon–Fri, 9 AM–6 PM PKT',
  location: 'Lahore, Pakistan',
} as const;

export type LandingEvent = 'book_demo_click' | 'call_click';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/**
 * Analytics hook. No tool is chosen yet, so this only forwards to a
 * dataLayer if one exists (GTM/GA4 pick that up with zero code changes).
 * When a tool is picked, wire it in here — every CTA already calls this.
 */
export function track(event: LandingEvent, props: Record<string, string> = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer?.push({ event, ...props });
}
