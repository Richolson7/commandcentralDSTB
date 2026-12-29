import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const driven = readFileSync(new URL('../drivenppl.html', import.meta.url), 'utf8');
const trailblazers = readFileSync(new URL('../tbpl.html', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

assert.match(driven, /id="margin"[^>]*value="30"/);
assert.match(driven, /margin:\s*30/);
assert.match(driven, /net:\s*15/);
assert.match(driven, /applyMarginTarget\(30\)/);
assert.match(driven, /state\.net = round2\(state\.margin - 15\)/);
assert.match(driven, /floor 12%/);
assert.doesNotMatch(driven, /state\.margin \* 12 \/ 25/);
assert.doesNotMatch(driven, /applyMarginTarget\(28\)/);

assert.match(trailblazers, /value="25"/);
assert.match(trailblazers, /margin:\s*25/);
assert.match(trailblazers, /applyMarginTarget\(25\)/);
assert.match(trailblazers, /state\.margin \* 12 \/ 25/);

assert.equal(index.includes('org-dylan'), false);
assert.match(index, /id="tab-path"/);
assert.match(index, /Owner only until Rich opens it/);

console.log('driven P&L default tests passed');
