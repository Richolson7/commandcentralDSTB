-- Per-engine AI search visibility for the Marketing tab.
-- New table only. Does not alter mkt_ai_visibility, keyword ranks, or other
-- marketing rows. Same RLS as the other marketing tables: allowlisted
-- Command Center users who can see the marketing section.
-- Empty on purpose. Checks are filled from outside this page.

create table if not exists public.mkt_ai_engine_visibility (
  id bigint generated always as identity primary key,
  prompt text not null,
  engine text not null,
  mentioned boolean,
  position integer,
  competitors text[] not null default '{}',
  snippet text,
  checked_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint mkt_ai_engine_prompt_len check (char_length(btrim(prompt)) between 2 and 240),
  constraint mkt_ai_engine_name check (
    engine in ('chatgpt', 'claude', 'grok', 'gemini', 'perplexity', 'google_ai_overview')
  ),
  constraint mkt_ai_engine_position check (position is null or (position >= 1 and position <= 50)),
  constraint mkt_ai_engine_snippet_len check (snippet is null or char_length(snippet) <= 2000),
  constraint mkt_ai_engine_unique unique (prompt, engine, checked_at)
);

create index if not exists mkt_ai_engine_prompt_checked_idx
  on public.mkt_ai_engine_visibility (prompt, engine, checked_at desc);

comment on table public.mkt_ai_engine_visibility is
  'One AI-engine check for a packaging prompt: whether Driven Solutions is mentioned, its position, competitors named, a snippet, and when it was checked.';

drop trigger if exists mkt_ai_engine_touch on public.mkt_ai_engine_visibility;
create trigger mkt_ai_engine_touch
  before insert or update on public.mkt_ai_engine_visibility
  for each row execute function cc_private.touch_mkt();

alter table public.mkt_ai_engine_visibility enable row level security;

drop policy if exists mkt_ai_engine_select on public.mkt_ai_engine_visibility;
create policy mkt_ai_engine_select on public.mkt_ai_engine_visibility
  for select to authenticated
  using ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ai_engine_insert on public.mkt_ai_engine_visibility;
create policy mkt_ai_engine_insert on public.mkt_ai_engine_visibility
  for insert to authenticated
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ai_engine_update on public.mkt_ai_engine_visibility;
create policy mkt_ai_engine_update on public.mkt_ai_engine_visibility
  for update to authenticated
  using ((select cc_private.can_see_section('marketing')))
  with check ((select cc_private.can_see_section('marketing')));
drop policy if exists mkt_ai_engine_delete on public.mkt_ai_engine_visibility;
create policy mkt_ai_engine_delete on public.mkt_ai_engine_visibility
  for delete to authenticated
  using ((select cc_private.can_see_section('marketing')));

revoke all on table public.mkt_ai_engine_visibility from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.mkt_ai_engine_visibility to authenticated, service_role;
grant usage, select on sequence public.mkt_ai_engine_visibility_id_seq to authenticated, service_role;
