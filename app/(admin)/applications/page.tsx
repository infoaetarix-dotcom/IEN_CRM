import Link from 'next/link';
import { FileText, X } from 'lucide-react';
import { requireUser } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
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
import { ApplicationRowActions, ApplicationStatusChanger } from '@/components/dashboard/applications/application-controls';
import { CreateApplicationDialog } from '@/components/dashboard/applications/create-application-dialog';
import { ApplicationStageTabs } from '@/components/dashboard/applications/application-stage-tabs';
import {
  APPLICATION_STAGES,
  APPLICATION_STATUS_STAGE,
  type ApplicationStage,
  type ApplicationStatus,
} from '@/lib/leads/display';
import { getSignaturesForSender } from '@/lib/email/signatures';
import {
  parseApplicationListFilters,
  hasApplicationListFilters,
  matchesApplicationListFilters,
  applicationSearchText,
} from '@/lib/applications/list-filters';
import { cn } from '@/lib/utils';
import { getReportingSettings } from '@/lib/reports/settings';
import { zonedDateKey } from '@/lib/reports/time';
import { isFollowUpFilter, matchesFollowUpFilter } from '@/lib/follow-ups/status';
import { getOpenFollowUps } from '@/lib/follow-ups/load';
import { FollowUpTag } from '@/components/dashboard/follow-ups/follow-up-button';
import { ApplicationsFilters } from '@/components/dashboard/applications/applications-filters';
import { ExportDialog } from '@/components/dashboard/export-dialog';
import { ListPagination } from '@/components/dashboard/list-pagination';
import { RememberListUrl } from '@/components/dashboard/list-return';

export const metadata = { title: 'Applications' };

const PAGE_SIZE = 20;

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? '';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const profile = await requireUser();
  const supabase = await createClient();
  const sp = await searchParams;
  const stageParam = (Array.isArray(sp.stage) ? sp.stage[0] : sp.stage) ?? '';
  const activeStage = (APPLICATION_STAGES as readonly string[]).includes(stageParam)
    ? (stageParam as ApplicationStage)
    : null;

  // Independent reads — the applications list, the lead picker's and
  // university picker's options, the org's email templates (for the
  // row-level Email popup), and the org's portal_domain (for building the
  // student upload link) don't depend on each other, so they're fired
  // together.
  const [
    { data: applications },
    { data: leads },
    { data: templates },
    { data: universities },
    { data: org },
    { data: profiles },
    signatures,
    followUps,
    { timezone },
  ] = await Promise.all([
      supabase
        .from('applications')
        .select('id, application_number, status, full_name, email, phone, passport_number, target_country, program, intake_season, intake_year, created_at, created_by, lead_id, document_upload_token, document_upload_expires_at, leads(lead_number, full_name), universities(name, country)')
        .order('created_at', { ascending: false }),
      supabase.from('leads').select('id, full_name').order('full_name'),
      supabase
        .from('email_templates')
        .select('key, name, subject, body')
        .eq('organization_id', profile.organization_id)
        .order('is_auto', { ascending: false }),
      supabase
        .from('universities')
        .select('id, name, country, created_at')
        .eq('organization_id', profile.organization_id)
        .order('name'),
      supabase
        .from('organizations')
        .select('portal_domain')
        .eq('id', profile.organization_id)
        .single(),
      supabase.from('profiles').select('id, full_name'),
      getSignaturesForSender(profile.organization_id!, profile.id),
      getOpenFollowUps('application'),
      getReportingSettings(profile.organization_id!),
    ]);
  const todayKey = zonedDateKey(new Date(), timezone);
  const followupParam = (Array.isArray(sp.followup) ? sp.followup[0] : sp.followup) ?? '';

  // Same "portal domain if configured, else the base app domain" fallback
  // the /form page already uses for the application-form link.
  const uploadBaseUrl = org?.portal_domain ? `https://${org.portal_domain}` : APP_URL;
  const nameById = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

  // The filter bar (and report click-throughs, which use the same keys)
  // narrow the list first; the stage tabs then work within that.
  const filters = parseApplicationListFilters(sp);
  const withFollowUp = isFollowUpFilter(followupParam)
    ? (applications ?? []).filter((a) => {
        const f = followUps.get(a.id);
        return !!f && matchesFollowUpFilter(f.due_date, followupParam, todayKey);
      })
    : (applications ?? []);
  const reportFiltered = hasApplicationListFilters(filters)
    ? withFollowUp.filter((a) => {
        const uni = Array.isArray(a.universities) ? a.universities[0] : a.universities;
        const leadRow = Array.isArray(a.leads) ? a.leads[0] : a.leads;
        return matchesApplicationListFilters(
          {
            status: a.status,
            intake_season: a.intake_season,
            intake_year: a.intake_year,
            university_name: uni?.name ?? null,
            country: uni?.country ?? null,
            created_by: a.created_by,
            created_date: zonedDateKey(new Date(a.created_at), timezone),
            search_text: applicationSearchText([
              a.full_name,
              leadRow?.full_name,
              a.email,
              a.phone,
              a.passport_number,
              a.application_number,
              leadRow?.lead_number,
            ]),
          },
          filters,
        );
      })
    : withFollowUp;

  // Filter-bar options: the org's universities and their countries.
  const universityNames = [...new Set((universities ?? []).map((u) => u.name))];
  const countryNames = [...new Set((universities ?? []).map((u) => u.country))].sort();
  const intakeYearsUsed = (applications ?? []).map((a) => a.intake_year).filter((y): y is number => !!y);

  // Counts per stage for the tab badges, computed from the same list —
  // there's no need for a second query at this scale.
  const stageCounts = { application: 0, fee_deposit: 0, visa: 0, enrollment: 0 } as Record<
    ApplicationStage,
    number
  >;
  for (const a of reportFiltered) {
    stageCounts[APPLICATION_STATUS_STAGE[a.status as ApplicationStatus]]++;
  }
  const stageFiltered = activeStage
    ? reportFiltered.filter((a) => APPLICATION_STATUS_STAGE[a.status as ApplicationStatus] === activeStage)
    : reportFiltered;

  // Paged in memory: the list is already fetched whole for the filters and
  // stage counts above. The page lives in the URL so Back returns to it.
  const totalPages = Math.max(1, Math.ceil(stageFiltered.length / PAGE_SIZE));
  const pageParam = parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) ?? '1', 10) || 1;
  const page = Math.min(totalPages, Math.max(1, pageParam));
  const visibleApplications = stageFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const buildPageHref = (p: number) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(sp)) {
      const v = Array.isArray(value) ? value[0] : value;
      if (key !== 'page' && v) next.set(key, v);
    }
    if (p > 1) next.set('page', String(p));
    const qs = next.toString();
    return qs ? `/applications?${qs}` : '/applications';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileText}
        title="Applications"
        subtitle="Every application across your leads — each one belongs to exactly one lead."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <CreateApplicationDialog leads={leads ?? []} universities={universities ?? []} />
            <ExportDialog
              endpoint="/api/applications/export"
              noun="applications"
              dateVerb="created"
              filterKeys={['q', 'statuses', 'university', 'country', 'season', 'year', 'staff', 'followup']}
              todayKey={todayKey}
            />
          </div>
        }
      />

      <div className="rounded-xl border border-tenant-ink/10 bg-white p-4 shadow-sm">
        <ApplicationsFilters
          universities={universityNames}
          countries={countryNames}
          staff={(profiles ?? [])
            .map((p) => ({ id: p.id, name: p.full_name ?? 'Staff' }))
            .sort((a, b) => a.name.localeCompare(b.name))}
          years={intakeYearsUsed}
        />
      </div>

      {filters.label && hasApplicationListFilters(filters) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-tenant-accent/30 bg-tenant-accent/5 px-4 py-2.5 text-sm">
          <span className="text-tenant-ink">
            Showing <strong>{reportFiltered.length}</strong> from the report: {filters.label}
          </span>
          <Link href="/applications" className="inline-flex items-center gap-1 text-tenant-accent hover:underline">
            <X className="h-3.5 w-3.5" /> Show all applications
          </Link>
        </div>
      )}

      <ApplicationStageTabs counts={stageCounts} total={reportFiltered.length} />

      <Card className="rounded-xl border-tenant-ink/10 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead #</TableHead>
                <TableHead>Application #</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>University</TableHead>
                <TableHead>Target country / program</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created by</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleApplications.map((a) => {
                const leadRow = Array.isArray(a.leads) ? a.leads[0] : a.leads;
                const university = Array.isArray(a.universities) ? a.universities[0] : a.universities;
                const followUp = followUps.get(a.id) ?? null;
                return (
                  <TableRow
                    key={a.id}
                    className={cn(followUp?.due_date === todayKey && 'bg-amber-50/70 hover:bg-amber-50')}
                  >
                    <TableCell className="whitespace-nowrap">
                      <Link href={`/leads/${a.lead_id}`} className="hover:text-tenant-accent hover:underline">
                        #{leadRow?.lead_number ?? '—'}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Link href={`/applications/${a.id}`} className="font-medium hover:text-tenant-accent hover:underline">
                        #{a.application_number}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div>{a.full_name || leadRow?.full_name || '(no name)'}</div>
                      <FollowUpTag followUp={followUp} todayKey={todayKey} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {university ? `${university.name} (${university.country})` : '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {[a.target_country, a.program].filter(Boolean).join(' — ') || '—'}
                    </TableCell>
                    <TableCell>
                      <ApplicationStatusChanger
                        applicationId={a.id}
                        current={a.status}
                        className="h-8 w-auto min-w-[11rem] py-1 text-xs"
                      />
                    </TableCell>
                    <TableCell className="text-blue-500 font-semibold">
                      {a.created_by ? (nameById.get(a.created_by) ?? '—') : '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {new Date(a.created_at).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <ApplicationRowActions
                        applicationId={a.id}
                        fullName={a.full_name || leadRow?.full_name || '(no name)'}
                        email={a.email}
                        phone={a.phone}
                        templates={templates ?? []}
                        signatures={signatures}
                        uploadUrl={`${uploadBaseUrl}/upload/${a.document_upload_token}`}
                        uploadExpired={new Date(a.document_upload_expires_at) < new Date()}
                        followUp={followUp}
                        todayKey={todayKey}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
              {visibleApplications.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">
                    {hasApplicationListFilters(filters) || isFollowUpFilter(followupParam)
                      ? 'No applications match your filters.'
                      : activeStage
                        ? 'No applications at this stage.'
                        : 'No applications yet — create one from a lead, or the button above.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ListPagination page={page} totalPages={totalPages} hrefFor={buildPageHref} />
      <RememberListUrl list="applications" />
    </div>
  );
}
