-- Dec 15 plan corrections for rows already seeded by marketing_scorecard.
-- Facebook and Instagram are 5 posts a week, Monday through Friday.
-- The weekly batch is drafted and approved on Friday, not Monday.
-- The December blog approval expired. That plan item is open.
-- Does not replace cc_private.can_see_section. Does not change other sections,
-- the CRM, or the L10 hub.

update public.mkt_plan_checklist
set
  title = 'December blog waits on Rich saying publish the blog',
  needs_ok = 'Needs Rich to say publish the blog',
  meta = 'The Dec 1 approval expired. Not approved and not published.',
  status = 'open',
  status_on = null
where item_key = 'blog-approved';

update public.mkt_plan_checklist
set title = 'FB and IG post Monday through Friday, 5 a week. First 25 target accounts named. Line walk page copy to Rich. Cut clips from the live. Draft the new-lead nurture sequence (4 emails). AI search: GA4, Search Console and Bing Webmaster, and Rich confirms the address and listing facts (Section 10).'
where item_key = 'week-2';

update public.mkt_fix_checklist
set
  title = 'Publish the December blog and the customer portal post. Add /blog to the sitemap. Each has an FAQ at the bottom. The December blog is not approved and not published. It waits on Rich saying publish the blog.',
  needs_ok = 'Yes. The December blog waits on Rich saying publish the blog. The portal post is a new draft.'
where id = 6;
