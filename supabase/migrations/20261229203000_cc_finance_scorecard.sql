-- One finance scorecard read for the Command Center and, later, the L10 scorecard.
-- Months come from the Driven QuickBooks monthly P&L already stored on dashboard_data.
-- Cash comes from fin_weekly_log.cash_driven only. Trailblazers cash is not returned.

create or replace function public.cc_finance_scorecard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pnl jsonb;
  cash jsonb;
begin
  if not (select cc_private.can_see_section('finance')) then
    raise exception 'finance section hidden' using errcode = '42501';
  end if;

  select d.pnl into pnl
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
    'cash', cash
  );
end;
$$;

revoke all on function public.cc_finance_scorecard() from public, anon;
grant execute on function public.cc_finance_scorecard() to authenticated, service_role;
