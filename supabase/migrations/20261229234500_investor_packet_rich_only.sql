-- Investor packet rows are readable only by Rich's signed-in email.
-- The packet figures and Drive file ids stay in cc_content, not in this file.
drop policy if exists cc_content_investor_rich on public.cc_content;
create policy cc_content_investor_rich
on public.cc_content
as restrictive
for select
to authenticated
using (
  section_key <> 'investor_packet'
  or lower(coalesce(auth.jwt() ->> 'email', '')) = 'rich@drivensol.com'
);
