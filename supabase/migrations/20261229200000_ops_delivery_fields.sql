-- Ops tab sources.
-- delivered_on and delivery_method are the missing delivery fields.
-- promised date stays crm_deals.est_delivery_date, which the CRM already stores.
-- Vendor on-time still uses crm_vendor_pos.promised_on and received_on.
-- Those columns exist and are empty. PO dates are empty too.

alter table public.crm_deals
  add column if not exists delivered_on date,
  add column if not exists delivery_method text;

alter table public.crm_deals
  drop constraint if exists crm_deals_delivery_method;
alter table public.crm_deals
  add constraint crm_deals_delivery_method
  check (delivery_method is null or delivery_method in ('own_truck', 'carrier'));

comment on column public.crm_deals.delivered_on is
  'Actual delivery date. Backfilled only from a recorded shipped-to-delivered stage change.';
comment on column public.crm_deals.delivery_method is
  'own_truck for local loads within 35 miles, carrier for outside loads. Blank until ops records it.';
comment on column public.crm_deals.est_delivery_date is
  'Promised delivery date used by the Ops on-time check.';

update public.crm_deals d
set delivered_on = src.delivered_on
from (
  select deal_id, (min(at) at time zone 'America/Chicago')::date as delivered_on
  from public.crm_activity
  where note in ('shipped -> delivered', 'Moved Shipped to Delivered.', 'driven_po -> delivered', 'Moved Driven PO to Delivered.')
  group by deal_id
) src
where d.id = src.deal_id
  and d.delivered_on is null;

update public.crm_deals
set delivered_on = (stage_changed_at at time zone 'America/Chicago')::date
where stage = 'delivered'
  and delivered_on is null
  and stage_changed_at is not null;

create or replace function public.cc_ops_vendors()
returns table (
  vendor_name text,
  po_count bigint,
  promised_count bigint,
  received_count bigint,
  on_time_count bigint,
  map_lead_time text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(nullif(btrim(p.vendor_name), ''), 'Unnamed vendor') as vendor_name,
    count(*) as po_count,
    count(p.promised_on) as promised_count,
    count(p.received_on) as received_count,
    count(*) filter (
      where p.promised_on is not null
        and p.received_on is not null
        and p.received_on <= p.promised_on
    ) as on_time_count,
    (
      select v.lead_time
      from public.crm_vendors v
      where v.lead_time is not null
        and btrim(v.lead_time) <> ''
        and lower(btrim(v.supplier)) = lower(btrim(p.vendor_name))
      order by v.updated_at desc nulls last
      limit 1
    ) as map_lead_time
  from public.crm_vendor_pos p
  where (select cc_private.can_see_section('ops'))
  group by coalesce(nullif(btrim(p.vendor_name), ''), 'Unnamed vendor'), p.vendor_name
  order by 2 desc, 1;
$$;

revoke all on function public.cc_ops_vendors() from public, anon;
grant execute on function public.cc_ops_vendors() to authenticated, service_role;
