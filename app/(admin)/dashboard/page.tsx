import Link from 'next/link';
import { ArrowUpRight, CalendarClock, LayoutDashboard } from 'lucide-react';
import { requireUser } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { getOrgBrand } from '@/lib/branding/org';
import { resolveTheme } from '@/lib/branding/themes';
import { getReportingSettings } from '@/lib/reports/settings';
import { countDueFollowUps } from '@/lib/follow-ups/load';
import { zonedYMD, zonedDateKey, ymdKey, startOfDayInZone, monthName, monthRange, dateKeysInRange } from '@/lib/reports/time';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/dashboard/page-header';
import { MonthPicker } from '@/components/dashboard/month-picker';
import { SourceBar, PipelineBar, VolumeLine } from '@/components/charts/dashboard-charts-lazy';
import {
  buildSourceData,
  buildPipelineData,
  buildDailyVolume,
  computeResponseRate,
} from '@/lib/leads/metrics';
import {
  STATUS_LABELS,
  STATUS_BADGE,
  SOURCE_LABELS,
  type LeadStatus,
  type LeadSource,
} from '@/lib/leads/display';

export const metadata = { title: 'Dashboard' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Clicking a card opens the leads list filtered to exactly what it counts. */
function MetricCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href: string;
}) {
  return (
    <Link href={href} className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tenant-accent">
      <Card className="h-full rounded-xl border-tenant-ink/10 shadow-sm transition-colors group-hover:border-tenant-accent/40 group-hover:bg-tenant-accent/[0.03]">
        <CardContent className="p-5">
          <p className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-tenant-accent">
            {label}
            <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
          </p>
          <p className="mt-2 font-tenant-display text-3xl font-semibold text-tenant-ink">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </CardContent>
      </Card>
    </Link>
  );
}

function leadsHref(params: Record<string, string>) {
  return `/leads?${new URLSearchParams(params).toString()}`;
}

const ymKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

/** ?month=YYYY-MM, if it's a real month that isn't in the future; else null. */
function parseMonth(raw: string | undefined, current: { year: number; month: number }) {
  const m = /^(\d{4})-(\d{2})$/.exec(raw ?? '');
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || year < 2000) return null;
  if (year > current.year || (year === current.year && month > current.month)) return null;
  return { year, month };
}

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireUser();
  const supabase = await createClient();
  const sp = await searchParams;

  const [brand, { timezone: tz }] = await Promise.all([
    getOrgBrand(profile.organization_id),
    getReportingSettings(profile.organization_id!),
  ]);
  const theme = resolveTheme(brand.themeKey);

  // Every number on this page covers one calendar month — the current one
  // unless ?month= picks an earlier one — in the consultancy's own time zone
  // (Settings → Reporting), so it resets on the 1st by their clock.
  const now = new Date();
  const today = zonedYMD(now, tz);
  const todayKey = ymdKey(today);
  const rawMonth = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  const selected = parseMonth(rawMonth, today) ?? { year: today.year, month: today.month };
  const isCurrentMonth = selected.year === today.year && selected.month === today.month;
  const range = monthRange(tz, selected.year, selected.month);
  const monthLabel = `${monthName(selected.month)} ${selected.year}`;
  const fromKey = ymdKey({ ...selected, day: 1 });
  const lastDayKey = zonedDateKey(new Date(range.end.getTime() - 1), tz);
  // The leads list can't hold future leads, so "to" stops at today.
  const toKey = isCurrentMonth ? todayKey : lastDayKey;
  const monthFilter = { from: fromKey, to: toKey };

  // Only this month's rows are fetched — less to send than the whole history.
  const [{ data: leads }, { data: statusHistory }, followUps] = await Promise.all([
    supabase
      .from('leads')
      .select('id, full_name, status, utm_source, created_at')
      .is('archived_at', null)
      .gte('created_at', range.start.toISOString())
      .lt('created_at', range.end.toISOString())
      .order('created_at', { ascending: false }),
    // First status change per lead (any transition off the default raw_lead
    // stage counts as "acted on"), for response rate. A lead created this
    // month can't have been changed before the month started.
    supabase
      .from('lead_status_history')
      .select('lead_id, changed_at')
      .gte('changed_at', range.start.toISOString())
      .order('changed_at', { ascending: true }),
    isCurrentMonth ? countDueFollowUps(todayKey) : Promise.resolve(null),
  ]);

  // RLS scopes these to the caller's organization (shared across admin + agents).
  const monthLeads = leads ?? [];

  const firstContact = new Map<string, string>();
  for (const h of statusHistory ?? []) {
    if (!firstContact.has(h.lead_id)) firstContact.set(h.lead_id, h.changed_at);
  }

  // Current month: today's untouched leads (the daily to-do). An earlier
  // month: its leads that are still untouched.
  const startOfToday = startOfDayInZone(tz, today.year, today.month, today.day);
  const unworked = isCurrentMonth
    ? monthLeads.filter((l) => l.status === 'raw_lead' && new Date(l.created_at) >= startOfToday).length
    : monthLeads.filter((l) => l.status === 'raw_lead').length;
  const sourceData = buildSourceData(monthLeads).map((d) => ({ ...d, href: leadsHref({ ...monthFilter, source: d.key! }) }));
  const pipelineData = buildPipelineData(monthLeads).map((d) => ({ ...d, href: leadsHref({ ...monthFilter, status: d.key! }) }));
  const volumeData = buildDailyVolume(monthLeads, dateKeysInRange(range, tz), tz).map((d) => ({
    ...d,
    href: leadsHref({ from: d.key!, to: d.key! }),
  }));
  const response = computeResponseRate(monthLeads, firstContact);
  const recent = monthLeads.slice(0, 6);
  const followUpsDue = followUps
    ? followUps.today.leads + followUps.today.applications + followUps.overdue.leads + followUps.overdue.applications
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title={`Welcome back, ${profile.full_name.split(' ')[0]}`}
        subtitle={`Your consultancy's leads for ${monthLabel}`}
        action={<MonthPicker value={ymKey(selected.year, selected.month)} current={ymKey(today.year, today.month)} />}
      />

      {/* Metric cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label={isCurrentMonth ? 'Leads this month' : 'Leads in month'}
          value={monthLeads.length}
          hint={monthLabel}
          href={leadsHref(monthFilter)}
        />
        {isCurrentMonth ? (
          <MetricCard
            label="New today (unworked)"
            value={unworked}
            href={leadsHref({ status: 'raw_lead', from: todayKey, to: todayKey })}
          />
        ) : (
          <MetricCard
            label="Still unworked"
            value={unworked}
            hint={`${monthLabel} leads still at Raw lead`}
            href={leadsHref({ ...monthFilter, status: 'raw_lead' })}
          />
        )}
        <MetricCard
          label="Response rate < 1h"
          value={response.rate == null ? '—' : `${response.rate}%`}
          hint={
            response.rate == null
              ? `No leads in ${monthLabel}`
              : `${response.within} of ${response.denom} in ${monthLabel}`
          }
          href={leadsHref(monthFilter)}
        />
        <MetricCard
          label="Active sources"
          value={sourceData.length}
          hint={`${monthLabel}, by source`}
          href={leadsHref(monthFilter)}
        />
      </div>

      {followUps && followUpsDue > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
          <span className="inline-flex items-center gap-2 font-medium text-amber-900">
            <CalendarClock className="h-4 w-4" />
            {followUps.today.leads + followUps.today.applications} follow-up
            {followUps.today.leads + followUps.today.applications === 1 ? '' : 's'} due today
            {followUps.overdue.leads + followUps.overdue.applications > 0 && (
              <span className="text-red-600">
                · {followUps.overdue.leads + followUps.overdue.applications} overdue
              </span>
            )}
          </span>
          <span className="flex flex-wrap gap-3">
            <Link href="/leads?followup=any" className="text-tenant-accent hover:underline">
              Leads ({followUps.today.leads + followUps.overdue.leads})
            </Link>
            <Link href="/applications?followup=any" className="text-tenant-accent hover:underline">
              Applications ({followUps.today.applications + followUps.overdue.applications})
            </Link>
          </span>
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-xl border-tenant-ink/10 shadow-sm">
          <CardHeader>
            <CardTitle className="font-tenant-display">Leads by source</CardTitle>
            <p className="text-xs text-muted-foreground">{monthLabel} · click a bar to open those leads</p>
          </CardHeader>
          <CardContent>
            {sourceData.length ? (
              <SourceBar data={sourceData} accent={theme.tokens.accent} />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No leads in {monthLabel}.
              </p>
            )}
          </CardContent>
        </Card>
        <Card className="rounded-xl border-tenant-ink/10 shadow-sm">
          <CardHeader>
            <CardTitle className="font-tenant-display">Pipeline status</CardTitle>
            <p className="text-xs text-muted-foreground">{monthLabel} leads · click a bar to open them</p>
          </CardHeader>
          <CardContent>
            <PipelineBar data={pipelineData} accent={theme.tokens.accent} navy={theme.tokens.navy} />
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-xl border-tenant-ink/10 shadow-sm">
        <CardHeader>
          <CardTitle className="font-tenant-display">Lead volume — {monthLabel}</CardTitle>
          <p className="text-xs text-muted-foreground">Click a day to open that day’s leads</p>
        </CardHeader>
        <CardContent>
          <VolumeLine data={volumeData} navy={theme.tokens.navy} />
        </CardContent>
      </Card>

      {/* Recent leads */}
      <Card className="rounded-xl border-tenant-ink/10 shadow-sm">
        <CardHeader>
          <CardTitle className="font-tenant-display">Latest leads — {monthLabel}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {recent.length === 0 && (
            <p className="text-sm text-muted-foreground">No leads in {monthLabel}.</p>
          )}
          {recent.map((l) => (
            <Link
              key={l.id}
              href={`/leads/${l.id}`}
              className="flex items-center justify-between rounded-md px-2 py-2 hover:bg-tenant-gray"
            >
              <span className="font-medium">{l.full_name || '(no name)'}</span>
              <span className="flex items-center gap-2">
                <Badge variant="outline">
                  {SOURCE_LABELS[l.utm_source as LeadSource] ?? l.utm_source}
                </Badge>
                <Badge variant={STATUS_BADGE[l.status as LeadStatus]}>
                  {STATUS_LABELS[l.status as LeadStatus]}
                </Badge>
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
