import ExcelJS from 'exceljs';
import type { NextRequest } from 'next/server';
import { requireActivityAccess } from '@/lib/activity/guard';
import { createClient } from '@/lib/supabase/server';
import { ACTIVITY_COLUMNS, monthKeyOf, weekdayOf, type ActivityEntry } from '@/lib/activity/types';

export const dynamic = 'force-dynamic';

// Same columns as the posting-plan spreadsheet the calendar is imported from.
const COLUMNS = [
  { header: 'Date', key: 'date', width: 13 },
  { header: 'Day', key: 'day', width: 11 },
  { header: 'Theme', key: 'theme', width: 16 },
  { header: 'Country', key: 'country', width: 13 },
  { header: 'Topic', key: 'topic', width: 50 },
  { header: 'Format', key: 'format', width: 14 },
  { header: 'Status', key: 'status', width: 20 },
  { header: 'Material due', key: 'material_due', width: 13 },
  { header: 'Post link', key: 'post_link', width: 40 },
];

const asDate = (key: string | null) => (key ? new Date(`${key}T00:00:00Z`) : null);

/** ?month=YYYY-MM exports one month (what the page is showing); anything else exports all. */
export async function GET(request: NextRequest) {
  const profile = await requireActivityAccess();
  const supabase = await createClient();
  const month = request.nextUrl.searchParams.get('month') ?? 'all';

  const { data, error } = await supabase
    .from('activity_entries')
    .select(ACTIVITY_COLUMNS)
    .eq('organization_id', profile.organization_id)
    .order('activity_date', { ascending: true });
  if (error) return new Response('Could not export activity.', { status: 500 });

  const entries = ((data ?? []) as ActivityEntry[]).filter(
    (e) => !/^\d{4}-\d{2}$/.test(month) || monthKeyOf(e.activity_date) === month,
  );

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Calendar');
  sheet.columns = COLUMNS;
  sheet.getRow(1).font = { bold: true };

  for (const e of entries) {
    sheet.addRow({
      date: asDate(e.activity_date),
      day: weekdayOf(e.activity_date),
      theme: e.theme ?? '',
      country: e.country ?? '',
      topic: e.topic,
      format: e.format ?? '',
      status: e.status ?? '',
      material_due: asDate(e.material_due),
      post_link: e.post_link ?? '',
    });
  }
  sheet.getColumn('date').numFmt = 'dd mmm yyyy';
  sheet.getColumn('material_due').numFmt = 'dd mmm yyyy';

  const buffer = await workbook.xlsx.writeBuffer();
  const suffix = /^\d{4}-\d{2}$/.test(month) ? month : 'all';
  const filename = `activity-${suffix}.xlsx`;

  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
