'use server';

import { after } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { requireTeamChat } from '@/lib/chat/guard';
import { notifyChatRecipients } from '@/lib/chat/notify';
import { isAllowedEmoji } from '@/lib/chat/emoji';
import { CHAT_FILE_MAX_BYTES, CHAT_FILES_BUCKET, chatFilePrefix, safeChatFileName } from '@/lib/chat/files';
import type { ChatAttachment, ChatMessage } from '@/lib/chat/types';

/**
 * Team chat actions (0051_team_chat.sql, 0054 for files + reactions). Each
 * starts with the module guard; the database re-checks membership, org,
 * module and (for groups) admin role on every call, so these are thin.
 */

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const MESSAGE_COLUMNS =
  'id, conversation_id, sender_id, body, created_at, attachment_path, attachment_name, attachment_size, attachment_type';

const uuid = z.string().uuid();

/** Turn a database exception from a chat function into a message for the UI. */
function dbError(err: { message?: string } | null, fallback: string): string {
  const msg = err?.message ?? '';
  return /not available|choose|only admins|enter a group name|not found/i.test(msg) ? msg : fallback;
}

/**
 * Step 1 of sending a file: after checking the caller is in the chat, mint
 * a one-time signed upload URL so the browser sends the file straight to
 * storage. Through a server action it would hit Vercel's ~4.5 MB request
 * body cap, well under the 10 MB we allow.
 */
export async function prepareChatUpload(
  conversationId: string,
  fileName: string,
  size: number,
): Promise<Result<{ path: string; token: string }>> {
  const profile = await requireTeamChat();
  if (!uuid.safeParse(conversationId).success) return { ok: false, error: 'Conversation not found.' };
  if (!Number.isFinite(size) || size <= 0) return { ok: false, error: 'That file is empty.' };
  if (size > CHAT_FILE_MAX_BYTES) return { ok: false, error: 'Files can be up to 10 MB.' };

  // RLS only returns this row to a member of the conversation.
  const { data: member } = await (await createClient())
    .from('chat_members')
    .select('conversation_id')
    .eq('conversation_id', conversationId)
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!member) return { ok: false, error: 'Conversation not found.' };

  const path = `${chatFilePrefix(profile.organization_id!, conversationId)}${crypto.randomUUID()}-${safeChatFileName(fileName)}`;
  const { data, error } = await createServiceClient().storage.from(CHAT_FILES_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: 'Could not start the upload.' };
  return { ok: true, path: data.path, token: data.token };
}

export async function sendChatMessage(
  conversationId: string,
  text: string,
  attachment?: ChatAttachment | null,
): Promise<Result<{ message: ChatMessage }>> {
  const profile = await requireTeamChat();
  const body = text.trim();
  if (!uuid.safeParse(conversationId).success) return { ok: false, error: 'Conversation not found.' };
  if (!body && !attachment) return { ok: false, error: 'Type a message first.' };
  if (body.length > 4000) return { ok: false, error: 'Keep messages under 4,000 characters.' };

  const service = createServiceClient();
  let file: ChatAttachment | null = null;
  if (attachment) {
    const name = String(attachment.name ?? '').trim().slice(0, 255);
    const size = Number(attachment.size);
    // Only a file uploaded for this chat (prepareChatUpload's prefix)…
    if (
      typeof attachment.path !== 'string' ||
      !attachment.path.startsWith(chatFilePrefix(profile.organization_id!, conversationId)) ||
      !name ||
      !(size > 0 && size <= CHAT_FILE_MAX_BYTES)
    ) {
      return { ok: false, error: 'Could not attach that file.' };
    }
    // …and one that really arrived in storage.
    const { error: missing } = await service.storage.from(CHAT_FILES_BUCKET).createSignedUrl(attachment.path, 10);
    if (missing) return { ok: false, error: 'The file did not finish uploading — try again.' };
    file = { path: attachment.path, name, size, type: String(attachment.type ?? '').slice(0, 255) };
  }

  const supabase = await createClient();
  // RLS checks the sender is a member and the module is on.
  const { data: message, error } = await supabase
    .from('chat_messages')
    .insert({
      organization_id: profile.organization_id,
      conversation_id: conversationId,
      sender_id: profile.id,
      body,
      attachment_path: file?.path ?? null,
      attachment_name: file?.name ?? null,
      attachment_size: file?.size ?? null,
      attachment_type: file ? file.type || null : null,
    })
    .select(MESSAGE_COLUMNS)
    .single();
  if (error || !message) {
    if (file) await service.storage.from(CHAT_FILES_BUCKET).remove([file.path]);
    return { ok: false, error: 'Could not send the message.' };
  }

  const { data: conv } = await supabase
    .from('chat_conversations')
    .select('kind, name')
    .eq('id', conversationId)
    .single();

  // Bell + email for the others, after the reply so sending feels instant.
  after(() =>
    notifyChatRecipients({
      organizationId: profile.organization_id!,
      conversationId,
      senderId: profile.id,
      senderName: profile.full_name || 'A colleague',
      groupName: conv?.kind === 'group' ? conv.name : null,
    }),
  );

  return { ok: true, message: message as ChatMessage };
}

/**
 * React to a message: a new emoji sets (or replaces) the caller's reaction,
 * the same emoji again removes it — one reaction per person, WhatsApp-style.
 * RLS limits all of it to members and to the caller's own reaction.
 */
export async function toggleChatReaction(messageId: string, emoji: string): Promise<Result<{ emoji: string | null }>> {
  const profile = await requireTeamChat();
  if (!uuid.safeParse(messageId).success) return { ok: false, error: 'Message not found.' };
  if (!isAllowedEmoji(emoji)) return { ok: false, error: 'Pick an emoji from the list.' };

  const supabase = await createClient();
  const { data: message } = await supabase
    .from('chat_messages')
    .select('id, conversation_id, organization_id')
    .eq('id', messageId)
    .maybeSingle();
  if (!message) return { ok: false, error: 'Message not found.' };

  const { data: current } = await supabase
    .from('chat_reactions')
    .select('emoji')
    .eq('message_id', messageId)
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (current?.emoji === emoji) {
    const { error } = await supabase
      .from('chat_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('profile_id', profile.id);
    if (error) return { ok: false, error: 'Could not remove the reaction.' };
    return { ok: true, emoji: null };
  }

  const { error } = await supabase.from('chat_reactions').upsert(
    {
      message_id: messageId,
      profile_id: profile.id,
      conversation_id: message.conversation_id,
      organization_id: message.organization_id,
      emoji,
      created_at: new Date().toISOString(),
    },
    { onConflict: 'message_id,profile_id' },
  );
  if (error) return { ok: false, error: 'Could not add the reaction.' };
  return { ok: true, emoji };
}

export async function openDirectChat(otherProfileId: string): Promise<Result<{ conversationId: string }>> {
  await requireTeamChat();
  if (!uuid.safeParse(otherProfileId).success) return { ok: false, error: 'Choose a colleague to message.' };
  const { data, error } = await (await createClient()).rpc('chat_open_direct', { other: otherProfileId });
  if (error || !data) return { ok: false, error: dbError(error, 'Could not open the chat.') };
  return { ok: true, conversationId: data as string };
}

const groupSchema = z.object({
  name: z.string().trim().min(1, 'Enter a group name').max(80, 'Keep the name under 80 characters'),
  memberIds: z.array(uuid).max(200),
});

/** Admins only — enforced here and again in chat_create_group. */
export async function createGroupChat(name: string, memberIds: string[]): Promise<Result<{ conversationId: string }>> {
  const profile = await requireTeamChat();
  if (profile.role !== 'admin') return { ok: false, error: 'Only admins can create group chats.' };
  const parsed = groupSchema.safeParse({ name, memberIds });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!parsed.data.memberIds.length) return { ok: false, error: 'Add at least one member.' };

  const { data, error } = await (await createClient()).rpc('chat_create_group', {
    group_name: parsed.data.name,
    member_ids: parsed.data.memberIds,
  });
  if (error || !data) return { ok: false, error: dbError(error, 'Could not create the group.') };
  return { ok: true, conversationId: data as string };
}

/** Admins only — rename a group and set its members. */
export async function updateGroupChat(conversationId: string, name: string, memberIds: string[]): Promise<Result> {
  const profile = await requireTeamChat();
  if (profile.role !== 'admin') return { ok: false, error: 'Only admins can manage group chats.' };
  const parsed = groupSchema.safeParse({ name, memberIds });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!uuid.safeParse(conversationId).success) return { ok: false, error: 'Group not found.' };

  const { error } = await (await createClient()).rpc('chat_update_group', {
    conv: conversationId,
    group_name: parsed.data.name,
    member_ids: parsed.data.memberIds,
  });
  if (error) return { ok: false, error: dbError(error, 'Could not update the group.') };
  return { ok: true };
}
