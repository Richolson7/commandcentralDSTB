import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCAccess = require('../cc-access.js');
const CCMix = require('../cc-mix.js');

const ownerSession = { user: { email: 'Rich@DrivenSol.com' } };
const ownerRow = { email: 'rich@drivensol.com', display_name: 'Rich Olson', role: 'owner' };
const danSession = { user: { email: 'drdanyoung79@gmail.com' } };
const danRow = { email: 'drdanyoung79@gmail.com', display_name: 'Dan Young', role: 'member' };
const outsider = { user: { email: 'outsider@example.com' } };

assert.equal(CCAccess.decideAccess(null, null).state, 'anonymous');
assert.equal(CCAccess.decideAccess({ user: {} }, null).state, 'anonymous');
assert.equal(CCAccess.decideAccess(outsider, null).state, 'rejected');
assert.equal(CCAccess.decideAccess(outsider, ownerRow).state, 'rejected');
assert.equal(CCAccess.decideAccess(ownerSession, null).state, 'rejected');
assert.equal(CCAccess.decideAccess(ownerSession, ownerRow).state, 'ready');
assert.equal(CCAccess.decideAccess(ownerSession, ownerRow).role, 'owner');
assert.equal(CCAccess.decideAccess(danSession, danRow).role, 'member');
assert.deepEqual(CCAccess.ALLOWLIST, [
  'rich@drivensol.com',
  'drdanyoung79@gmail.com',
  'josh@drivensol.com'
]);

const sections = [
  { section_key: 'path', visibility: 'owner' },
  { section_key: 'people', visibility: 'owner' },
  { section_key: 'pay', visibility: 'owner' },
  { section_key: 'sales', visibility: 'allowlist' },
  { section_key: 'customer_mix', visibility: 'allowlist' }
];
const rich = CCAccess.decideAccess(ownerSession, ownerRow);
const dan = CCAccess.decideAccess(danSession, danRow);
assert.equal(CCAccess.canSeeSection(rich, 'path', sections), true);
assert.equal(CCAccess.canSeeSection(dan, 'path', sections), false);
assert.equal(CCAccess.canSeeSection(dan, 'pay', sections), false);
assert.equal(CCAccess.canSeeSection(dan, 'sales', sections), true);
assert.equal(CCAccess.canSeeSection(rich, 'investor_packet', sections), true);
assert.equal(CCAccess.canSeeSection(dan, 'investor_packet', sections), false);
assert.equal(CCAccess.canSeeSection(dan, 'investor_packet', sections.concat([{ section_key: 'investor_packet', visibility: 'allowlist' }])), false);
assert.equal(CCAccess.canSeeSection(dan, 'customer_mix', sections), true);
assert.equal(CCAccess.canSeeSection({ state: 'rejected' }, 'sales', sections), false);

const mix = CCAccess.buildCustomerMix([
  { customer_name: 'Anchor Sample Co', ttm_sales: 400000, last_order_date: '2026-11-01', open_ar: 0, days_past_due: 0 },
  { customer_name: 'Mid Sample Co', ttm_sales: 200000, last_order_date: '2026-10-01', open_ar: 100, days_past_due: 0 },
  { customer_name: 'Second Mid Sample', ttm_sales: 150000, last_order_date: '2026-09-01', open_ar: 0, days_past_due: 0 },
  { customer_name: 'Third Mid Sample', ttm_sales: 100000, last_order_date: '2026-08-01', open_ar: 0, days_past_due: 0 },
  { customer_name: 'Fourth Mid Sample', ttm_sales: 80000, last_order_date: '2026-07-01', open_ar: 0, days_past_due: 0 },
  { customer_name: 'Past Due Sample', ttm_sales: 50000, last_order_date: '2026-06-01', open_ar: 12000, days_past_due: 18 },
  { customer_name: 'Small Sample Co', ttm_sales: 15000, last_order_date: '2026-05-01', open_ar: 0, days_past_due: 0 }
]);
assert.equal(mix.rows[0].customer, 'Anchor Sample Co');
assert.equal(mix.rows[0].tag, 'Protect');
assert.equal(mix.rows.find(row => row.customer === 'Past Due Sample').tag, 'Collect');
assert.equal(mix.rows.find(row => row.customer === 'Small Sample Co').tag, 'Nurture');
assert.equal(mix.rows.find(row => row.customer === 'Fourth Mid Sample').tag, 'Grow');
assert.equal(mix.warning, true);
assert.ok(mix.topShare > 0.25);
assert.ok(mix.rows[mix.rows.length - 1].cumulative > 0.99);

const markup = CCMix.html(mix);
assert.match(markup, /data-mix-chart/);
assert.match(markup, /data-mix-warning/);
assert.match(markup, /Anchor Sample Co/);
assert.match(markup, /Protect/);
assert.match(markup, /Collect/);
assert.equal(CCAccess.sanitizeHtml('<p onclick="alert(1)">ok</p><script>alert(1)</script>'), '<p>ok</p>');

const quiet = CCAccess.buildCustomerMix([
  { customer_name: 'Even One', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Two', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Three', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Four', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Five', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Six', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Seven', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Eight', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Nine', ttm_sales: 100, days_past_due: 0, open_ar: 0 },
  { customer_name: 'Even Ten', ttm_sales: 100, days_past_due: 0, open_ar: 0 }
]);
assert.equal(quiet.warning, false);
assert.doesNotMatch(CCMix.html(quiet), /data-mix-warning/);

const many = [];
for (let i = 0; i < 30; i++) many.push({ customer_name: 'Sample ' + i, ttm_sales: 1000 - i, open_ar: 0, days_past_due: 0 });
const wide = CCAccess.buildCustomerMix(many);
assert.equal(wide.rows.length, 30);
assert.equal(wide.slices.length, 27);
assert.equal(wide.slices[26].customer, 'Other');
assert.match(CCMix.html(wide), /Other/);

console.log('cc-access tests passed');
