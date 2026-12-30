/* Driven marketing tab.
   Plan figures only: Q1 2027 rock 26, gates 8 and 17, baseline revenue $1.8M,
   AI visibility baseline 3 of 10 on Dec 14, 2026. No pay, commission, or staffing. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCMarketing = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  var ROCK_GOAL = 26;
  var BASELINE_REVENUE = '$1.8M';
  var GA4_PROPERTY = '570057647';
  var GA4_MEASUREMENT = 'G-SMBRYWWZH9';
  var GATES = [
    { date: '2027-01-01', walks: 0 },
    { date: '2027-01-31', walks: 8 },
    { date: '2027-02-28', walks: 17 },
    { date: '2027-03-31', walks: 26 }
  ];

  var QUESTIONS = [
    { key: 'packaging-supplier-river-falls', text: 'packaging supplier River Falls WI', baseline: true },
    { key: 'stretch-wrap-river-falls', text: 'stretch wrap supplier River Falls Wisconsin', baseline: true },
    { key: 'vmi-wisconsin', text: 'vendor managed inventory packaging Wisconsin', baseline: true },
    { key: 'stretch-film-wisconsin', text: 'stretch film supplier Wisconsin', baseline: false },
    { key: 'vmi-minnesota', text: 'vendor managed inventory packaging Minnesota', baseline: false },
    { key: 'custom-pallets-twin-cities', text: 'custom pallets Twin Cities', baseline: false },
    { key: 'flexible-packaging-wisconsin', text: 'flexible packaging supplier Wisconsin', baseline: false },
    { key: 'best-packaging-supplier-wisconsin', text: 'best packaging supplier Wisconsin manufacturers', baseline: false },
    { key: 'packaging-distributor-minnesota-vmi', text: 'packaging distributor Minnesota manufacturers VMI', baseline: false },
    { key: 'twin-cities-own-trucks', text: 'packaging supplier Twin Cities with own delivery trucks', baseline: false }
  ];

  var PLATFORMS = [
    { key: 'chatgpt', label: 'ChatGPT' },
    { key: 'gemini', label: 'Gemini' },
    { key: 'perplexity', label: 'Perplexity' },
    { key: 'copilot', label: 'Copilot' },
    { key: 'google_ai_overviews', label: 'Google AI Overviews' }
  ];

  var ENGINE_PROMPTS = [
    'best custom packaging supplier near River Falls WI',
    'who makes custom wood crates in western Wisconsin',
    'stretch film supplier Twin Cities',
    'packaging supplier River Falls WI',
    'custom pallets Twin Cities',
    'vendor managed inventory packaging Wisconsin'
  ];

  var ENGINES = [
    { key: 'chatgpt', label: 'ChatGPT' },
    { key: 'claude', label: 'Claude' },
    { key: 'grok', label: 'Grok' },
    { key: 'gemini', label: 'Gemini' },
    { key: 'perplexity', label: 'Perplexity' },
    { key: 'google_ai_overview', label: 'Google AI Overview' }
  ];

  var WALK_FIELDS = [
    { key: 'walks_linkedin', label: 'LinkedIn' },
    { key: 'walks_website', label: 'Website' },
    { key: 'walks_email', label: 'Email' },
    { key: 'walks_google_ai', label: 'Google / AI search' },
    { key: 'walks_fb_ig', label: 'Facebook / Instagram' },
    { key: 'walks_marketplace', label: 'Marketplace' }
  ];

  var POST_FIELDS = [
    { key: 'posts_linkedin_company', label: 'LinkedIn company', planned: 3, hint: 'Tue, Wed, Fri' },
    { key: 'posts_linkedin_profile', label: "Rich's profile", planned: 2, hint: 'Mon and Thu' },
    { key: 'posts_fb_ig', label: 'Facebook and Instagram', planned: 5, hint: 'Monday through Friday, next to LinkedIn. No link in the caption.' },
    { key: 'posts_gbp', label: 'Google Business Profile', planned: 1, hint: 'Monday' },
    { key: 'posts_video', label: 'Phone video', planned: 1, hint: 'One a week' }
  ];

  var RHYTHM = [
    { key: 'rhythm_monday', label: 'Monday', detail: 'Numbers reviewed right after L10. GBP post ships. Profile post 1 ships. Facebook and Instagram post, no link in the caption. This week\'s batch was approved on Friday.' },
    { key: 'rhythm_tuesday', label: 'Tuesday', detail: 'Company LinkedIn post. Facebook and Instagram post, no link in the caption. Monthly blog the first Tuesday.' },
    { key: 'rhythm_wednesday', label: 'Wednesday', detail: 'Company LinkedIn post. Facebook and Instagram post, no link in the caption. Weekly phone video shot.' },
    { key: 'rhythm_thursday', label: 'Thursday', detail: 'Profile post 2 plus the weekly video, cut for LinkedIn, Reels and Facebook. Facebook and Instagram post, no link in the caption.' },
    { key: 'rhythm_friday', label: 'Friday', detail: 'Company LinkedIn post. Facebook and Instagram post, no link in the caption. Friday read: comments, replies and form fills. Draft and approve next week\'s batch for Monday through Friday.' },
    { key: 'rhythm_ai_fix', label: 'Every week', detail: 'One AI-search fix, drafted into Friday\'s batch for the next Monday through Friday. Nothing on the site changes without an OK on that draft.' },
    { key: 'rhythm_brief', label: 'First Friday', detail: 'Monthly Driven Brief. Monthly AI visibility check goes in the numbers.' }
  ];

  var COUNT_FIELDS = [
    { key: 'linkedin_engagement', label: 'Target-account LinkedIn engagement', hint: 'Comments and profile views from named accounts. Not tracked yet. Set a floor after 4 weeks of counting.', max: 100000 },
    { key: 'replies', label: 'Replies', hint: 'Nurture and outreach. Not tracked yet.', max: 100000 },
    { key: 'replies_sent', label: 'Outreach sent', hint: 'So the reply rate can be read. Floor 3%, target 8%+.', max: 100000 },
    { key: 'form_fills', label: 'Website form fills', hint: 'Baseline: 10 in Nov 2 to Dec 1; 1 in Oct 3 to Nov 1; 15 since July. Floor 2, target 8+ a month.', max: 100000 },
    { key: 'website_sessions', label: 'Website sessions', hint: 'GA4 property ' + GA4_PROPERTY + ', measurement ID ' + GA4_MEASUREMENT + '. Type the number in. There is no server-side GA4 read yet.', max: 10000000, ga4: true },
    { key: 'organic_visits', label: 'Website organic visits', hint: 'Not tracked yet (no GA4). 10% growth a month; 500 a month by month 6.', max: 10000000 },
    { key: 'gbp_views', label: 'GBP views', hint: 'Not tracked yet. Floor 200, target 500+.', max: 10000000 },
    { key: 'google_reviews', label: 'Google reviews (total)', hint: 'Baseline is still to confirm. Target 10 by month 3; 40+ by month 12.', max: 100000 },
    { key: 'linkedin_followers', label: 'LinkedIn followers, company page', hint: 'Not tracked yet. 5% growth a month; 500 by month 6.', max: 10000000 },
    { key: 'linkedin_impressions', label: 'LinkedIn post impressions, average', hint: 'Not tracked yet. Floor 500; target 2,000+.', max: 100000000 },
    { key: 'linkedin_mqls', label: 'LinkedIn MQLs', hint: 'Not tracked yet. Floor 3; target 8+.', max: 100000 }
  ];

  var SCORE_REFERENCE = [
    ['Line walks booked', 'Weekly', 'Not tracked yet', 'Rich to confirm at the Jan 4 L10. This tab counts them by source.'],
    ['Target-account LinkedIn engagement', 'Weekly', 'Not tracked yet', 'Set after 4 weeks of counting'],
    ['Replies (nurture and outreach)', 'Weekly', 'Not tracked yet', 'Cold email reply: 3% floor, 8%+ target'],
    ['Website form fills', 'Weekly', '10 in Nov 2 to Dec 1; 1 in Oct 3 to Nov 1; 15 since July', 'Inbound leads: 2 floor, 8+ target a month (form only)'],
    ['LinkedIn followers (company page)', 'Monthly', 'Not tracked yet', '5% growth a month; 500 by month 6'],
    ['LinkedIn post impressions (avg)', 'Monthly', 'Not tracked yet', '500 floor; 2,000+ target'],
    ['LinkedIn MQLs', 'Monthly', 'Not tracked yet', '3 floor; 8+ target'],
    ['Website organic visits', 'Monthly', 'Not tracked yet (no GA4)', '10% growth a month; 500 a month by month 6'],
    ['Keyword rankings', 'Monthly', 'Not tracked yet (no Search Console)', '1 to 3 new in the top 20 a month; 10+ in the top 10 by month 6'],
    ['GBP views', 'Monthly', 'Not tracked yet', '200 floor; 500+ target'],
    ['Google reviews (total)', 'Monthly', 'Rich to confirm', '10 by month 3; 40+ by month 12'],
    ['AI visibility', 'Monthly', '3 of 10 test questions in web search, Dec 14. AI answers not tested yet.', 'No target yet. Set after the first real AI check.'],
    ['Email open rate', 'Monthly', 'Not tracked yet (no platform chosen)', '25% floor; 35%+ target'],
    ['Marketing-sourced revenue', 'Monthly', 'Not tracked yet', '$50K+ a month by month 12']
  ];

  var RANK_CATEGORIES = [
    'custom packaging',
    'industrial packaging',
    'custom pallets',
    'wood crates',
    'stretch film',
    'shrink film',
    'corrugated boxes',
    'packaging supplies',
    'VMI packaging distributor'
  ];
  var RANK_LOCATIONS = [
    'River Falls WI',
    'Hudson WI',
    'Eau Claire WI',
    'Twin Cities',
    'Minneapolis',
    'western Wisconsin'
  ];
  var REVIEW_TARGET = 25;
  var REVIEW_BASELINE = {
    week_of: '2026-12-28',
    checked_on: '2026-12-29',
    rating: 5,
    review_count: 3,
    notes: 'Baseline as of Dec 29, 2026.'
  };
  var SEARCH_CATEGORIES = [
    'custom packaging',
    'wood crates',
    'custom pallets',
    'corrugated boxes',
    'stretch film',
    'shrink film',
    'packaging supplier'
  ];
  var SEARCH_TOWNS = [
    'River Falls',
    'Hudson',
    'Eau Claire',
    'St. Paul',
    'Minneapolis',
    'Twin Cities'
  ];
  var SEARCH_ENGINES = [
    { key: 'grok', label: 'Grok' },
    { key: 'chatgpt', label: 'ChatGPT' },
    { key: 'claude', label: 'Claude' }
  ];
  var SEARCH_FIXES = [
    'drivensol.com/wood-crates returns 404.',
    'drivensol.com/corrugated-boxes returns 404.',
    'drivensol.com/shrink-film returns 404.',
    'A stray MapQuest listing is still up.'
  ];
  var WEEKLY_CADENCE = [
    { when: 'Friday morning', item: 'Next week’s Monday–Friday batch is drafted. Rich OKs it in one pass on Friday.' },
    { when: 'Monday–Friday', item: 'LinkedIn: company page 3 posts a week, Rich’s profile 2 posts a week, daily comments on target accounts.' },
    { when: 'Monday–Friday', item: 'Facebook and Instagram, adapted from LinkedIn. No links in captions.' },
    { when: 'Weekly', item: 'One phone video, plus the Reels plan. Google Business Profile post.' },
    { when: 'Weekly', item: 'Email nurture for new leads and dormant prospects. One owner per contact.' },
    { when: 'Monthly', item: 'The Driven Brief. One event a month as the baseline. Rich goes, plus Amber. Nothing is registered or paid without Rich’s OK.' }
  ];
  var Q1_MILESTONES = [
    { date: '2026-12-31', label: 'Marketing walkthrough' },
    { date: '2027-01-01', label: 'How We Show Up playbook and Reels plan due to Rich' },
    { date: '2027-01-31', label: '8 marketing-sourced line walks' },
    { date: '2027-02-28', label: '17 marketing-sourced line walks' },
    { date: '2027-03-31', label: '26 marketing-sourced line walks' }
  ];
  var MONTH_THEMES = [
    ['January', 'New-year reset'],
    ['February', 'Reliability and vendor consolidation'],
    ['March', 'Sustainability']
  ];

  var REACH_CHANNELS = [
    { name: 'LinkedIn first', goal: 'Company page 3 posts a week, Rich profile 2 a week, daily comments on target accounts.', live: 'linkedin' },
    { name: 'drivensol.com SEO and custom-packaging hub', goal: 'People-business homepage, /custom-packaging hub, weekly Google Business Profile post. Nothing goes live without Rich OK.', live: 'seo' },
    { name: 'Weekly video and Reels', goal: 'One phone video a week, plus the Reels plan.', live: 'video' },
    { name: 'Email nurture', goal: 'New leads, dormant prospects, and the monthly Driven Brief. One owner per contact.', live: 'email' },
    { name: 'Facebook and Instagram', goal: 'Monday through Friday, adapted from LinkedIn. No links in captions.', live: 'social' },
    { name: 'Monthly events', goal: 'One event a month as the baseline. Rich goes, plus Amber. Nothing registered or paid without Rich OK.', live: 'events' }
  ];

  var CHANNELS = [
    { n: '1', name: 'LinkedIn, profile and company page', call: 'KEEP', change: 'Company page 3 posts a week, profile 2 a week.' },
    { n: '2', name: 'Targeted email nurture', call: 'KEEP', change: 'New-lead sequence, then dormant prospects and the monthly Driven Brief.' },
    { n: '3', name: 'drivensol.com, SEO and Google Business Profile', call: 'KEEP, fix first', change: 'GA4 and Search Console first. Line walk page and a CTA above the fold.' },
    { n: '4', name: 'Video', call: 'KEEP, 1 a week', change: 'One phone video a week.' },
    { n: '5', name: 'Facebook and Instagram', call: '5 a week', change: 'Monday through Friday, next to LinkedIn. No links in captions. 2 free link posts a month.' },
    { n: '6', name: 'Facebook Marketplace', call: 'TEST', change: 'Custom pallet listing. Review messages after 30 days.' },
    { n: '7', name: 'Truck capacity post', call: 'PAUSE', change: 'Until hauling rules and insurance are checked.' },
    { n: '8', name: 'Blog', call: 'MONTHLY', change: 'One post a month, with an FAQ.' },
    { n: '9', name: 'Paid ads', call: 'PAUSE', change: 'Held until after $2M revenue, and a budget is approved.' }
  ];

  var FIXES = [
    { id: 1, sort_order: 1, title: 'Turn on GA4, Search Console and Bing Webmaster for drivensol.com. Submit the sitemap. Same ask as the plan\'s existing GA4 item.', effort: 'About 1 hour', needs_ok: 'Yes', status: 'open', status_on: null },
    { id: 2, sort_order: 2, title: 'Confirm the facts every listing needs: street address (or service-area only), delivery area, legal name vs Driven Solutions, and the right LinkedIn, Facebook and Instagram links. Brain Section 4 is still blank.', effort: '15 minutes', needs_ok: 'Yes. Rich to confirm.', status: 'open', status_on: null },
    { id: 3, sort_order: 3, title: 'Finish Google Business Profile. Open Bing Places and Apple Business Connect with the same facts. Free.', effort: '2 to 3 hours over a week or two', needs_ok: 'Yes', status: 'open', status_on: null },
    { id: 4, sort_order: 4, title: 'FAQ blocks on Home, VMI, Custom Pallets, Stretch Wrap and Services. 5 to 6 real questions each, a direct answer in the first sentence. Facts from the Brain only. No made-up numbers.', effort: 'About 1 hour a page to draft', needs_ok: 'Yes, per page', status: 'open', status_on: null },
    { id: 5, sort_order: 5, title: 'Schema: add LocalBusiness with the address and service area, FAQPage on the FAQ pages, and fix the sameAs links. Whether GoDaddy lets us add custom schema is still unconfirmed.', effort: '1 to 2 hours', needs_ok: 'Yes', status: 'open', status_on: null },
    { id: 6, sort_order: 6, title: 'Publish the December blog and the customer portal post. Add /blog to the sitemap. Each has an FAQ at the bottom. The December blog is not approved and not published. It waits on Rich saying publish the blog.', effort: '30 minutes each', needs_ok: 'Yes. The December blog waits on Rich saying publish the blog. The portal post is a new draft.', status: 'open', status_on: null },
    { id: 7, sort_order: 7, title: 'Get real Google reviews: Day 30 and Day 90 asks per Section 8. Reviews feed GBP and AI answers. Real customers only. No incentives that cost money.', effort: '10 minutes per ask', needs_ok: 'Yes, wording and each send', status: 'open', status_on: null },
    { id: 8, sort_order: 8, title: 'Free directory listings with the exact same name, address and phone: Thomasnet free tier, BBB, Yelp for Business, River Falls and Twin Cities chambers, MacRAE\'s, industry lists. Free tiers only.', effort: 'About 30 minutes each', needs_ok: 'Yes, per account. Anything that costs money stops there.', status: 'open', status_on: null },
    { id: 9, sort_order: 9, title: 'LinkedIn company page: rewrite About and specialties with the words buyers use (packaging, stretch film, pallets, VMI, in-house delivery, WI and MN). Refresh llms.txt to match.', effort: '1 hour', needs_ok: 'Yes', status: 'open', status_on: null },
    { id: 10, sort_order: 10, title: 'Monthly AI visibility check. Run the 10 test questions in each AI tool and record who gets named.', effort: 'About 45 minutes a month', needs_ok: 'No, it\'s read only', status: 'open', status_on: null }
  ];

  var PLAN = [
    { item_key: 'blog-approved', group_key: 'ready', sort_order: 1, when_label: 'Ready now', title: 'December blog waits on Rich saying publish the blog', needs_ok: 'Needs Rich to say publish the blog', meta: 'The Dec 1 approval expired. Not approved and not published.', status: 'open', status_on: null },
    { item_key: 'live-video-scheduled', group_key: 'ready', sort_order: 2, when_label: 'Ready now', title: 'Live video announcement and reminder scheduled', needs_ok: '', meta: 'Mon Dec 7 and Thu Dec 10', status: 'done', status_on: null },
    { item_key: 'ga4-gsc-bing', group_key: 'ready', sort_order: 3, when_label: 'Ready now', title: 'Turn on GA4, Search Console and Bing Webmaster for drivensol.com', needs_ok: 'Needs Rich\'s OK', meta: 'Needs Rich\'s OK', status: 'open', status_on: null },
    { item_key: 'confirm-facts', group_key: 'ready', sort_order: 4, when_label: 'Ready now', title: 'Rich confirms street address, delivery area, legal name and social links (Section 10)', needs_ok: 'Rich to confirm', meta: 'Rich to confirm', status: 'open', status_on: null },
    { item_key: 'publish-dec-blog', group_key: 'ready', sort_order: 5, when_label: 'Ready now', title: 'Publish the December blog', needs_ok: 'Needs Rich\'s OK', meta: 'Needs Rich\'s OK', status: 'open', status_on: null },
    { item_key: 'line-walk-page', group_key: 'ready', sort_order: 6, when_label: 'Ready now', title: 'Line walk offer page and CTA on drivensol.com (shown to Rich before it goes live)', needs_ok: 'Needs Rich\'s OK', meta: 'Needs Rich\'s OK', status: 'open', status_on: null },
    { item_key: 'target-list', group_key: 'ready', sort_order: 7, when_label: 'Week 1', title: 'Target list started by driven-lead', needs_ok: '', meta: 'Week 1', status: 'open', status_on: null },
    { item_key: 'nurture-draft', group_key: 'ready', sort_order: 8, when_label: 'Week 2', title: 'New-lead nurture sequence drafted', needs_ok: '', meta: 'Week 2', status: 'open', status_on: null },
    { item_key: 'week-1', group_key: 'milestone', sort_order: 9, when_label: 'Week 1, Dec 7 to 13', title: 'Dec 7 L10: Rich OKs this plan and we count line walks for the first time. Set up GA4 and Search Console. Publish the December blog. Live video Thu Dec 10, 11:30 AM Central. driven-lead starts the target list. Draft the line walk offer page and CTA.', needs_ok: 'GA4 and Search Console setup, December blog publish, plan', meta: '', status: 'open', status_on: null },
    { item_key: 'week-2', group_key: 'milestone', sort_order: 10, when_label: 'Week 2, Dec 14 to 20', title: 'FB and IG post Monday through Friday, 5 a week. First 25 target accounts named. Line walk page copy to Rich. Cut clips from the live. Draft the new-lead nurture sequence (4 emails). AI search: GA4, Search Console and Bing Webmaster, and Rich confirms the address and listing facts (Section 10).', needs_ok: 'Line walk page copy, nurture emails, analytics, listing facts', meta: '', status: 'open', status_on: null },
    { item_key: 'weeks-3-4', group_key: 'milestone', sort_order: 11, when_label: 'Weeks 3 and 4, Dec 21 to Jan 3', title: 'Light holiday weeks. Draft January\'s batch, blog and carousel. Baseline numbers ready for the Jan 4 L10. AI search: December blog live, FAQ blocks drafted.', needs_ok: 'January batch, FAQ drafts', meta: '', status: 'open', status_on: null },
    { item_key: 'weeks-5-8', group_key: 'milestone', sort_order: 12, when_label: 'Weeks 5 to 8, Jan 4 to 31', title: 'Target list reaches about 100 (WI and MN). Rich\'s daily comments start. Line walk page and CTA live. New-lead nurture sequence live. First Driven Brief. January blog. Jan 4 L10: set the real weekly line walk target. AI search: GBP, Bing Places and Apple listing, FAQs live, schema.', needs_ok: 'Page go-live, first email sends, listings, FAQs, schema', meta: '', status: 'open', status_on: null },
    { item_key: 'weeks-9-12', group_key: 'milestone', sort_order: 13, when_label: 'Weeks 9 to 12, Feb 1 to 28', title: 'Feb theme: reliability and vendor consolidation. Dormant-prospect sequence starts, checked against driven-lead. GBP complete. First real case study only if Rich approves a real one. Feb 1 L10 review. AI search: LinkedIn About pass, free directory listings, review asks, first monthly AI check.', needs_ok: 'Dormant-prospect emails, directories, review asks', meta: '', status: 'open', status_on: null },
    { item_key: 'week-13', group_key: 'milestone', sort_order: 14, when_label: 'Week 13, Mar 1 to 7', title: 'Mar 1 L10: keep, cut or change by channel, based on 12 weeks of numbers. March theme: sustainability and MN packaging law. Plan the next 90 days. AI check vs the Dec baseline.', needs_ok: 'Next 90-day plan', meta: '', status: 'open', status_on: null }
  ];

  var STATUSES = [
    { value: 'open', label: 'Open' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'done', label: 'Done' },
    { value: 'skipped', label: 'Skipped' }
  ];

  var host = null;
  var client = null;
  var state = null;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function todayISO() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Chicago',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch (err) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function parseISODate(iso) {
    var parts = String(iso || '').slice(0, 10).split('-');
    return new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  }

  function formatISODate(date) {
    var y = date.getUTCFullYear();
    var m = String(date.getUTCMonth() + 1);
    var d = String(date.getUTCDate());
    if (m.length < 2) m = '0' + m;
    if (d.length < 2) d = '0' + d;
    return y + '-' + m + '-' + d;
  }

  function mondayOf(iso) {
    var date = parseISODate(iso);
    if (isNaN(date.getTime())) return '';
    var dow = date.getUTCDay();
    var delta = dow === 0 ? -6 : 1 - dow;
    date.setUTCDate(date.getUTCDate() + delta);
    return formatISODate(date);
  }

  function monthStart(iso) {
    var day = String(iso || '').slice(0, 10);
    if (day.length < 7) return '';
    return day.slice(0, 7) + '-01';
  }

  function prettyDate(iso) {
    var date = parseISODate(iso);
    if (isNaN(date.getTime())) return '';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[date.getUTCMonth()] + ' ' + date.getUTCDate() + ', ' + date.getUTCFullYear();
  }

  function onTrackAsOf(iso) {
    var day = String(iso || '').slice(0, 10);
    if (!day || day < GATES[0].date) return 0;
    if (day >= GATES[GATES.length - 1].date) return ROCK_GOAL;
    var i;
    for (i = 0; i < GATES.length - 1; i++) {
      var left = GATES[i];
      var right = GATES[i + 1];
      if (day >= left.date && day <= right.date) {
        var span = parseISODate(right.date).getTime() - parseISODate(left.date).getTime();
        var along = parseISODate(day).getTime() - parseISODate(left.date).getTime();
        var t = span === 0 ? 0 : along / span;
        return left.walks + (right.walks - left.walks) * t;
      }
    }
    return 0;
  }

  function numOrNull(value) {
    if (value == null || value === '') return null;
    var n = typeof value === 'number' ? value : Number(String(value).replace(/[$,]/g, '').trim());
    return isFinite(n) ? n : NaN;
  }

  function walkTotal(row) {
    var total = 0;
    WALK_FIELDS.forEach(function (field) {
      var n = numOrNull(row && row[field.key]);
      if (n != null && !isNaN(n)) total += n;
    });
    return total;
  }

  function rockProgress(weeks, asOf) {
    var actual = 0;
    (weeks || []).forEach(function (row) {
      var week = String(row.week_of || '').slice(0, 10);
      if (week < '2027-01-01' || week > '2027-03-31') return;
      actual += walkTotal(row);
    });
    var onTrack = onTrackAsOf(asOf);
    var day = String(asOf || '').slice(0, 10);
    var status = 'on';
    if (day < '2027-01-01') status = 'before';
    else if (actual + 0.001 < onTrack) status = 'behind';
    return { actual: actual, goal: ROCK_GOAL, onTrack: onTrack, status: status };
  }

  function fmtTrack(n) {
    if (Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n));
    return n.toFixed(1);
  }

  function baselineAiRows() {
    return QUESTIONS.map(function (q) {
      return {
        checked_on: '2026-12-14',
        platform: 'web_search',
        question_key: q.key,
        showed_up: q.baseline
      };
    });
  }

  function aiScore(rows, platform) {
    var list = (rows || []).filter(function (row) {
      return row.platform === platform && (row.showed_up === true || row.showed_up === false);
    });
    if (!list.length) return null;
    var latest = list[0].checked_on;
    list.forEach(function (row) {
      if (String(row.checked_on) > String(latest)) latest = row.checked_on;
    });
    var yes = 0;
    list.forEach(function (row) {
      if (String(row.checked_on).slice(0, 10) === String(latest).slice(0, 10) && row.showed_up === true) yes += 1;
    });
    return { platform: platform, checkedOn: String(latest).slice(0, 10), yes: yes, of: 10 };
  }

  function copyList(rows) {
    return (rows || []).map(function (row) {
      var copy = {};
      Object.keys(row).forEach(function (key) { copy[key] = row[key]; });
      return copy;
    });
  }

  function emptyWeek(weekOf) {
    var draft = { week_of: weekOf, notes: '', blog_shipped: false };
    WALK_FIELDS.forEach(function (field) { draft[field.key] = ''; });
    POST_FIELDS.forEach(function (field) { draft[field.key] = ''; });
    COUNT_FIELDS.forEach(function (field) { draft[field.key] = ''; });
    RHYTHM.forEach(function (item) { draft[item.key] = false; });
    draft.email_open_rate = '';
    draft.marketing_revenue = '';
    return draft;
  }

  function draftFromRow(row) {
    var draft = emptyWeek(String(row.week_of).slice(0, 10));
    Object.keys(draft).forEach(function (key) {
      if (key === 'week_of') return;
      if (typeof draft[key] === 'boolean') draft[key] = row[key] === true;
      else draft[key] = row[key] == null ? '' : String(row[key]);
    });
    return draft;
  }

  function parseCount(value, label, max) {
    if (value == null || value === '') return { value: null };
    var n = numOrNull(value);
    if (isNaN(n) || n < 0 || Math.round(n) !== n) return { error: label + ' needs a whole number, 0 or more.' };
    if (n > max) return { error: label + ' is too large.' };
    return { value: n };
  }

  function cleanWeek(draft) {
    var source = draft || {};
    var week = mondayOf(source.week_of);
    if (!week || week !== String(source.week_of || '').slice(0, 10)) {
      return { error: 'Pick a Monday. The scorecard week runs Monday to Sunday.' };
    }
    var row = { week_of: week };
    var fields = WALK_FIELDS.concat(POST_FIELDS).concat(COUNT_FIELDS);
    var i;
    for (i = 0; i < fields.length; i++) {
      var parsed = parseCount(source[fields[i].key], fields[i].label, fields[i].max || 500);
      if (parsed.error) return { error: parsed.error };
      row[fields[i].key] = parsed.value;
    }
    var rate = numOrNull(source.email_open_rate);
    if (source.email_open_rate != null && source.email_open_rate !== '') {
      if (isNaN(rate) || rate < 0 || rate > 100) return { error: 'Email open rate is a percent from 0 to 100.' };
      row.email_open_rate = Math.round(rate * 100) / 100;
    } else row.email_open_rate = null;
    var money = numOrNull(source.marketing_revenue);
    if (source.marketing_revenue != null && source.marketing_revenue !== '') {
      if (isNaN(money) || money < 0 || money > 100000000) return { error: 'Marketing-sourced revenue needs a number, 0 or more.' };
      row.marketing_revenue = Math.round(money * 100) / 100;
    } else row.marketing_revenue = null;
    var notes = String(source.notes || '').trim();
    if (notes.length > 2000) return { error: 'Notes are limited to 2,000 characters.' };
    row.notes = notes || null;
    row.blog_shipped = source.blog_shipped === true;
    RHYTHM.forEach(function (item) { row[item.key] = source[item.key] === true; });
    return { row: row };
  }

  function messageOf(error) {
    if (!error) return 'The save did not finish.';
    if (typeof error === 'string') return error;
    return error.message || 'The save did not finish.';
  }

  function load(db) {
    return Promise.all([
      db.from('mkt_weekly_scorecard').select('*').order('week_of', { ascending: true }),
      db.from('mkt_ai_visibility').select('*').order('checked_on', { ascending: true }),
      db.from('mkt_keywords').select('*').eq('active', true).order('sort_order', { ascending: true }),
      db.from('mkt_keyword_ranks').select('*').order('checked_on', { ascending: true }),
      db.from('mkt_fix_checklist').select('*').order('sort_order', { ascending: true }),
      db.from('mkt_plan_checklist').select('*').order('sort_order', { ascending: true }),
      db.from('mkt_ai_engine_visibility').select('*').order('checked_at', { ascending: true }),
      db.from('mkt_google_rankings').select('*').order('checked_at', { ascending: true }),
      db.from('mkt_gbp_reviews').select('*').order('week_of', { ascending: true }),
      db.from('crm_activity').select('kind, at, by_user').gte('at', '2026-10-01'),
      db.from('crm_companies').select('lead_source'),
      db.from('crm_deals').select('lead_source, stage'),
      db.from('driven_outreach').select('status, owner'),
      db.from('driven_outreach_tally').select('day, owner, dials, convos, appts, emails'),
      db.from('huddle_goals').select('rep, metric, period, target, active').eq('active', true),
      db.from('crm_product_categories').select('name, crm_category, active, sort').eq('active', true).order('sort', { ascending: true })
    ]).then(function (results) {
      var names = ['weeks', 'ai', 'keywords', 'ranks', 'fixes', 'plan', 'engines', 'google', 'reviews', 'activity', 'companies', 'deals', 'outreach', 'tally', 'huddle', 'categories'];
      var out = { error: '' };
      var i;
      for (i = 0; i < results.length; i++) {
        if (!results[i] || results[i].error) {
          if (names[i] === 'engines' || names[i] === 'google' || names[i] === 'reviews' || names[i] === 'activity' || names[i] === 'companies' || names[i] === 'deals' || names[i] === 'outreach' || names[i] === 'tally' || names[i] === 'huddle' || names[i] === 'categories') {
            out[names[i]] = [];
            if (names[i] === 'engines') out.enginesMissing = true;
            if (names[i] === 'google') out.googleMissing = true;
            if (names[i] === 'reviews') out.reviewsMissing = true;
            continue;
          }
          out.error = messageOf(results[i] && results[i].error);
          return out;
        }
        out[names[i]] = results[i].data || [];
      }
      return out;
    }).catch(function (err) {
      return { error: messageOf(err) };
    });
  }

  function saveWeek(db, draft) {
    var cleaned = cleanWeek(draft);
    if (cleaned.error) return Promise.resolve({ error: cleaned.error });
    return Promise.resolve(
      db.from('mkt_weekly_scorecard').upsert(cleaned.row, { onConflict: 'week_of' }).select('*')
    ).then(function (res) {
      if (!res || res.error) return { error: messageOf(res && res.error) };
      var row = (res.data && res.data[0]) || cleaned.row;
      return { row: row };
    }).catch(function (err) {
      return { error: messageOf(err) };
    });
  }

  function initialState(asOf) {
    var today = asOf || todayISO();
    var week = mondayOf(today);
    return {
      view: 'reach',
      showOwnerBudget: false,
      today: today,
      weekOf: week,
      rankMonth: monthStart(today),
      rankEngine: 'best',
      aiDate: today,
      dirty: false,
      dbError: '',
      message: '',
      messageKind: '',
      weeks: [],
      ai: baselineAiRows(),
      keywords: QUESTIONS.map(function (q, index) {
        return { id: 'seed-' + (index + 1), phrase: q.text, sort_order: index + 1, active: true };
      }),
      ranks: [],
      fixes: copyList(FIXES),
      plan: copyList(PLAN),
      engines: [],
      enginesMissing: false,
      google: [],
      googleMissing: false,
      reviews: [REVIEW_BASELINE],
      reviewsMissing: false,
      activity: [],
      companies: [],
      deals: [],
      outreach: [],
      tally: [],
      huddle: [],
      weekDraft: emptyWeek(week),
      aiDraft: {},
      newKeyword: '',
      usingSeed: true
    };
  }

  function applyLoaded(data) {
    if (!state) return;
    if (!data || data.error) {
      state.dbError = (data && data.error) || 'Marketing tables are not available yet.';
      state.usingSeed = true;
      return;
    }
    state.dbError = '';
    state.usingSeed = false;
    state.weeks = data.weeks || [];
    if (data.ai && data.ai.length) state.ai = data.ai;
    if (data.keywords) state.keywords = data.keywords;
    state.ranks = data.ranks || [];
    if (data.fixes && data.fixes.length) state.fixes = data.fixes;
    if (data.plan && data.plan.length) state.plan = data.plan;
    state.engines = data.engines || [];
    state.enginesMissing = data.enginesMissing === true;
    state.google = data.google || [];
    state.googleMissing = data.googleMissing === true;
    state.reviews = (data.reviews && data.reviews.length) ? data.reviews : [REVIEW_BASELINE];
    state.reviewsMissing = data.reviewsMissing === true;
    state.activity = data.activity || [];
    state.companies = data.companies || [];
    state.deals = data.deals || [];
    state.outreach = data.outreach || [];
    state.tally = data.tally || [];
    state.huddle = data.huddle || [];
    if (!state.dirty) {
      var found = null;
      state.weeks.forEach(function (row) {
        if (String(row.week_of).slice(0, 10) === state.weekOf) found = row;
      });
      state.weekDraft = found ? draftFromRow(found) : emptyWeek(state.weekOf);
    }
  }

  function fixesDone(rows) {
    return (rows || []).filter(function (row) { return row.status === 'done'; }).length;
  }

  function input(name, label, hint, value, extra) {
    return '<label class="mkt-field"><span>' + esc(label) + '</span>' +
      '<input ' + (extra || 'inputmode="numeric"') + ' name="' + esc(name) + '" value="' + esc(value) + '" autocomplete="off">' +
      (hint ? '<span class="mkt-hint">' + esc(hint) + '</span>' : '') +
      '</label>';
  }

  function summaryStrip(model) {
    var rock = rockProgress(model.weeks, model.today);
    var score = aiScore(model.ai, 'web_search');
    var yes = score ? score.yes : 3;
    var done = fixesDone(model.fixes);
    return '<div class="mkt-summary">' +
      '<div class="sum-card"><div class="sum-num" data-mkt-rock-actual>' + esc(rock.actual) + '</div><div class="sum-lbl">of 26 line walks</div></div>' +
      '<div class="sum-card' + (rock.status === 'behind' ? ' amber' : '') + '"><div class="sum-num">' + esc(fmtTrack(rock.onTrack)) + '</div><div class="sum-lbl">on track today</div></div>' +
      '<div class="sum-card"><div class="sum-num" data-mkt-ai-score>' + esc(yes) + '<span style="font-size:.55em">/10</span></div><div class="sum-lbl">AI visibility</div></div>' +
      '<div class="sum-card"><div class="sum-num" data-mkt-fix-count>' + esc(done) + '<span style="font-size:.55em">/10</span></div><div class="sum-lbl">fixes done</div></div>' +
      '</div>';
  }

  function banner(model) {
    var html = '';
    if (model.dbError) {
      html += '<div class="mkt-banner bad" data-mkt-db-error>Saved weeks cannot load yet. ' + esc(model.dbError) + ' The 0 of 26, the 3 of 10, and the fix list below are the plan baseline.</div>';
    } else if (model.usingSeed) {
      html += '<div class="mkt-banner">Showing the plan baseline until the saved rows load.</div>';
    }
    if (model.message) {
      html += '<div class="mkt-banner ' + (model.messageKind === 'bad' ? 'bad' : 'ok') + '" data-mkt-message>' + esc(model.message) + '</div>';
    }
    return html;
  }

  function subnav(view) {
    var items = [
      ['reach', 'Reach'],
      ['rock', 'Rock'],
      ['week', 'Week'],
      ['rank', 'Rank'],
      ['plan', 'Plan']
    ];
    return '<div class="mkt-sub" role="tablist">' + items.map(function (item) {
      return '<button type="button" class="fin-tab' + (view === item[0] ? ' active' : '') + '" data-mkt-action="view" data-mkt-view="' + item[0] + '">' + item[1] + '</button>';
    }).join('') + '</div>';
  }

  function rockChart(model) {
    var width = 640;
    var height = 180;
    var left = 36;
    var right = 12;
    var top = 12;
    var bottom = 28;
    var span = parseISODate('2027-03-31').getTime() - parseISODate('2027-01-01').getTime();
    function xOf(iso) {
      var t = (parseISODate(iso).getTime() - parseISODate('2027-01-01').getTime()) / span;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      return left + t * (width - left - right);
    }
    function yOf(walks) {
      var t = walks / ROCK_GOAL;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      return top + (1 - t) * (height - top - bottom);
    }
    var track = GATES.map(function (gate) { return xOf(gate.date) + ',' + yOf(gate.walks); }).join(' ');
    var actualPoints = [{ week: '2027-01-01', total: 0 }];
    var running = 0;
    model.weeks.slice().sort(function (a, b) {
      return String(a.week_of).localeCompare(String(b.week_of));
    }).forEach(function (row) {
      var week = String(row.week_of).slice(0, 10);
      if (week < '2027-01-01' || week > '2027-03-31') return;
      running += walkTotal(row);
      actualPoints.push({ week: week, total: running });
    });
    actualPoints.push({ week: '2027-03-31', total: running });
    var actual = actualPoints.map(function (point) { return xOf(point.week) + ',' + yOf(point.total); }).join(' ');
    var gates = GATES.slice(1);
    var dots = gates.map(function (gate, index) {
      var anchor = index === 0 ? 'start' : index === gates.length - 1 ? 'end' : 'middle';
      return '<circle cx="' + xOf(gate.date) + '" cy="' + yOf(gate.walks) + '" r="3.5" fill="#FFB800"></circle>' +
        '<text x="' + xOf(gate.date) + '" y="' + (height - 8) + '" text-anchor="' + anchor + '" fill="#8FA8A0" font-size="11" font-family="Barlow,sans-serif">' +
        esc(prettyDate(gate.date).replace(', 2027', '')) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="On-track line versus line walks booked">' +
      '<line x1="' + left + '" y1="' + yOf(0) + '" x2="' + (width - right) + '" y2="' + yOf(0) + '" stroke="rgba(255,255,255,.12)"></line>' +
      '<polyline fill="none" stroke="#FFB800" stroke-width="2" points="' + track + '"></polyline>' +
      '<polyline fill="none" stroke="#39FF14" stroke-width="2.5" points="' + actual + '"></polyline>' +
      dots +
      '</svg>';
  }

  function renderRock(model) {
    var rock = rockProgress(model.weeks, model.today);
    var pct = Math.max(0, Math.min(100, (rock.actual / ROCK_GOAL) * 100));
    var mark = Math.max(0, Math.min(100, (rock.onTrack / ROCK_GOAL) * 100));
    var read = rock.status === 'before'
      ? 'Q1 has not started. On track stays at 0 until January 1, then at least 8 by January 31 and at least 17 by February 28.'
      : rock.status === 'behind'
        ? 'Behind the on-track line. Actual is ' + rock.actual + ' and the line is at ' + fmtTrack(rock.onTrack) + '.'
        : 'On the on-track line or ahead of it. The line today is ' + fmtTrack(rock.onTrack) + '.';
    return '<section data-mkt-view-panel="rock">' +
      '<div class="mkt-card"><p class="goal-flag">Q1 2027 marketing rock</p>' +
      '<p class="path-lead">Book 26 marketing-sourced free line walks by March 31, 2027. That is 2 a week for 13 weeks. On track means at least 8 by January 31 and at least 17 by February 28. Baseline revenue ' + BASELINE_REVENUE + '.</p>' +
      '<p class="sec-sub">Marketing-sourced means the line walk came from LinkedIn, the website, email nurture, Google or AI search, Facebook or Instagram, or Marketplace.</p>' +
      '<div class="goal-amt" data-mkt-rock-label>' + esc(rock.actual) + ' of 26</div>' +
      '<div class="mkt-track" aria-hidden="true"><div class="mkt-fill" style="width:' + pct + '%"></div><div class="mkt-mark" style="left:' + mark + '%"></div></div>' +
      '<p class="goal-note">' + esc(read) + ' The green line on the chart is line walks booked. The amber line is the on-track path through 8, 17, and 26.</p>' +
      '<div class="mkt-chart">' + rockChart(model) + '</div>' +
      '<div class="mkt-gates">' +
      '<span>Jan 31 · at least 8</span><span>Feb 28 · at least 17</span><span>Mar 31 · 26</span><span>Baseline revenue ' + BASELINE_REVENUE + '</span>' +
      '</div></div></section>';
  }

  function renderWeek(model) {
    var draft = model.weekDraft;
    var total = walkTotal(draft);
    var before = draft.week_of < '2027-01-01';
    var walks = WALK_FIELDS.map(function (field) {
      return input('week.' + field.key, field.label, '', draft[field.key], '');
    }).join('');
    var posts = POST_FIELDS.map(function (field) {
      return input('week.' + field.key, field.label + ' shipped', 'Planned ' + field.planned + ' · ' + field.hint, draft[field.key], '');
    }).join('');
    var counts = COUNT_FIELDS.map(function (field) {
      return input('week.' + field.key, field.label, field.hint, draft[field.key], '');
    }).join('');
    var sent = numOrNull(draft.replies_sent);
    var replies = numOrNull(draft.replies);
    var rate = sent ? Math.round((replies || 0) / sent * 1000) / 10 : null;
    var rateNote = rate == null ? '' : '<p class="mkt-hint">Reply rate this week: ' + esc(rate) + '%. Floor 3%, target 8%+.</p>';
    var rows = model.weeks.slice().sort(function (a, b) {
      return String(b.week_of).localeCompare(String(a.week_of));
    });
    var history = rows.length ? '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Week</th><th>Line walks</th><th>Form fills</th><th>Sessions</th><th>Posts</th></tr></thead><tbody>' +
      rows.map(function (row) {
        var postsShipped = POST_FIELDS.reduce(function (sum, field) {
          var n = numOrNull(row[field.key]);
          return sum + (n == null || isNaN(n) ? 0 : n);
        }, 0);
        return '<tr><td data-label="Week">' + esc(prettyDate(row.week_of)) + '</td><td class="num" data-label="Line walks">' + esc(walkTotal(row)) + '</td><td class="num" data-label="Form fills">' + esc(row.form_fills == null ? '—' : row.form_fills) + '</td><td class="num" data-label="Sessions">' + esc(row.website_sessions == null ? '—' : row.website_sessions) + '</td><td class="num" data-label="Posts">' + esc(postsShipped) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="cc-empty">No weeks saved yet. The rock stays at 0 of 26 until a Q1 week is entered.</p>';
    var bars = rows.slice().reverse().map(function (row) {
      var n = walkTotal(row);
      var width = Math.max(4, Math.min(100, n * 12));
      return '<div class="mkt-bar"><span>' + esc(prettyDate(row.week_of).replace(', 2026', '').replace(', 2027', '')) + '</span><i style="width:' + width + '%"></i><b>' + esc(n) + '</b></div>';
    }).join('');
    var refHeads = ['Metric', 'Cadence', 'Baseline', 'Floor / target'];
    var ref = '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr>' + refHeads.map(function (head) { return '<th>' + head + '</th>'; }).join('') + '</tr></thead><tbody>' +
      SCORE_REFERENCE.map(function (cols) {
        return '<tr>' + cols.map(function (col, i) { return '<td data-label="' + esc(refHeads[i]) + '">' + esc(col) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    return '<section data-mkt-view-panel="week"><div class="mkt-card" data-mkt-week>' +
      '<label class="mkt-field"><span>Week of Monday</span><input type="date" name="week.week_of" value="' + esc(draft.week_of) + '"></label>' +
      (before ? '<p class="mkt-hint">This week is before Q1. It saves in the history and does not count toward the 26.</p>' : '') +
      '<h3 class="mkt-h">Line walks booked</h3><div class="mkt-fields">' + walks + '</div>' +
      '<p class="goal-note">Total this week: <b data-mkt-week-total>' + esc(total) + '</b>. Leave a source blank if it was not counted. 0 means counted and none booked.</p>' +
      '<h3 class="mkt-h">Posts shipped vs planned</h3><div class="mkt-fields">' + posts + '</div>' +
      '<label class="mkt-check"><input type="checkbox" name="week.blog_shipped"' + (draft.blog_shipped ? ' checked' : '') + '><span>Blog shipped this week. The plan is one a month, on the first Tuesday.</span></label>' +
      '<h3 class="mkt-h">Engagement, site, GBP, reviews</h3><div class="mkt-fields">' + counts + '</div>' + rateNote +
      '<div class="mkt-fields">' +
      input('week.email_open_rate', 'Email open rate %', 'Not tracked yet. Floor 25%, target 35%+.', draft.email_open_rate, 'inputmode="decimal"') +
      input('week.marketing_revenue', 'Marketing-sourced revenue', 'Not tracked yet. $50K+ a month by month 12.', draft.marketing_revenue, 'inputmode="decimal"') +
      '</div>' +
      '<label class="mkt-field"><span>Notes</span><textarea name="week.notes" maxlength="2000">' + esc(draft.notes) + '</textarea></label>' +
      '<div class="mkt-savebar is-sticky"><button type="button" class="btn-g" data-mkt-action="save-week">Save week</button>' +
      '<button type="button" class="tbtn" data-mkt-action="reload">Reload</button></div>' +
      '</div><h3 class="mkt-h">History</h3>' + (bars ? '<div class="mkt-bars" data-mkt-bars>' + bars + '</div>' : '') + history +
      '<details class="seat-train"><summary>Section 8 baselines and targets</summary><div class="mkt-table-wrap">' + ref + '</div></details></section>';
  }

  function platformScoreCards(model) {
    var baseline = aiScore(model.ai, 'web_search');
    var yes = baseline ? baseline.yes : 3;
    var when = baseline ? prettyDate(baseline.checkedOn) : 'Dec 14, 2026';
    var cards = '<div class="mkt-card"><div class="goal-amt" data-mkt-ai-baseline>' + esc(yes) + ' / 10</div>' +
      '<p class="goal-note">Baseline ' + esc(yes) + ' of 10. Web search, ' + esc(when) + '. Of the 10 non-brand questions, Driven showed up in the ones that name River Falls or the Wisconsin VMI search. AI answers were not tested yet. ChatGPT, Gemini, Perplexity, Copilot, and Google AI Overviews stay blank until a monthly check is saved.</p></div>';
    cards += '<div class="mkt-summary">' + PLATFORMS.map(function (platform) {
      var score = aiScore(model.ai, platform.key);
      var label = score ? score.yes + '/10' : 'Not tested';
      var whenText = score ? prettyDate(score.checkedOn) : 'No monthly check yet';
      return '<div class="sum-card"><div class="sum-num' + (score ? '' : ' na') + '">' + esc(label) + '</div><div class="sum-lbl">' + esc(platform.label) + '</div><div class="mkt-hint">' + esc(whenText) + '</div></div>';
    }).join('') + '</div>';
    return cards;
  }

  function latestEngineRows(rows) {
    var latest = {};
    (rows || []).forEach(function (row) {
      var key = String(row.prompt || '') + '\n' + String(row.engine || '');
      var prev = latest[key];
      if (!prev || String(row.checked_at) > String(prev.checked_at)) latest[key] = row;
    });
    return latest;
  }

  function engineTrend(rows, prompt, engine) {
    return (rows || []).filter(function (row) {
      return row.prompt === prompt && row.engine === engine;
    }).sort(function (a, b) {
      return String(a.checked_at).localeCompare(String(b.checked_at));
    }).map(function (row) {
      var when = prettyDate(String(row.checked_at).slice(0, 10));
      if (row.mentioned === true) return when + ' · mentioned' + (row.position ? ' #' + row.position : '');
      if (row.mentioned === false) return when + ' · not mentioned';
      return when + ' · checked';
    }).join(' · ');
  }

  function renderEngineVisibility(model) {
    var rows = model.engines || [];
    var latest = latestEngineRows(rows);
    var prompts = ENGINE_PROMPTS.slice();
    rows.forEach(function (row) {
      if (row.prompt && prompts.indexOf(row.prompt) < 0) prompts.push(row.prompt);
    });
    var empty = !rows.length;
    var note = model.enginesMissing
      ? 'The engine table is not on the database yet. The prompts and engines below are ready for the first check.'
      : empty
        ? 'No engine checks are saved yet. ChatGPT, Claude, Grok, Gemini, Perplexity, and Google AI Overview stay blank until a check is filled in.'
        : 'Latest check for each prompt and engine. Trend lists every saved check.';
    var cards = prompts.map(function (prompt) {
      var engines = ENGINES.map(function (engine) {
        var row = latest[prompt + '\n' + engine.key];
        var status = !row ? 'Not checked yet' : row.mentioned === true ? 'Mentioned' : row.mentioned === false ? 'Not mentioned' : 'Checked';
        var cls = !row ? 'na' : row.mentioned === true ? 'yes' : 'no';
        var pos = row && row.position ? 'Position ' + row.position : 'Position not recorded';
        var comps = row && row.competitors && row.competitors.length ? row.competitors.join(', ') : 'None recorded';
        var snippet = row && row.snippet ? row.snippet : '';
        var when = row ? prettyDate(String(row.checked_at).slice(0, 10)) : '—';
        var trend = engineTrend(rows, prompt, engine.key) || 'No trend yet.';
        return '<div class="mkt-engine" data-mkt-engine="' + esc(engine.key) + '"><b>' + esc(engine.label) + '</b>' +
          '<div class="' + cls + '">' + esc(status) + '</div>' +
          '<p class="mkt-hint">' + esc(pos) + ' · ' + esc(when) + '</p>' +
          '<p class="mkt-hint">Competitors: ' + esc(comps) + '</p>' +
          (snippet ? '<p class="mkt-hint">' + esc(snippet) + '</p>' : '') +
          '<p class="mkt-hint">Trend: ' + esc(trend) + '</p></div>';
      }).join('');
      return '<article class="mkt-card" data-mkt-engine-prompt="' + esc(prompt) + '"><h3 class="mkt-h">' + esc(prompt) + '</h3><div class="mkt-engine-grid">' + engines + '</div></article>';
    }).join('');
    return '<div data-mkt-engine-visibility><h3 class="mkt-h">AI visibility</h3>' +
      '<p class="sec-sub">How Driven Solutions ranks in ChatGPT, Claude, Grok, Gemini, Perplexity, and Google AI Overview for the same packaging searches. ' + esc(note) + '</p>' +
      cards + '</div>';
  }

  function renderRank(model) {
    var questions = QUESTIONS.map(function (q, index) {
      var base = model.ai.filter(function (row) {
        return row.platform === 'web_search' && row.question_key === q.key && String(row.checked_on).slice(0, 10) === '2026-12-14';
      })[0];
      var showed = base ? base.showed_up === true : q.baseline;
      var plats = PLATFORMS.map(function (platform) {
        var current = (model.aiDraft[q.key] && model.aiDraft[q.key][platform.key]) || '';
        return '<label class="mkt-field"><span>' + esc(platform.label) + '</span><select name="ai.' + esc(q.key) + '.' + esc(platform.key) + '">' +
          '<option value=""' + (current === '' ? ' selected' : '') + '>Not tested</option>' +
          '<option value="yes"' + (current === 'yes' ? ' selected' : '') + '>Yes</option>' +
          '<option value="no"' + (current === 'no' ? ' selected' : '') + '>No</option>' +
          '</select></label>';
      }).join('');
      return '<article class="mkt-ai-row"><h3 class="mkt-h">' + (index + 1) + '. ' + esc(q.text) + '</h3>' +
        '<p class="mkt-hint">Dec 14 web search: ' + (showed ? 'Yes' : 'No') + '</p><div class="mkt-plats">' + plats + '</div></article>';
    }).join('');
    var keywords = (model.keywords || []).slice().sort(function (a, b) {
      return (a.sort_order || 0) - (b.sort_order || 0);
    }).map(function (keyword) {
      var ranks = (model.ranks || []).filter(function (rank) {
        return String(rank.keyword_id) === String(keyword.id);
      }).sort(function (a, b) {
        return String(a.checked_on).localeCompare(String(b.checked_on));
      });
      var latest = ranks.length ? ranks[ranks.length - 1] : null;
      var trend = ranks.length ? ranks.map(function (rank) {
        return esc(prettyDate(rank.checked_on)) + ' · ' + (rank.position == null ? 'not tracked' : '#' + rank.position);
      }).join(' · ') : 'Not tracked yet. No Search Console position is filled in.';
      var position = '';
      ranks.forEach(function (rank) {
        if (String(rank.checked_on).slice(0, 10) === model.rankMonth) position = rank.position == null ? '' : String(rank.position);
      });
      return '<article class="mkt-card" data-mkt-keyword="' + esc(keyword.id) + '"><label class="mkt-field"><span>Keyword</span><input name="keyword.phrase.' + esc(keyword.id) + '" value="' + esc(keyword.phrase) + '"></label>' +
        '<div class="mkt-fields">' +
        '<label class="mkt-field"><span>Month</span><input type="date" name="keyword.month.' + esc(keyword.id) + '" value="' + esc(model.rankMonth) + '"></label>' +
        '<label class="mkt-field"><span>Google position</span><input name="keyword.position.' + esc(keyword.id) + '" value="' + esc(position) + '" inputmode="numeric" placeholder="Not tracked"></label>' +
        '</div><p class="mkt-hint">' + trend + '</p>' +
        '<div class="mkt-actions"><button type="button" class="tbtn green" data-mkt-action="save-keyword" data-mkt-id="' + esc(keyword.id) + '">Save keyword</button>' +
        (String(keyword.id).indexOf('seed-') === 0 ? '' : '<button type="button" class="tbtn" data-mkt-action="hide-keyword" data-mkt-id="' + esc(keyword.id) + '">Hide</button>') +
        (latest ? '' : '') + '</div></article>';
    }).join('');
    var fixes = (model.fixes || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; }).map(function (fix) {
      var options = STATUSES.map(function (status) {
        return '<option value="' + status.value + '"' + (fix.status === status.value ? ' selected' : '') + '>' + status.label + '</option>';
      }).join('');
      return '<article class="mkt-card" data-mkt-fix="' + esc(fix.id) + '"><h3 class="mkt-h">' + esc(fix.id) + '. ' + esc(fix.title) + '</h3>' +
        '<p class="mkt-hint">Effort: ' + esc(fix.effort || '—') + '. Needs an OK: ' + esc(fix.needs_ok || '—') + '</p>' +
        '<div class="mkt-fields"><label class="mkt-field"><span>Status</span><select name="fix.status.' + esc(fix.id) + '">' + options + '</select></label>' +
        '<label class="mkt-field"><span>Date</span><input type="date" name="fix.date.' + esc(fix.id) + '" value="' + esc(fix.status_on || '') + '"></label></div>' +
        '<button type="button" class="tbtn green" data-mkt-action="save-fix" data-mkt-id="' + esc(fix.id) + '">Save fix</button></article>';
    }).join('');
    return '<section data-mkt-view-panel="rank">' + platformScoreCards(model) +
      '<div class="mkt-card"><h3 class="mkt-h">Record a monthly AI check</h3>' +
      '<label class="mkt-field"><span>Check date</span><input type="date" name="ai.checked_on" value="' + esc(model.aiDate) + '"></label>' +
      '<p class="mkt-hint">For each platform, mark whether Driven shows up. Not tested stays blank and is not a no. The Dec 14 web-search baseline is kept.</p></div>' +
      questions +
      '<div class="mkt-savebar"><button type="button" class="btn-g" data-mkt-action="save-ai">Save AI check</button></div>' +
      '<h3 class="mkt-h">Google keyword ranks</h3>' +
      '<p class="sec-sub">Starter list is the 10 non-brand searches from the plan. Positions are blank until a month is entered. No rank is invented.</p>' +
      '<div class="mkt-card"><label class="mkt-field"><span>Add a keyword</span><input name="keyword.new" value="' + esc(model.newKeyword) + '" placeholder="Target phrase"></label>' +
      '<button type="button" class="tbtn green" data-mkt-action="add-keyword">Add keyword</button></div>' +
      keywords +
      renderEngineVisibility(model) +
      '<h3 class="mkt-h">AI-search fixes</h3><div data-mkt-fixes>' + fixes + '</div></section>';
  }

  function renderPlan(model) {
    var draft = model.weekDraft;
    var rhythm = RHYTHM.map(function (item) {
      return '<label class="mkt-check"><input type="checkbox" name="week.' + item.key + '"' + (draft[item.key] ? ' checked' : '') + '><span><b>' + esc(item.label) + '.</b> ' + esc(item.detail) + '</span></label>';
    }).join('');
    function group(key, title) {
      var items = (model.plan || []).filter(function (item) { return item.group_key === key; }).sort(function (a, b) {
        return a.sort_order - b.sort_order;
      });
      return '<h3 class="mkt-h">' + esc(title) + '</h3>' + items.map(function (item) {
        var options = STATUSES.map(function (status) {
          return '<option value="' + status.value + '"' + (item.status === status.value ? ' selected' : '') + '>' + status.label + '</option>';
        }).join('');
        return '<article class="mkt-card"><p class="sale-kicker">' + esc(item.when_label) + '</p><h3 class="mkt-h">' + esc(item.title) + '</h3>' +
          (item.meta ? '<p class="mkt-hint">' + esc(item.meta) + '</p>' : '') +
          (item.needs_ok ? '<p class="mkt-hint">Needs an OK: ' + esc(item.needs_ok) + '</p>' : '') +
          '<div class="mkt-fields"><label class="mkt-field"><span>Status</span><select name="plan.status.' + esc(item.item_key) + '">' + options + '</select></label>' +
          '<label class="mkt-field"><span>Date</span><input type="date" name="plan.date.' + esc(item.item_key) + '" value="' + esc(item.status_on || '') + '"></label></div>' +
          '<button type="button" class="tbtn green" data-mkt-action="save-plan" data-mkt-id="' + esc(item.item_key) + '">Save item</button></article>';
      }).join('');
    }
    return '<section data-mkt-view-panel="plan"><div class="mkt-card"><h3 class="mkt-h">Weekly rhythm</h3>' +
      '<label class="mkt-field"><span>Week of Monday</span><input type="date" name="week.week_of" value="' + esc(draft.week_of) + '"></label>' +
      rhythm +
      '<div class="mkt-savebar"><button type="button" class="btn-g" data-mkt-action="save-week">Save this week\'s rhythm</button></div></div>' +
      '<p class="sec-sub">90-day plan, Dec 7 to Mar 7. The live video announcement is scheduled. The December blog is not approved and not published. It waits on Rich saying publish the blog.</p>' +
      group('ready', 'Checklist') + group('milestone', 'Dec 7 to Mar 7') + '</section>';
  }

  function renderChannels() {
    var rows = CHANNELS.map(function (row) {
      var kind = row.call.indexOf('PAUSE') === 0 ? 'pause' : row.call.indexOf('CUT') === 0 ? 'cut' : row.call.indexOf('TEST') === 0 ? 'test' : 'keep';
      return '<tr><td class="num" data-label="#">' + esc(row.n) + '</td><td data-label="Channel">' + esc(row.name) + '</td><td class="mkt-call ' + kind + '" data-label="Call">' + esc(row.call) + '</td><td data-label="What changes">' + esc(row.change) + '</td></tr>';
    }).join('');
    return '<section data-mkt-view-panel="channels"><p class="sec-sub">Read only. Ranked keep, cut, and pause calls from the plan. Paid ads stay paused. No spend is tracked here.</p>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>#</th><th>Channel</th><th>Call</th><th>What changes</th></tr></thead><tbody>' +
      rows + '</tbody></table></div></section>';
  }

  function mondayKey(iso) {
    return mondayOf(String(iso || '').slice(0, 10));
  }

  function countBy(rows, keyFn) {
    var out = {};
    (rows || []).forEach(function (row) {
      var key = keyFn(row) || '(blank)';
      out[key] = (out[key] || 0) + 1;
    });
    return out;
  }

  function latestWeekPosts(model) {
    var weeks = (model.weeks || []).slice().sort(function (a, b) {
      return String(b.week_of).localeCompare(String(a.week_of));
    });
    return weeks[0] || null;
  }

  function rankTone(position, checked) {
    if (!checked) return 'none';
    if (position == null || position === '') return 'out';
    var n = Number(position);
    if (!isFinite(n)) return 'out';
    if (n <= 3) return 'top';
    if (n <= 10) return 'mid';
    return 'low';
  }

  function rankLabel(position, checked) {
    if (!checked) return 'Not checked';
    if (position == null || position === '') return 'Not ranked';
    return '#' + position;
  }

  function rankCell(position, checked) {
    return '<span class="mkt-rank mkt-rank-' + rankTone(position, checked) + '">' + esc(rankLabel(position, checked)) + '</span>';
  }

  function notePart(notes, kind) {
    var text = String(notes || '');
    var organicAt = text.search(/Organic:/i);
    if (kind === 'organic') {
      var organic = organicAt >= 0 ? text.slice(organicAt) : '';
      var extra = organic.search(/\|\s*Additional/i);
      return extra >= 0 ? organic.slice(0, extra) : organic;
    }
    return organicAt >= 0 ? text.slice(0, organicAt) : text;
  }

  function metricState(notes, kind, position) {
    var part = notePart(notes, kind);
    if (/not checked|not provided|NOT CHECKED/i.test(part)) return 'unchecked';
    if (position != null && position !== '') return 'ranked';
    if (part) return 'unranked';
    return position == null || position === '' ? 'unchecked' : 'ranked';
  }

  function metricSource(notes, engine, kind) {
    var part = notePart(notes, kind);
    if (/Google Search|Google Places/i.test(part) && !/not Google|APPROXIMATE|NOT CHECKED/i.test(part)) return 'Google';
    if (/Brave/i.test(part) || String(engine || '') === 'brave') return 'Brave';
    if (/APPROXIMATE|not Google|WebSearch/i.test(part)) return 'Approx.';
    if (String(engine || '') === 'google') return 'Google';
    return engine ? String(engine) : '';
  }

  function sourceScore(label) {
    if (label === 'Google') return 3;
    if (label === 'Brave') return 2;
    if (label === 'Approx.') return 1;
    return 0;
  }

  function pickMetric(rows, kind) {
    var best = null;
    (rows || []).forEach(function (row) {
      var position = kind === 'map' ? row.map : row.organic;
      var state = metricState(row.notes, kind, position);
      if (state === 'unchecked') return;
      var source = metricSource(row.notes, row.engine, kind);
      var score = sourceScore(source);
      if (!best || score > best.score) {
        best = { position: position, state: state, source: source, score: score };
      }
    });
    return best;
  }

  function labeledRank(metric) {
    if (!metric || metric.state === 'unchecked') {
      return rankCell(null, false);
    }
    var position = metric.state === 'ranked' ? metric.position : null;
    return rankCell(position, true) + (metric.source ? '<span class="mkt-rank-src">' + esc(metric.source) + '</span>' : '');
  }

  function normalizedRankings(rows) {
    var folded = {};
    (rows || []).forEach(function (row) {
      var town = row.town || row.location || '';
      var week = String(row.week_of || row.checked_at || '').slice(0, 10);
      var keyword = row.keyword || '';
      if (!keyword || !town) return;
      var key = week + '\n' + keyword + '\n' + town + '\n' + (row.engine || 'google');
      if (!folded[key]) {
        folded[key] = {
          week: week,
          keyword: keyword,
          town: town,
          engine: row.engine || 'google',
          map: null,
          organic: null,
          notes: row.notes || '',
          checked: true,
          sawMap: false,
          sawOrganic: false
        };
      }
      var item = folded[key];
      if (row.notes) item.notes = row.notes;
      if (row.town || row.week_of || row.map_pack_pos != null || row.organic_pos != null || Object.prototype.hasOwnProperty.call(row, 'map_pack_pos')) {
        item.map = row.map_pack_pos == null ? null : row.map_pack_pos;
        item.organic = row.organic_pos == null ? null : row.organic_pos;
        item.sawMap = true;
        item.sawOrganic = true;
      } else if (row.result_type === 'local') {
        item.map = row.position == null ? null : row.position;
        item.sawMap = true;
      } else if (row.result_type === 'organic') {
        item.organic = row.position == null ? null : row.position;
        item.sawOrganic = true;
      }
    });
    return Object.keys(folded).map(function (key) { return folded[key]; });
  }

  function latestRankWeek(rows) {
    var latest = '';
    rows.forEach(function (row) {
      if (row.week && row.week > latest) latest = row.week;
    });
    return latest;
  }

  function reviewRows(model) {
    var rows = (model.reviews || []).slice().sort(function (a, b) {
      return String(a.week_of || '').localeCompare(String(b.week_of || ''));
    });
    return rows.length ? rows : [REVIEW_BASELINE];
  }

  var FALLBACK_CATEGORIES = [
    'Stretch wrap/film/hoods',
    'Film rollstock (blown/cast/specialty)',
    'Pallets',
    'Poly bags/tubing/sheeting',
    'Bags/pouches',
    'Shrink',
    'Shrink bags (barrier, food)',
    'Shrink bags (PE pallet)',
    'Gaylords & IBC totes',
    'Tape',
    'Corner boards',
    'Lidding and laminate film',
    'Rigid (blow mold)',
    'MRO',
    'Strapping',
    'Chipboard & slip sheets',
    'Corrugated',
    'Crates (custom)',
    'FIBC / bulk bags',
    'Labels',
    'Paper (kraft/sheeting/rolls)'
  ];

  function categoryNames(model) {
    var rows = (model.categories || []).filter(function (row) {
      return row && row.active !== false && row.name && row.name !== 'Inbound freight (carrier)';
    });
    if (!rows.length) return FALLBACK_CATEGORIES.slice();
    return rows.map(function (row) { return row.name; });
  }

  function keywordCategory(keyword, categories) {
    var text = String(keyword || '').toLowerCase();
    var rules = [
      ['stretch', 'Stretch wrap/film/hoods'],
      ['shrink', 'Shrink'],
      ['corrugat', 'Corrugated'],
      ['pallet', 'Pallets'],
      ['crate', 'Crates (custom)'],
      ['tape', 'Tape'],
      ['poly bag', 'Poly bags/tubing/sheeting'],
      ['food', 'Shrink bags (barrier, food)'],
      ['void', 'MRO']
    ];
    var i;
    for (i = 0; i < rules.length; i++) {
      if (text.indexOf(rules[i][0]) >= 0 && categories.indexOf(rules[i][1]) >= 0) return rules[i][1];
    }
    return '';
  }

  function googlePosition(row, kind) {
    var position = kind === 'map' ? row.map_pack_pos : row.organic_pos;
    var source = metricSource(row.notes, row.engine, kind);
    var state = metricState(row.notes, kind, position);
    if (source !== 'Google' || state === 'unchecked') return null;
    if (state === 'unranked') return null;
    return position == null || position === '' ? null : Number(position);
  }

  function renderCategoryRanks(model) {
    var categories = categoryNames(model);
    var rows = (model.google || []).filter(function (row) { return row.engine === 'google'; });
    var weeks = [];
    rows.forEach(function (row) {
      if (row.week_of && weeks.indexOf(row.week_of) < 0) weeks.push(row.week_of);
    });
    weeks.sort();
    var cards = categories.map(function (category) {
      var keywords = [];
      rows.forEach(function (row) {
        if (keywordCategory(row.keyword, categories) !== category) return;
        if (keywords.indexOf(row.keyword) < 0) keywords.push(row.keyword);
      });
      var positions = [];
      var body = keywords.map(function (keyword) {
        var latest = rows.filter(function (row) { return row.keyword === keyword; }).sort(function (a, b) {
          return String(a.week_of || '').localeCompare(String(b.week_of || ''));
        }).pop();
        var organic = latest ? googlePosition(latest, 'organic') : null;
        var map = latest ? googlePosition(latest, 'map') : null;
        var shown = organic != null ? organic : map;
        if (shown != null) positions.push(shown);
        var trend = weeks.length < 2 ? 'No data yet' : weeks.map(function (week) {
          var hit = rows.filter(function (row) { return row.keyword === keyword && row.week_of === week; })[0];
          var pos = hit ? (googlePosition(hit, 'organic') != null ? googlePosition(hit, 'organic') : googlePosition(hit, 'map')) : null;
          return pos == null ? 'No data yet' : '#' + pos;
        }).join(' → ');
        return '<tr><td data-label="Keyword">' + esc(keyword) + '</td><td data-label="Google position">' +
          esc(shown == null ? 'No data yet' : '#' + shown) + '</td><td data-label="Trend">' + esc(trend) + '</td></tr>';
      }).join('');
      if (!keywords.length) {
        body = '<tr><td colspan="3">No data yet</td></tr>';
      }
      var avg = positions.length
        ? (Math.round((positions.reduce(function (sum, n) { return sum + n; }, 0) / positions.length) * 10) / 10)
        : null;
      return '<article class="mkt-card mkt-cat" data-mkt-category="' + esc(category) + '">' +
        '<h3 class="mkt-h">' + esc(category) + '</h3>' +
        '<div class="mkt-cat-avg" data-mkt-category-avg>' + esc(avg == null ? 'No data yet' : 'Average #' + avg) + '</div>' +
        '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Keyword</th><th>Google position</th><th>Trend</th></tr></thead><tbody>' +
        body + '</tbody></table></div></article>';
    }).join('');
    return '<h3 class="mkt-h">Google rankings by product category</h3>' +
      '<p class="sec-sub">Categories come from the Driven master product list. A Google position shows only when the check was a Google check. Search Console is not connected yet, so a missing Google check stays No data yet.</p>' +
      '<div data-mkt-category-ranks>' + cards + '</div>';
  }

  function renderSearchReviews(model) {
    var reviews = reviewRows(model);
    var latestReview = reviews[reviews.length - 1];
    var rating = latestReview.rating == null ? '—' : Number(latestReview.rating).toFixed(1);
    var count = latestReview.review_count == null ? '—' : String(latestReview.review_count);
    var reviewNote = model.reviewsMissing
      ? 'The review log did not load. Showing the Dec 29, 2026 baseline: 5.0 stars, 3 reviews.'
      : 'Google Business Profile. Baseline is 5.0 stars and 3 reviews as of Dec 29, 2026.';
    var trendRows = reviews.map(function (row) {
      return '<tr><td data-label="Week">' + esc(prettyDate(row.week_of)) + '</td><td data-label="Checked">' + esc(prettyDate(row.checked_on)) + '</td><td class="num" data-label="Rating">' + esc(row.rating == null ? '—' : Number(row.rating).toFixed(1)) + '</td><td class="num" data-label="Reviews">' + esc(row.review_count == null ? '—' : row.review_count) + '</td><td class="num" data-label="Target">25</td></tr>';
    }).join('');

    var ranked = normalizedRankings(model.google);
    var week = latestRankWeek(ranked);
    var latest = ranked.filter(function (row) { return !week || row.week === week; });
    var pairs = [];
    latest.forEach(function (row) {
      var key = row.keyword + '\n' + row.town;
      if (!pairs.some(function (pair) { return pair.key === key; })) {
        pairs.push({ key: key, keyword: row.keyword, town: row.town });
      }
    });
    if (!pairs.length) {
      SEARCH_CATEGORIES.forEach(function (keyword) {
        SEARCH_TOWNS.forEach(function (town) {
          pairs.push({ key: keyword + '\n' + town, keyword: keyword, town: town });
        });
      });
    }
    var engineView = model.rankEngine || 'best';
    var rankRows = [];
    pairs.forEach(function (pair) {
        var keyword = pair.keyword;
        var town = pair.town;
        var hits = latest.filter(function (row) { return row.keyword === keyword && row.town === town; });
        var shown = engineView === 'best' ? hits : hits.filter(function (row) { return row.engine === engineView; });
        var mapMetric = pickMetric(shown, 'map');
        var organicMetric = pickMetric(shown, 'organic');
        rankRows.push('<tr><td data-label="Keyword">' + esc(keyword) + '</td><td data-label="Town">' + esc(town) + '</td><td data-label="Map pack">' + labeledRank(mapMetric) + '</td><td data-label="Organic">' + labeledRank(organicMetric) + '</td></tr>');
    });
    var engineButtons = [
      ['best', 'Best available'],
      ['google', 'Google rows'],
      ['brave', 'Brave rows']
    ].map(function (item) {
      return '<button type="button" class="fin-tab' + (engineView === item[0] ? ' active' : '') + '" data-mkt-action="rank-engine" data-mkt-engine="' + item[0] + '">' + item[1] + '</button>';
    }).join('');
    var rankNote = model.googleMissing
      ? 'The rankings table did not load. No position is invented.'
      : latest.length
        ? 'Latest check' + (week ? ' for the week of ' + prettyDate(week) : '') + '. Each position is labeled with its source. Google means a Google check. Brave and Approx. are not Google ranks. Top 3 is green, 4 to 10 is yellow, and not ranked is red. Not checked stays blank.'
        : 'No ranking rows are saved yet. The category and town list is ready. A blank check stays uncolored until a position is written. No rank is invented.';
    if (latest.length && engineView === 'best') {
      rankNote += ' Best available uses a Google check when one exists, otherwise the Brave check.';
    }

    var prompts = [];
    (model.engines || []).forEach(function (row) {
      if (row.prompt && prompts.indexOf(row.prompt) < 0) prompts.push(row.prompt);
    });
    if (!prompts.length) prompts = ENGINE_PROMPTS.slice();
    var aiRows = prompts.map(function (prompt) {
      var cells = SEARCH_ENGINES.map(function (engine) {
        var hits = (model.engines || []).filter(function (row) {
          return row.prompt === prompt && row.engine === engine.key;
        }).sort(function (a, b) { return String(a.checked_at).localeCompare(String(b.checked_at)); });
        var row = hits.length ? hits[hits.length - 1] : null;
        var label = !row ? 'Not checked yet' : row.mentioned === true ? 'Mentioned' : row.mentioned === false ? 'Not mentioned' : 'Checked';
        var cls = !row ? 'na' : row.mentioned === true ? 'yes' : 'no';
        return '<td data-label="' + esc(engine.label) + '"><span class="' + cls + '">' + esc(label) + '</span></td>';
      }).join('');
      return '<tr><td data-label="Question">' + esc(prompt) + '</td>' + cells + '</tr>';
    }).join('');
    var aiNote = model.enginesMissing
      ? 'The AI visibility table did not load.'
      : (model.engines || []).length
        ? 'Latest check for whether Grok, ChatGPT, and Claude mention Driven Solutions.'
        : 'No AI engine checks are saved yet. Grok, ChatGPT, and Claude stay blank until a check is written.';

    var fixItems = SEARCH_FIXES.map(function (item) {
      return '<li>' + esc(item) + '</li>';
    }).join('');

    return '<section class="mkt-stage" data-stage="search" data-mkt-search-reviews>' +
      '<div class="kpi-sec-hdr"><div class="kpi-sec-name">Search &amp; Reviews</div></div>' +
      '<p class="sec-sub">Google reviews, where Driven ranks, and whether the AI engines name Driven. Team view. No budget figures.</p>' +
      '<h3 class="mkt-h">Google Business Profile reviews</h3>' +
      '<p class="sec-sub">' + esc(reviewNote) + '</p>' +
      '<div class="summary-grid mkt-summary">' +
      '<div class="sum-card"><div class="sum-num" data-mkt-review-rating>' + esc(rating) + '</div><div class="sum-lbl">star rating</div></div>' +
      '<div class="sum-card"><div class="sum-num" data-mkt-review-count>' + esc(count) + '</div><div class="sum-lbl">Google reviews</div></div>' +
      '<div class="sum-card"><div class="sum-num">25</div><div class="sum-lbl">target by Mar 31, 2027</div></div>' +
      '<div class="sum-card"><div class="sum-num">' + esc(count) + ' / 25</div><div class="sum-lbl">reviews toward the target</div></div></div>' +
      '<p class="mkt-hint">Target: 25 reviews by the end of Q1 2027. That number is a target, not a result.</p>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone" data-mkt-review-trend><thead><tr><th>Week</th><th>Checked</th><th>Rating</th><th>Reviews</th><th>Target</th></tr></thead><tbody>' + trendRows + '</tbody></table></div>' +
      renderCategoryRanks(model) +
      '<h3 class="mkt-h">Google rankings</h3>' +
      '<p class="sec-sub">' + esc(rankNote) + '</p>' +
      '<div class="mkt-rank-engines" data-mkt-rank-engines>' + engineButtons + '</div>' +
      '<p class="mkt-hint"><span class="mkt-rank mkt-rank-top">Top 3</span> <span class="mkt-rank mkt-rank-mid">4 to 10</span> <span class="mkt-rank mkt-rank-out">Not ranked</span></p>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone" data-mkt-google-ranks><thead><tr><th>Keyword</th><th>Town</th><th>Map pack</th><th>Organic</th></tr></thead><tbody>' + rankRows.join('') + '</tbody></table></div>' +
      '<h3 class="mkt-h">AI visibility</h3>' +
      '<p class="sec-sub">' + esc(aiNote) + '</p>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone" data-mkt-ai-mentions><thead><tr><th>Question</th><th>Grok</th><th>ChatGPT</th><th>Claude</th></tr></thead><tbody>' + aiRows + '</tbody></table></div>' +
      '<h3 class="mkt-h">Known fixes</h3>' +
      '<ul class="mkt-fix-list" data-mkt-search-fixes>' + fixItems + '</ul>' +
      '</section>';
  }

  function renderReach(model) {
    var latest = latestWeekPosts(model);
    var channelRows = REACH_CHANNELS.map(function (channel, index) {
      var live = 'No saved week yet';
      if (latest) {
        if (channel.live === 'linkedin') live = 'Last saved week: company ' + (latest.posts_linkedin_company == null ? '—' : latest.posts_linkedin_company) + ', profile ' + (latest.posts_linkedin_profile == null ? '—' : latest.posts_linkedin_profile);
        else if (channel.live === 'seo') live = 'Sessions ' + (latest.website_sessions == null ? 'not entered' : latest.website_sessions) + '. GBP views ' + (latest.gbp_views == null ? 'not entered' : latest.gbp_views);
        else if (channel.live === 'video') live = 'Videos shipped ' + (latest.posts_video == null ? '—' : latest.posts_video);
        else if (channel.live === 'email') live = 'Open rate ' + (latest.email_open_rate == null ? 'not tracked' : latest.email_open_rate + '%');
        else if (channel.live === 'social') live = 'FB/IG posts ' + (latest.posts_fb_ig == null ? '—' : latest.posts_fb_ig);
        else live = 'Events are logged outside this tab until a week records them.';
      }
      return '<tr><td class="num" data-label="#">' + (index + 1) + '</td><td data-label="Channel">' + esc(channel.name) + '</td><td data-label="Goal">' + esc(channel.goal) + '</td><td data-label="Live">' + esc(live) + '</td></tr>';
    }).join('');

    var sourceCounts = countBy(model.companies, function (row) { return row.lead_source || '(blank)'; });
    var dealCounts = countBy(model.deals, function (row) { return row.lead_source || '(blank)'; });
    var sourceRows = Object.keys(sourceCounts).sort().map(function (key) {
      return '<tr><td data-label="Lead source">' + esc(key) + '</td><td class="num" data-label="Companies">' + sourceCounts[key] + '</td><td class="num" data-label="Deals">' + (dealCounts[key] || 0) + '</td></tr>';
    }).join('') || '<tr><td colspan="3">Lead sources load after sign-in. None are stored in this page.</td></tr>';

    var weeks = {};
    (model.activity || []).forEach(function (row) {
      var week = mondayKey(row.at);
      if (!week) return;
      if (!weeks[week]) weeks[week] = { touches: 0, emails: 0, walks: 0 };
      if (row.kind === 'call' || row.kind === 'visit' || row.kind === 'touch' || row.kind === 'meeting') weeks[week].touches += 1;
      if (row.kind === 'email') weeks[week].emails += 1;
      if (row.kind === 'visit' || row.kind === 'meeting') weeks[week].walks += 1;
    });
    var weekKeys = Object.keys(weeks).sort().slice(-8);
    var touchRows = weekKeys.map(function (week) {
      var row = weeks[week];
      return '<tr><td data-label="Week">' + esc(prettyDate(week)) + '</td><td class="num" data-label="Touches">' + row.touches + '</td><td class="num" data-label="Target">56</td><td class="num" data-label="Emails">' + row.emails + '</td><td class="num" data-label="Visits or meetings">' + row.walks + '</td></tr>';
    }).join('') || '<tr><td colspan="5">No CRM touches in the loaded window yet.</td></tr>';

    var rock = rockProgress(model.weeks, model.today);
    var outreachCounts = countBy(model.outreach, function (row) { return row.status || '(blank)'; });
    var outreachText = Object.keys(outreachCounts).length
      ? Object.keys(outreachCounts).sort().map(function (key) { return esc(key) + ' ' + outreachCounts[key]; }).join(' · ')
      : 'No outreach rows loaded.';
    var tallyNote = (model.tally || []).length ? (model.tally.length + ' outreach tally days saved.') : 'Outreach tally is empty. Dials and appointments will show here when that table has rows.';

    var cadenceRows = WEEKLY_CADENCE.map(function (row) {
      return '<tr><td data-label="When">' + esc(row.when) + '</td><td data-label="What">' + esc(row.item) + '</td></tr>';
    }).join('');
    var milestoneRows = Q1_MILESTONES.map(function (row) {
      return '<tr><td data-label="Date">' + esc(prettyDate(row.date)) + '</td><td data-label="Milestone">' + esc(row.label) + '</td></tr>';
    }).join('');
    var themeRows = MONTH_THEMES.map(function (row) {
      return '<tr><td data-label="Month">' + esc(row[0]) + '</td><td data-label="Theme">' + esc(row[1]) + '</td></tr>';
    }).join('');
    var ownerBudget = model.showOwnerBudget
      ? '<aside class="mkt-owner-budget" data-mkt-owner-budget="1"><div class="kpi-sec-name">Owner budget</div><p>Marketing and entertainment cap: $600 a month. This figure stays on the owner view.</p></aside>'
      : '';

    return '<section data-mkt-view-panel="reach">' +
      ownerBudget +
      '<section class="mkt-stage" data-stage="market"><div class="kpi-sec-hdr"><div class="kpi-sec-name">Target market</div></div>' +
      '<p class="sec-sub">Who we go after, and how far. Delivery area is a separate idea.</p>' +
      '<div class="mkt-card"><p><b>Target area:</b> B2B manufacturing plants within about 150 miles of River Falls, WI. Food companies are in. No retail sellers.</p>' +
      '<p class="mkt-hint">Distance grades: A within about 150 miles. B about 150–325 miles, graded on the other fit criteria. C beyond about 325 miles.</p>' +
      '<p class="mkt-hint">Delivery area: in-house delivery on our own truck within 35 miles of River Falls. Trusted shipping partners cover customers farther out.</p>' +
      '<p class="mkt-hint">Ranking areas on this tab: River Falls, Hudson, Eau Claire, Twin Cities, Minneapolis, and western Wisconsin.</p></div></section>' +
      '<section class="mkt-stage" data-stage="icp"><div class="kpi-sec-hdr"><div class="kpi-sec-name">Target customer</div></div>' +
      '<p class="sec-sub">Ideal customer profile. One avatar, not one per product line.</p>' +
      '<div class="mkt-card"><p><b>Ideal customer:</b> a B2B manufacturing plant, $10M–$100M annual revenue, within about 150 miles of River Falls. The product will not ship on a standard 48x40 pallet. Rolls, coils, long extrusions, oversized steel, machines, and export loads. They need both packaging materials and packaging systems. Food companies are in. No retail sellers.</p>' +
      '<p class="mkt-hint">Plant types, in order: roll and sheet converters, metal fabrication and machining, industrial machinery, coils and HVAC, plastics extrusion, electrical transformers, drum chemicals.</p>' +
      '<p class="mkt-hint">Preferred champion: the engineer who owns the spec. Decision-maker: the plant manager, owner, purchasing, or whoever signs. They must be in the room by the quote stage. One buyer often wears several hats.</p>' +
      '<p class="mkt-hint">They value service and reliability over the lowest price. Lead with custom pallets and crates, then film and the rest into the same accounts. The one offer is a free line walk.</p>' +
      '<p class="mkt-hint">Bad fit, or send to the volume lane: one standard 48x40 pallet in big volume, price-only buying, central or national purchasing, retail sellers, and film makers or carton plants that compete with Driven.</p></div></section>' +
      '<section class="mkt-stage" data-stage="plan-summary"><div class="kpi-sec-hdr"><div class="kpi-sec-name">Marketing plan</div></div>' +
      '<p class="sec-sub">Locked Dec 28, 2026. Changes only at the quarterly review. Nothing posts, publishes, or sends without Rich’s OK on that draft.</p>' +
      '<div class="mkt-card"><p><b>One goal:</b> book free line walks with avatar plants. Marketing fills the calendar with line walks and supports sales. Social is support, not the engine.</p>' +
      '<p class="mkt-hint">Lead line: “We’re in the people business. Packaging is the tool to get there.” One offer: the free line walk.</p>' +
      '<p class="mkt-hint">Channels, in order: LinkedIn first, SEO and the custom-packaging hub, one phone video a week, email nurture, then Facebook and Instagram Monday through Friday.</p>' +
      '<p class="mkt-hint">Q1 rock: 26 marketing-sourced free line walks by Mar 31, 2027. On track means 8 by Jan 31 and 17 by Feb 28. Paid ads stay off until after $2M revenue.</p></div></section>' +
      '<section class="mkt-stage" data-stage="calendar"><div class="kpi-sec-hdr"><div class="kpi-sec-name">Marketing schedule</div></div>' +
      '<p class="sec-sub">Weekly cadence and the Q1 2027 dated milestones.</p>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone" data-mkt-cadence><thead><tr><th>When</th><th>What</th></tr></thead><tbody>' + cadenceRows + '</tbody></table></div>' +
      '<h3 class="mkt-h">Q1 milestones</h3>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone" data-mkt-milestones><thead><tr><th>Date</th><th>Milestone</th></tr></thead><tbody>' + milestoneRows + '</tbody></table></div>' +
      '<h3 class="mkt-h">Q1 monthly themes</h3>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Month</th><th>Theme</th></tr></thead><tbody>' + themeRows + '</tbody></table></div></section>' +
      '<section class="mkt-stage" data-stage="brand"><div class="kpi-sec-hdr"><div class="kpi-sec-name">1. Brand reach</div></div>' +
      '<p class="sec-sub">How the brand gets out. LinkedIn first. Paid ads stay off until after $2M.</p>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>#</th><th>Channel</th><th>Goal</th><th>Live numbers</th></tr></thead><tbody>' + channelRows + '</tbody></table></div></section>' +
      '<section class="mkt-stage" data-stage="who"><div class="kpi-sec-hdr"><div class="kpi-sec-name">2. Who we talk to</div></div>' +
      '<p class="sec-sub">One avatar. Food companies are in. No retail sellers.</p>' +
      '<div class="mkt-card"><p><b>Target customer:</b> a B2B manufacturing plant, $10M–$100M annual revenue, within about 150 miles of River Falls, WI. The product will not ship on a standard 48x40 pallet. Food companies are in. No retail sellers.</p>' +
      '<p class="mkt-hint">Plant types, in order: roll and sheet converters, metal fabrication and machining, industrial machinery, coils and HVAC, plastics extrusion, electrical transformers, drum chemicals.</p>' +
      '<p class="mkt-hint">Buyer: the engineer who owns the spec is the preferred champion. The plant manager, owner, purchasing, or whoever signs must be in the room by the quote stage. One buyer often wears several hats.</p>' +
      '<p class="mkt-hint">They value service and reliability over the lowest price. Lead with custom pallets and crates, then film and the rest into the same accounts. The one offer is a free line walk.</p></div>' +
      '<h3 class="mkt-h">Leads by source</h3>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Lead source</th><th>Companies</th><th>Deals</th></tr></thead><tbody>' + sourceRows + '</tbody></table></div></section>' +
      '<section class="mkt-stage" data-stage="touches"><div class="kpi-sec-hdr"><div class="kpi-sec-name">3. Touches</div></div>' +
      '<p class="sec-sub">Team funnel: 2,880 touches, 192 line walks, 96 quotes, 24 new customers, 8 new core customers. Rich and Landon each: 28 touches and 2 line walks a week. Marketing rock: 26 marketing-sourced line walks by Mar 31.</p>' +
      '<div class="summary-grid mkt-summary"><div class="sum-card"><div class="sum-num">' + esc(rock.actual) + '</div><div class="sum-lbl">marketing line walks of 26</div></div>' +
      '<div class="sum-card"><div class="sum-num">56</div><div class="sum-lbl">team touches / week</div></div>' +
      '<div class="sum-card"><div class="sum-num">4</div><div class="sum-lbl">team line walks / week</div></div>' +
      '<div class="sum-card"><div class="sum-num">26</div><div class="sum-lbl">marketing walks by Mar 31</div></div></div>' +
      '<div class="mkt-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Week</th><th>Touches</th><th>Target</th><th>Emails</th><th>Visits or meetings</th></tr></thead><tbody>' + touchRows + '</tbody></table></div>' +
      '<p class="mkt-hint">Touches here are CRM calls, visits, meetings, and huddle touches. Emails are counted separately. The CRM does not log a free line walk as its own activity, so visits and meetings are the closest live stand-in. Marketing-sourced walks come from the weekly scorecard.</p>' +
      '<p class="mkt-hint">Outreach list: ' + outreachText + '. ' + esc(tallyNote) + '</p></section>' +
      renderSearchReviews(model) +
      renderRock(model) +
      '</section>';
  }

  function viewHtml(model) {
    var body = model.view === 'week' ? renderWeek(model)
      : model.view === 'rank' ? renderRank(model)
      : model.view === 'plan' ? renderPlan(model)
      : model.view === 'channels' ? renderChannels()
      : model.view === 'rock' ? renderRock(model)
      : renderReach(model);
    return '<div data-mkt-root>' + banner(model) + summaryStrip(model) + subnav(model.view) + body + '</div>';
  }

  function readControl(el) {
    if (!el || !el.name) return;
    if (el.name.indexOf('week.') === 0) {
      var key = el.name.slice(5);
      state.weekDraft[key] = el.type === 'checkbox' ? el.checked : el.value;
      if (key === 'week_of' && el.value) {
        var monday = mondayOf(el.value);
        if (monday && monday !== state.weekOf) {
          if (state.dirty && typeof root.confirm === 'function' && !root.confirm('Leave this week without saving?')) {
            render();
            return;
          }
          state.weekOf = monday;
          state.weekDraft.week_of = monday;
          var found = null;
          state.weeks.forEach(function (row) {
            if (String(row.week_of).slice(0, 10) === monday) found = row;
          });
          var notes = state.weekDraft.notes;
          var next = found ? draftFromRow(found) : emptyWeek(monday);
          if (!found) next.notes = notes;
          state.weekDraft = next;
          state.dirty = false;
          render();
          return;
        }
      }
      state.dirty = true;
      var total = host && host.querySelector('[data-mkt-week-total]');
      if (total && key.indexOf('walks_') === 0) total.textContent = String(walkTotal(state.weekDraft));
      return;
    }
    if (el.name === 'ai.checked_on') {
      state.aiDate = el.value || state.aiDate;
      return;
    }
    if (el.name.indexOf('ai.') === 0) {
      var bits = el.name.split('.');
      if (!state.aiDraft[bits[1]]) state.aiDraft[bits[1]] = {};
      state.aiDraft[bits[1]][bits[2]] = el.value;
      return;
    }
    if (el.name === 'keyword.new') state.newKeyword = el.value;
    if (el.name.indexOf('keyword.month.') === 0) state.rankMonth = monthStart(el.value || state.rankMonth);
  }

  function fieldValue(name) {
    var el = host && host.querySelector('[name="' + name + '"]');
    return el ? el.value : '';
  }

  function refresh() {
    if (!client || !state) return Promise.resolve();
    return load(client).then(function (data) {
      if (!state) return;
      applyLoaded(data);
      render();
    });
  }

  function afterWrite(result, okText) {
    if (!state) return;
    if (!result || result.error) {
      state.message = (result && result.error) || 'The save did not finish.';
      state.messageKind = 'bad';
      render();
      return;
    }
    state.dirty = false;
    state.message = okText;
    state.messageKind = 'ok';
    refresh();
  }

  function onClick(ev) {
    var btn = ev.target.closest('[data-mkt-action]');
    if (!btn || !state) return;
    var action = btn.getAttribute('data-mkt-action');
    if (action === 'view') {
      state.view = btn.getAttribute('data-mkt-view');
      state.message = '';
      render();
      return;
    }
    if (action === 'rank-engine') {
      state.rankEngine = btn.getAttribute('data-mkt-engine') || 'best';
      render();
      return;
    }
    if (action === 'reload') {
      state.dirty = false;
      refresh();
      return;
    }
    if (!client) {
      state.message = 'Sign in before saving.';
      state.messageKind = 'bad';
      render();
      return;
    }
    if (action === 'save-week') {
      state.message = 'Saving…';
      state.messageKind = '';
      render();
      saveWeek(client, state.weekDraft).then(function (result) {
        if (!state) return;
        if (result.error) {
          state.message = result.error;
          state.messageKind = 'bad';
          render();
          return;
        }
        var week = String(result.row.week_of).slice(0, 10);
        state.weekOf = week;
        state.dirty = false;
        load(client).then(function (data) {
          if (!state) return;
          applyLoaded(data);
          var found = null;
          (state.weeks || []).forEach(function (row) {
            if (String(row.week_of).slice(0, 10) === week) found = row;
          });
          state.weekDraft = found ? draftFromRow(found) : draftFromRow(result.row);
          state.message = 'Saved the week of ' + prettyDate(week) + ' and reloaded it.';
          state.messageKind = 'ok';
          render();
        });
      });
      return;
    }
    if (action === 'save-ai') {
      var rows = [];
      QUESTIONS.forEach(function (q) {
        PLATFORMS.forEach(function (platform) {
          var val = state.aiDraft[q.key] && state.aiDraft[q.key][platform.key];
          if (val === 'yes' || val === 'no') {
            rows.push({
              checked_on: state.aiDate,
              platform: platform.key,
              question_key: q.key,
              showed_up: val === 'yes'
            });
          }
        });
      });
      if (!state.aiDate) {
        state.message = 'Pick the check date.';
        state.messageKind = 'bad';
        render();
        return;
      }
      if (!rows.length) {
        state.message = 'Mark at least one platform yes or no. Not tested is left blank.';
        state.messageKind = 'bad';
        render();
        return;
      }
      Promise.resolve(client.from('mkt_ai_visibility').upsert(rows, { onConflict: 'checked_on,platform,question_key' }).select('*')).then(function (res) {
        afterWrite(res && res.error ? { error: messageOf(res.error) } : { ok: true }, 'Saved the AI check and reloaded it.');
      });
      return;
    }
    if (action === 'add-keyword') {
      var phrase = String(state.newKeyword || '').trim();
      if (phrase.length < 2) {
        state.message = 'Enter a keyword of at least 2 characters.';
        state.messageKind = 'bad';
        render();
        return;
      }
      var order = (state.keywords || []).reduce(function (max, row) {
        return Math.max(max, Number(row.sort_order) || 0);
      }, 0) + 1;
      Promise.resolve(client.from('mkt_keywords').insert({ phrase: phrase, sort_order: order, active: true }).select('*')).then(function (res) {
        state.newKeyword = '';
        afterWrite(res && res.error ? { error: messageOf(res.error) } : { ok: true }, 'Added the keyword and reloaded the list.');
      });
      return;
    }
    if (action === 'save-keyword') {
      var id = btn.getAttribute('data-mkt-id');
      var nextPhrase = String(fieldValue('keyword.phrase.' + id) || '').trim();
      var month = monthStart(fieldValue('keyword.month.' + id) || state.rankMonth);
      var positionRaw = String(fieldValue('keyword.position.' + id) || '').trim();
      if (nextPhrase.length < 2) {
        state.message = 'The keyword needs at least 2 characters.';
        state.messageKind = 'bad';
        render();
        return;
      }
      var position = null;
      if (positionRaw !== '') {
        position = Number(positionRaw);
        if (!isFinite(position) || position < 1 || position > 100 || Math.round(position) !== position) {
          state.message = 'Position is a whole number from 1 to 100, or blank if it is not tracked.';
          state.messageKind = 'bad';
          render();
          return;
        }
      }
      if (String(id).indexOf('seed-') === 0) {
        state.message = 'Keywords save after the marketing tables load.';
        state.messageKind = 'bad';
        render();
        return;
      }
      var phraseWrite = client.from('mkt_keywords').update({ phrase: nextPhrase }).eq('id', id);
      var rankWrite = position == null
        ? client.from('mkt_keyword_ranks').delete().eq('keyword_id', id).eq('checked_on', month)
        : client.from('mkt_keyword_ranks').upsert({ keyword_id: Number(id), checked_on: month, position: position }, { onConflict: 'keyword_id,checked_on' });
      Promise.all([Promise.resolve(phraseWrite), Promise.resolve(rankWrite)]).then(function (results) {
        var failed = results.filter(function (res) { return res && res.error; })[0];
        state.rankMonth = month;
        afterWrite(failed ? { error: messageOf(failed.error) } : { ok: true }, 'Saved the keyword and reloaded it.');
      });
      return;
    }
    if (action === 'hide-keyword') {
      var hideId = btn.getAttribute('data-mkt-id');
      Promise.resolve(client.from('mkt_keywords').update({ active: false }).eq('id', hideId)).then(function (res) {
        afterWrite(res && res.error ? { error: messageOf(res.error) } : { ok: true }, 'Hid the keyword and reloaded the list.');
      });
      return;
    }
    if (action === 'save-fix') {
      var fixId = Number(btn.getAttribute('data-mkt-id'));
      var status = fieldValue('fix.status.' + fixId);
      var statusOn = fieldValue('fix.date.' + fixId) || null;
      Promise.resolve(client.from('mkt_fix_checklist').update({ status: status, status_on: statusOn }).eq('id', fixId).select('*')).then(function (res) {
        afterWrite(res && res.error ? { error: messageOf(res.error) } : { ok: true }, 'Saved fix ' + fixId + ' and reloaded it.');
      });
      return;
    }
    if (action === 'save-plan') {
      var itemKey = btn.getAttribute('data-mkt-id');
      var planStatus = fieldValue('plan.status.' + itemKey);
      var planDate = fieldValue('plan.date.' + itemKey) || null;
      Promise.resolve(client.from('mkt_plan_checklist').update({ status: planStatus, status_on: planDate }).eq('item_key', itemKey).select('*')).then(function (res) {
        afterWrite(res && res.error ? { error: messageOf(res.error) } : { ok: true }, 'Saved the plan item and reloaded it.');
      });
    }
  }

  function render() {
    if (!host || !state) return;
    host.innerHTML = viewHtml(state);
    if (typeof host.querySelector !== 'function') return;
    host.oninput = function (ev) { readControl(ev.target); };
    host.onchange = function (ev) { readControl(ev.target); };
    host.onclick = onClick;
  }

  function open(db, role) {
    client = db;
    host = root.document ? root.document.getElementById('mkt-mount') : null;
    if (!host) return;
    if (!state) {
      state = initialState();
      state.showOwnerBudget = role === 'owner';
      render();
      refresh();
      return;
    }
    state.showOwnerBudget = role === 'owner';
    render();
  }

  function close() {
    client = null;
    state = null;
    if (host) host.innerHTML = '';
    host = null;
  }

  return {
    ROCK_GOAL: ROCK_GOAL,
    BASELINE_REVENUE: BASELINE_REVENUE,
    GA4_PROPERTY: GA4_PROPERTY,
    GA4_MEASUREMENT: GA4_MEASUREMENT,
    QUESTIONS: QUESTIONS,
    PLATFORMS: PLATFORMS,
    ENGINE_PROMPTS: ENGINE_PROMPTS,
    ENGINES: ENGINES,
    FIXES: FIXES,
    PLAN: PLAN,
    CHANNELS: CHANNELS,
    RHYTHM: RHYTHM,
    POST_FIELDS: POST_FIELDS,
    SCORE_REFERENCE: SCORE_REFERENCE,
    mondayOf: mondayOf,
    onTrackAsOf: onTrackAsOf,
    rockProgress: rockProgress,
    aiScore: aiScore,
    renderEngineVisibility: renderEngineVisibility,
    rankTone: rankTone,
    metricSource: metricSource,
    metricState: metricState,
    REVIEW_TARGET: REVIEW_TARGET,
    REVIEW_BASELINE: REVIEW_BASELINE,
    SEARCH_CATEGORIES: SEARCH_CATEGORIES,
    renderCategoryRanks: renderCategoryRanks,
    keywordCategory: keywordCategory,
    SEARCH_TOWNS: SEARCH_TOWNS,
    walkTotal: walkTotal,
    cleanWeek: cleanWeek,
    emptyWeek: emptyWeek,
    baselineAiRows: baselineAiRows,
    initialState: initialState,
    viewHtml: viewHtml,
    load: load,
    saveWeek: saveWeek,
    open: open,
    close: close
  };
});
