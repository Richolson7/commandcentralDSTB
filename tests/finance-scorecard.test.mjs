import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCFinance = require('../cc-finance.js');

const payload = {
  as_of: '2026-12-27',
  ar_days: 42.6,
  months: [
    { month: '2026-11', income: 100, gross_profit: 20, gm_pct: 20, labor_pct: 18, net_operating_income: 10, adjusted_earnings: 10, after_debt_service: 4, tb_intercompany_expense: 0 },
    { month: '2026-12', income: 200, gross_profit: 60, gm_pct: 30, labor_pct: 12, net_operating_income: 35, adjusted_earnings: 40, after_debt_service: 25, tb_intercompany_expense: 5 }
  ],
  cash: [
    { week_of: '2026-12-21', cash_driven: -10 },
    { week_of: '2026-12-28', cash_driven: -4 }
  ]
};
const targets = {
  gross_margin: { target: 30, floor: 15 },
  cash_on_hand: { target: 150000, floor: 50000 },
  labor_pct_sales: { target: 10, floor: 20 },
  ar_days: { target: 28, floor: 35 }
};

const operating = CCFinance.render(payload, targets, 'operating');
assert.match(operating, /Operating \(A\)/);
assert.match(operating, /After debt service \(B\)/);
assert.match(operating, /QuickBooks book balance, unreconciled/);
assert.match(operating, /\$40/);
assert.doesNotMatch(operating, /\$25/);
assert.match(operating, /Trailblazers intercompany/);
assert.match(operating, /Trailblazers cash is left out/);
assert.doesNotMatch(operating, /cash_tb/);

const after = CCFinance.render(payload, targets, 'after_debt');
assert.match(after, /\$25/);
assert.equal(CCFinance.status(30, 30, 15, false), 'g');
assert.equal(CCFinance.status(42.6, 28, 35, true), 'r');
const rolled = CCFinance.rollWeeks({
  slot_weeks: { w1: '2026-11-30', w2: '2026-12-07', w3: '2026-12-14', w4: '2026-12-21' },
  labor_pct_sales_w1: 33.6,
  labor_pct_sales_w2: 0,
  labor_pct_sales_w3: 17.3,
  labor_pct_sales_w4: 0
}, new Date('2026-12-29T12:00:00'));
assert.equal(rolled.slot_weeks.w1, '2026-12-07');
assert.equal(rolled.slot_weeks.w4, '2026-12-28');
assert.equal(rolled.labor_pct_sales_w1, 0);
assert.equal(rolled.labor_pct_sales_w3, 0);
assert.equal(rolled.labor_pct_sales_w4, undefined);
assert.equal(CCFinance.amberBank('Amber tracker bank 12/28 $9,143.68.'), 9143.68);
assert.deepEqual(CCFinance.SIX.map(function (row) { return row.label; }), [
  'Revenue ($)',
  'Gross Margin %',
  'Net Profit ($)',
  'Cash On Hand ($)',
  'A/R Days Outstanding',
  'Labor % of Sales'
]);
const sixHtml = CCFinance.renderSix(payload, targets);
assert.match(sixHtml, /Revenue \(\$\)/);
assert.match(sixHtml, /A\/R Days Outstanding/);
assert.match(sixHtml, /chart-card/);
assert.equal((sixHtml.match(/data-fin-six=/g) || []).length, 6);

console.log('finance scorecard tests passed');
