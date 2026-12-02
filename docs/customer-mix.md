# Customer mix (Sales tab)

Driven team members use Customer mix on the Command Center Sales tab to see where trailing-12-month sales sit, who still owes money, and where to spend time. Anonymous visitors see the sign-in form and this explanation. They do not see a customer list.

The rest of the Command Center stays open. Only this section checks a sign-in.

## How to read it

Protect is an anchor: one of the top 3 accounts by trailing-12-month sales, or any account at 10% or more, and the invoices are not past due. Keep that relationship.

Grow is mid-size: at least 3% and under 10% of sales, outside those anchors, and not past due. There is room to sell more.

Nurture is a small account under 3%. Stay in touch, and do not spend the week here while an anchor or a past-due bill is waiting. Other / unassigned uses this tag unless that bucket itself is past due.

Collect means open invoices are past due. This tag wins over the others. Get paid before asking for the next order.

The warning shows when the largest named customer is more than 25% of trailing-12-month sales, or the largest five named customers are more than 60%. Those shares use the full total, including Other / unassigned. The same sentences are on the Sales tab, filled from `customer-mix-model.js`.

Other / unassigned is not a company to call. It is invoices with no customer name and no CRM company. Tie them to a customer in QuickBooks or the CRM, then the next load moves the dollars onto that account.

## Who can open it

Sign in with the same Driven CRM email and password, or Google, used on `driven-L10` `crm.html`. Day-to-day sign-in does not send email. Forgot password is the only step that sends email.

After sign-in, the page looks up an active `crm_team` row whose email matches the session. That is the same membership check as the CRM (`private.is_crm_team()`). If the email is not on that list, the section stays on the sign-in form and no mix is loaded. This page does not sign that person out. The Command Center is public, and on GitHub Pages it shares browser storage with the CRM, so a failed check here must not end a CRM session. Signing in with a team email replaces the session. Sign out is on the section after a team sign-in.

## Where the numbers come from

The page reads one view, `public.crm_customer_mix`, at runtime. It does not read the invoice mirror from the browser.

That view does not exist yet. This note and `supabase/migrations/20261202180000_crm_customer_mix.sql` propose it. Do not apply the migration until Rich approves it. Nothing in this repo applies it.

Checked before writing the proposal:

- `crm_qb_invoices` is the QuickBooks invoice mirror. It has the invoice date, total, open balance, due date, QuickBooks customer, and an optional CRM company. Its row policy allows only people whose commission role is `full`, and a direct read includes invoice line JSON.
- `crm_margin_by_customer` and `crm_v_purchase_history` come from the order log (deal lines and vendor POs), not from trailing-12-month QuickBooks invoices. The margin view is also limited to people who can see vendor cost.
- No existing view returns trailing-12-month sales, last invoice date, open receivables, and days past due for the whole team.

The proposed view rolls the invoice mirror up by CRM company when `company_id` is set, otherwise by the QuickBooks customer name. A blank name with no company becomes Other / unassigned. Trailing-12-month sales are invoice totals on or after twelve months before today. Open receivables are invoice balances still above zero, including invoices older than twelve months. Days past due is the oldest open invoice whose due date is before today. The view returns a row only when that sales total is not zero or an open balance remains.

The view is `security_invoker = false`, same idea as `crm_customers_served`: the owner can read the mirror, then `private.is_crm_team()` returns no rows for everyone else. `anon` is revoked. There is no new policy on `crm_qb_invoices`, so invoice lines stay limited to the people who can already see them.

The chart lists every customer the view returns. It does not pad the list out to a fixed count. If a paying customer is missing after the view is approved, the invoice mirror does not have their invoices yet.

Until Rich approves the migration, a signed-in teammate sees a short pending note. The page does not fall back to the invoice table.

## Local sample

`customer-mix-sample.js` is a fictional book used to check the chart, the table, the four tags, and the warning. The page loads it only when the host is localhost or `127.0.0.1` and the address includes `?mix=sample`. Any other host ignores that flag. The sample is not the live book.
