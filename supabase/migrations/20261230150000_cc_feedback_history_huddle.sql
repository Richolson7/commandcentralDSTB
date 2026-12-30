-- Feedback, weekly history snapshots, and the weekly huddle read.
-- Does not delete Trailblazers rows or Instagram data.

create table if not exists public.cc_feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  section_key text not null,
  page_url text not null,
  user_name text not null,
  user_email text not null,
  message text not null,
  status text not null default 'new',
  resolved_at timestamptz,
  resolution_note text,
  constraint cc_feedback_status check (status in ('new', 'in_progress', 'resolved')),
  constraint cc_feedback_message check (char_length(btrim(message)) between 1 and 4000),
  constraint cc_feedback_email_lower check (user_email = lower(user_email))
);

create index if not exists cc_feedback_created_idx on public.cc_feedback (created_at desc);
create index if not exists cc_feedback_status_idx on public.cc_feedback (status, created_at desc);

alter table public.cc_feedback enable row level security;

revoke all on table public.cc_feedback from public, anon;
grant select, insert, update on table public.cc_feedback to authenticated;
grant usage, select on sequence public.cc_feedback_id_seq to authenticated;

drop policy if exists cc_feedback_insert_own on public.cc_feedback;
create policy cc_feedback_insert_own
on public.cc_feedback
for insert
to authenticated
with check (
  cc_private.is_allowlisted()
  and user_email = lower(coalesce(auth.jwt() ->> 'email', ''))
  and status = 'new'
  and resolved_at is null
);

drop policy if exists cc_feedback_owner_read on public.cc_feedback;
create policy cc_feedback_owner_read
on public.cc_feedback
for select
to authenticated
using (cc_private.caller_role() = 'owner');

drop policy if exists cc_feedback_owner_update on public.cc_feedback;
create policy cc_feedback_owner_update
on public.cc_feedback
for update
to authenticated
using (cc_private.caller_role() = 'owner')
with check (cc_private.caller_role() = 'owner');

insert into public.cc_section_visibility (section_key, visibility)
values ('feedback', 'owner')
on conflict (section_key) do nothing;

create table if not exists public.cc_week_history (
  week_of date primary key,
  captured_at timestamptz not null default now(),
  team jsonb not null default '{}'::jsonb,
  finance jsonb not null default '{}'::jsonb
);

alter table public.cc_week_history enable row level security;
revoke all on table public.cc_week_history from public, anon, authenticated;

create or replace function public.cc_week_history_read()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  finance_ok boolean;
begin
  if not cc_private.can_see_section('history') then
    raise exception 'history hidden' using errcode = '42501';
  end if;
  finance_ok := cc_private.can_see_section('finance');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'week_of', h.week_of,
      'captured_at', h.captured_at,
      'team', h.team,
      'finance', case when finance_ok then h.finance else null end
    ) order by h.week_of desc)
    from public.cc_week_history h
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.cc_week_history_read() from public, anon;
grant execute on function public.cc_week_history_read() to authenticated;

create or replace function cc_private.latest_week_value(wd jsonb, metric text)
returns numeric
language plpgsql
immutable
set search_path = ''
as $$
declare
  slot text;
  raw jsonb;
begin
  if wd is null then return null; end if;
  foreach slot in array array['w4','w3','w2','w1'] loop
    raw := wd -> (metric || '_' || slot);
    if raw is not null and jsonb_typeof(raw) = 'number' then
      return (raw #>> '{}')::numeric;
    end if;
  end loop;
  raw := wd -> metric;
  if raw is not null and jsonb_typeof(raw) = 'number' then
    return (raw #>> '{}')::numeric;
  end if;
  return null;
end;
$$;

create or replace function public.cc_save_week_snapshot()
returns date
language plpgsql
security definer
set search_path = ''
as $$
declare
  wk date;
  wd jsonb;
  snap jsonb;
  accounts jsonb;
  aging jsonb;
  due jsonb;
  team jsonb;
  finance jsonb;
begin
  wk := (date_trunc('week', (now() at time zone 'America/Chicago')) )::date;
  if exists (select 1 from public.cc_week_history h where h.week_of = wk) then
    return wk;
  end if;

  select d.week_data into wd from public.dashboard_data d where d.id = 'driven_cmd';
  wd := coalesce(wd, '{}'::jsonb);

  select s.payload into snap
  from public.fin_log_history s
  where s.action in ('portal_source_snapshot', 'bot_daily_cash_snapshot', 'bot_ap_snapshot')
  order by s.logged_at desc, s.id desc
  limit 1;

  select s.payload -> 'qbo_accounts' into accounts
  from public.fin_log_history s
  where s.payload ? 'qbo_accounts'
  order by s.logged_at desc, s.id desc
  limit 1;

  aging := coalesce(snap -> 'ap_aging', snap -> 'aging');
  due := snap -> 'due_next_14d';

  team := jsonb_build_object(
    'revenue_weekly', cc_private.latest_week_value(wd, 'revenue_weekly'),
    'quote_close_rate', cc_private.latest_week_value(wd, 'quote_close_rate'),
    'vendor_performance', cc_private.latest_week_value(wd, 'vendor_performance'),
    'sales_by_week', cc_private.latest_week_value(wd, 'sales_by_week'),
    'open_quotes', cc_private.latest_week_value(wd, 'open_quotes'),
    'wins', cc_private.latest_week_value(wd, 'wins'),
    'quote_time', cc_private.latest_week_value(wd, 'quote_time'),
    'on_time_delivery', cc_private.latest_week_value(wd, 'on_time_delivery'),
    'ar_days', cc_private.latest_week_value(wd, 'ar_days')
  );

  finance := jsonb_build_object(
    'cash_on_hand', cc_private.latest_week_value(wd, 'cash_on_hand'),
    'net_profit', cc_private.latest_week_value(wd, 'net_profit'),
    'gross_margin', cc_private.latest_week_value(wd, 'gross_margin'),
    'labor_pct_sales', cc_private.latest_week_value(wd, 'labor_pct_sales'),
    'cash_by_account', coalesce(accounts, '[]'::jsonb),
    'ap_aging', aging,
    'due_next_14d', due,
    'accounts_tracker', jsonb_build_object(
      'accounts', coalesce(accounts, '[]'::jsonb),
      'latest_snapshot_has_balances', coalesce(snap ? 'qbo_accounts', false),
      'bill_account_mapping', 'Pending Amber'
    )
  );

  insert into public.cc_week_history (week_of, team, finance)
  values (wk, team, finance);
  return wk;
end;
$$;

revoke all on function public.cc_save_week_snapshot() from public, anon, authenticated;

create or replace function public.cc_weekly_huddle()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  wd jsonb;
  snap jsonb;
  finance_ok boolean;
  out jsonb;
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  select d.week_data into wd from public.dashboard_data d where d.id = 'driven_cmd';
  wd := coalesce(wd, '{}'::jsonb);
  finance_ok := cc_private.can_see_section('finance');
  out := jsonb_build_object(
    'revenue_weekly', cc_private.latest_week_value(wd, 'revenue_weekly')
  );
  if finance_ok then
    select s.payload into snap
    from public.fin_log_history s
    where s.action in ('portal_source_snapshot', 'bot_daily_cash_snapshot', 'bot_ap_snapshot')
    order by s.logged_at desc, s.id desc
    limit 1;
    out := out || jsonb_build_object(
      'cash_on_hand', cc_private.latest_week_value(wd, 'cash_on_hand'),
      'net_profit', cc_private.latest_week_value(wd, 'net_profit'),
      'gross_margin', cc_private.latest_week_value(wd, 'gross_margin'),
      'labor_pct_sales', cc_private.latest_week_value(wd, 'labor_pct_sales'),
      'ap_outstanding', coalesce(
        case when snap ? 'ap_total' then (snap ->> 'ap_total')::numeric end,
        case when snap ? 'ap_open_bills' then (snap ->> 'ap_open_bills')::numeric end
      )
    );
  end if;
  return out;
end;
$$;

revoke all on function public.cc_weekly_huddle() from public, anon;
grant execute on function public.cc_weekly_huddle() to authenticated;

alter table public.crm_deals add column if not exists thank_you_sent boolean not null default false;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'cc-week-history-monday') then
    perform cron.unschedule('cc-week-history-monday');
  end if;
  perform cron.schedule('cc-week-history-monday', '0 12 * * 1', 'select public.cc_save_week_snapshot()');
end;
$$;
