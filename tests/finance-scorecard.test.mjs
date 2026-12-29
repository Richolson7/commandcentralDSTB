import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCFinance = require('../cc-finance.js');

const payload = {
  as_of: '2026-12-27',
  ar_days: 42.6,
  months: [
    { month: '2026-11', income: 100, gross_profit: 20, gm_pct: 20, labor_pct: 18, net_operating_income: 10, after_debt_service: 4, tb_intercompany_expense: 0 },
    { month: '2026-12', income: 200, gross_profit: 60, gm_pct: 30, labor_pct: 12, net_operating_income: 40, after_debt_service: 25, tb_intercompany_expense: 5 }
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
assert.match(operating, /Operating \(before debt payments\)/);
assert.match(operating, /After debt service/);
assert.match(operating, /\$40/);
assert.doesNotMatch(operating, /\$25/);
assert.match(operating, /Trailblazers intercompany/);
assert.match(operating, /Trailblazers cash is left out/);
assert.doesNotMatch(operating, /cash_tb/);

const after = CCFinance.render(payload, targets, 'after_debt');
assert.match(after, /\$25/);
assert.equal(CCFinance.status(30, 30, 15, false), 'g');
assert.equal(CCFinance.status(42.6, 28, 35, true), 'r');

console.log('finance scorecard tests passed');
