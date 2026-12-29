-- Owner-only Vendor Portal numbers for the Growth Path.
-- Returns counts only. No vendor cost, terms, or customer names.

create or replace function public.cc_path_vendors()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  active_vendors integer;
  score_count integer;
  avg_score numeric;
  products integer;
  po_count integer;
  scored_pos integer;
  on_time_pos integer;
begin
  if not (select cc_private.can_see_section('path')) then
    raise exception 'path section hidden' using errcode = '42501';
  end if;

  select count(*) into active_vendors
  from public.crm_vendors
  where stage = 'active';

  select count(*), avg((values_fit + delivery_speed + communication) / 3.0)
  into score_count, avg_score
  from (
    select distinct on (vendor_id)
      vendor_id, values_fit, delivery_speed, communication
    from public.crm_vendor_scores
    where values_fit is not null
      and delivery_speed is not null
      and communication is not null
    order by vendor_id, rated_at desc nulls last
  ) latest;

  select count(*) into products
  from public.crm_products
  where active is true;

  select
    count(*),
    count(*) filter (where promised_on is not null and received_on is not null),
    count(*) filter (
      where promised_on is not null
        and received_on is not null
        and received_on <= promised_on
    )
  into po_count, scored_pos, on_time_pos
  from public.crm_vendor_pos;

  return jsonb_build_object(
    'active_vendors', active_vendors,
    'vendors_on_map', (select count(*) from public.crm_vendors),
    'score_count', coalesce(score_count, 0),
    'avg_score', avg_score,
    'products', products,
    'po_count', po_count,
    'scored_pos', scored_pos,
    'on_time_pos', on_time_pos,
    'on_time_pct', case when scored_pos > 0 then round((on_time_pos::numeric / scored_pos) * 100, 1) else null end
  );
end;
$$;

revoke all on function public.cc_path_vendors() from public, anon;
grant execute on function public.cc_path_vendors() to authenticated, service_role;
