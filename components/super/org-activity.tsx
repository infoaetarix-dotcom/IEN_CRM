'use client';

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createActivityEntry,
  updateActivityEntry,
  deleteActivityEntry,
  importActivityExcel,
  type SuperResult,
} from '@/app/super/actions';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  STATUS_TONE_BADGE,
  formatActivityDate,
  monthKeyOf,
  monthLabel,
  safeLink,
  statusTone,
  weekdayOf,
  type ActivityEntry,
  type ActivityOptions,
} from '@/lib/activity/types';

const initial: SuperResult = { ok: false };
const importInitial: SuperResult & { message?: string } = { ok: false };

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/** A text field with the org's known options as suggestions — new wording is still allowed. */
function SuggestField({
  name,
  label,
  options,
  defaultValue,
  placeholder,
}: {
  name: string;
  label: string;
  options: string[];
  defaultValue?: string | null;
  placeholder?: string;
}) {
  const listId = `activity-${name}-options`;
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} list={listId} defaultValue={defaultValue ?? ''} placeholder={placeholder} />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </div>
  );
}

function EntryDialog({
  orgId,
  entry,
  options,
  trigger,
}: {
  orgId: string;
  entry?: ActivityEntry;
  options: ActivityOptions;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const isEdit = !!entry;
  const action = isEdit
    ? updateActivityEntry.bind(null, entry.id, orgId)
    : createActivityEntry.bind(null, orgId);
  const [state, formAction, pending] = useActionState(action, initial);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (state.ok) {
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-marketing-ink">
            {isEdit ? 'Edit activity' : 'Log activity'}
          </DialogTitle>
          <DialogDescription>
            One planned post — the same columns as the posting-plan spreadsheet.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="activity_date">Date</Label>
              <Input
                id="activity_date"
                name="activity_date"
                type="date"
                defaultValue={entry?.activity_date ?? todayISO()}
                required
              />
            </div>
            <SuggestField name="theme" label="Theme" options={options.themes} defaultValue={entry?.theme} />
          </div>

          <div>
            <Label htmlFor="topic">Topic</Label>
            <Input id="topic" name="topic" defaultValue={entry?.topic} placeholder="What the post is about" required />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="country">Country</Label>
              <Input id="country" name="country" defaultValue={entry?.country ?? ''} placeholder="e.g. UK" />
            </div>
            <SuggestField name="format" label="Format" options={options.formats} defaultValue={entry?.format} />
            <SuggestField name="status" label="Status" options={options.statuses} defaultValue={entry?.status} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="material_due">Material due</Label>
              <Input id="material_due" name="material_due" type="date" defaultValue={entry?.material_due ?? ''} />
            </div>
            <div>
              <Label htmlFor="post_link">Post link</Label>
              <Input id="post_link" name="post_link" type="url" defaultValue={entry?.post_link ?? ''} placeholder="https://…" />
            </div>
          </div>

          {state.error && <p className="text-sm text-destructive">{state.error}</p>}

          <div className="flex gap-3">
            <Button
              type="submit"
              className="bg-marketing-blue text-white hover:bg-marketing-blue/90"
              disabled={pending}
            >
              {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Log activity'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Upload the posting-plan .xlsx; every Calendar row is added as a new entry. */
function ImportExcel({ orgId }: { orgId: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(importActivityExcel.bind(null, orgId), importInitial);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col items-start gap-1">
      <input
        ref={inputRef}
        type="file"
        name="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) formRef.current?.requestSubmit();
        }}
      />
      <Button type="button" variant="outline" disabled={pending} onClick={() => inputRef.current?.click()}>
        <FileUp className="mr-1 h-4 w-4" /> {pending ? 'Importing…' : 'Upload Excel'}
      </Button>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok && state.message && <p className="text-sm text-emerald-700">{state.message}</p>}
    </form>
  );
}

export function OrgActivity({
  orgId,
  entries,
  options,
}: {
  orgId: string;
  entries: ActivityEntry[];
  options: ActivityOptions;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [month, setMonth] = useState('all');

  const months = useMemo(() => [...new Set(entries.map((e) => monthKeyOf(e.activity_date)))].sort(), [entries]);
  const shown = month === 'all' ? entries : entries.filter((e) => monthKeyOf(e.activity_date) === month);

  function handleDelete(id: string) {
    if (!confirm('Delete this activity entry? This cannot be undone.')) return;
    setDeletingId(id);
    start(async () => {
      await deleteActivityEntry(id, orgId);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="activity-month" className="text-sm text-muted-foreground">
            Show
          </Label>
          <Select id="activity-month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-9 w-[180px]">
            <option value="all">All months ({entries.length})</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <ImportExcel orgId={orgId} />
          <EntryDialog
            orgId={orgId}
            options={options}
            trigger={
              <Button className="bg-marketing-blue text-white hover:bg-marketing-blue/90">
                <Plus className="mr-1 h-4 w-4" /> Log activity
              </Button>
            }
          />
        </div>
      </div>
      <div className="overflow-x-auto">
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
              <TableHead />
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
                  {e.status ? <Badge variant={STATUS_TONE_BADGE[statusTone(e.status)]}>{e.status}</Badge> : '—'}
                </TableCell>
                <TableCell className="whitespace-nowrap">{formatActivityDate(e.material_due)}</TableCell>
                <TableCell>
                  {safeLink(e.post_link) ? (
                    <a href={safeLink(e.post_link)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-marketing-blue hover:underline">
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <EntryDialog
                      orgId={orgId}
                      entry={e}
                      options={options}
                      trigger={
                        <button
                          type="button"
                          title="Edit"
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-marketing-gray hover:text-marketing-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      }
                    />
                    <button
                      type="button"
                      title="Delete"
                      disabled={pending && deletingId === e.id}
                      onClick={() => handleDelete(e.id)}
                      className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-muted-foreground">
                  {entries.length === 0 ? 'No activity yet — upload the posting-plan Excel file or log a post.' : 'Nothing in this month.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
