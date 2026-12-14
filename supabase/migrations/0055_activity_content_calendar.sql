-- ============================================================
-- 0055_activity_content_calendar.sql — Activity Tracker becomes a
-- content calendar
-- ------------------------------------------------------------
-- activity_entries (0021) logged free-form Category / Title / Description.
-- It now mirrors the posting-plan spreadsheet Aetarix works from, one row
-- per planned post: Date, Theme, Country, Topic, Format, Status, Material
-- due, Post link (the sheet's "Day" is derived from Date, not stored).
-- Super Admin fills it by uploading that spreadsheet or logging rows by
-- hand.
--
-- DESTRUCTIVE, ON PURPOSE: existing entries are deleted (agreed with the
-- platform owner — the old free-form rows don't map onto the new columns).
--
-- Theme / Format / Status are dropdowns in the spreadsheet. Their options
-- are tenant-specific (e.g. a theme named after the consultancy), so they
-- are NOT hardcoded or CHECK-constrained here: each org's options live in
-- activity_settings, filled from the dropdown lists of the files uploaded
-- for it. Values are plain text, length-capped.
--
-- Writes stay Super-Admin-only (service role) with ONE exception: the
-- org's own admin may change an entry's Status — and only Status, enforced
-- by a column-level UPDATE grant plus an admin-only RLS policy.
-- ============================================================

delete from activity_entries;

alter table activity_entries
  drop column if exists category,
  drop column if exists title,
  drop column if exists description;

alter table activity_entries
  add column if not exists topic        text not null default '' check (length(btrim(topic)) between 1 and 500),
  add column if not exists theme        text check (theme is null or length(theme) <= 80),
  add column if not exists country      text check (country is null or length(country) <= 80),
  add column if not exists format       text check (format is null or length(format) <= 80),
  add column if not exists status       text check (status is null or length(status) <= 80),
  add column if not exists material_due date,
  add column if not exists post_link    text check (post_link is null or length(post_link) <= 1000);

-- The '' default only existed to add the NOT NULL column; every write sets it.
alter table activity_entries alter column topic drop default;

-- Per-org dropdown options for Theme / Format / Status.
create table if not exists activity_settings (
  organization_id uuid primary key references organizations(id) on delete cascade,
  themes          text[] not null default '{}',
  formats         text[] not null default '{}',
  statuses        text[] not null default '{}',
  updated_at      timestamptz not null default now()
);

alter table activity_settings enable row level security;

-- Same audience as activity_entries: the org's own admins read; only the
-- service role (Super Admin) writes.
drop policy if exists activity_settings_read on activity_settings;
create policy activity_settings_read on activity_settings for select
  using (organization_id = public.current_org() and public.is_admin());

grant select on activity_settings to authenticated;
grant all on activity_settings to service_role;

-- The org admin's one write: Status. The column grant limits WHICH column;
-- the policy limits WHOSE rows. (updated_at is set by the existing touch
-- trigger, which column grants don't restrict.)
grant update (status) on activity_entries to authenticated;

drop policy if exists activity_entries_admin_status on activity_entries;
create policy activity_entries_admin_status on activity_entries for update
  using (organization_id = public.current_org() and public.is_admin())
  with check (organization_id = public.current_org() and public.is_admin());

notify pgrst, 'reload schema';
