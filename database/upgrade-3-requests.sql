-- =========================================================
-- 生活助手 — upgrade 3: 居家 bookings go to the NGO inbox
-- Run once in Supabase → SQL Editor, after upgrade-2-accounts-ngo.sql.
-- Running it again is safe.
--
-- How it works:
--   1. A signed-in elder books 打掃, 陪伴散步 or 租輔具 in 居家 → one row in
--      elder_requests with status 'pending'.
--   2. An approved NGO sees pending requests in its inbox (#ngo) and
--      approves or declines. Approving makes a KindWorld mission (kept
--      in ngo_missions); the NGO's phone sends it to KindWorld.
--   3. The elder sees the status in 居家 → 我的預約, and can cancel
--      while it is still pending.
-- The full address is only shown to NGOs; the KindWorld mission shows
-- the township only.
-- =========================================================

create table if not exists public.elder_requests (
  id          bigint generated always as identity primary key,
  requester   text not null references public.elder_accounts(name) on delete cascade on update cascade,
  kind        text not null,                 -- clean | walk | aid (租輔具 delivery)
  data        jsonb not null,          -- { date, start, end, hours, town, address, lat, lng }
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  ngo         text references public.elder_accounts(name) on delete set null on update cascade,
  doc_id      text,                    -- the KindWorld mission id once approved
  ngo_note    text,
  created_at  timestamptz not null default now(),
  decided_at  timestamptz
);
alter table public.elder_requests drop constraint if exists elder_requests_kind_check;
alter table public.elder_requests add constraint elder_requests_kind_check check (kind in ('clean', 'walk', 'aid'));
alter table public.elder_requests enable row level security; -- no policies: only the functions below
create index if not exists elder_requests_status on public.elder_requests (status, created_at);
create index if not exists elder_requests_requester on public.elder_requests (requester);

-- ---------- elder: create / list / cancel ----------
create or replace function public.elder_request_create(p_token text, p_kind text, p_data jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token); v_role text; v_id bigint;
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  select role into v_role from elder_accounts where name = v_name;
  if v_role = 'ngo' then return json_build_object('ok', false, 'error', 'not_elder'); end if;
  if p_kind is null or p_kind not in ('clean', 'walk', 'aid') or jsonb_typeof(p_data) <> 'object'
     or (p_kind = 'aid' and char_length(coalesce(p_data->>'itemZh', '')) not between 2 and 12) or char_length(p_data::text) > 2000
     or coalesce(p_data->>'date', '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_data->>'start', '') !~ '^\d{2}:\d{2}$'
     or coalesce(p_data->>'end', '') !~ '^\d{2}:\d{2}$'
     -- Only a real township: it is the one place name that goes public on KindWorld.
     or coalesce(p_data->>'town', '') not in ('秀林鄉','新城鄉','花蓮市','吉安鄉','壽豐鄉','鳳林鎮','萬榮鄉','光復鄉','豐濱鄉','瑞穗鄉','玉里鎮','卓溪鄉','富里鄉')
     or char_length(coalesce(p_data->>'address', '')) < 2 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  -- One booking per service, date and start time (the same rule the app shows). The lock makes
  -- two phones that book at the same moment take turns, so both cannot pass this check.
  perform pg_advisory_xact_lock(hashtext(p_kind || '|' || (p_data->>'date') || '|' || (p_data->>'start')));
  if exists (select 1 from elder_requests where kind = p_kind and status in ('pending', 'approved')
      and data->>'date' = p_data->>'date' and data->>'start' = p_data->>'start') then
    return json_build_object('ok', false, 'error', 'taken');
  end if;
  -- Only upcoming bookings still waiting count; past ones nobody took do not block new ones.
  if (select count(*) from elder_requests where requester = v_name and status = 'pending'
      and (data->>'date') >= to_char(now() at time zone 'Asia/Taipei', 'YYYY-MM-DD')) >= 5 then
    return json_build_object('ok', false, 'error', 'too_many');
  end if;
  insert into elder_requests (requester, kind, data) values (v_name, p_kind, p_data) returning id into v_id;
  return json_build_object('ok', true, 'id', v_id, 'status', 'pending');
end $$;

create or replace function public.elder_my_requests(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  return json_build_object('ok', true, 'requests', coalesce((
    select json_agg(json_build_object('id', r.id, 'kind', r.kind, 'data', r.data, 'status', r.status,
      'ngo_name', a.org->>'orgName', 'ngo_phone', a.org->>'phone', 'ngo_note', r.ngo_note, 'created_at', r.created_at)
      order by r.created_at desc)
    from elder_requests r left join elder_accounts a on a.name = r.ngo
    where r.requester = v_name and r.created_at > now() - interval '60 days'), '[]'::json));
end $$;

create or replace function public.elder_request_cancel(p_token text, p_id bigint)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  update elder_requests set status = 'cancelled', decided_at = now()
  where id = p_id and requester = v_name and status = 'pending';
  if not found then return json_build_object('ok', false, 'error', 'not_pending'); end if;
  return json_build_object('ok', true);
end $$;

-- ---------- NGO: inbox / decide ----------
create or replace function public.ngo_inbox(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token); v_row elder_accounts%rowtype;
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  select * into v_row from elder_accounts where name = v_name;
  if v_row.role <> 'ngo' or v_row.ngo_status is distinct from 'approved' then
    return json_build_object('ok', false, 'error', 'not_approved');
  end if;
  return json_build_object('ok', true, 'requests', coalesce((
    select json_agg(json_build_object('id', id, 'requester', requester, 'kind', kind, 'data', data, 'status', status,
      'doc_id', doc_id, 'mine', ngo = v_name, 'created_at', created_at) order by (status = 'pending') desc, created_at)
    from elder_requests
    where (status = 'pending' and (data->>'date') >= to_char(now() at time zone 'Asia/Taipei', 'YYYY-MM-DD'))
       or (ngo = v_name and decided_at > now() - interval '30 days')), '[]'::json));
end $$;

-- Approve: p_doc_id + p_mission (the KindWorld mission, made on the NGO's phone). Decline: p_approve = false.
create or replace function public.ngo_request_decide(p_token text, p_id bigint, p_approve boolean,
  p_doc_id text default null, p_mission jsonb default null, p_note text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token); v_row elder_accounts%rowtype; v_req elder_requests%rowtype; v_data jsonb;
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  select * into v_row from elder_accounts where name = v_name;
  if v_row.role <> 'ngo' or v_row.ngo_status is distinct from 'approved' then
    return json_build_object('ok', false, 'error', 'not_approved');
  end if;
  select * into v_req from elder_requests where id = p_id for update;
  if not found or v_req.status <> 'pending' then return json_build_object('ok', false, 'error', 'not_pending'); end if;
  if not p_approve then
    update elder_requests set status = 'rejected', ngo = v_name, ngo_note = left(p_note, 300), decided_at = now() where id = p_id;
    return json_build_object('ok', true, 'status', 'rejected');
  end if;
  if p_doc_id !~ '^[0-9]{6,20}$' or jsonb_typeof(p_mission) <> 'object' or char_length(p_mission::text) > 8000 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  v_data := p_mission || jsonb_build_object('organizer', v_row.org->>'orgName', 'organizerId', v_row.org->>'email',
    'source', 'elder-app-ngo', 'elderRequestId', p_id);
  insert into ngo_missions (doc_id, owner, data) values (p_doc_id, v_name, v_data);
  update elder_requests set status = 'approved', ngo = v_name, doc_id = p_doc_id, ngo_note = left(p_note, 300), decided_at = now() where id = p_id;
  return json_build_object('ok', true, 'status', 'approved', 'data', v_data);
end $$;

-- An NGO deleting a mission that came from a booking tells the elder (the booking shows as declined).
create or replace function public.ngo_delete_mission(p_token text, p_doc_id text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := elder_who(p_token);
begin
  if v_name is null then return json_build_object('ok', false, 'error', 'signed_out'); end if;
  update elder_requests set status = 'rejected', ngo_note = coalesce(ngo_note, '活動已取消 The NGO cancelled it'), decided_at = now()
  where doc_id = p_doc_id and ngo = v_name and status = 'approved';
  delete from ngo_missions where doc_id = p_doc_id and owner = v_name;
  return json_build_object('ok', true);
end $$;

do $$ declare f text; begin
  foreach f in array array[
    'elder_request_create(text,text,jsonb)', 'elder_my_requests(text)', 'elder_request_cancel(text,bigint)',
    'ngo_inbox(text)', 'ngo_request_decide(text,bigint,boolean,text,jsonb,text)'
  ] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
