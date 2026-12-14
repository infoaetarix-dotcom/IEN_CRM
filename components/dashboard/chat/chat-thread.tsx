'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Download,
  FileText,
  Info,
  Paperclip,
  Pencil,
  SendHorizontal,
  Smile,
  SmilePlus,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { prepareChatUpload, sendChatMessage, toggleChatReaction } from '@/app/(admin)/messages/actions';
import type { ChatMessage, ChatReaction } from '@/lib/chat/types';
import { CHAT_FILE_MAX_BYTES, CHAT_FILES_BUCKET, formatFileSize, isImageType } from '@/lib/chat/files';
import { isOnline, lastSeenLabel, receiptsFor, tickStatus, type MemberReceipt, type TickStatus } from '@/lib/chat/status';
import { Avatar } from './avatar';
import { GroupDialog } from './chat-dialogs';
import { EmojiPicker, ReactionPicker } from './emoji-picker';
import type { InboxItem, StaffMember } from './chat-app';

type Local = ChatMessage & { pending?: boolean; failed?: boolean };

const MESSAGE_COLUMNS =
  'id, conversation_id, sender_id, body, created_at, attachment_path, attachment_name, attachment_size, attachment_type';

const timeOf = (iso: string, tz: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz });

function dayLabel(iso: string, tz: string): string {
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: tz });
  const d = new Date(iso);
  const now = new Date();
  if (day(d) === day(now)) return 'Today';
  if (day(d) === day(new Date(now.getTime() - 86_400_000))) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });
}

/** ✓ sent · ✓✓ delivered (grey) · ✓✓ seen (blue) · clock while sending. */
function Ticks({ status, pending, failed }: { status: TickStatus; pending?: boolean; failed?: boolean }) {
  if (failed) return <AlertCircle aria-label="Not sent" className="h-3.5 w-3.5 text-red-500" />;
  if (pending) return <Clock aria-label="Sending" className="h-3 w-3 text-slate-400" />;
  if (status === 'sent') return <Check aria-label="Sent" className="h-4 w-4 text-slate-400" />;
  return (
    <CheckCheck
      aria-label={status === 'read' ? 'Seen' : 'Delivered'}
      className={cn('h-4 w-4', status === 'read' ? 'text-sky-500' : 'text-slate-400')}
    />
  );
}

/** An attachment inside a bubble: an inline preview for images, a file card otherwise. */
function Attachment({ m }: { m: Local }) {
  const href = `/api/chat/files/${m.id}`;
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  if (m.pending || m.failed) {
    return (
      <span className="mb-1 flex items-center gap-2 rounded-lg bg-tenant-ink/5 px-2 py-2 text-xs">
        <FileText className="h-5 w-5 flex-none text-tenant-accent" />
        <span className="min-w-0 flex-1 truncate">{m.attachment_name}</span>
        <span className="flex-none text-muted-foreground">{m.failed ? 'Not uploaded' : 'Uploading…'}</span>
      </span>
    );
  }
  if (isImageType(m.attachment_type)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={stop} className="mb-1 block">
        {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL behind a redirect */}
        <img src={href} alt={m.attachment_name ?? 'Image'} loading="lazy" className="max-h-64 w-auto max-w-full rounded-lg object-contain" />
      </a>
    );
  }
  return (
    <a
      href={`${href}?download=1`}
      onClick={stop}
      className="mb-1 flex items-center gap-2 rounded-lg bg-tenant-ink/5 px-2 py-2 text-xs hover:bg-tenant-ink/10"
    >
      <FileText className="h-6 w-6 flex-none text-tenant-accent" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{m.attachment_name}</span>
        <span className="block text-muted-foreground">{formatFileSize(m.attachment_size)}</span>
      </span>
      <Download className="h-4 w-4 flex-none text-muted-foreground" />
    </a>
  );
}

/**
 * One open conversation: messages (live via Supabase Realtime), WhatsApp
 * ticks on the viewer's own messages (live as other members' delivered /
 * read times change), emoji reactions, file attachments, and the composer.
 * Enter sends; Shift+Enter is a new line.
 */
export function ChatThread({
  conversation,
  title,
  me,
  isAdmin,
  staff,
  staffById,
  presence,
  timezone,
  onBack,
  onSent,
  onGroupSaved,
}: {
  conversation: InboxItem;
  title: string;
  me: string;
  isAdmin: boolean;
  staff: StaffMember[];
  staffById: Map<string, StaffMember>;
  presence: Record<string, string>;
  timezone: string;
  onBack: () => void;
  onSent: (m: ChatMessage) => void;
  onGroupSaved: (conversationId: string) => void;
}) {
  const id = conversation.conversation_id;
  const [messages, setMessages] = useState<Local[]>([]);
  const [members, setMembers] = useState<MemberReceipt[]>([]);
  const [reactions, setReactions] = useState<ChatReaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [openReceipts, setOpenReceipts] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Files of messages still sending or failed, so "tap to retry" can resend them.
  const pendingFiles = useRef(new Map<string, File>());
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  const supabase = () => (supabaseRef.current ??= createClient());

  const loadMembers = useCallback(async () => {
    const { data } = await supabase()
      .from('chat_members')
      .select('profile_id, last_delivered_at, last_read_at')
      .eq('conversation_id', id);
    if (data) setMembers(data as MemberReceipt[]);
  }, [id]);

  useEffect(() => {
    const client = supabase();
    let channel: ReturnType<typeof client.channel> | null = null;
    let cancelled = false;
    setFile(null);

    (async () => {
      const [{ data: rows }, { data: reactionRows }] = await Promise.all([
        client
          .from('chat_messages')
          .select(MESSAGE_COLUMNS)
          .eq('conversation_id', id)
          .order('created_at', { ascending: false })
          .limit(200),
        client.from('chat_reactions').select('message_id, profile_id, emoji').eq('conversation_id', id),
        loadMembers(),
      ]);
      if (cancelled) return;
      setMessages(((rows ?? []) as Local[]).reverse());
      setReactions((reactionRows ?? []) as ChatReaction[]);
      setLoading(false);
      await client.auth.getSession();
      if (cancelled) return;
      const upsertReaction = (r: ChatReaction) =>
        setReactions((prev) => [
          ...prev.filter((x) => !(x.message_id === r.message_id && x.profile_id === r.profile_id)),
          { message_id: r.message_id, profile_id: r.profile_id, emoji: r.emoji },
        ]);
      channel = client
        .channel(`chat-thread:${id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `conversation_id=eq.${id}` },
          (payload) => {
            const m = payload.new as ChatMessage;
            setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
          },
        )
        // Others' delivered / read times → live ticks; joins/leaves → group edits.
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'chat_members', filter: `conversation_id=eq.${id}` },
          (payload) => {
            if (payload.eventType === 'UPDATE') {
              const m = payload.new as MemberReceipt;
              setMembers((prev) => prev.map((x) => (x.profile_id === m.profile_id ? { ...x, ...m } : x)));
            } else {
              void loadMembers();
            }
          },
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'chat_reactions', filter: `conversation_id=eq.${id}` },
          (payload) => upsertReaction(payload.new as ChatReaction),
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'chat_reactions', filter: `conversation_id=eq.${id}` },
          (payload) => upsertReaction(payload.new as ChatReaction),
        )
        // Delete events can't be filtered and carry only the primary key
        // (message_id, profile_id) — enough to drop the reaction locally;
        // one for a message not in this thread matches nothing.
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'chat_reactions' }, (payload) => {
          const old = payload.old as Partial<ChatReaction>;
          setReactions((prev) => prev.filter((x) => !(x.message_id === old.message_id && x.profile_id === old.profile_id)));
        })
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (channel) client.removeChannel(channel);
    };
  }, [id, loadMembers]);

  // Stay pinned to the newest message.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (f.size === 0) return setError('That file is empty.');
    if (f.size > CHAT_FILE_MAX_BYTES) return setError('Files can be up to 10 MB.');
    setError(null);
    setFile(f);
  }

  function insertEmoji(emoji: string) {
    const el = inputRef.current;
    const start = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    setDraft(draft.slice(0, start) + emoji + draft.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  }

  async function send(text: string, attach: File | null, retryOf?: string) {
    const body = text.trim();
    if (!body && !attach) return;
    setError(null);
    const tempId = retryOf ?? `tmp-${Date.now()}`;
    const temp: Local = {
      id: tempId,
      conversation_id: id,
      sender_id: me,
      body,
      created_at: new Date().toISOString(),
      attachment_path: null,
      attachment_name: attach?.name ?? null,
      attachment_size: attach?.size ?? null,
      attachment_type: attach?.type || null,
      pending: true,
    };
    setMessages((prev) => (retryOf ? prev.map((m) => (m.id === retryOf ? temp : m)) : [...prev, temp]));
    if (!retryOf) {
      setDraft('');
      setFile(null);
    }
    if (attach) pendingFiles.current.set(tempId, attach);

    const fail = (msg: string) => {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)));
      setError(msg);
    };

    let attachment = null;
    if (attach) {
      // Straight to storage through a one-time signed URL (see prepareChatUpload).
      const prep = await prepareChatUpload(id, attach.name, attach.size);
      if (!prep.ok) return fail(prep.error);
      const { error: upErr } = await supabase()
        .storage.from(CHAT_FILES_BUCKET)
        .uploadToSignedUrl(prep.path, prep.token, attach, { contentType: attach.type || undefined });
      if (upErr) return fail('Could not upload the file.');
      attachment = { path: prep.path, name: attach.name, size: attach.size, type: attach.type };
    }

    const res = await sendChatMessage(id, body, attachment);
    if (!res.ok) return fail(res.error);
    pendingFiles.current.delete(tempId);
    // The realtime echo may already have added the real row.
    setMessages((prev) =>
      prev.some((m) => m.id === res.message.id)
        ? prev.filter((m) => m.id !== tempId)
        : prev.map((m) => (m.id === tempId ? res.message : m)),
    );
    onSent(res.message);
  }

  async function react(messageId: string, emoji: string) {
    const before = reactions;
    const mine = reactions.find((r) => r.message_id === messageId && r.profile_id === me);
    // Optimistic, then reconciled by realtime (or reverted on failure).
    setReactions((prev) => {
      const rest = prev.filter((r) => !(r.message_id === messageId && r.profile_id === me));
      return mine?.emoji === emoji ? rest : [...rest, { message_id: messageId, profile_id: me, emoji }];
    });
    const res = await toggleChatReaction(messageId, emoji);
    if (!res.ok) {
      setReactions(before);
      setError(res.error);
    }
  }

  const reactionsByMessage = useMemo(() => {
    const out = new Map<string, ChatReaction[]>();
    for (const r of reactions) out.set(r.message_id, [...(out.get(r.message_id) ?? []), r]);
    return out;
  }, [reactions]);

  const memberIds = members.map((m) => m.profile_id);
  const others = memberIds.filter((p) => p !== me);
  const otherId = conversation.kind === 'direct' ? conversation.other_profile_id : null;
  const onlineOthers = others.filter((p) => isOnline(presence[p])).length;
  const subtitle =
    conversation.kind === 'direct'
      ? lastSeenLabel(presence[otherId ?? ''], new Date(), timezone)
      : `${memberIds.length} members${onlineOthers ? ` · ${onlineOthers} online` : ''}`;
  const name = (p: string | null) => (p ? (staffById.get(p)?.full_name ?? 'Former staff') : 'Someone');
  const otherActive = otherId ? staffById.get(otherId)?.is_active !== false : true;

  const grouped = useMemo(() => {
    const out: { day: string; items: Local[] }[] = [];
    for (const m of messages) {
      const day = dayLabel(m.created_at, timezone);
      const last = out[out.length - 1];
      if (last && last.day === day) last.items.push(m);
      else out.push({ day, items: [m] });
    }
    return out;
  }, [messages, timezone]);

  return (
    <div className="flex h-full w-full">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex items-center gap-3 border-b border-tenant-ink/10 px-3 py-2.5">
          <button type="button" onClick={onBack} aria-label="Back to chats" className="rounded-md p-1.5 text-tenant-ink hover:bg-tenant-gray md:hidden">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <Avatar name={title} group={conversation.kind === 'group'} online={!!otherId && isOnline(presence[otherId])} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-tenant-ink">{title}</p>
            <p className={cn('truncate text-xs', subtitle === 'Online' ? 'text-emerald-600' : 'text-muted-foreground')}>{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowInfo((v) => !v)}
            aria-label="Chat details"
            className={cn('rounded-md p-1.5 text-tenant-ink hover:bg-tenant-gray', showInfo && 'bg-tenant-gray')}
          >
            <Info className="h-5 w-5" />
          </button>
        </header>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-tenant-gray/60 px-3 py-4 sm:px-6" aria-label="Messages" role="log">
          {loading && <p className="text-center text-sm text-muted-foreground">Loading…</p>}
          {!loading && messages.length === 0 && (
            <p className="text-center text-sm text-muted-foreground">No messages yet — say hello.</p>
          )}
          {grouped.map((g) => (
            <div key={g.day} className="space-y-1.5">
              <div className="flex justify-center">
                <span className="rounded-full bg-white px-3 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm">{g.day}</span>
              </div>
              {g.items.map((m, i) => {
                const mine = m.sender_id === me;
                const showName = conversation.kind === 'group' && !mine && g.items[i - 1]?.sender_id !== m.sender_id;
                const status = mine ? tickStatus(m.created_at, me, members) : 'read';
                const canOpenReceipts = mine && conversation.kind === 'group' && !m.pending && !m.failed;
                const sent = !m.pending && !m.failed;
                const msgReactions = reactionsByMessage.get(m.id) ?? [];
                const myReaction = msgReactions.find((r) => r.profile_id === me)?.emoji ?? null;
                const counts = new Map<string, string[]>();
                for (const r of msgReactions) counts.set(r.emoji, [...(counts.get(r.emoji) ?? []), r.profile_id]);
                return (
                  <div key={m.id} className={cn('group flex items-center gap-1', mine ? 'justify-end' : 'justify-start')}>
                    {mine && sent && (
                      <ReactionPicker current={myReaction} onPick={(e) => void react(m.id, e)} align="end">
                        <button
                          type="button"
                          aria-label="React"
                          className="rounded-full p-1 text-muted-foreground opacity-0 hover:bg-white focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-60"
                        >
                          <SmilePlus className="h-4 w-4" />
                        </button>
                      </ReactionPicker>
                    )}
                    <div className="max-w-[78%] sm:max-w-[65%]">
                      <div
                        data-testid="chat-bubble"
                        role={canOpenReceipts ? 'button' : undefined}
                        tabIndex={canOpenReceipts ? 0 : undefined}
                        onClick={canOpenReceipts ? () => setOpenReceipts((v) => (v === m.id ? null : m.id)) : undefined}
                        onKeyDown={
                          canOpenReceipts
                            ? (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setOpenReceipts((v) => (v === m.id ? null : m.id));
                                }
                              }
                            : undefined
                        }
                        className={cn(
                          'block w-full rounded-2xl px-3 py-2 text-left text-sm shadow-sm',
                          canOpenReceipts && 'cursor-pointer',
                          mine ? 'rounded-br-md bg-tenant-accent/15 text-tenant-ink' : 'rounded-bl-md bg-white text-tenant-ink',
                        )}
                      >
                        {showName && <span className="mb-0.5 block text-xs font-semibold text-tenant-accent">{name(m.sender_id)}</span>}
                        {m.attachment_name && <Attachment m={m} />}
                        {m.body && <span className="whitespace-pre-wrap break-words">{m.body}</span>}
                        <span className="ml-2 inline-flex translate-y-0.5 items-center gap-1 float-right pl-2 text-[10px] text-muted-foreground">
                          {timeOf(m.created_at, timezone)}
                          {mine && <Ticks status={status} pending={m.pending} failed={m.failed} />}
                        </span>
                      </div>
                      {counts.size > 0 && (
                        <div className={cn('-mt-1 flex flex-wrap gap-1', mine ? 'justify-end pr-2' : 'pl-2')}>
                          {[...counts.entries()].map(([emoji, who]) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => void react(m.id, emoji)}
                              title={who.map((p) => (p === me ? 'You' : name(p))).join(', ')}
                              aria-label={`${emoji} ${who.length} — ${who.includes(me) ? 'tap to remove yours' : 'tap to react'}`}
                              className={cn(
                                'inline-flex items-center gap-0.5 rounded-full border bg-white px-1.5 py-0.5 text-xs shadow-sm',
                                who.includes(me) ? 'border-tenant-accent/50' : 'border-tenant-ink/10',
                              )}
                            >
                              <span>{emoji}</span>
                              {who.length > 1 && <span className="text-muted-foreground">{who.length}</span>}
                            </button>
                          ))}
                        </div>
                      )}
                      {m.failed && (
                        <button
                          type="button"
                          onClick={() => send(m.body, pendingFiles.current.get(m.id) ?? null, m.id)}
                          className="mt-0.5 block w-full text-right text-xs text-red-600 hover:underline"
                        >
                          Not sent — tap to retry
                        </button>
                      )}
                      {openReceipts === m.id && (
                        <ul className="mt-1 space-y-0.5 rounded-lg bg-white p-2 text-xs shadow-sm" aria-label="Message info">
                          {receiptsFor(m.created_at, me, members).map((r) => (
                            <li key={r.profile_id} className="flex items-center justify-between gap-3">
                              <span className="truncate">{name(r.profile_id)}</span>
                              <span className="flex flex-none items-center gap-1 text-muted-foreground">
                                {r.state === 'read' ? 'Seen' : r.state === 'delivered' ? 'Delivered' : 'Not delivered'}
                                {r.at && ` ${timeOf(r.at, timezone)}`}
                                <Ticks status={r.state} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    {!mine && sent && (
                      <ReactionPicker current={myReaction} onPick={(e) => void react(m.id, e)} align="start">
                        <button
                          type="button"
                          aria-label="React"
                          className="rounded-full p-1 text-muted-foreground opacity-0 hover:bg-white focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-60"
                        >
                          <SmilePlus className="h-4 w-4" />
                        </button>
                      </ReactionPicker>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Composer */}
        <form
          className="border-t border-tenant-ink/10 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft, file);
          }}
        >
          {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
          {otherActive ? (
            <>
              {file && (
                <div className="mb-2 flex items-center gap-2 rounded-lg border border-tenant-ink/10 bg-tenant-gray/60 px-3 py-2 text-xs">
                  <Paperclip className="h-4 w-4 flex-none text-tenant-accent" />
                  <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
                  <span className="flex-none text-muted-foreground">{formatFileSize(file.size)}</span>
                  <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="rounded p-0.5 hover:bg-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <div className="flex items-end gap-1.5">
                <EmojiPicker onPick={insertEmoji}>
                  <button
                    type="button"
                    aria-label="Emoji"
                    className="flex h-[42px] w-9 flex-none items-center justify-center rounded-full text-muted-foreground hover:bg-tenant-gray hover:text-tenant-ink"
                  >
                    <Smile className="h-5 w-5" />
                  </button>
                </EmojiPicker>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach a file"
                  title="Attach a file (up to 10 MB)"
                  className="flex h-[42px] w-9 flex-none items-center justify-center rounded-full text-muted-foreground hover:bg-tenant-gray hover:text-tenant-ink"
                >
                  <Paperclip className="h-5 w-5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    pickFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <textarea
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void send(draft, file);
                    }
                  }}
                  onPaste={(e) => {
                    // A pasted screenshot attaches like a picked file.
                    const pasted = e.clipboardData.files?.[0];
                    if (pasted) {
                      e.preventDefault();
                      pickFile(pasted);
                    }
                  }}
                  rows={1}
                  maxLength={4000}
                  placeholder={file ? 'Add a caption (optional)' : 'Type a message'}
                  aria-label="Type a message"
                  className="max-h-36 min-h-[42px] flex-1 resize-none rounded-xl border border-input bg-white px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() && !file}
                  aria-label="Send"
                  className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full bg-tenant-accent text-white hover:bg-tenant-accent/90 disabled:opacity-40"
                >
                  <SendHorizontal className="h-5 w-5" />
                </button>
              </div>
            </>
          ) : (
            <p className="text-center text-sm text-muted-foreground">This person is no longer active, so you can’t send new messages.</p>
          )}
        </form>
      </div>

      {/* Details */}
      {showInfo && (
        <aside className="hidden w-72 flex-none flex-col border-l border-tenant-ink/10 p-4 lg:flex" aria-label="Chat details">
          <div className="flex flex-col items-center gap-2 border-b border-tenant-ink/10 pb-4 text-center">
            <Avatar name={title} group={conversation.kind === 'group'} />
            <p className="font-semibold text-tenant-ink">{title}</p>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          {conversation.kind === 'direct' && otherId ? (
            <dl className="space-y-3 pt-4 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-tenant-accent">Role</dt>
                <dd className="capitalize">{staffById.get(otherId)?.role ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-tenant-accent">Email</dt>
                <dd className="break-all">{staffById.get(otherId)?.email ?? '—'}</dd>
              </div>
            </dl>
          ) : (
            <div className="flex-1 space-y-2 overflow-y-auto pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-tenant-accent">{memberIds.length} members</p>
                {isAdmin && (
                  <GroupDialog me={me} staff={staff} group={{ id, name: title, memberIds }} onSaved={onGroupSaved}>
                    <button type="button" className="inline-flex items-center gap-1 text-xs font-medium text-tenant-accent hover:underline">
                      <Pencil className="h-3 w-3" /> Edit group
                    </button>
                  </GroupDialog>
                )}
              </div>
              <ul className="space-y-2">
                {memberIds.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-sm">
                    <Avatar name={name(p)} size="sm" online={isOnline(presence[p])} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{p === me ? 'You' : name(p)}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {p === me ? '' : lastSeenLabel(presence[p], new Date(), timezone)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
