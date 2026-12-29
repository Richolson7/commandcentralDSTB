-- Search and Reviews on the Marketing tab.
-- Adds the weekly ranking columns the rankings routine writes, and a
-- Google Business Profile review log. Existing ranking columns stay so a
-- row written in the earlier shape still reads.

alter table public.mkt_google_rankings
  alter column location drop not null,
  alter column result_type drop not null;

alter table public.mkt_google_rankings
  add column if not exists week_of date,
  add column if not exists town text,
  add column if not exists engine text,
  add column if not exists map_pack_pos integer,
  add column if not exists organic_pos integer,
  add column if not exists notes text;

alter table public.mkt_google_rankings
  drop constraint if exists mkt_google_town_len,
  drop constraint if exists mkt_google_engine_len,
  drop constraint if exists mkt_google_map_pack_pos,
  drop constraint if exists mkt_google_organic_pos,
  drop constraint if exists mkt_google_notes_len;

alter table public.mkt_google_rankings
  add constraint mkt_google_town_len check (town is null or char_length(btrim(town)) between 2 and 80),
  add constraint mkt_google_engine_len check (engine is null or char_length(btrim(engine)) between 2 and 40),
  add constraint mkt_google_map_pack_pos check (map_pack_pos is null or (map_pack_pos >= 1 and map_pack_pos <= 100)),
  add constraint mkt_google_organic_pos check (organic_pos is null or (organic_pos >= 1 and organic_pos <= 100)),
  add constraint mkt_google_notes_len check (notes is null or char_length(notes) <= 2000);

create unique index if not exists mkt_google_rankings_week_uidx
  on public.mkt_google_rankings (week_of, keyword, town, engine)
  where week_of is not null and town is not null and engine is not null;

create index if not exists mkt_google_rankings_week_idx
  on public.mkt_google_rankings (week_of desc, keyword, town);

comment on table public.mkt_google_rankings is
  'One weekly Google check. Write week_of, keyword, town, engine, map_pack_pos, organic_pos, and notes. A null position means checked and not ranked.';
comment on column public.mkt_google_rankings.week_of is
  'Monday of the check week.';
comment on column public.mkt_google_rankings.keyword is
  'Product category or search phrase, such as custom packaging.';
comment on column public.mkt_google_rankings.town is
  'Town searched, such as River Falls.';
comment on column public.mkt_google_rankings.engine is
  'Search engine. Weekly Google checks use google.';
comment on column public.mkt_google_rankings.map_pack_pos is
  'Google map pack position. Null means not ranked.';
comment on column public.mkt_google_rankings.organic_pos is
  'Google organic position. Null means not ranked.';
comment on column public.mkt_google_rankings.notes is
  'Optional note from the check.';

create table if not exists public.mkt_gbp_reviews (
  week_of date primary key,
  checked_on date not null,
  rating numeric(2, 1),
  review_count integer not null,
  notes text,
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_gbp_reviews_monday check (extract(dow from week_of) = 1),
  constraint mkt_gbp_reviews_rating check (rating is null or (rating >= 0 and rating <= 5)),
  constraint mkt_gbp_reviews_count check (review_count >= 0),
  constraint mkt_gbp_reviews_notes_len check (notes is null or char_length(notes) <= 2000)
);

comment on table public.mkt_gbp_reviews is
  'One Google Business Profile review snapshot per Monday week. rating is stars, review_count is the total reviews.';
comment on column public.mkt_gbp_reviews.week_of is
  'Monday of the review week.';
comment on column public.mkt_gbp_reviews.checked_on is
  'Day the rating and count were read.';
comment on column public.mkt_gbp_reviews.rating is
  'Google Business Profile star rating.';
comment on column public.mkt_gbp_reviews.review_count is
  'Total Google reviews on the profile.';

drop trigger if exists mkt_gbp_reviews_touch on public.mkt_gbp_reviews;
create trigger mkt_gbp_reviews_touch
  before insert or update on public.mkt_gbp_reviews
  for each row execute function cc_private.touch_mkt();

alter table public.mkt_gbp_reviews enable row level security;

drop policy if exists mkt_gbp_reviews_select on public.mkt_gbp_reviews;
create policy mkt_gbp_reviews_select on public.mkt_gbp_reviews
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_gbp_reviews_insert on public.mkt_gbp_reviews;
create policy mkt_gbp_reviews_insert on public.mkt_gbp_reviews
  for insert to authenticated
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_gbp_reviews_update on public.mkt_gbp_reviews;
create policy mkt_gbp_reviews_update on public.mkt_gbp_reviews
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_gbp_reviews_delete on public.mkt_gbp_reviews;
create policy mkt_gbp_reviews_delete on public.mkt_gbp_reviews
  for delete to authenticated
  using ((select cc_private.can_see_section('marketing')));

revoke all on table public.mkt_gbp_reviews from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.mkt_gbp_reviews to authenticated, service_role;

insert into public.mkt_gbp_reviews (week_of, checked_on, rating, review_count, notes)
values ('2026-12-28', '2026-12-29', 5.0, 3, 'Baseline as of Dec 29, 2026.')
on conflict (week_of) do nothing;
