import { Activity, ExternalLink, FileSpreadsheet } from 'lucide-react';
import { requireActivityAccess } from '@/lib/activity/guard';
import { createClient } from '@/lib/supabase/server';
import { getReportingSettings } from '@/lib/reports/settings';
import { zonedYMD } from '@/lib/reports/time';
import { PageHeader } from '@/components/dashboard/page-header';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { DownloadReportButton } from '@/components/dashboard/download-report-button';
import { ActivityMonthFilter, ActivityStatusSelect } from '@/components/dashboard/activity/activity-controls';
import {
  ACTIVITY_COLUMNS,
  formatActivityDate,
  monthKeyOf,
  monthLabel,
  safeLink,
  statusTone,
  weekdayOf,
  type ActivityEntry,
} from '@/lib/activity/types';

export const metadata = { title: 'Activity Tracker' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function MetricCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="rounded-xl border-tenant-ink/10 shadow-sm">
      <CardContent className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-tenant-accent">
          {label}
        </p>
        <p className="mt-2 font-tenant-display text-3xl font-semibold text-tenant-ink">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export default async function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireActivityAccess();
  const supabase = await createClient();
  const sp = await searchParams;

  const [{ data: rawEntries }, { data: settings }, { timezone }] = await Promise.all([
    supabase
      .from('activity_entries')
      .select(ACTIVITY_COLUMNS)
      .eq('organization_id', profile.organization_id)
      .order('activity_date', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase.from('activity_settings').select('statuses').eq('organization_id', profile.organization_id).maybeSingle(),
    getReportingSettings(profile.organization_id!),
  ]);
  const entries = (rawEntries ?? []) as ActivityEntry[];
  const statuses = settings?.statuses ?? [];

  // The current month (by the consultancy's clock) unless ?month= picks
  // another month or "all".
  const today = zonedYMD(new Date(), timezone);
  const currentMonth = `${today.year}-${String(today.month).padStart(2, '0')}`;
  const months = [...new Set([...entries.map((e) => monthKeyOf(e.activity_date)), currentMonth])].sort();
  const rawMonth = (Array.isArray(sp.month) ? sp.month[0] : sp.month) ?? currentMonth;
  const month = rawMonth === 'all' || months.includes(rawMonth) ? rawMonth : currentMonth;
  const shown = month === 'all' ? entries : entries.filter((e) => monthKeyOf(e.activity_date) === month);
  const periodLabel = month === 'all' ? 'All months' : monthLabel(month);

  const count = (tone: ReturnType<typeof statusTone>) => shown.filter((e) => statusTone(e.status) === tone).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Activity}
        title="Activity Tracker"
        subtitle="Your content calendar from Aetarix — update each post’s status as you go."
        action={
          <div className="flex flex-wrap gap-2">
            <DownloadReportButton href="/api/activity/report" label="Download PDF" />
            <a
              href={`/api/activity/export?month=${month}`}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-tenant-ink/10 bg-white px-3 text-sm text-tenant-ink transition-colors hover:bg-tenant-gray"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export to Excel
            </a>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ActivityMonthFilter value={month} months={months} total={entries.length} />
        <p className="text-sm text-muted-foreground">{periodLabel}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Planned" value={String(shown.length)} hint={periodLabel} />
        <MetricCard label="Posted" value={String(count('done'))} />
        <MetricCard label="Ready / in progress" value={String(count('ready') + count('working'))} />
        <MetricCard label="Waiting for material" value={String(count('waiting'))} />
      </div>

      <Card className="rounded-xl border-tenant-ink/10 shadow-sm">
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Day</TableHead>
                <TableHead>Theme</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Topic</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Material due</TableHead>
                <TableHead>Post link</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap">{formatActivityDate(e.activity_date)}</TableCell>
                  <TableCell className="text-muted-foreground">{weekdayOf(e.activity_date)}</TableCell>
                  <TableCell>{e.theme ?? '—'}</TableCell>
                  <TableCell>{e.country ?? '—'}</TableCell>
                  <TableCell className="min-w-[220px] font-medium">{e.topic}</TableCell>
                  <TableCell>{e.format ?? '—'}</TableCell>
                  <TableCell>
                    <ActivityStatusSelect entryId={e.id} current={e.status} statuses={statuses} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatActivityDate(e.material_due)}</TableCell>
                  <TableCell>
                    {safeLink(e.post_link) ? (
                      <a
                        href={safeLink(e.post_link)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-tenant-accent hover:underline"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {shown.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">
                    {entries.length === 0 ? 'No activity planned yet.' : `Nothing planned for ${periodLabel}.`}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
