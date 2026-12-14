-- =========================================================
-- 生活助手 — account database, upgrade 2: safer sign-in + NGO accounts
-- Run this ONCE in Supabase: SQL Editor → New query → paste all → Run.
-- (Run database/accounts.sql first if you never did. Running this file
--  again is safe: it only adds what is missing.)
--
-- What it adds:
--   • Sign-in sessions: after signing in, the phone gets a random key
--     (token). The database keeps only a scrambled copy, so the key
--     cannot be stolen from the table. Signing out ends the session.
--   • Lockout: 5 wrong passwords in a row lock that account for
--     10 minutes, so nobody can guess passwords quickly.
--   • Change password and delete account (the person must give the
--     password again).
--   • Profile sync: volunteer points and hours follow the account to
--     another phone.
--   • NGO accounts: an organisation creates an account; it waits as
--     "pending" until YOU approve it (see the end of this file). An
--     approved NGO can publish volunteer work. The work is kept in
--     ngo_missions in KindWorld's mission format and sent to KindWorld.
--
-- The app's public key still cannot read or change any table directly.
-- Everything goes through the functions below.
-- =========================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- accounts: new columns ----------
alter table public.elder_accounts add column if not exists role text not null default 'elder';
alter table public.elder_accounts add column if not exists ngo_status text;
alter table public.elder_accounts add column if not exists org jsonb not null default '{}'::jsonb;
alter table public.elder_accounts add column if not exists profile jsonb not null default '{}'::jsonb;
alter table public.elder_accounts add column if not exists failed_logins integer not null default 0;
alter table public.elder_accounts add column if not exists locked_until timestamptz;

do $$ begin
  alter table public.elder_accounts add constraint elder_accounts_role_ck check (role in ('elder', 'ngo'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.elder_accounts add constraint elder_accounts_ngo_status_ck check (ngo_status is null or ngo_status in ('pending', 'approved', 'rejected'));
exception when duplicate_object then null; end $$;

-- ---------- sessions ----------
create table if not exists public.elder_sessions (
  token_hash text primary key,
  name       text not null references public.elder_accounts(name) on delete cascade on update cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days'
);
alter table public.elder_sessions enable row level security; -- no policies: not readable with the public key
create index if not exists elder_sessions_name on public.elder_sessions (name);

-- ---------- NGO volunteer work (KindWorld mission format) ----------
create table if not exists public.ngo_missions (
  doc_id     text primary key,                 -- KindWorld's mission id (as text)
  owner      text not null references public.elder_accounts(name) on delete cascade on update cascade,
  data       jsonb not null,                   -- the KindWorld mission object
  kw_synced  boolean not null default false,   -- true after it reached KindWorld
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ngo_missions enable row level security;
create index if not exists ngo_missions_owner on public.ngo_missions (owner);

-- ---------- helpers (not callable from the app) ----------
create or replace function public.elder_new_session(p_name text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_token text := encode(gen_random_bytes(32), 'hex');
begin
  delete from elder_sessions where expires_at < now();
  insert into elder_sessions (token_hash, name) values (encode(digest(v_token, 'sha256'), 'hex'), p_name);
  return v_token;
end $$;

create or replace function public.elder_who(p_token text)
returns text language sql stable security definer set search_path = public, extensions as $$
  select name from elder_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and expires_at > now();
$$;

create or replace function public.elder_info(p_name text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('ok', true, 'name', name, 'role', role, 'ngo_status', ngo_status,
    'org', org, 'profile', profile, 'created_at', created_at)
  from elder_accounts where name = p_name;
$$;

revoke all on function public.elder_new_session(text) from public, anon, authenticated;
revoke all on function public.elder_who(text) from public, anon, authenticated;
revoke all on function public.elder_info(text) from public, anon, authenticated;

-- ---------- create account ----------
-- Elder / family account. Returns {ok, name, token, role} or {ok:false, error:'taken'|'invalid'}.
create or replace function public.elder_register(p_name text, p_password text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := btrim(p_name);
begin
  if v_name is null or p_password is null or char_length(v_name) < 2 or char_length(v_name) > 20
     or char_length(p_password) < 6 or char_length(p_password) > 72 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  if exists (select 1 from elder_accounts where lower(name) = lower(v_name)) then
    return json_build_object('ok', false, 'error', 'taken');
  end if;
  insert into elder_accounts (name, password_hash, last_login)
  values (v_name, crypt(p_password, gen_salt('bf', 10)), now());
  return (elder_info(v_name)::jsonb || jsonb_build_object('token', elder_new_session(v_name)))::json;
end $$;

-- NGO account: p_org = {"orgName", "email", "phone", "website", "about"}. Starts as 'pending'.
create or replace function public.elder_register_ngo(p_name text, p_password text, p_org jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := btrim(p_name); v_org jsonb;
begin
  if v_name is null or p_password is null or p_org is null or char_length(v_name) < 2 or char_length(v_name) > 20
     or char_length(p_password) < 8 or char_length(p_password) > 72
     or char_length(btrim(coalesce(p_org->>'orgName', ''))) < 2
     or coalesce(p_org->>'email', '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or char_length(p_org::text) > 3000 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  if exists (select 1 from elder_accounts where lower(name) = lower(v_name)) then
    return json_build_object('ok', false, 'error', 'taken');
  end if;
  v_org := jsonb_build_object(
    'orgName', left(btrim(p_org->>'orgName'), 60), 'email', lower(left(btrim(p_org->>'email'), 120)),
    'phone', left(btrim(coalesce(p_org->>'phone', '')), 30), 'website', left(btrim(coalesce(p_org->>'website', '')), 200),
    'about', left(btrim(coalesce(p_org->>'about', '')), 1000));
  insert into elder_accounts (name, password_hash, last_login, role, ngo_status, org)
  values (v_name, crypt(p_password, gen_salt('bf', 10)), now(), 'ngo', 'pending', v_org);
  return (elder_info(v_name)::jsonb || jsonb_build_object('token', elder_new_session(v_name)))::json;
end $$;

-- ---------- sign in / session / sign out ----------
-- {ok, name, token, role, ngo_status, org, profile} or {ok:false, error:'wrong'} or {ok:false, error:'locked', minutes}
create or replace function public.elder_login(p_name text, p_password text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_row elder_accounts%rowtype;
begin
  select * into v_row from elder_accounts where lower(name) = lower(btrim(p_name));
  if not found then return json_build_object('ok', false, 'error', 'wrong'); end if;
  if v_row.locked_until is not null and v_row.locked_until > now() then
    return json_build_object('ok', false, 'error', 'locked', 'minutes', ceil(extract(epoch from v_row.locked_until - now()) / 60));
  end if;
  if p_password is null or v_row.password_hash is distinct from crypt(p_password, v_row.password_hash) then
    update elder_accounts set
      locked_until = case when failed_logins + 1 >= 5 then now() + interval '10 minutes' else null end,
      failed_logins = case when failed_logins + 1 >= 5 then 0 else failed_logins + 1 end
    where name = v_row.name;
    return json_build_object('ok', false, 'error', 'wrong');
  end if;
  update elder_accounts set last_login = now(), failed_logins = 0, locked_until = null where name = v_row.name;
  return (elder_info(v_row.name)::jsonb || jsonb_build_object('token', elder_new_session(v_row.name)))::json;
end $$;

create or replace function public.elder_session(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  return elder_info(v_name);
end $$;

create or replace function public.elder_logout(p_token text)
returns json language sql security definer set search_path = public, extensions as $$
  delete from elder_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  select json_build_object('ok', true);
$$;

-- ---------- change password / delete account ----------
create or replace function public.elder_change_password(p_token text, p_old text, p_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token); v_row elder_accounts%rowtype;
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  select * into v_row from elder_accounts where name = v_name;
  if p_old is null or v_row.password_hash is distinct from crypt(p_old, v_row.password_hash) then return json_build_object('ok', false, 'error', 'wrong'); end if;
  if p_new is null or char_length(p_new) < (case when v_row.role = 'ngo' then 8 else 6 end) or char_length(p_new) > 72 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  update elder_accounts set password_hash = crypt(p_new, gen_salt('bf', 10)) where name = v_name;
  -- Sign out every other phone; keep this one.
  delete from elder_sessions where name = v_name and token_hash <> encode(digest(p_token, 'sha256'), 'hex');
  return json_build_object('ok', true);
end $$;

create or replace function public.elder_delete_account(p_token text, p_password text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token); v_row elder_accounts%rowtype;
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  select * into v_row from elder_accounts where name = v_name;
  if p_password is null or v_row.password_hash is distinct from crypt(p_password, v_row.password_hash) then return json_build_object('ok', false, 'error', 'wrong'); end if;
  delete from elder_accounts where name = v_name; -- sessions and NGO missions go with it
  return json_build_object('ok', true);
end $$;

-- ---------- profile sync (volunteer points, hours, township) ----------
create or replace function public.elder_save_profile(p_token text, p_profile jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  if jsonb_typeof(p_profile) <> 'object' or char_length(p_profile::text) > 20000 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  update elder_accounts set profile = p_profile where name = v_name;
  return json_build_object('ok', true);
end $$;

-- ---------- NGO: publish volunteer work ----------
create or replace function public.ngo_publish(p_token text, p_doc_id text, p_data jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token); v_row elder_accounts%rowtype; v_owner text;
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  select * into v_row from elder_accounts where name = v_name;
  if v_row.role <> 'ngo' then return json_build_object('ok', false, 'error', 'not_ngo'); end if;
  if v_row.ngo_status is distinct from 'approved' then return json_build_object('ok', false, 'error', 'not_approved'); end if;
  if p_doc_id !~ '^[0-9]{6,20}$' or jsonb_typeof(p_data) <> 'object' or char_length(p_data::text) > 8000
     or char_length(coalesce(p_data->>'title', '')) < 2 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  select owner into v_owner from ngo_missions where doc_id = p_doc_id;
  if v_owner is not null and v_owner <> v_name then return json_build_object('ok', false, 'error', 'not_yours'); end if;
  -- The organiser fields always come from the approved account, never from the phone.
  p_data := p_data || jsonb_build_object('organizer', v_row.org->>'orgName', 'organizerId', v_row.org->>'email', 'source', 'elder-app-ngo');
  insert into ngo_missions (doc_id, owner, data) values (p_doc_id, v_name, p_data)
  on conflict (doc_id) do update set data = excluded.data, kw_synced = false, updated_at = now();
  return json_build_object('ok', true, 'data', p_data);
end $$;

create or replace function public.ngo_my_missions(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  return json_build_object('ok', true, 'missions', coalesce((
    select json_agg(json_build_object('doc_id', doc_id, 'data', data, 'kw_synced', kw_synced, 'created_at', created_at) order by created_at desc)
    from ngo_missions where owner = v_name), '[]'::json));
end $$;

create or replace function public.ngo_delete_mission(p_token text, p_doc_id text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  delete from ngo_missions where doc_id = p_doc_id and owner = v_name;
  return json_build_object('ok', true);
end $$;

create or replace function public.ngo_mark_synced(p_token text, p_doc_id text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  update ngo_missions set kw_synced = true where doc_id = p_doc_id and owner = v_name;
  return json_build_object('ok', true);
end $$;

-- ---------- who may call what ----------
do $$ declare f text; begin
  foreach f in array array[
    'elder_register(text,text)', 'elder_register_ngo(text,text,jsonb)', 'elder_login(text,text)',
    'elder_session(text)', 'elder_logout(text)', 'elder_change_password(text,text,text)',
    'elder_delete_account(text,text)', 'elder_save_profile(text,jsonb)',
    'ngo_publish(text,text,jsonb)', 'ngo_my_missions(text)', 'ngo_delete_mission(text,text)', 'ngo_mark_synced(text,text)'
  ] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- The name list is no longer readable with the app's public key (names were
-- enough to try passwords or lock accounts). Read it in the SQL Editor instead.
revoke all on public.elder_accounts_list from anon, authenticated;

-- ---------- for YOU (SQL Editor only; the app cannot call these) ----------
-- See NGOs waiting for approval:
create or replace view public.ngo_requests as
  select name, ngo_status, org->>'orgName' as org_name, org->>'email' as email, org->>'phone' as phone,
         org->>'website' as website, org->>'about' as about, created_at
  from public.elder_accounts where role = 'ngo' order by created_at desc;
revoke all on public.ngo_requests from anon, authenticated;

create or replace function public.ngo_approve(p_name text, p_ok boolean default true)
returns text language plpgsql security definer set search_path = public as $$
begin
  update elder_accounts set ngo_status = case when p_ok then 'approved' else 'rejected' end
  where lower(name) = lower(p_name) and role = 'ngo';
  if not found then return 'No NGO account named ' || p_name; end if;
  return case when p_ok then 'Approved: ' else 'Rejected: ' end || p_name;
end $$;
revoke all on function public.ngo_approve(text, boolean) from public, anon, authenticated;

-- How to approve (run in the SQL Editor):
--   select * from ngo_requests;                 -- who is waiting
--   select ngo_approve('帳號名稱');              -- approve
--   select ngo_approve('帳號名稱', false);       -- reject
