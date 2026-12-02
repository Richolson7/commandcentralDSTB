-- Command Center privacy. DO NOT APPLY until Rich approves this file.
-- This migration creates tables, a view, RLS, and locks existing read paths.
-- It does not insert customer names, sales, pay, debt, or Path content.
-- It does not DROP or UPDATE existing business rows.
-- Re-running it does not reset section visibility Rich has already changed.

create schema if not exists cc_private;

revoke all on schema cc_private from public;
grant usage on schema cc_private to anon, authenticated, service_role;

create table if not exists public.cc_allowlist (
  email text primary key,
  display_name text not null,
  role text not null check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  constraint cc_allowlist_email_lower check (email = lower(email))
);

create table if not exists public.cc_section_visibility (
  section_key text primary key,
  visibility text not null default 'allowlist' check (visibility in ('allowlist', 'owner')),
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.cc_content (
  id bigint generated always as identity primary key,
  section_key text not null references public.cc_section_visibility (section_key),
  company text not null default '',
  kind text not null check (kind in ('html', 'json')),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint cc_content_payload_object check (jsonb_typeof(payload) = 'object'),
  constraint cc_content_unique unique (section_key, company, kind)
);

create index if not exists cc_content_section_idx on public.cc_content (section_key);

alter table public.cc_allowlist enable row level security;
alter table public.cc_section_visibility enable row level security;
alter table public.cc_content enable row level security;

-- Caller checks. They return only this session's status, not the list.
create or replace function cc_private.is_allowlisted()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.cc_allowlist a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function cc_private.caller_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.role
  from public.cc_allowlist a
  where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  limit 1;
$$;

revoke all on function cc_private.is_allowlisted() from public;
revoke all on function cc_private.caller_role() from public;
grant execute on function cc_private.is_allowlisted() to anon, authenticated, service_role;
grant execute on function cc_private.caller_role() to anon, authenticated, service_role;

create or replace function cc_private.touch_visibility()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if cc_private.caller_role() is distinct from 'owner' then
    raise exception 'owner only' using errcode = '42501';
  end if;
  if new.section_key is distinct from old.section_key then
    raise exception 'section_key is fixed';
  end if;
  if new.visibility not in ('allowlist', 'owner') then
    raise exception 'visibility must be allowlist or owner';
  end if;
  new.updated_at := now();
  new.updated_by := lower(coalesce(auth.jwt() ->> 'email', ''));
  return new;
end;
$$;

revoke all on function cc_private.touch_visibility() from public, anon, authenticated;

drop trigger if exists cc_visibility_touch on public.cc_section_visibility;
create trigger cc_visibility_touch
  before update on public.cc_section_visibility
  for each row execute function cc_private.touch_visibility();

insert into public.cc_allowlist (email, display_name, role) values
  ('rich@drivensol.com', 'Rich Olson', 'owner'),
  ('drdanyoung79@gmail.com', 'Dan Young', 'member'),
  ('josh@drivensol.com', 'Josh Sanders', 'member')
on conflict (email) do update
  set display_name = excluded.display_name,
      role = excluded.role;

-- on conflict do nothing so a later re-run keeps Rich's visibility edits.
insert into public.cc_section_visibility (section_key, visibility) values
  ('dashboard', 'allowlist'),
  ('sales', 'allowlist'),
  ('customer_mix', 'allowlist'),
  ('ops', 'allowlist'),
  ('finance', 'allowlist'),
  ('finance_desk', 'allowlist'),
  ('pnl', 'allowlist'),
  ('projections', 'allowlist'),
  ('charts', 'allowlist'),
  ('tasks', 'allowlist'),
  ('history', 'allowlist'),
  ('budget', 'allowlist'),
  ('kpi_targets', 'allowlist'),
  ('path', 'owner'),
  ('people', 'owner'),
  ('pay', 'owner'),
  ('call_script', 'owner'),
  ('email_templates', 'owner')
on conflict (section_key) do nothing;

drop policy if exists cc_allowlist_self on public.cc_allowlist;
create policy cc_allowlist_self
  on public.cc_allowlist
  for select
  to authenticated
  using (email = lower(coalesce((select auth.jwt() ->> 'email'), '')));

drop policy if exists cc_visibility_read on public.cc_section_visibility;
create policy cc_visibility_read
  on public.cc_section_visibility
  for select
  to authenticated
  using ((select cc_private.is_allowlisted()));

drop policy if exists cc_visibility_owner_update on public.cc_section_visibility;
create policy cc_visibility_owner_update
  on public.cc_section_visibility
  for update
  to authenticated
  using ((select cc_private.caller_role()) = 'owner')
  with check ((select cc_private.caller_role()) = 'owner' and visibility in ('allowlist', 'owner'));

drop policy if exists cc_content_read on public.cc_content;
create policy cc_content_read
  on public.cc_content
  for select
  to authenticated
  using (
    (select cc_private.is_allowlisted())
    and exists (
      select 1
      from public.cc_section_visibility v
      where v.section_key = cc_content.section_key
        and (
          v.visibility = 'allowlist'
          or (v.visibility = 'owner' and (select cc_private.caller_role()) = 'owner')
        )
    )
  );

drop policy if exists cc_content_owner_write on public.cc_content;
create policy cc_content_owner_write
  on public.cc_content
  for insert
  to authenticated
  with check ((select cc_private.caller_role()) = 'owner');

drop policy if exists cc_content_owner_update on public.cc_content;
create policy cc_content_owner_update
  on public.cc_content
  for update
  to authenticated
  using ((select cc_private.caller_role()) = 'owner')
  with check ((select cc_private.caller_role()) = 'owner');

revoke all on table public.cc_allowlist from public, anon;
revoke all on table public.cc_section_visibility from public, anon;
revoke all on table public.cc_content from public, anon;
grant select on table public.cc_allowlist to authenticated, service_role;
grant select, update on table public.cc_section_visibility to authenticated, service_role;
grant select, insert, update on table public.cc_content to authenticated, service_role;
grant usage, select on sequence public.cc_content_id_seq to authenticated, service_role;

-- Scorecard, cash, P&L, and tasks in dashboard_data are currently readable by anon
-- ("allow all" using true). This restrictive policy is AND-ed with that grant,
-- so only an allowlisted session can read or write. service_role still bypasses RLS.
drop policy if exists cc_dashboard_allowlist on public.dashboard_data;
create policy cc_dashboard_allowlist
  on public.dashboard_data
  as restrictive
  for all
  to public
  using ((select cc_private.is_allowlisted()))
  with check ((select cc_private.is_allowlisted()));

-- Trailing-12-month sales by customer from the QuickBooks invoice mirror.
-- Facts only. The page applies Protect / Grow / Nurture / Collect:
--   Collect when days past due > 0
--   Protect when share >= 10%
--   Nurture when share < 2%
--   Grow for the rest
-- Concentration warning: largest customer > 25% or top 5 > 60%.
create or replace function public.cc_customer_mix()
returns table (
  customer_name text,
  ttm_sales numeric,
  last_order_date date,
  open_ar numeric,
  days_past_due integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.customer_name, s.ttm_sales, s.last_order_date, s.open_ar, s.days_past_due
  from (
    select
      coalesce(nullif(btrim(i.customer_name), ''), 'Unknown') as customer_name,
      coalesce(sum(i.total) filter (
        where i.txn_date >= (current_date - interval '12 months')
      ), 0)::numeric as ttm_sales,
      max(i.txn_date) as last_order_date,
      coalesce(sum(i.balance) filter (
        where coalesce(i.balance, 0) > 0
      ), 0)::numeric as open_ar,
      max((current_date - i.due_date)) filter (
        where coalesce(i.balance, 0) > 0
          and i.due_date is not null
          and i.due_date < current_date
      )::integer as days_past_due
    from public.crm_qb_invoices i
    where (select cc_private.is_allowlisted())
      and (
        (select cc_private.caller_role()) = 'owner'
        or exists (
          select 1
          from public.cc_section_visibility v
          where v.section_key = 'customer_mix'
            and v.visibility = 'allowlist'
        )
      )
    group by 1
  ) s
  where s.ttm_sales > 0 or s.open_ar > 0
  order by s.ttm_sales desc, s.customer_name asc;
$$;

revoke all on function public.cc_customer_mix() from public, anon;
grant execute on function public.cc_customer_mix() to authenticated, service_role;

create or replace view public.cc_customer_mix_v
with (security_invoker = true) as
select
  customer_name,
  ttm_sales,
  last_order_date,
  open_ar,
  days_past_due
from public.cc_customer_mix();

revoke all on table public.cc_customer_mix_v from public, anon;
grant select on table public.cc_customer_mix_v to authenticated, service_role;

comment on view public.cc_customer_mix_v is
  'Allowlisted Command Center users only. Aggregates crm_qb_invoices. No rows are copied into the repo.';

-- Finance desk reads. Same behavior as sql/fin_portal_read.sql, plus the allowlist check.
create or replace function public.fin_portal_read()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'timezone', 'America/Chicago',
    'snapshots', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'action', s.action,
        'week_of', s.week_of,
        'logged_at', s.logged_at,
        'payload', s.payload
      ) order by s.logged_at desc, s.id desc)
      from (
        select id, action, week_of, logged_at, payload
        from public.fin_log_history
        order by logged_at desc, id desc
        limit 40
      ) s
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.fin_portal_append(p_action text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id bigint;
  wk date;
  clean jsonb;
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  if p_action not in ('portal_contact', 'portal_draft', 'portal_pay_date', 'portal_autopay_note') then
    raise exception 'action not allowed';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'payload must be an object';
  end if;
  if octet_length(p_payload::text) > 12000 then
    raise exception 'payload too large';
  end if;

  clean := p_payload - 'send' - 'send_email' - 'deliver' - 'email_sent' - 'status';
  clean := clean || jsonb_build_object(
    'recorded_via', 'finance_desk',
    'email_sent', false
  );
  if p_action = 'portal_draft' then
    clean := clean || jsonb_build_object('status', 'draft');
  end if;

  wk := (date_trunc('week', now() at time zone 'America/Chicago'))::date;

  insert into public.fin_log_history (week_of, action, payload)
  values (wk, p_action, clean)
  returning id into new_id;

  return jsonb_build_object(
    'id', new_id,
    'action', p_action,
    'email_sent', false
  );
end;
$$;

revoke all on function public.fin_portal_read() from public, anon;
revoke all on function public.fin_portal_append(text, jsonb) from public, anon;
grant execute on function public.fin_portal_read() to authenticated, service_role;
grant execute on function public.fin_portal_append(text, jsonb) to authenticated, service_role;

-- Accountability RPCs stay as they are, but anon and other signed-in users cannot call them.
-- The cc_fin_* wrappers are the only Data API door, and they require the allowlist.
revoke all on function public.fin_public_status() from public, anon, authenticated;
revoke all on function public.fin_get_log(text) from public, anon, authenticated;
revoke all on function public.fin_rich_check(text, date) from public, anon, authenticated;
revoke all on function public.fin_submit(text, date, boolean, integer, integer, integer, numeric, numeric, text, text, text, boolean) from public, anon, authenticated;

create or replace function public.cc_fin_public_status()
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  return public.fin_public_status();
end;
$$;

create or replace function public.cc_fin_get_log(p_pass text)
returns setof public.fin_weekly_log
language plpgsql
security definer
set search_path = public
as $$
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  return query select * from public.fin_get_log(p_pass);
end;
$$;

create or replace function public.cc_fin_rich_check(p_pass text, p_week date default null)
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  return public.fin_rich_check(p_pass, p_week);
end;
$$;

create or replace function public.cc_fin_submit(
  p_pass text,
  p_week date default null,
  p_meeting_held boolean default null,
  p_tasks_due integer default null,
  p_tasks_done integer default null,
  p_amber_errors integer default null,
  p_cash_driven numeric default null,
  p_cash_tb numeric default null,
  p_blockers text default null,
  p_decisions text default null,
  p_slipped text default null,
  p_final boolean default false
)
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  return public.fin_submit(
    p_pass, p_week, p_meeting_held, p_tasks_due, p_tasks_done, p_amber_errors,
    p_cash_driven, p_cash_tb, p_blockers, p_decisions, p_slipped, p_final
  );
end;
$$;

revoke all on function public.cc_fin_public_status() from public, anon;
revoke all on function public.cc_fin_get_log(text) from public, anon;
revoke all on function public.cc_fin_rich_check(text, date) from public, anon;
revoke all on function public.cc_fin_submit(text, date, boolean, integer, integer, integer, numeric, numeric, text, text, text, boolean) from public, anon;
grant execute on function public.cc_fin_public_status() to authenticated, service_role;
grant execute on function public.cc_fin_get_log(text) to authenticated, service_role;
grant execute on function public.cc_fin_rich_check(text, date) to authenticated, service_role;
grant execute on function public.cc_fin_submit(text, date, boolean, integer, integer, integer, numeric, numeric, text, text, text, boolean) to authenticated, service_role;

comment on table public.cc_allowlist is
  'Command Center sign-in list. Rich is owner. Dan and Josh are members. No business figures are stored here.';
comment on table public.cc_section_visibility is
  'Owner can set a section to owner (Rich only) or allowlist (Rich, Dan, Josh). Path, people, and pay start as owner.';
comment on table public.cc_content is
  'Private page content. Empty until Rich loads it after this migration. Do not commit that content to git.';
