import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCHome = require('../cc-home.js');

assert.deepEqual(CCHome.HEADLINES.map(function (item) { return item.label; }), [
  'Weekly revenue',
  'Close rate',
  'Vendor performance',
  'Cash on hand'
]);
assert.deepEqual(CCHome.SALES.map(function (item) { return item.label; }), [
  'Revenue ($)',
  'Sales by Week ($)',
  'Rigid Sales ($)',
  'Flexible Sales ($)',
  'Pallets Sales ($)',
  'Commission/Freight ($)',
  'Pipeline ($)',
  'Close Rate %',
  'Open Quotes >48hrs',
  'New Opportunities',
  'Wins',
  'Losses',
  'Avg Quote Time (hrs)'
]);
assert.deepEqual(CCHome.OPS.map(function (item) { return item.label; }), [
  'Quote Time (hrs)',
  'Order Fulfillment %',
  'Vendor Performance %',
  'On Time Delivery %',
  'A/R Days'
]);
assert.equal(CCHome.vendorHasDates([{ promised_count: 0, received_count: 0 }]), false);
assert.equal(CCHome.vendorHasDates([{ promised_count: 1, received_count: 0 }]), true);

const weeks = {
  revenue_weekly_w4: 8991,
  quote_close_rate_w4: 30,
  vendor_performance_w4: 0,
  cash_on_hand_w4: -40861,
  wins_w4: 1,
  ar_days_w4: 42.6
};
const hidden = CCHome.render({
  weeks: weeks,
  financeWeeks: weeks,
  finance: false,
  vendorDates: false
});
assert.match(hidden, /Weekly revenue/);
assert.match(hidden, /Close rate/);
assert.match(hidden, /Vendor performance/);
assert.match(hidden, /No data yet/);
assert.match(hidden, /Sales graphs/);
assert.match(hidden, /Ops graphs/);
assert.match(hidden, /Scorecard data/);
assert.match(hidden, /L10 Task Tracker/);
assert.doesNotMatch(hidden, /Cash on hand/);
assert.doesNotMatch(hidden, /data-home-finance/);
assert.doesNotMatch(hidden, /Net profit/);
assert.match(hidden, /A\/R Days/);

const shown = CCHome.render({
  weeks: weeks,
  financeWeeks: weeks,
  finance: true,
  vendorDates: false
});
assert.match(shown, /Cash on hand/);
assert.match(shown, /data-home-finance/);
assert.match(shown, /Net profit/);
assert.doesNotMatch(shown, /data-home-value="vendor_performance">0/);
assert.doesNotMatch(shown, />NA</);

console.log('home scorecard tests passed');
