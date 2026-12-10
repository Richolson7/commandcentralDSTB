-- Driven Margins & Concentration — read path.
-- Access control is the function body plus cc_allowlist.
-- Run supabase/migrations/20261210233000_fin_margin_portal_read.sql.
-- This file is the same change for a human running it in the SQL editor.
-- Re-running it keeps the allowlist check and does not grant anon.
-- It does not DROP, ALTER, UPDATE, or DELETE margin rows.
-- It does not add a table policy. The tables stay service-role only.
--
-- After it succeeds, an allowlisted session can:
--   select public.fin_margin_portal_read();

insert into public.cc_section_visibility (section_key, visibility)
values ('margins', 'allowlist')
on conflict (section_key) do nothing;

create or replace function public.fin_margin_portal_read()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v_anchor date;
  v_partial_month date;
  v_through date;
  v_refreshed timestamptz;
begin
  if not cc_private.is_allowlisted() then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;
  if cc_private.caller_role() is distinct from 'owner'
     and not exists (
       select 1
       from public.cc_section_visibility v
       where v.section_key = 'margins'
         and v.visibility = 'allowlist'
     ) then
    raise exception 'not allowlisted' using errcode = '42501';
  end if;

  select max(m.month) into v_anchor
  from public.fin_concentration_monthly m
  where not coalesce(m.is_partial, false);

  if v_anchor is null then
    select max(m.month) into v_anchor
    from public.fin_concentration_monthly m;
  end if;

  select m.month, m.through_date
    into v_partial_month, v_through
  from public.fin_concentration_monthly m
  where coalesce(m.is_partial, false)
    and (v_anchor is null or m.month > v_anchor)
  order by m.month desc
  limit 1;

  select max(r.refreshed_at) into v_refreshed
  from (
    select max(refreshed_at) as refreshed_at from public.fin_margin_category_monthly
    union all
    select max(refreshed_at) from public.fin_margin_customer_monthly
    union all
    select max(refreshed_at) from public.fin_concentration_monthly
  ) r;

  return jsonb_build_object(
    'timezone', 'America/Chicago',
    'target_gm_pct', 30,
    'anchor_month', v_anchor,
    'partial_month', v_partial_month,
    'partial_through', v_through,
    'refreshed_at', v_refreshed,
    'best3_names', jsonb_build_array(
      'River Valley Converting',
      'Interfacial',
      'SV Labs'
    ),
    'category_monthly', coalesce((
      select jsonb_agg(jsonb_build_object(
        'month', c.month,
        'category', c.category,
        'revenue', c.revenue,
        'costed_revenue', c.costed_revenue,
        'cost', c.cost,
        'gp', c.gp,
        'gm_pct', c.gm_pct,
        'customers', c.customers,
        'orders', c.orders,
        'costed_pct', c.costed_pct,
        'is_partial', c.is_partial,
        'through_date', c.through_date
      ) order by c.month, c.category)
      from public.fin_margin_category_monthly c
    ), '[]'::jsonb),
    'concentration_monthly', coalesce((
      select jsonb_agg(jsonb_build_object(
        'month', m.month,
        'total_revenue', m.total_revenue,
        'top1_name', m.top1_name,
        'top1_share', m.top1_share,
        'top3_share', m.top3_share,
        'top5_share', m.top5_share,
        'top10_share', m.top10_share,
        'hhi', m.hhi,
        'product_gp_top3_share', m.product_gp_top3_share,
        'customers_over_30pct', m.customers_over_30pct,
        'customers', m.customers,
        'best3_rev_share', m.best3_rev_share,
        'best3_product_gp_share', m.best3_product_gp_share,
        'is_partial', m.is_partial,
        'through_date', m.through_date
      ) order by m.month)
      from public.fin_concentration_monthly m
    ), '[]'::jsonb),
    'category_ttm', coalesce((
      select jsonb_agg(jsonb_build_object(
        'month', t.month,
        'category', t.category,
        'months_in_window', t.months_in_window,
        'revenue', t.revenue,
        'costed_revenue', t.costed_revenue,
        'cost', t.cost,
        'gp', t.gp,
        'gm_pct', t.gm_pct,
        'costed_pct', t.costed_pct,
        'orders', t.orders,
        'includes_partial', t.includes_partial
      ) order by t.month, t.gp desc nulls last, t.category)
      from public.fin_margin_category_ttm t
    ), '[]'::jsonb),
    'concentration_ttm', coalesce((
      select jsonb_agg(jsonb_build_object(
        'month', m.month,
        'total_revenue', m.total_revenue,
        'top1_name', m.top1_name,
        'top1_share', m.top1_share,
        'top3_share', m.top3_share,
        'top5_share', m.top5_share,
        'top10_share', m.top10_share,
        'hhi', m.hhi,
        'product_gp_top3_share', m.product_gp_top3_share,
        'customers_over_30pct', m.customers_over_30pct,
        'customers', m.customers,
        'best3_rev_share', m.best3_rev_share,
        'best3_product_gp_share', m.best3_product_gp_share,
        'months_in_window', m.months_in_window,
        'includes_partial', m.includes_partial
      ) order by m.month)
      from public.fin_concentration_ttm m
    ), '[]'::jsonb),
    'customer_ttm', coalesce((
      select jsonb_agg(jsonb_build_object(
        'month', t.month,
        'customer', t.customer,
        'active_months', t.active_months,
        'revenue', t.revenue,
        'costed_revenue', t.costed_revenue,
        'gp', t.gp,
        'gm_pct', t.gm_pct,
        'costed_pct', t.costed_pct,
        'product_revenue', t.product_revenue,
        'product_costed_revenue', t.product_costed_revenue,
        'product_gp', t.product_gp,
        'product_gm_pct', t.product_gm_pct,
        'orders', t.orders,
        'includes_partial', t.includes_partial,
        'mix', coalesce(mx.mix, '{}'::jsonb)
      ) order by t.gp desc nulls last, t.customer)
      from public.fin_margin_customer_ttm t
      left join lateral (
        select jsonb_object_agg(
          s.mix_key,
          round(100 * s.mix_revenue / nullif(t.revenue, 0), 1)
        ) as mix
        from (
          select e.key as mix_key,
                 sum(c.revenue * (e.value::numeric) / 100.0) as mix_revenue
          from public.fin_margin_customer_monthly c
          cross join lateral jsonb_each_text(coalesce(c.mix, '{}'::jsonb)) as e(key, value)
          where c.customer = t.customer
            and c.month > (t.month - interval '1 year')
            and c.month <= t.month
          group by e.key
        ) s
      ) mx on true
      where t.month = v_anchor
    ), '[]'::jsonb)
  );
end;
$fn$;

revoke all on function public.fin_margin_portal_read() from public, anon;
grant execute on function public.fin_margin_portal_read() to authenticated, service_role;

revoke all on table public.fin_margin_category_monthly from public, anon, authenticated;
revoke all on table public.fin_margin_customer_monthly from public, anon, authenticated;
revoke all on table public.fin_concentration_monthly from public, anon, authenticated;
revoke all on table public.fin_margin_category_ttm from public, anon, authenticated;
revoke all on table public.fin_margin_customer_ttm from public, anon, authenticated;
revoke all on table public.fin_concentration_ttm from public, anon, authenticated;

comment on function public.fin_margin_portal_read() is
  'Allowlisted Command Center read for margin and concentration. Owner, or a member while the margins section is allowlist. No anon execute. Tables stay service-role only.';
