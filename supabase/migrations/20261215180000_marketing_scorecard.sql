-- Marketing scorecard for the Command Center.
-- New tables only. Does not alter, update, or delete existing business rows,
-- the CRM, or the L10 hub.
-- The one write to an existing table is a new cc_section_visibility key
-- ('marketing', allowlist). on conflict do nothing, so a later run keeps
-- a visibility choice Rich already saved.
-- Re-running does not reset weekly rows or checklist status.

insert into public.cc_section_visibility (section_key, visibility)
values ('marketing', 'allowlist')
on conflict (section_key) do nothing;

create or replace function cc_private.can_see_section(p_section text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select cc_private.is_allowlisted()
    and (
      cc_private.caller_role() = 'owner'
      or exists (
        select 1
        from public.cc_section_visibility v
        where v.section_key = p_section
          and v.visibility = 'allowlist'
      )
    );
$$;

revoke all on function cc_private.can_see_section(text) from public, anon;
grant execute on function cc_private.can_see_section(text) to authenticated, service_role;

create table if not exists public.mkt_weekly_scorecard (
  week_of date primary key,
  walks_linkedin integer,
  walks_website integer,
  walks_email integer,
  walks_google_ai integer,
  walks_fb_ig integer,
  walks_marketplace integer,
  posts_linkedin_company integer,
  posts_linkedin_profile integer,
  posts_fb_ig integer,
  posts_gbp integer,
  posts_video integer,
  blog_shipped boolean,
  rhythm_monday boolean,
  rhythm_tuesday boolean,
  rhythm_wednesday boolean,
  rhythm_thursday boolean,
  rhythm_friday boolean,
  rhythm_ai_fix boolean,
  rhythm_brief boolean,
  linkedin_engagement integer,
  replies integer,
  replies_sent integer,
  form_fills integer,
  website_sessions integer,
  organic_visits integer,
  gbp_views integer,
  google_reviews integer,
  linkedin_followers integer,
  linkedin_impressions integer,
  linkedin_mqls integer,
  email_open_rate numeric(5,2),
  marketing_revenue numeric(12,2),
  notes text,
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_week_monday check (extract(isodow from week_of) = 1),
  constraint mkt_week_notes_len check (notes is null or char_length(notes) <= 2000),
  constraint mkt_week_counts_ok check (
    (walks_linkedin is null or (walks_linkedin >= 0 and walks_linkedin <= 500))
    and (walks_website is null or (walks_website >= 0 and walks_website <= 500))
    and (walks_email is null or (walks_email >= 0 and walks_email <= 500))
    and (walks_google_ai is null or (walks_google_ai >= 0 and walks_google_ai <= 500))
    and (walks_fb_ig is null or (walks_fb_ig >= 0 and walks_fb_ig <= 500))
    and (walks_marketplace is null or (walks_marketplace >= 0 and walks_marketplace <= 500))
    and (posts_linkedin_company is null or (posts_linkedin_company >= 0 and posts_linkedin_company <= 50))
    and (posts_linkedin_profile is null or (posts_linkedin_profile >= 0 and posts_linkedin_profile <= 50))
    and (posts_fb_ig is null or (posts_fb_ig >= 0 and posts_fb_ig <= 50))
    and (posts_gbp is null or (posts_gbp >= 0 and posts_gbp <= 50))
    and (posts_video is null or (posts_video >= 0 and posts_video <= 50))
    and (linkedin_engagement is null or (linkedin_engagement >= 0 and linkedin_engagement <= 100000))
    and (replies is null or (replies >= 0 and replies <= 100000))
    and (replies_sent is null or (replies_sent >= 0 and replies_sent <= 100000))
    and (form_fills is null or (form_fills >= 0 and form_fills <= 100000))
    and (website_sessions is null or (website_sessions >= 0 and website_sessions <= 10000000))
    and (organic_visits is null or (organic_visits >= 0 and organic_visits <= 10000000))
    and (gbp_views is null or (gbp_views >= 0 and gbp_views <= 10000000))
    and (google_reviews is null or (google_reviews >= 0 and google_reviews <= 100000))
    and (linkedin_followers is null or (linkedin_followers >= 0 and linkedin_followers <= 10000000))
    and (linkedin_impressions is null or (linkedin_impressions >= 0 and linkedin_impressions <= 100000000))
    and (linkedin_mqls is null or (linkedin_mqls >= 0 and linkedin_mqls <= 100000))
    and (email_open_rate is null or (email_open_rate >= 0 and email_open_rate <= 100))
    and (marketing_revenue is null or (marketing_revenue >= 0 and marketing_revenue <= 100000000))
  )
);

comment on table public.mkt_weekly_scorecard is
  'One Monday-start week of the marketing scorecard. Allowlisted Command Center users who can see the marketing section.';
comment on column public.mkt_weekly_scorecard.website_sessions is
  'Manual placeholder for GA4 sessions. Property 570057647. Measurement ID G-SMBRYWWZH9. No server-side GA4 read in this repo.';
comment on column public.mkt_weekly_scorecard.walks_linkedin is
  'Marketing-sourced free line walks from LinkedIn. Part of the Q1 2027 rock (26 by Mar 31, 2027).';

create table if not exists public.mkt_ai_visibility (
  id bigint generated always as identity primary key,
  checked_on date not null,
  platform text not null,
  question_key text not null,
  showed_up boolean,
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_ai_platform check (
    platform in ('web_search', 'chatgpt', 'gemini', 'perplexity', 'copilot', 'google_ai_overviews')
  ),
  constraint mkt_ai_question_key check (
    question_key in (
      'packaging-supplier-river-falls',
      'stretch-wrap-river-falls',
      'vmi-wisconsin',
      'stretch-film-wisconsin',
      'vmi-minnesota',
      'custom-pallets-twin-cities',
      'flexible-packaging-wisconsin',
      'best-packaging-supplier-wisconsin',
      'packaging-distributor-minnesota-vmi',
      'twin-cities-own-trucks'
    )
  ),
  constraint mkt_ai_unique unique (checked_on, platform, question_key)
);

comment on table public.mkt_ai_visibility is
  'Monthly AI-search checks. Baseline is web search on 2026-12-14: 3 of 10 non-brand questions. AI answers were not tested.';

create table if not exists public.mkt_keywords (
  id bigint generated always as identity primary key,
  phrase text not null,
  sort_order integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_keywords_phrase_len check (char_length(btrim(phrase)) between 2 and 180),
  constraint mkt_keywords_phrase_unique unique (phrase)
);

create table if not exists public.mkt_keyword_ranks (
  id bigint generated always as identity primary key,
  keyword_id bigint not null references public.mkt_keywords (id) on delete cascade,
  checked_on date not null,
  position integer,
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_rank_position check (position is null or (position >= 1 and position <= 100)),
  constraint mkt_rank_unique unique (keyword_id, checked_on)
);

comment on table public.mkt_keyword_ranks is
  'Monthly Google position for a target keyword. Null position means not tracked. No Search Console positions are invented here.';

create table if not exists public.mkt_fix_checklist (
  id integer primary key,
  sort_order integer not null,
  title text not null,
  effort text,
  needs_ok text,
  status text not null default 'open',
  status_on date,
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_fix_status check (status in ('open', 'in_progress', 'done', 'skipped')),
  constraint mkt_fix_title_len check (char_length(title) between 1 and 500)
);

comment on table public.mkt_fix_checklist is
  'The 10 AI-search fixes from the marketing plan, in order. Status and date are the only fields the app updates.';

create table if not exists public.mkt_plan_checklist (
  item_key text primary key,
  group_key text not null,
  sort_order integer not null,
  when_label text not null,
  title text not null,
  needs_ok text,
  meta text,
  status text not null default 'open',
  status_on date,
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_plan_group check (group_key in ('ready', 'milestone', 'rhythm')),
  constraint mkt_plan_status check (status in ('open', 'in_progress', 'done', 'skipped')),
  constraint mkt_plan_title_len check (char_length(title) between 1 and 800)
);

comment on table public.mkt_plan_checklist is
  '90-day plan (Dec 7 to Mar 7) and the fixed weekly rhythm. Rhythm status for a given week is also stored on mkt_weekly_scorecard.';

create or replace function cc_private.touch_mkt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') in ('authenticated', 'anon') then
    if not cc_private.can_see_section('marketing') then
      raise exception 'not allowlisted' using errcode = '42501';
    end if;
    new.updated_by := lower(coalesce(auth.jwt() ->> 'email', ''));
  end if;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function cc_private.touch_mkt() from public, anon, authenticated;

drop trigger if exists mkt_weekly_touch on public.mkt_weekly_scorecard;
create trigger mkt_weekly_touch
  before insert or update on public.mkt_weekly_scorecard
  for each row execute function cc_private.touch_mkt();

drop trigger if exists mkt_ai_touch on public.mkt_ai_visibility;
create trigger mkt_ai_touch
  before insert or update on public.mkt_ai_visibility
  for each row execute function cc_private.touch_mkt();

drop trigger if exists mkt_keywords_touch on public.mkt_keywords;
create trigger mkt_keywords_touch
  before insert or update on public.mkt_keywords
  for each row execute function cc_private.touch_mkt();

drop trigger if exists mkt_ranks_touch on public.mkt_keyword_ranks;
create trigger mkt_ranks_touch
  before insert or update on public.mkt_keyword_ranks
  for each row execute function cc_private.touch_mkt();

drop trigger if exists mkt_fix_touch on public.mkt_fix_checklist;
create trigger mkt_fix_touch
  before insert or update on public.mkt_fix_checklist
  for each row execute function cc_private.touch_mkt();

drop trigger if exists mkt_plan_touch on public.mkt_plan_checklist;
create trigger mkt_plan_touch
  before insert or update on public.mkt_plan_checklist
  for each row execute function cc_private.touch_mkt();

alter table public.mkt_weekly_scorecard enable row level security;
alter table public.mkt_ai_visibility enable row level security;
alter table public.mkt_keywords enable row level security;
alter table public.mkt_keyword_ranks enable row level security;
alter table public.mkt_fix_checklist enable row level security;
alter table public.mkt_plan_checklist enable row level security;

drop policy if exists mkt_weekly_select on public.mkt_weekly_scorecard;
create policy mkt_weekly_select on public.mkt_weekly_scorecard
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_weekly_insert on public.mkt_weekly_scorecard;
create policy mkt_weekly_insert on public.mkt_weekly_scorecard
  for insert to authenticated
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_weekly_update on public.mkt_weekly_scorecard;
create policy mkt_weekly_update on public.mkt_weekly_scorecard
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_weekly_delete on public.mkt_weekly_scorecard;
create policy mkt_weekly_delete on public.mkt_weekly_scorecard
  for delete to authenticated
  using ((select cc_private.can_see_section('marketing')));

drop policy if exists mkt_ai_select on public.mkt_ai_visibility;
create policy mkt_ai_select on public.mkt_ai_visibility
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ai_insert on public.mkt_ai_visibility;
create policy mkt_ai_insert on public.mkt_ai_visibility
  for insert to authenticated
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ai_update on public.mkt_ai_visibility;
create policy mkt_ai_update on public.mkt_ai_visibility
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ai_delete on public.mkt_ai_visibility;
create policy mkt_ai_delete on public.mkt_ai_visibility
  for delete to authenticated
  using ((select cc_private.can_see_section('marketing')));

drop policy if exists mkt_keywords_select on public.mkt_keywords;
create policy mkt_keywords_select on public.mkt_keywords
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_keywords_insert on public.mkt_keywords;
create policy mkt_keywords_insert on public.mkt_keywords
  for insert to authenticated
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_keywords_update on public.mkt_keywords;
create policy mkt_keywords_update on public.mkt_keywords
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));

drop policy if exists mkt_ranks_select on public.mkt_keyword_ranks;
create policy mkt_ranks_select on public.mkt_keyword_ranks
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ranks_insert on public.mkt_keyword_ranks;
create policy mkt_ranks_insert on public.mkt_keyword_ranks
  for insert to authenticated
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ranks_update on public.mkt_keyword_ranks;
create policy mkt_ranks_update on public.mkt_keyword_ranks
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ranks_delete on public.mkt_keyword_ranks;
create policy mkt_ranks_delete on public.mkt_keyword_ranks
  for delete to authenticated
  using ((select cc_private.can_see_section('marketing')));

drop policy if exists mkt_fix_select on public.mkt_fix_checklist;
create policy mkt_fix_select on public.mkt_fix_checklist
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_fix_update on public.mkt_fix_checklist;
create policy mkt_fix_update on public.mkt_fix_checklist
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));

drop policy if exists mkt_plan_select on public.mkt_plan_checklist;
create policy mkt_plan_select on public.mkt_plan_checklist
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_plan_update on public.mkt_plan_checklist;
create policy mkt_plan_update on public.mkt_plan_checklist
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));

revoke all on table public.mkt_weekly_scorecard from public, anon, authenticated, service_role;
revoke all on table public.mkt_ai_visibility from public, anon, authenticated, service_role;
revoke all on table public.mkt_keywords from public, anon, authenticated, service_role;
revoke all on table public.mkt_keyword_ranks from public, anon, authenticated, service_role;
revoke all on table public.mkt_fix_checklist from public, anon, authenticated, service_role;
revoke all on table public.mkt_plan_checklist from public, anon, authenticated, service_role;

grant select, insert, update, delete on table public.mkt_weekly_scorecard to authenticated, service_role;
grant select, insert, update, delete on table public.mkt_ai_visibility to authenticated, service_role;
grant select, insert, update on table public.mkt_keywords to authenticated, service_role;
grant select, insert, update, delete on table public.mkt_keyword_ranks to authenticated, service_role;
grant select, update (status, status_on) on table public.mkt_fix_checklist to authenticated;
grant select, update on table public.mkt_fix_checklist to service_role;
grant select, update (status, status_on) on table public.mkt_plan_checklist to authenticated;
grant select, update on table public.mkt_plan_checklist to service_role;

grant usage, select on sequence public.mkt_ai_visibility_id_seq to authenticated, service_role;
grant usage, select on sequence public.mkt_keywords_id_seq to authenticated, service_role;
grant usage, select on sequence public.mkt_keyword_ranks_id_seq to authenticated, service_role;

insert into public.mkt_ai_visibility (checked_on, platform, question_key, showed_up)
values
  ('2026-12-14', 'web_search', 'packaging-supplier-river-falls', true),
  ('2026-12-14', 'web_search', 'stretch-wrap-river-falls', true),
  ('2026-12-14', 'web_search', 'vmi-wisconsin', true),
  ('2026-12-14', 'web_search', 'stretch-film-wisconsin', false),
  ('2026-12-14', 'web_search', 'vmi-minnesota', false),
  ('2026-12-14', 'web_search', 'custom-pallets-twin-cities', false),
  ('2026-12-14', 'web_search', 'flexible-packaging-wisconsin', false),
  ('2026-12-14', 'web_search', 'best-packaging-supplier-wisconsin', false),
  ('2026-12-14', 'web_search', 'packaging-distributor-minnesota-vmi', false),
  ('2026-12-14', 'web_search', 'twin-cities-own-trucks', false)
on conflict (checked_on, platform, question_key) do nothing;

insert into public.mkt_keywords (phrase, sort_order)
values
  ('packaging supplier River Falls WI', 1),
  ('stretch wrap supplier River Falls Wisconsin', 2),
  ('vendor managed inventory packaging Wisconsin', 3),
  ('stretch film supplier Wisconsin', 4),
  ('vendor managed inventory packaging Minnesota', 5),
  ('custom pallets Twin Cities', 6),
  ('flexible packaging supplier Wisconsin', 7),
  ('best packaging supplier Wisconsin manufacturers', 8),
  ('packaging distributor Minnesota manufacturers VMI', 9),
  ('packaging supplier Twin Cities with own delivery trucks', 10)
on conflict (phrase) do nothing;

insert into public.mkt_fix_checklist (id, sort_order, title, effort, needs_ok, status)
values
  (1, 1, 'Turn on GA4, Search Console and Bing Webmaster for drivensol.com. Submit the sitemap. Same ask as the plan''s existing GA4 item.', 'About 1 hour', 'Yes', 'open'),
  (2, 2, 'Confirm the facts every listing needs: street address (or service-area only), delivery area, legal name vs Driven Solutions, and the right LinkedIn, Facebook and Instagram links. Brain Section 4 is still blank.', '15 minutes', 'Yes. Rich to confirm.', 'open'),
  (3, 3, 'Finish Google Business Profile. Open Bing Places and Apple Business Connect with the same facts. Free.', '2 to 3 hours over a week or two', 'Yes', 'open'),
  (4, 4, 'FAQ blocks on Home, VMI, Custom Pallets, Stretch Wrap and Services. 5 to 6 real questions each, a direct answer in the first sentence. Facts from the Brain only. No made-up numbers.', 'About 1 hour a page to draft', 'Yes, per page', 'open'),
  (5, 5, 'Schema: add LocalBusiness with the address and service area, FAQPage on the FAQ pages, and fix the sameAs links. Whether GoDaddy lets us add custom schema is still unconfirmed.', '1 to 2 hours', 'Yes', 'open'),
  (6, 6, 'Publish the December blog and the customer portal post. Add /blog to the sitemap. Each has an FAQ at the bottom. The December blog is not approved and not published. It waits on Rich saying publish the blog.', '30 minutes each', 'Yes. The December blog waits on Rich saying publish the blog. The portal post is a new draft.', 'open'),
  (7, 7, 'Get real Google reviews: Day 30 and Day 90 asks per Section 8. Reviews feed GBP and AI answers. Real customers only. No incentives that cost money.', '10 minutes per ask', 'Yes, wording and each send', 'open'),
  (8, 8, 'Free directory listings with the exact same name, address and phone: Thomasnet free tier, BBB, Yelp for Business, River Falls and Twin Cities chambers, MacRAE''s, industry lists. Free tiers only.', 'About 30 minutes each', 'Yes, per account. Anything that costs money stops there.', 'open'),
  (9, 9, 'LinkedIn company page: rewrite About and specialties with the words buyers use (packaging, stretch film, pallets, VMI, in-house delivery, WI and MN). Refresh llms.txt to match.', '1 hour', 'Yes', 'open'),
  (10, 10, 'Monthly AI visibility check. Run the 10 test questions in each AI tool and record who gets named.', 'About 45 minutes a month', 'No, it''s read only', 'open')
on conflict (id) do nothing;

insert into public.mkt_plan_checklist (item_key, group_key, sort_order, when_label, title, needs_ok, meta, status, status_on)
values
  ('blog-approved', 'ready', 1, 'Ready now', 'December blog waits on Rich saying publish the blog', 'Needs Rich to say publish the blog', 'The Dec 1 approval expired. Not approved and not published.', 'open', null),
  ('live-video-scheduled', 'ready', 2, 'Ready now', 'Live video announcement and reminder scheduled', null, 'Mon Dec 7 and Thu Dec 10', 'done', null),
  ('ga4-gsc-bing', 'ready', 3, 'Ready now', 'Turn on GA4, Search Console and Bing Webmaster for drivensol.com', 'Needs Rich''s OK', 'Needs Rich''s OK', 'open', null),
  ('confirm-facts', 'ready', 4, 'Ready now', 'Rich confirms street address, delivery area, legal name and social links (Section 10)', 'Rich to confirm', 'Rich to confirm', 'open', null),
  ('publish-dec-blog', 'ready', 5, 'Ready now', 'Publish the December blog', 'Needs Rich''s OK', 'Needs Rich''s OK', 'open', null),
  ('line-walk-page', 'ready', 6, 'Ready now', 'Line walk offer page and CTA on drivensol.com (shown to Rich before it goes live)', 'Needs Rich''s OK', 'Needs Rich''s OK', 'open', null),
  ('target-list', 'ready', 7, 'Week 1', 'Target list started by driven-lead', null, 'Week 1', 'open', null),
  ('nurture-draft', 'ready', 8, 'Week 2', 'New-lead nurture sequence drafted', null, 'Week 2', 'open', null),
  ('week-1', 'milestone', 9, 'Week 1, Dec 7 to 13', 'Dec 7 L10: Rich OKs this plan and we count line walks for the first time. Set up GA4 and Search Console. Publish the December blog. Live video Thu Dec 10, 11:30 AM Central. driven-lead starts the target list. Draft the line walk offer page and CTA.', 'GA4 and Search Console setup, December blog publish, plan', null, 'open', null),
  ('week-2', 'milestone', 10, 'Week 2, Dec 14 to 20', 'FB and IG post Monday through Friday, 5 a week. First 25 target accounts named. Line walk page copy to Rich. Cut clips from the live. Draft the new-lead nurture sequence (4 emails). AI search: GA4, Search Console and Bing Webmaster, and Rich confirms the address and listing facts (Section 10).', 'Line walk page copy, nurture emails, analytics, listing facts', null, 'open', null),
  ('weeks-3-4', 'milestone', 11, 'Weeks 3 and 4, Dec 21 to Jan 3', 'Light holiday weeks. Draft January''s batch, blog and carousel. Baseline numbers ready for the Jan 4 L10. AI search: December blog live, FAQ blocks drafted.', 'January batch, FAQ drafts', null, 'open', null),
  ('weeks-5-8', 'milestone', 12, 'Weeks 5 to 8, Jan 4 to 31', 'Target list reaches about 100 (WI and MN). Rich''s daily comments start. Line walk page and CTA live. New-lead nurture sequence live. First Driven Brief. January blog. Jan 4 L10: set the real weekly line walk target. AI search: GBP, Bing Places and Apple listing, FAQs live, schema.', 'Page go-live, first email sends, listings, FAQs, schema', null, 'open', null),
  ('weeks-9-12', 'milestone', 13, 'Weeks 9 to 12, Feb 1 to 28', 'Feb theme: reliability and vendor consolidation. Dormant-prospect sequence starts, checked against driven-lead. GBP complete. First real case study only if Rich approves a real one. Feb 1 L10 review. AI search: LinkedIn About pass, free directory listings, review asks, first monthly AI check.', 'Dormant-prospect emails, directories, review asks', null, 'open', null),
  ('week-13', 'milestone', 14, 'Week 13, Mar 1 to 7', 'Mar 1 L10: keep, cut or change by channel, based on 12 weeks of numbers. March theme: sustainability and MN packaging law. Plan the next 90 days. AI check vs the Dec baseline.', 'Next 90-day plan', null, 'open', null)
on conflict (item_key) do nothing;

notify pgrst, 'reload schema';
