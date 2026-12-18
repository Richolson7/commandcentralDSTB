import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(process.env.PLAYWRIGHT_CORE || '/tmp/pw/node_modules/playwright-core/package.json');
const { chromium } = require('playwright-core');

const root = fileURLToPath(new URL('..', import.meta.url));
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json'
};

const forbidden = [
  '109.2',
  '21489',
  '147000',
  '9.93',
  'River Valley',
  'Water Gremlin',
  '7,867.84',
  '32,532.31',
  'IOU Financial',
  '$40K',
  'target: 115000'
];

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const rel = normalize(decodeURIComponent(url.pathname)).replace(/^[/\\]+/, '');
  const path = join(root, rel === '' ? 'index.html' : rel);
  if (!path.startsWith(root)) {
    res.writeHead(403);
    res.end('no');
    return;
  }
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] || 'text/plain' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('missing');
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || '/usr/local/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});
const page = await browser.newPage();

const indexHtml = await readFile(join(root, 'index.html'), 'utf8');
for (const token of forbidden) {
  assert.equal(indexHtml.includes(token), false, 'committed page still contains ' + token);
}

const calls = [];
page.on('request', request => calls.push(request.url()));
await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#cc-gate h1');
const anonymous = await page.evaluate(() => {
  const gate = document.getElementById('cc-gate');
  const app = document.getElementById('cc-app');
  const gateBox = gate.getBoundingClientRect();
  const appBox = app.getBoundingClientRect();
  return {
    gateText: gate.innerText,
    appWidth: appBox.width,
    appHeight: appBox.height,
    gateVisible: gateBox.width > 0 && gateBox.height > 0,
    open: document.documentElement.classList.contains('cc-open'),
    mix: document.querySelector('[data-mix-chart]')
  };
});
assert.equal(anonymous.open, false);
assert.equal(anonymous.gateVisible, true);
assert.match(anonymous.gateText, /Sign in/);
assert.equal(anonymous.appWidth, 0);
assert.equal(anonymous.appHeight, 0);
assert.equal(anonymous.mix, null);
await page.waitForTimeout(1500);
const visible = await page.evaluate(() => document.body.innerText);
assert.match(visible, /Sign in/);
assert.doesNotMatch(visible, /Finance Desk|Weekly Revenue|Cash on Hand|Customer mix|Marketing/);
const dataCalls = calls.filter(url => /\/rest\/v1\/|realtime\/v1|dashboard_data|cc_customer_mix|cc_content|cc_allowlist|fin_portal|mkt_weekly_scorecard|mkt_ai_visibility|mkt_keyword|mkt_fix_checklist|mkt_plan_checklist|fin_margin_portal_read/.test(url));
assert.deepEqual(dataCalls, [], 'company data was requested before sign-in');

const rejected = await page.evaluate(() => {
  const decision = CCAccess.decideAccess({ user: { email: 'outsider@example.com' } }, null);
  return { state: decision.state, open: document.documentElement.classList.contains('cc-open'), chart: !!document.querySelector('[data-mix-chart]') };
});
assert.equal(rejected.state, 'rejected');
assert.equal(rejected.open, false);
assert.equal(rejected.chart, false);

await page.evaluate(() => {
  const decision = CCAccess.decideAccess(
    { user: { email: 'rich@drivensol.com' } },
    { email: 'rich@drivensol.com', display_name: 'Rich Olson', role: 'owner' }
  );
  if (decision.state !== 'ready') throw new Error('mock owner was not allowed');
  const rows = [
    { customer_name: 'Anchor Sample Co', ttm_sales: 400000, last_order_date: '2026-11-01', open_ar: 0, days_past_due: 0 },
    { customer_name: 'Mid Sample Co', ttm_sales: 180000, last_order_date: '2026-10-02', open_ar: 0, days_past_due: 0 },
    { customer_name: 'Past Due Sample', ttm_sales: 50000, last_order_date: '2026-06-01', open_ar: 9000, days_past_due: 12 },
    { customer_name: 'Small Sample Co', ttm_sales: 8000, last_order_date: '2026-04-01', open_ar: 0, days_past_due: 0 }
  ];
  document.documentElement.classList.add('cc-open');
  document.documentElement.classList.remove('cc-locked');
  document.querySelectorAll('.panel').forEach(function (panel) { panel.classList.remove('active'); });
  document.getElementById('panel-Sales').classList.add('active');
  document.getElementById('customer-mix').hidden = false;
  CCMix.render(document.getElementById('cc-mix-mount'), CCAccess.buildCustomerMix(rows));
});
await page.waitForSelector('[data-mix-chart]');
const seen = await page.evaluate(() => {
  const chart = document.querySelector('[data-mix-chart]');
  const box = chart.getBoundingClientRect();
  return {
    tag: chart.tagName,
    width: box.width,
    height: box.height,
    text: document.getElementById('cc-mix-mount').innerText,
    warning: !!document.querySelector('[data-mix-warning]')
  };
});
assert.equal(seen.tag, 'svg');
assert.ok(seen.width > 40, 'chart has no width');
assert.ok(seen.height > 40, 'chart has no height');
assert.match(seen.text, /Anchor Sample Co/);
assert.match(seen.text, /protect/i);
assert.match(seen.text, /collect/i);
assert.equal(seen.warning, true);

await browser.close();
server.close();
console.log('headless gate tests passed');
