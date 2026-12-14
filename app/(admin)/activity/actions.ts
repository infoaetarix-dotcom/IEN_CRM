'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireActivityAccess } from '@/lib/activity/guard';
import { createClient } from '@/lib/supabase/server';
import { writeAuditLog } from '@/lib/audit';

type Result = { ok: true } | { ok: false; error: string };

const schema = z.object({
  entryId: z.string().uuid(),
  status: z.string().trim().min(1).max(80),
});

/**
 * The org admin's one write on the Activity Tracker: an entry's Status
 * (0055_activity_content_calendar.sql grants UPDATE on that column only).
 * The value must be one of this org's statuses, so the dropdown stays the
 * spreadsheet's list rather than free text.
 */
export async function updateActivityStatus(entryId: string, status: string): Promise<Result> {
  const profile = await requireActivityAccess();
  const parsed = schema.safeParse({ entryId, status });
  if (!parsed.success) return { ok: false, error: 'Pick a status.' };

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from('activity_settings')
    .select('statuses')
    .eq('organization_id', profile.organization_id)
    .maybeSingle();
  if (!(settings?.statuses ?? []).includes(parsed.data.status)) {
    return { ok: false, error: 'That status is not in your list.' };
  }

  const { data, error } = await supabase
    .from('activity_entries')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.entryId)
    .eq('organization_id', profile.organization_id)
    .select('id')
    .maybeSingle();
  if (error || !data) return { ok: false, error: 'Could not update the status.' };

  await writeAuditLog({
    actorId: profile.id,
    organizationId: profile.organization_id,
    action: 'activity_status_updated',
    entity: 'activity_entry',
    entityId: parsed.data.entryId,
    metadata: { status: parsed.data.status },
  });

  revalidatePath('/activity');
  return { ok: true };
}
