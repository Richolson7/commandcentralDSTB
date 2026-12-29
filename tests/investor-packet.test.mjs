import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCInvestor = require('../cc-investor.js');
const source = readFileSync(new URL('../cc-investor.js', import.meta.url), 'utf8');

const rich = { state: 'ready', role: 'owner', email: 'rich@drivensol.com' };
const dan = { state: 'ready', role: 'member', email: 'drdanyoung79@gmail.com' };
const josh = { state: 'ready', role: 'member', email: 'josh@drivensol.com' };

assert.equal(CCInvestor.canOpen(rich), true);
assert.equal(CCInvestor.canOpen(dan), false);
assert.equal(CCInvestor.canOpen(josh), false);
assert.equal(CCInvestor.render(dan, { groups: [] }), '');
assert.equal(CCInvestor.render(josh, { groups: [] }), '');
assert.doesNotMatch(source, /drive\.google\.com\/file\/d\/[A-Za-z0-9_-]{20,}/);
assert.doesNotMatch(source, /\$[0-9]/);

const payload = {
  summary: {
    ask: 'Sample ask',
    cards: [{ label: 'Sample card', value: 'sample-value' }],
    plan: [{ label: 'Sample plan', value: 'sample-plan' }],
    coverage: [{ label: 'Sample coverage', interest: 'sample-interest', payment: 'sample-payment' }],
    scenarios: [{ rate: 'Sample rate', year1: 'sample-year1', later: 'sample-later', interest: 'sample-interest', goalInterest: 'sample-goal-i', goalFull: 'sample-goal-f', floorInterest: 'sample-floor-i', floorFull: 'sample-floor-f' }],
    uses: [{ label: 'Sample use', value: 'sample-use' }]
  },
  groups: [{
    name: 'General',
    note: 'Sample group',
    docs: [{ id: 'sample-file-id', title: 'Sample pitch' }]
  }]
};
const html = CCInvestor.render(rich, payload);
assert.match(html, /General/);
assert.match(html, /sample-file-id/);
assert.match(html, /drive\.google\.com\/file\/d\/sample-file-id\/preview/);
assert.match(html, /Open in Drive/);
assert.match(html, /Sample ask/);
assert.match(html, /Sample rate/);
assert.match(html, /Sample use/);
assert.doesNotMatch(html, /Prime/);
assert.match(html, /Open Budget/);
assert.match(html, /drivenppl\.html/);

console.log('investor packet tests passed');
