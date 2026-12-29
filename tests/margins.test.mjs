import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCMargins = require('../margins.js');
const CCAccess = require('../cc-access.js');

const owner = CCAccess.decideAccess(
  { user: { email: 'rich@drivensol.com' } },
  { email: 'rich@drivensol.com', display_name: 'Rich Olson', role: 'owner' }
);
const dan = CCAccess.decideAccess(
  { user: { email: 'drdanyoung79@gmail.com' } },
  { email: 'drdanyoung79@gmail.com', display_name: 'Dan Young', role: 'member' }
);
const josh = CCAccess.decideAccess(
  { user: { email: 'josh@drivensol.com' } },
  { email: 'josh@drivensol.com', display_name: 'Josh Sanders', role: 'member' }
);
assert.equal(CCAccess.decideAccess({ user: { email: 'staff@example.com' } }, null).state, 'rejected');
assert.equal(CCAccess.canSeeSection(dan, 'margins', [{ section_key: 'margins', visibility: 'allowlist' }]), true);
assert.equal(CCAccess.canSeeSection(josh, 'margins', [{ section_key: 'margins', visibility: 'allowlist' }]), true);
assert.equal(CCAccess.canSeeSection(owner, 'margins', [{ section_key: 'margins', visibility: 'owner' }]), true);
assert.equal(CCAccess.canSeeSection(dan, 'margins', [{ section_key: 'margins', visibility: 'owner' }]), false);
assert.equal(CCAccess.canSeeSection({ state: 'rejected' }, 'margins', [{ section_key: 'margins', visibility: 'allowlist' }]), false);

const migration = readFileSync(new URL('../supabase/migrations/20261210233000_fin_margin_portal_read.sql', import.meta.url), 'utf8');
const sql = readFileSync(new URL('../sql/fin_margin_portal_read.sql', import.meta.url), 'utf8');
for (const file of [migration, sql]) {
  assert.match(file, /cc_private\.is_allowlisted\(\)/);
  assert.match(file, /section_key = 'margins'/);
  assert.match(file, /revoke all on function public\.fin_margin_portal_read\(\) from public, anon/i);
  assert.match(file, /grant execute on function public\.fin_margin_portal_read\(\) to authenticated, service_role/i);
  assert.doesNotMatch(file, /grant execute on function public\.fin_margin_portal_read\(\) to anon/i);
  assert.doesNotMatch(file, /grant select on table public\.fin_margin/i);
  assert.doesNotMatch(file, /create policy/i);
  assert.match(file, /security definer/i);
}

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const page = readFileSync(new URL('../margins.js', import.meta.url), 'utf8');
assert.match(index, /id="tab-margins"/);
assert.match(index, /id="panel-margins"/);
assert.match(index, /src="margins\.js"/);
assert.equal(index.includes('River Valley'), false);
assert.equal(page.includes('River Valley'), false);
assert.match(page, /fin_margin_portal_read/);
const financeAt = index.indexOf('id="tab-fin-desk"');
const marginsAt = index.indexOf('id="tab-margins"');
assert.ok(financeAt > 0 && marginsAt > financeAt);

const payload = {
  target_gm_pct: 30,
  refreshed_at: '2026-12-10T22:22:00Z',
  best3_names: ['Sample Converter', 'Sample Interfacial', 'Sample Labs'],
  category_monthly: [
    { month: '2026-10-01', category: 'custom', revenue: 100, costed_revenue: 80, cost: 40, gp: 40, gm_pct: 50, costed_pct: 80, orders: 2, is_partial: false },
    { month: '2026-10-01', category: 'film', revenue: 50, costed_revenue: 50, cost: 40, gp: 10, gm_pct: 20, costed_pct: 100, orders: 1, is_partial: false },
    { month: '2026-11-01', category: 'custom', revenue: 200, costed_revenue: 200, cost: 100, gp: 100, gm_pct: 50, costed_pct: 100, orders: 2, is_partial: false },
    { month: '2026-11-01', category: 'film', revenue: 100, costed_revenue: 50, cost: 40, gp: 10, gm_pct: 20, costed_pct: 50, orders: 1, is_partial: false },
    { month: '2026-12-01', category: 'custom', revenue: 40, costed_revenue: 40, cost: 10, gp: 30, gm_pct: 75, costed_pct: 100, orders: 1, is_partial: true, through_date: '2026-12-10' }
  ],
  concentration_monthly: [
    { month: '2026-10-01', total_revenue: 150, top3_share: 60, top1_share: 40, top5_share: 70, hhi: 2000, customers_over_30pct: 1, best3_rev_share: 10, best3_product_gp_share: 20, is_partial: false },
    { month: '2026-11-01', total_revenue: 300, top3_share: 55, top1_share: 42, top5_share: 80, hhi: 1800, customers_over_30pct: 2, best3_rev_share: 22, best3_product_gp_share: 40, is_partial: false },
    { month: '2026-12-01', total_revenue: 40, top3_share: 80, top1_share: 70, top5_share: 90, hhi: 3000, customers_over_30pct: 1, best3_rev_share: 50, best3_product_gp_share: 60, is_partial: true, through_date: '2026-12-10' }
  ],
  category_ttm: [
    { month: '2026-11-01', category: 'film', revenue: 150, costed_revenue: 100, cost: 80, gp: 20, gm_pct: 20, costed_pct: 66.67, orders: 2 },
    { month: '2026-11-01', category: 'custom', revenue: 300, costed_revenue: 280, cost: 140, gp: 140, gm_pct: 50, costed_pct: 93.33, orders: 4 },
    { month: '2026-12-01', category: 'custom', revenue: 340, costed_revenue: 320, cost: 150, gp: 170, gm_pct: 53.13, costed_pct: 94.12, orders: 5, includes_partial: true }
  ],
  concentration_ttm: [
    { month: '2026-11-01', total_revenue: 450, top3_share: 58, hhi: 1500, customers_over_30pct: 1, best3_rev_share: 33, best3_product_gp_share: 44, includes_partial: false }
  ],
  customer_ttm: [
    {
      month: '2026-11-01', customer: 'Low Volume Sample', revenue: 4000, gp: 3000, gm_pct: 80, costed_pct: 100, orders: 1,
      product_revenue: 4000, product_costed_revenue: 4000, product_gp: 3000, mix: { custom: 100 }
    },
    {
      month: '2026-11-01', customer: 'Harbor Sample Co', revenue: 20000, gp: 8000, gm_pct: 40, costed_pct: 90, orders: 6,
      product_revenue: 18000, product_costed_revenue: 16000, product_gp: 6000, mix: { custom: 70, film: 30 }
    },
    {
      month: '2026-11-01', customer: 'Prairie Sample Co', revenue: 12000, gp: 2000, gm_pct: 18, costed_pct: 40, orders: 2,
      product_revenue: 9000, product_costed_revenue: 3000, product_gp: 2000, mix: { film: 100 }
    }
  ]
};

const model = CCMargins.build(payload);
assert.equal(model.anchor, '2026-11-01');
assert.equal(model.anchorPartial, false);
assert.equal(model.partial.key, '2026-12-01');
assert.ok(Math.abs(model.monthHeadline.gm - 44) < 0.001);
assert.equal(model.monthHeadline.revenue, 300);
assert.equal(model.monthHeadline.gp, 110);
assert.equal(model.monthHeadline.top3, 55);
assert.equal(model.monthHeadline.hhi, 1800);
assert.equal(model.monthHeadline.over30, 2);
assert.ok(Math.abs(model.ttmHeadline.gm - (160 / 380 * 100)) < 0.001);
assert.equal(model.ttmHeadline.revenue, 450);
assert.equal(model.ttmHeadline.top3, 58);
assert.equal(model.ttmHeadline.over30, 1);
assert.equal(model.categoryRows[0].category, 'custom');
assert.equal(model.categoryRows[1].category, 'film');
assert.equal(model.customerRows[0].customer, 'Harbor Sample Co');
assert.equal(model.customerRows[0].over30, true);
assert.equal(model.customerRows[0].mix, 'Custom 70% · Film 30%');
assert.equal(model.customerRows.find(row => row.customer === 'Low Volume Sample').over30, false);
assert.equal(model.customerRows.find(row => row.customer === 'Prairie Sample Co').over30, false);
assert.equal(model.timeline[model.timeline.length - 1].label.endsWith('*'), true);
assert.equal(model.gmMonthly[1], 44);
assert.equal(model.top3[1], 55);

const markup = CCMargins.html(model);
assert.match(markup, /November 2026/);
assert.match(markup, /Trailing 12 months through November 2026/);
assert.match(markup, /55\.0%/);
assert.doesNotMatch(markup, /5,500|5500%/);
assert.match(markup, /Sample Converter, Sample Interfacial, and Sample Labs/);
assert.match(markup, /33\.0% of trailing revenue/);
assert.match(markup, /44\.0% of trailing product gross profit/);
assert.match(markup, /Harbor Sample Co/);
assert.match(markup, /data-margin-hot/);
assert.match(markup, /30%\+/);
assert.match(markup, /100-mile/);
assert.match(markup, /5 points/);
assert.match(markup, /3 points above the QuickBooks/);
assert.match(markup, /refresh monthly/i);
assert.match(markup, /30% gross-margin target/);
assert.match(markup, /partial through Dec 10, 2026/);
assert.match(markup, /id="margin-gm"/);
assert.match(markup, /id="margin-conc"/);
assert.equal(CCMargins.TARGET, 30);
assert.equal(CCMargins.build({}).empty, true);
assert.match(CCMargins.html(CCMargins.build({})), /No margin months/);
assert.equal(CCMargins.build({
  category_monthly: [{ month: '2026-11-01', category: 'film', revenue: 10, costed_revenue: 10, cost: 8, gp: 2, gm_pct: 20, orders: 1, is_partial: false }],
  concentration_monthly: [{ month: '2026-11-01', total_revenue: 10, top3_share: 100, hhi: 10000, customers_over_30pct: 0, is_partial: false }]
}).target, 30);

const fallback = CCMargins.build({
  category_monthly: [{ month: '2026-12-01', category: 'film', revenue: 10, costed_revenue: 10, cost: 8, gp: 2, gm_pct: 20, orders: 1, is_partial: true }],
  concentration_monthly: [{ month: '2026-12-01', total_revenue: 10, top3_share: 100, hhi: 10000, customers_over_30pct: 0, is_partial: true }]
});
assert.equal(fallback.anchor, '2026-12-01');
assert.equal(fallback.anchorPartial, true);

console.log('margins tests passed');
