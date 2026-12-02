-- Proposed Customer mix view for the Command Center Sales tab.
-- DO NOT APPLY until Rich Olson approves this file.
-- Applying it changes the live Driven CRM database (project igaylyhkssahczubiztb).
-- Nothing in this repo runs this file.
--
-- Why a new view:
--   crm_qb_invoices is the QuickBooks invoice mirror (sales, balance, due date,
--   customer). Its row policy allows only commission_role() = 'full', so the
--   rest of crm_team cannot read it, and a direct read would also expose
--   invoice line JSON.
--   crm_margin_by_customer and crm_v_purchase_history are order-log / deal-line
--   views, not trailing-12-month QuickBooks sales, and the margin view is
--   limited to people who can see vendor cost.
--   No existing view returns trailing-12-month sales, last invoice date, open
--   AR, and days past due for the whole team.
--
-- This view returns only those aggregates. It does not return invoice lines,
-- vendor cost, addresses, or payment detail.
-- security_invoker = false matches crm_customers_served: the owner bypasses
-- row security on the mirror, then private.is_crm_team() keeps every other
-- session at zero rows. Anon is revoked. There is no new policy on
-- crm_qb_invoices.

create or replace view public.crm_customer_mix
with (security_invoker = false, security_barrier = true) as
with lines as (
  select
    case
      when i.company_id is not null then 'company:' || i.company_id::text
      when nullif(btrim(i.customer_name), '') is not null then 'qb:' || lower(btrim(i.customer_name))
      else 'unassigned'
    end as bucket,
    case
      when i.company_id is not null then coalesce(nullif(btrim(co.name), ''), nullif(btrim(i.customer_name), ''), 'Other / unassigned')
      when nullif(btrim(i.customer_name), '') is not null then btrim(i.customer_name)
      else 'Other / unassigned'
    end as customer,
    (i.company_id is null and nullif(btrim(i.customer_name), '') is null) as unassigned,
    i.txn_date,
    coalesce(i.total, 0) as total,
    coalesce(i.balance, 0) as balance,
    i.due_date
  from public.crm_qb_invoices i
  left join public.crm_companies co on co.id = i.company_id
  where private.is_crm_team()
),
rolled as (
  select
    bucket,
    max(customer) as customer,
    bool_or(unassigned) as unassigned,
    sum(case when txn_date >= (current_date - interval '12 months')::date then total else 0 end) as ttm_sales,
    max(txn_date) filter (where total > 0) as last_order_date,
    sum(case when balance > 0 then balance else 0 end) as open_ar,
    coalesce(max(
      case
        when balance > 0 and due_date is not null and due_date < current_date
        then (current_date - due_date)
        else 0
      end
    ), 0)::integer as days_past_due
  from lines
  group by bucket
)
select
  customer,
  round(ttm_sales, 2) as ttm_sales,
  last_order_date,
  round(open_ar, 2) as open_ar,
  days_past_due,
  unassigned
from rolled
where ttm_sales <> 0 or open_ar > 0;

comment on view public.crm_customer_mix is
  'Trailing-12-month QuickBooks sales and open AR by customer. Zero rows unless the session email is an active crm_team member. No invoice lines and no vendor cost.';

revoke all on table public.crm_customer_mix from public;
revoke all on table public.crm_customer_mix from anon;
grant select on table public.crm_customer_mix to authenticated;
