import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CCInvestor = require('../cc-investor.js');

const rich = { state: 'ready', role: 'owner', email: 'rich@drivensol.com' };
const dan = { state: 'ready', role: 'member', email: 'drdanyoung79@gmail.com' };
const josh = { state: 'ready', role: 'member', email: 'josh@drivensol.com' };

assert.equal(CCInvestor.canOpen(rich), true);
assert.equal(CCInvestor.canOpen(dan), false);
assert.equal(CCInvestor.canOpen(josh), false);
assert.equal(CCInvestor.render(dan), '');
assert.equal(CCInvestor.render(josh), '');

const html = CCInvestor.render(rich);
assert.match(html, /General/);
assert.match(html, /Eli versions/);
assert.match(html, /Original term sheet/);
assert.match(html, /1WwskuVMt2m70AZdjrgum_FSNx8bB8NUN/);
assert.match(html, /1BmzT3xPHf-rkE0b7rKUr8JTksPMhyA48/);
assert.match(html, /1ZwE1P0PmkOFuLi8L3Fd-vOajHrjRVtwf/);
assert.match(html, /1I6WOGKmTuXxpHkmLMXysvQOavf4uJ6hk/);
assert.match(html, /1b5DT15jeJqmhZyIWHpc2nwGzimaE44yc/);
assert.match(html, /drive\.google\.com\/file\/d\/1WwskuVMt2m70AZdjrgum_FSNx8bB8NUN\/preview/);
assert.match(html, /Open in Drive/);
assert.match(html, /\$1\.2M at Prime \+ 2%/);
assert.match(html, /\$16,410\.93/);
assert.match(html, /6\.76x/);
assert.match(html, /Open Budget/);
assert.match(html, /drivenppl\.html/);
assert.doesNotMatch(html, /public/);

console.log('investor packet tests passed');
