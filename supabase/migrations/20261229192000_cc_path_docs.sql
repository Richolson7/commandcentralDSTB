-- Owner-only plan documents for the Growth Path tab.
-- Files stay in this private table. They are not stored on GitHub Pages.
-- Only the Command Center owner can read a row.

create table if not exists public.cc_path_docs (
  doc_key text primary key,
  title text not null,
  filename text not null,
  mime text not null,
  audience text not null default 'owner' check (audience in ('owner', 'team')),
  content_b64 text not null,
  updated_at timestamptz not null default now(),
  constraint cc_path_docs_key check (doc_key ~ '^[a-z0-9-]{2,80}$'),
  constraint cc_path_docs_filename check (char_length(filename) between 3 and 180)
);

comment on table public.cc_path_docs is
  'Owner-only 2027 plan files for the Path tab. Not published with the GitHub Pages site.';

alter table public.cc_path_docs enable row level security;

drop policy if exists cc_path_docs_owner_select on public.cc_path_docs;
create policy cc_path_docs_owner_select on public.cc_path_docs
  for select to authenticated
  using ((select cc_private.caller_role()) = 'owner');

drop policy if exists cc_path_docs_owner_write on public.cc_path_docs;
create policy cc_path_docs_owner_write on public.cc_path_docs
  for insert to authenticated
  with check ((select cc_private.caller_role()) = 'owner');

drop policy if exists cc_path_docs_owner_update on public.cc_path_docs;
create policy cc_path_docs_owner_update on public.cc_path_docs
  for update to authenticated
  using ((select cc_private.caller_role()) = 'owner')
  with check ((select cc_private.caller_role()) = 'owner');

revoke all on table public.cc_path_docs from public, anon, authenticated;
grant select, insert, update on table public.cc_path_docs to authenticated, service_role;
