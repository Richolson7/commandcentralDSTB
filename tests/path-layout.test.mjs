import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const CCPath = require('../cc-path.js');
const CCAccess = require('../cc-access.js');

assert.deepEqual(CCPath.parsePathHash('#path'), { open: true, targetId: '' });
assert.deepEqual(CCPath.parsePathHash('#path/accountability'), { open: true, targetId: 'path-accountability' });
assert.deepEqual(CCPath.parsePathHash('#path/documents'), { open: true, targetId: 'path-docs' });
assert.deepEqual(CCPath.parsePathHash('#path/vision'), { open: true, targetId: 'path-vision-tracker' });
assert.deepEqual(CCPath.parsePathHash('#path/funnel'), { open: true, targetId: 'path-sales-plan' });
assert.deepEqual(CCPath.parsePathHash('#path-org'), { open: true, targetId: 'path-org' });
assert.deepEqual(CCPath.parsePathHash('#seat-rich'), { open: true, targetId: 'seat-rich' });
assert.equal(CCPath.parsePathHash('#marketing'), null);
assert.equal(CCPath.parsePathHash(''), null);

const owner = CCAccess.decideAccess(
  { user: { email: 'rich@drivensol.com' } },
  { email: 'rich@drivensol.com', display_name: 'Rich Olson', role: 'owner' }
);
const member = CCAccess.decideAccess(
  { user: { email: 'josh@drivensol.com' } },
  { email: 'josh@drivensol.com', display_name: 'Josh Sanders', role: 'member' }
);
const sections = [{ section_key: 'path', visibility: 'owner' }];
assert.equal(CCAccess.canSeeSection(owner, 'path', sections), true);
assert.equal(CCAccess.canSeeSection(member, 'path', sections), false);

const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
assert.match(index, /id="tab-accountability"/);
assert.match(index, /Accountability Chart/);
assert.match(index, /openAccountabilityChart/);
assert.match(index, /#path\/accountability/);
assert.match(index, /id="tab-path"/);
assert.match(index, /openPathTab/);

const css = await readFile(new URL('../cc-path.css', import.meta.url), 'utf8');
assert.match(css, /#39FF14/);
assert.match(css, /#1A1A1A/);
assert.match(css, /Barlow Condensed/);
assert.match(css, /Montserrat/);
assert.match(css, /border-radius: 999px/);
assert.match(css, /position: sticky/);

console.log('path layout tests passed');
