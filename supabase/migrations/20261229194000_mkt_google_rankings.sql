-- Google organic and local-pack rankings for the Marketing tab.
-- Empty on purpose. Baseline and weekly checks are filled from outside this page.
-- Same RLS as the other marketing tables.

create table if not exists public.mkt_google_rankings (
  id bigint generated always as identity primary key,
  keyword text not null,
  location text not null,
  result_type text not null,
  position integer,
  url text,
  checked_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_google_keyword_len check (char_length(btrim(keyword)) between 2 and 180),
  constraint mkt_google_location_len check (char_length(btrim(location)) between 2 and 80),
  constraint mkt_google_result_type check (result_type in ('organic', 'local')),
  constraint mkt_google_position check (position is null or (position >= 1 and position <= 100)),
  constraint mkt_google_url_len check (url is null or char_length(url) <= 500),
  constraint mkt_google_unique unique (keyword, location, result_type, checked_at)
);

create index if not exists mkt_google_rankings_lookup_idx
  on public.mkt_google_rankings (keyword, location, result_type, checked_at desc);

comment on table public.mkt_google_rankings is
  'One Google check: keyword, area, organic or local pack, position, URL, and when it was checked.';

drop trigger if exists mkt_google_rankings_touch on public.mkt_google_rankings;
create trigger mkt_google_rankings_touch
  before insert or update on public.mkt_google_rankings
  for each row execute function cc_private.touch_mkt();

alter table public.mkt_google_rankings enable row level security;

drop policy if exists mkt_google_select on public.mkt_google_rankings;
create policy mkt_google_select on public.mkt_google_rankings
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_google_insert on public.mkt_google_rankings;
create policy mkt_google_insert on public.mkt_google_rankings
  for insert to authenticated
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_google_update on public.mkt_google_rankings;
create policy mkt_google_update on public.mkt_google_rankings
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_google_delete on public.mkt_google_rankings;
create policy mkt_google_delete on public.mkt_google_rankings
  for delete to authenticated
  using ((select cc_private.can_see_section('marketing')));

revoke all on table public.mkt_google_rankings from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.mkt_google_rankings to authenticated, service_role;
grant usage, select on sequence public.mkt_google_rankings_id_seq to authenticated, service_role;
