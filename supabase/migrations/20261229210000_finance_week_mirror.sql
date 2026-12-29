-- Keep the week-4 mirror in step with the plain KPI value.
-- Mirror only when week 4 still holds the previous plain value.
-- If week 4 was written on its own, leave that new week-4 value alone.

create or replace function public.mirror_plain_to_w4()
returns trigger
language plpgsql
as $function$
declare
  k text; tgt text; v jsonb; i int;
  wd jsonb; oldwd jsonb;
  base_keys text[] := array[
    'revenue_weekly','close_rate','pipeline_value','margin_pct','marketing_posts','google_reviews','lead_sources',
    'jobs_completed','on_time_completion','safety_incidents','customer_satisfaction','gross_margin','net_profit',
    'cash_on_hand','ar_days','revenue_per_employee','pct_of_target','cash_collection_rate','labor_pct_sales',
    'customer_complaints','jobs_value','hardscape_revenue','softscape_revenue','patio_revenue','decks_revenue',
    'fencing_revenue','pergolas_revenue','sales_by_week','rigid_sales','flexible_sales','pallets_sales',
    'commission_freight','pipeline','quote_close_rate','open_quotes','new_opportunities','wins','losses',
    'quote_time','fulfillment_time','vendor_performance','on_time_delivery'];
  alias_from text[] := array['weekly_revenue','percent_of_target'];
  alias_to   text[] := array['revenue_weekly','pct_of_target'];
  src_keys text[]; dst_keys text[];
begin
  if NEW.id not in ('driven_cmd','tb_cmd') and NEW.id is not null and NEW.id not like 'trg_test%' then
    return NEW;
  end if;
  wd := coalesce(NEW.week_data, '{}'::jsonb);
  if TG_OP = 'UPDATE' then oldwd := coalesce(OLD.week_data, '{}'::jsonb); else oldwd := '{}'::jsonb; end if;

  src_keys := base_keys || alias_from;
  dst_keys := base_keys || alias_to;
  for i in 1..array_length(src_keys,1) loop
    k := src_keys[i];
    tgt := dst_keys[i] || '_w4';
    if wd ? k then
      if (wd->k) is not distinct from (oldwd->k) then continue; end if;
      -- Compare the incoming week-4 value with the previous plain value.
      -- If week 4 already moved, it is not a stale mirror.
      if (wd->tgt) is distinct from (oldwd->k) then continue; end if;
      v := wd->k;
      if jsonb_typeof(v) = 'number' then
        wd := wd || jsonb_build_object(tgt, v);
      elsif jsonb_typeof(v) = 'string' and (v #>> '{}') ~ '^-?[0-9]+(\.[0-9]+)?$' then
        wd := wd || jsonb_build_object(tgt, to_jsonb((v #>> '{}')::numeric));
      end if;
    end if;
  end loop;
  NEW.week_data := wd;
  return NEW;
end
$function$;

create or replace function public.cc_finance_scorecard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pnl jsonb;
  week jsonb;
  cash jsonb;
begin
  if not (select cc_private.can_see_section('finance')) then
    raise exception 'finance section hidden' using errcode = '42501';
  end if;

  select d.pnl, d.week_data into pnl, week
  from public.dashboard_data d
  where d.id = 'driven_cmd';

  select coalesce(jsonb_agg(jsonb_build_object(
    'week_of', w.week_of,
    'cash_driven', w.cash_driven
  ) order by w.week_of), '[]'::jsonb)
  into cash
  from public.fin_weekly_log w
  where w.cash_driven is not null;

  return jsonb_build_object(
    'source', pnl->>'months_2026_source',
    'as_of', pnl->>'as_of',
    'ar_days', pnl->'ar_days',
    'ar_balance', pnl->'ar_balance',
    'months', coalesce(pnl->'months_2026', '[]'::jsonb),
    'cash', cash,
    'cash_book', week->'cash_on_hand',
    'cash_basis', week->>'cash_on_hand_basis',
    'net_profit_basis', week->>'net_profit_basis',
    'labor_basis', week->>'labor_pct_sales_basis',
    'labor_weeks', jsonb_build_object(
      'w1', week->'labor_pct_sales_w1',
      'w2', week->'labor_pct_sales_w2',
      'w3', week->'labor_pct_sales_w3',
      'w4', week->'labor_pct_sales_w4'
    ),
    'slot_weeks', week->'slot_weeks'
  );
end;
$$;
