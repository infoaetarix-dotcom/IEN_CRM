/**
 * Activity Tracker = the content calendar Aetarix runs for a consultancy
 * (0055_activity_content_calendar.sql): one row per planned post, the same
 * columns as the posting-plan spreadsheet.
 */
export interface ActivityEntry {
  id: string;
  activity_date: string; // YYYY-MM-DD
  theme: string | null;
  country: string | null;
  topic: string;
  format: string | null;
  status: string | null;
  material_due: string | null; // YYYY-MM-DD
  post_link: string | null;
  created_at: string;
}

export const ACTIVITY_COLUMNS =
  'id, activity_date, theme, country, topic, format, status, material_due, post_link, created_at';

/** Per-org dropdown options (activity_settings), learned from uploaded files. */
export interface ActivityOptions {
  themes: string[];
  formats: string[];
  statuses: string[];
}

export const EMPTY_ACTIVITY_OPTIONS: ActivityOptions = { themes: [], formats: [], statuses: [] };

/** The spreadsheet's "Day" column, derived from the date. */
export function weekdayOf(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
}

export function formatActivityDate(dateKey: string | null): string {
  if (!dateKey) return '—';
  const d = new Date(`${dateKey}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? dateKey
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** YYYY-MM of a YYYY-MM-DD date — the month filter's key. */
export const monthKeyOf = (dateKey: string) => dateKey.slice(0, 7);

export function monthLabel(monthKey: string): string {
  const d = new Date(`${monthKey}-01T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? monthKey
    : d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export type StatusTone = 'done' | 'ready' | 'working' | 'waiting' | 'other';

/**
 * Status wording is per consultancy, so colour comes from what the word
 * means rather than a fixed list: "Posted"/"Published"/"Done" are finished,
 * "Ready" is ready, "Designing"/"Writing"/"In progress" are underway, and
 * "Waiting for …"/"To do" haven't started.
 */
export function statusTone(status: string | null): StatusTone {
  const s = (status ?? '').toLowerCase();
  if (!s) return 'other';
  if (/(posted|published|done|complete|live)/.test(s)) return 'done';
  if (/ready|approved/.test(s)) return 'ready';
  if (/(waiting|to do|todo|pending|not started)/.test(s)) return 'waiting';
  if (/(design|writing|progress|checking|editing|review)/.test(s)) return 'working';
  return 'other';
}

export const STATUS_TONE_BADGE: Record<StatusTone, 'success' | 'accent' | 'warning' | 'neutral' | 'info'> = {
  done: 'success',
  ready: 'accent',
  working: 'warning',
  waiting: 'neutral',
  other: 'info',
};

/**
 * A post link that's safe to put in an href. Links come from uploaded files
 * and typed text, so anything but http(s) (e.g. javascript:) is dropped.
 */
export function safeLink(url: string | null): string | null {
  return url && /^https?:\/\/\S+$/i.test(url.trim()) ? url.trim() : null;
}

/** Options list plus any value already in use that the list doesn't know. */
export function withCurrent(options: string[], current: string | null | undefined): string[] {
  return current && !options.includes(current) ? [...options, current] : options;
}
