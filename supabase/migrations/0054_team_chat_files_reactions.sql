-- ============================================================
-- 0054_team_chat_files_reactions.sql — file attachments + emoji reactions
-- in team chat
-- ------------------------------------------------------------
-- Same privacy model as 0051_team_chat.sql: members only, no super-admin
-- bypass, everything gated on the team_chat module.
--
-- Files: one optional attachment per message (any type, 10 MB — checked in
-- the app and capped again here). Stored in the private 'chat-files'
-- bucket with NO storage.objects policies: the browser uploads through a
-- one-time signed upload URL the server mints only after checking
-- membership, and downloads go through /api/chat/files/{messageId}, which
-- reads the message under RLS before signing a short-lived URL.
-- The path must sit under {organization_id}/{conversation_id}/ of its own
-- message (CHECK below), so a member can't point a message at a file from
-- another chat or another consultancy and have the server sign it.
--
-- Reactions: one emoji per person per message (WhatsApp-style — picking
-- another replaces it, picking the same one removes it).
-- ============================================================

-- ---------- attachments on chat_messages ----------

alter table chat_messages
  add column if not exists attachment_path text,
  add column if not exists attachment_name text,
  add column if not exists attachment_size integer,
  add column if not exists attachment_type text;

-- A message is text, a file, or both: text may now be empty when a file
-- is attached. (0051's inline check was auto-named chat_messages_body_check.)
alter table chat_messages drop constraint if exists chat_messages_body_check;
alter table chat_messages
  add constraint chat_messages_body_check check (
    length(body) <= 4000
    and (length(btrim(body)) >= 1 or attachment_path is not null)
  );

alter table chat_messages drop constraint if exists chat_messages_attachment_shape;
alter table chat_messages
  add constraint chat_messages_attachment_shape check (
    (attachment_path is null and attachment_name is null and attachment_size is null and attachment_type is null)
    or (
      attachment_path like organization_id::text || '/' || conversation_id::text || '/%'
      and attachment_name is not null and length(attachment_name) between 1 and 255
      and attachment_size between 1 and 10485760
      and (attachment_type is null or length(attachment_type) <= 255)
    )
  );

insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-files', 'chat-files', false, 10485760)
on conflict (id) do nothing;
-- Deliberately no storage.objects policies — see the header.

-- ---------- reactions ----------

-- Lets reactions reference (message, conversation, org) together, so a
-- reaction can't claim a conversation its message isn't in.
alter table chat_messages drop constraint if exists chat_messages_id_conv_org_key;
alter table chat_messages
  add constraint chat_messages_id_conv_org_key unique (id, conversation_id, organization_id);

create table if not exists chat_reactions (
  message_id      uuid not null,
  profile_id      uuid not null references profiles(id) on delete cascade,
  conversation_id uuid not null,
  organization_id uuid not null,
  emoji           text not null check (length(emoji) between 1 and 16),
  created_at      timestamptz not null default now(),
  primary key (message_id, profile_id),
  foreign key (message_id, conversation_id, organization_id)
    references chat_messages (id, conversation_id, organization_id) on delete cascade
);

create index if not exists idx_chat_reactions_conversation on chat_reactions (conversation_id);

alter table chat_reactions enable row level security;

drop policy if exists chat_reactions_member_read on chat_reactions;
create policy chat_reactions_member_read on chat_reactions for select
  using (organization_id = public.chat_org() and public.is_chat_member(conversation_id));

drop policy if exists chat_reactions_own_insert on chat_reactions;
create policy chat_reactions_own_insert on chat_reactions for insert
  with check (
    profile_id = auth.uid()
    and organization_id = public.chat_org()
    and public.is_chat_member(conversation_id)
  );

drop policy if exists chat_reactions_own_update on chat_reactions;
create policy chat_reactions_own_update on chat_reactions for update
  using (profile_id = auth.uid() and organization_id = public.chat_org() and public.is_chat_member(conversation_id))
  with check (profile_id = auth.uid() and organization_id = public.chat_org() and public.is_chat_member(conversation_id));

drop policy if exists chat_reactions_own_delete on chat_reactions;
create policy chat_reactions_own_delete on chat_reactions for delete
  using (profile_id = auth.uid() and organization_id = public.chat_org());

grant select, insert, update, delete on chat_reactions to authenticated;
grant all on chat_reactions to service_role;

-- ---------- inbox preview for file-only messages ----------

-- Same as 0051's chat_inbox, except a message with no text previews as
-- "📎 file name" instead of an empty line.
create or replace function public.chat_inbox()
returns table (
  conversation_id   uuid,
  kind              text,
  name              text,
  other_profile_id  uuid,
  last_message_at   timestamptz,
  last_message_body text,
  last_sender_id    uuid,
  unread_count      integer
)
language sql stable security definer set search_path = public as $$
  select
    c.id,
    c.kind,
    c.name,
    (select om.profile_id from chat_members om
      where om.conversation_id = c.id and om.profile_id <> auth.uid() limit 1),
    c.last_message_at,
    coalesce(nullif(btrim(lm.body), ''), '📎 ' || lm.attachment_name),
    lm.sender_id,
    (select count(*)::int from chat_messages x
      where x.conversation_id = c.id and x.created_at > me.last_read_at
        and x.sender_id is distinct from auth.uid())
  from chat_members me
  join chat_conversations c on c.id = me.conversation_id
  left join lateral (
    select body, attachment_name, sender_id from chat_messages
    where conversation_id = c.id order by created_at desc limit 1
  ) lm on true
  where me.profile_id = auth.uid()
    and c.organization_id = public.chat_org()
  order by coalesce(c.last_message_at, c.created_at) desc;
$$;

grant execute on function public.chat_inbox() to authenticated;

-- ---------- realtime ----------

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'chat_reactions') then
    alter publication supabase_realtime add table chat_reactions;
  end if;
end $$;

notify pgrst, 'reload schema';
