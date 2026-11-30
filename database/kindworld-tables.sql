-- =========================================================
-- KindWorld tables in YOUR Supabase project (for testing KindWorld
-- on localhost before the teacher's real KindWorld database is used).
-- Run once in Supabase → SQL Editor. Running it again is safe.
--
-- KindWorld's web app (kindworld-prototype/web, legacyAdapter.ts)
-- keeps everything as JSON documents in three tables:
--   users        { doc_id, data }   KindWorld accounts
--   missions     { doc_id, data }   volunteer missions
--   legacy_blob  { collection, doc_id, data }   everything else
--
-- ⚠ Like KindWorld's own prototype database, these three tables can
-- be read and changed by anyone who has the public key. Use them for
-- testing only, with test passwords. Your elder-app tables
-- (elder_accounts, elder_sessions, elder_requests, ngo_missions) are
-- NOT opened by this file and stay protected.
-- =========================================================

create table if not exists public.users (
  doc_id     text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.missions (
  doc_id     text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.legacy_blob (
  collection text not null,
  doc_id     text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (collection, doc_id)
);
create index if not exists legacy_blob_collection on public.legacy_blob (collection);

alter table public.users enable row level security;
alter table public.missions enable row level security;
alter table public.legacy_blob enable row level security;

drop policy if exists kw_users_open on public.users;
create policy kw_users_open on public.users for all to anon, authenticated using (true) with check (true);
drop policy if exists kw_missions_open on public.missions;
create policy kw_missions_open on public.missions for all to anon, authenticated using (true) with check (true);
drop policy if exists kw_legacy_blob_open on public.legacy_blob;
create policy kw_legacy_blob_open on public.legacy_blob for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.users, public.missions, public.legacy_blob to anon, authenticated;
