import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCPath = require('../cc-path.js');

const empty = CCPath.renderVendor({
  active_vendors: 26,
  score_count: 0,
  avg_score: null,
  products: 258,
  po_count: 110,
  scored_pos: 0,
  on_time_pos: 0,
  on_time_pct: null
});
assert.match(empty, /data-path-vendor-active>26</);
assert.match(empty, /Not rated yet/);
assert.match(empty, /Not recorded/);
assert.match(empty, /data-path-vendor-products>258</);
assert.match(empty, /Annie rates values fit, on-time delivery, and communication/);
assert.doesNotMatch(empty, /3\.16/);

const scored = CCPath.renderVendor({
  active_vendors: 26,
  score_count: 4,
  avg_score: 4.25,
  products: 258,
  po_count: 110,
  scored_pos: 10,
  on_time_pos: 9,
  on_time_pct: 90
});
assert.match(scored, /4\.3|4\.2/);
assert.match(scored, /90%/);
assert.match(scored, /9 of 10 purchase orders/);

console.log('path vendor tests passed');
