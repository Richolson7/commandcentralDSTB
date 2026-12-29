import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCOps = require('../cc-ops.js');

assert.equal(CCOps.weekdayHours('2026-12-28T15:00:00Z', '2026-12-28T18:00:00Z'), 3);
assert.equal(CCOps.agingBucket(3), '4h');
assert.equal(CCOps.agingBucket(10), '1d');
assert.equal(CCOps.agingBucket(30), '2d');
assert.equal(CCOps.agingBucket(60), 'over');

const model = CCOps.buildModel({
  now: '2026-12-29T18:00:00Z',
  activity: [
    { deal_id: 1, note: 'Created in Working On Quote.', at: '2026-12-28T15:00:00Z', by_user: 'Annie' },
    { deal_id: 1, note: 'working_on_quote -> quote_sent', at: '2026-12-28T18:00:00Z', by_user: 'Annie' }
  ],
  deals: [
    { id: 1, stage: 'quote_sent', sales_rep: 'Annie', est_delivery_date: '2026-12-20', delivered_on: '2026-12-19', delivery_method: null },
    { id: 2, stage: 'working_on_quote', sales_rep: 'Landon', stage_changed_at: '2026-12-29T15:00:00Z' }
  ],
  vendors: [
    { vendor_name: 'Example Mill', po_count: 4, promised_count: 0, received_count: 0, on_time_count: 0, map_lead_time: null }
  ]
});

assert.equal(model.completed.length, 1);
assert.equal(model.byPerson.Annie.n, 1);
assert.equal(model.open.length, 1);
assert.equal(model.delivery.all.n, 1);
assert.equal(model.delivery.all.onTime, 1);

const html = CCOps.render(model);
assert.match(html, /Quote time/);
assert.match(html, /Annie/);
assert.match(html, /Vendor performance/);
assert.match(html, /Example Mill/);
assert.match(html, /Not recorded/);
assert.match(html, /On-time delivery/);
assert.match(html, /within 4 hours/);
assert.match(html, /3 h/);
assert.doesNotMatch(html, /fabricat/i);

const empty = CCOps.render(CCOps.buildModel({ activity: [], deals: [], vendors: [] }));
assert.match(empty, /No quote has both/);
assert.match(empty, /No vendor purchase orders loaded/);
assert.match(empty, /cannot be scored yet/);

console.log('ops tests passed');
