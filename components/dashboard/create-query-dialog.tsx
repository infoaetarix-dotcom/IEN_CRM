'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { QuickQueryForm } from '@/components/dashboard/quick-query-form';
import { PasteLeadEntry } from '@/components/dashboard/chatbot/paste-lead-entry';
import type { ExtractedLead } from '@/lib/validation/chatbot';

/** "Create query" trigger + popup on /leads — a query taken over the phone or in person. */
export function CreateQueryDialog({
  consentName,
  aiEnabled = false,
}: {
  consentName: string;
  /** Org has the AI Assistant module on — shows the "paste raw text" shortcut. */
  aiEnabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState<ExtractedLead | undefined>(undefined);
  // Bumped on every successful extraction to force QuickQueryForm to remount
  // — its fields read `initial` only as a React defaultValue (uncontrolled),
  // so a fresh key is what actually applies newly parsed data.
  const [formKey, setFormKey] = useState(0);

  function handleClose() {
    setOpen(false);
    setInitial(undefined);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : handleClose())}>
      <DialogTrigger asChild>
        <button className="inline-flex h-9 items-center gap-2 rounded-md bg-tenant-accent px-3 text-sm text-white hover:bg-tenant-accent/90">
          <Plus className="h-4 w-4" /> Create query
        </button>
      </DialogTrigger>
      {/* The frame itself doesn't scroll — only the body below the header does —
          so the title and the primitive's absolutely-positioned close (X) stay
          pinned while a long form scrolls. */}
      <DialogContent className="flex max-w-3xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-slate-900/10 px-6 pb-4 pt-6">
          <DialogTitle className="font-tenant-display text-tenant-ink">Create query</DialogTitle>
          <DialogDescription>
            For a query taken over the phone or in person — nothing is required, save whatever you have.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-4">
          {aiEnabled && (
            <PasteLeadEntry
              onExtracted={(data) => {
                setInitial(data);
                setFormKey((k) => k + 1);
              }}
            />
          )}
          <QuickQueryForm key={formKey} consentName={consentName} onClose={handleClose} initial={initial} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
