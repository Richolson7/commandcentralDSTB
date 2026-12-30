# Command Center sign-in and customer mix

Sign in with your Driven email and password or Google; the screen stays on sign-in until the account is on the Command Center list, and the figures stay in the database. On Sales, Customer mix is the trailing 12 months by customer: a donut, a ranked table, a Protect, Grow, Nurture, or Collect tag, and a warning when the largest customer is over 25% or the top five are over 60%.

## Sign in

1. Open the Command Center. You should see only the sign-in card.
2. Use your work email and password, or choose **Sign in with Google**. Day-to-day sign-in does not send email. **Forgot password** is the only step that sends email.
3. First time on a password: choose **Create your password**. The email has to be one of the three people on the list, and Supabase has to accept the sign-up.
4. Any other signed-in account is turned away. The database policies do the same thing, so hiding the buttons is not the lock.
5. **Sign out** is on the header after you are in. Signing out clears the numbers from the screen.

Rich can open or close a section from **Who can see a section**. Path, people, and pay start as owner-only. Everyone else on the list still sees Sales, including customer mix, and the rest of the operating tabs.

## Growth Path

Open **Path**. The owner-only Growth Path uses a Level 10 layout: Documents, Accountability Chart, Vision Tracker, then the remaining stages. **Accountability Chart** in the main menu opens `#path/accountability`. Vision Tracker uses V/TO headings and leaves a marked empty slot where a piece is not written yet.

The private tables are in `supabase/migrations/20261202120000_command_center_private.sql`. They are not applied until Rich runs that file. Until then, sign-in can succeed and the page still refuses to load company data.

## Customer mix

Open **Sales**. Customer mix sits above the weekly KPI table.

- The donut is trailing-12-month invoiced sales from the QuickBooks invoice mirror (`crm_qb_invoices`), summed by customer. More than 26 paying customers collapse the tail into one **Other** slice. The table still lists every customer.
- Columns: customer, trailing-12-month sales, percent of total, cumulative percent, last order date, open AR, days past due, and where to spend time.
- **Protect** means a large anchor, 10% or more of trailing-12-month sales.
- **Grow** means a mid-size account, from 2% up to 10%.
- **Nurture** means a small account under 2%.
- **Collect** means past-due open AR. That tag wins over the size tags.
- A concentration warning appears when the largest customer is over 25% of trailing-12-month sales, or the top 5 are over 60%.

No customer names or sales dollars are written into this repository. After the migration is approved, the page reads them for the signed-in list only.

## Finance

Open **Finance** on Driven. The scorecard reads `cc_finance_scorecard()`. Monthly revenue, gross margin, labor, operating profit, and after-debt-service profit come from the QuickBooks monthly P&L on `dashboard_data`. Cash comes from `fin_weekly_log.cash_driven`. Trailblazers cash is not returned. The same function is the read path for any L10 finance scorecard that needs these numbers to match. Finance stays on the Command Center list: Rich, Dan Young, and Josh.

## Ops

Open **Ops** on Driven. The tab reads quote stage history, vendor purchase orders, and deal delivery dates. Quote time is weekday hours from Working On Quote to Quote Sent, with a 4-hour target that goes live Jan 8, 2027. Vendor on-time stays blank until purchase orders have a promised date and a received date. On-time delivery uses the deal delivery date as the promise and `delivered_on` as the actual date. `delivery_method` is `own_truck` or `carrier` and stays blank until ops records it.

## Marketing

Open **Marketing** on Driven. The tab opens on target market, the ideal customer, the locked marketing plan, and the Q1 schedule, then brand reach, who we talk to, weekly touches against the 2027 funnel, and Google rankings by category and area. Those four later sections keep the keys `brand`, `who`, `touches`, and `google`. Rank checks stay in `mkt_google_rankings`. Per-engine AI checks stay in `mkt_ai_engine_visibility`. The $600 monthly marketing cap is in an owner-only block, `data-mkt-owner-budget`, so a team copy can omit it. The Q1 rock, weekly scorecard, AI visibility, and plan stay on the same tab. Next to Google keyword ranks, AI visibility tracks ChatGPT, Claude, Grok, Gemini, Perplexity, and Google AI Overview for the packaging prompts: whether Driven is mentioned, position, competitors, snippet, and when it was checked.

The marketing tables are in `supabase/migrations/20261215180000_marketing_scorecard.sql`. The per-engine AI checks are in `supabase/migrations/20261229191000_mkt_ai_engine_visibility.sql`. Google organic and local-pack checks are in `supabase/migrations/20261229194000_mkt_google_rankings.sql`. Signed-in people on the Command Center list can read and update them while the marketing section is on the list. Rich can switch that section to owner-only from **Who can see a section**. Weekly website sessions are typed in. The GA4 property is 570057647 and the measurement ID is G-SMBRYWWZH9. There is no server-side GA4 read in this repo.
