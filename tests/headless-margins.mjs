import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(process.env.PLAYWRIGHT_CORE || '/tmp/pw/node_modules/playwright-core/package.json');
const { chromium } = require('playwright-core');

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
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
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || '/usr/local/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1400 } });
await page.goto('http://127.0.0.1:' + port + '/index.html', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.CCMargins && window.Chart);

const locked = await page.evaluate(() => ({
  open: document.documentElement.classList.contains('cc-open'),
  mount: document.getElementById('margins-mount').innerText,
  financeThenMargins: document.getElementById('tab-fin-desk').nextElementSibling.id
}));
assert.equal(locked.open, false);
assert.equal(locked.mount, '');
assert.equal(locked.financeThenMargins, 'tab-margins');

await page.evaluate(() => {
  const months = ['2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01'];
  const cats = ['custom', 'film', 'standard', 'bags'];
  const categoryMonthly = [];
  const concentration = [];
  months.forEach(function (month, index) {
    const partial = month === '2026-12-01';
    cats.forEach(function (category, catIndex) {
      const revenue = 20000 + index * 1500 + catIndex * 4000;
      const costed = Math.round(revenue * (0.7 + catIndex * 0.05));
      const gm = [36, 24, 18, 12][catIndex] + index * 0.6;
      const gp = Math.round(costed * gm / 100);
      categoryMonthly.push({
        month: month,
        category: category,
        revenue: revenue,
        costed_revenue: costed,
        cost: costed - gp,
        gp: gp,
        gm_pct: gm,
        costed_pct: Math.round(1000 * costed / revenue) / 10,
        orders: 2 + catIndex,
        is_partial: partial,
        through_date: partial ? '2026-12-10' : null
      });
    });
    const monthRevenue = categoryMonthly.filter(function (row) { return row.month === month; })
      .reduce(function (sum, row) { return sum + row.revenue; }, 0);
    concentration.push({
      month: month,
      total_revenue: monthRevenue,
      top1_share: 28 + index,
      top3_share: 52 + index * 1.5,
      top5_share: 70 + index,
      hhi: 1580 + index * 35,
      customers_over_30pct: index > 3 ? 2 : 1,
      best3_rev_share: 30 + index,
      best3_product_gp_share: 48 + index,
      is_partial: partial,
      through_date: partial ? '2026-12-10' : null
    });
  });
  const categoryTtm = months.reduce(function (rows, anchor) {
    cats.forEach(function (category) {
      const windowRows = categoryMonthly.filter(function (row) {
        return row.category === category && row.month <= anchor;
      });
      const revenue = windowRows.reduce(function (sum, row) { return sum + row.revenue; }, 0);
      const costed = windowRows.reduce(function (sum, row) { return sum + row.costed_revenue; }, 0);
      const gp = windowRows.reduce(function (sum, row) { return sum + row.gp; }, 0);
      const cost = windowRows.reduce(function (sum, row) { return sum + row.cost; }, 0);
      const orders = windowRows.reduce(function (sum, row) { return sum + row.orders; }, 0);
      rows.push({
        month: anchor,
        category: category,
        revenue: revenue,
        costed_revenue: costed,
        cost: cost,
        gp: gp,
        gm_pct: costed ? Math.round(1000 * gp / costed) / 10 : null,
        costed_pct: revenue ? Math.round(1000 * costed / revenue) / 10 : null,
        orders: orders
      });
    });
    return rows;
  }, []);
  const ttmRevenue = categoryTtm.filter(function (row) { return row.month === '2026-11-01'; })
    .reduce(function (sum, row) { return sum + row.revenue; }, 0);
  const payload = {
    target_gm_pct: 30,
    refreshed_at: '2026-12-10T16:05:00Z',
    best3_names: ['Harbor Sample', 'Prairie Sample', 'Cedar Sample'],
    anchor_month: '2026-11-01',
    partial_month: '2026-12-01',
    partial_through: '2026-12-10',
    category_monthly: categoryMonthly,
    concentration_monthly: concentration,
    category_ttm: categoryTtm,
    concentration_ttm: [{
      month: '2026-11-01',
      total_revenue: ttmRevenue,
      top3_share: 58.4,
      hhi: 1620,
      customers_over_30pct: 2,
      best3_rev_share: 36.5,
      best3_product_gp_share: 61.2
    }],
    customer_ttm: [
      { month: '2026-11-01', customer: 'Harbor Sample Co', revenue: 180000, gp: 64000, gm_pct: 36.2, costed_pct: 92, orders: 14, product_revenue: 170000, product_costed_revenue: 150000, product_gp: 54000, mix: { custom: 62, film: 38 } },
      { month: '2026-11-01', customer: 'Prairie Sample Co', revenue: 96000, gp: 28000, gm_pct: 31.4, costed_pct: 88, orders: 9, product_revenue: 90000, product_costed_revenue: 80000, product_gp: 26000, mix: { standard: 80, bags: 20 } },
      { month: '2026-11-01', customer: 'Cedar Sample Co', revenue: 74000, gp: 9000, gm_pct: 14.2, costed_pct: 96, orders: 7, product_revenue: 74000, product_costed_revenue: 70000, product_gp: 8000, mix: { film: 100 } },
      { month: '2026-11-01', customer: 'Small Lot Sample', revenue: 6000, gp: 4000, gm_pct: 70, costed_pct: 100, orders: 1, product_revenue: 6000, product_costed_revenue: 6000, product_gp: 4200, mix: { used: 100 } }
    ]
  };
  document.documentElement.classList.add('cc-open');
  document.documentElement.classList.remove('cc-locked');
  document.querySelectorAll('.panel').forEach(function (panel) { panel.classList.remove('active'); });
  document.querySelectorAll('#main-tabs .tab').forEach(function (tab) { tab.classList.remove('active'); });
  document.getElementById('tab-margins').classList.add('active');
  document.getElementById('panel-margins').classList.add('active');
  document.getElementById('margins-status').textContent = '';
  var sync = document.getElementById('sync-lbl');
  if (sync) sync.textContent = 'Local sample. Live figures stay in the database.';
  window.__marginModel = CCMargins.render(document.getElementById('margins-mount'), payload);
});

await page.waitForFunction(() => {
  const canvas = document.getElementById('margin-gm');
  return canvas && canvas.width > 50;
});

const seen = await page.evaluate(() => {
  const model = window.__marginModel;
  const hot = Array.from(document.querySelectorAll('#margins-mount [data-customer-table] [data-margin-hot]')).map(row => row.innerText);
  const gm = document.getElementById('margin-gm').getBoundingClientRect();
  const conc = document.getElementById('margin-conc').getBoundingClientRect();
  return {
    anchor: model.anchor,
    partial: model.partial && model.partial.key,
    partialLabel: model.timeline[model.timeline.length - 1].label,
    text: document.getElementById('margins-mount').innerText,
    hot: hot,
    gm: { w: gm.width, h: gm.height },
    conc: { w: conc.width, h: conc.height },
    charts: ['margin-gm', 'margin-cat-gm', 'margin-cat-rev', 'margin-conc'].every(id => !!document.getElementById(id)),
    ttmLine: model.gmTtm.every(value => value !== null)
  };
});
assert.equal(seen.anchor, '2026-11-01');
assert.equal(seen.partial, '2026-12-01');
assert.equal(seen.charts, true);
assert.equal(seen.ttmLine, true);
assert.ok(seen.gm.w > 80 && seen.gm.h > 40, 'GM chart has no size');
assert.ok(seen.conc.w > 80 && seen.conc.h > 40, 'concentration chart has no size');
assert.match(seen.text, /November 2026/);
assert.match(seen.text, /trailing 12 months/i);
assert.match(seen.text, /Harbor Sample, Prairie Sample, and Cedar Sample/);
assert.match(seen.text, /36\.5%/);
assert.match(seen.text, /61\.2%/);
assert.match(seen.text, /100-mile/);
assert.match(seen.text, /QuickBooks/);
assert.match(seen.text, /partial through Dec 10, 2026/);
assert.equal(seen.partialLabel.endsWith('*'), true);
assert.ok(seen.hot.some(row => /Harbor Sample Co/.test(row)));
assert.ok(seen.hot.some(row => /Prairie Sample Co/.test(row)));
assert.equal(seen.hot.some(row => /Small Lot Sample/.test(row)), false);
assert.equal(seen.hot.some(row => /Cedar Sample Co/.test(row)), false);

await page.locator('[data-month-metrics]').scrollIntoViewIfNeeded();
await page.screenshot({ path: '/opt/cursor/artifacts/margins-overview.png' });
await page.locator('[data-margin-charts]').screenshot({ path: '/opt/cursor/artifacts/margins-charts.png' });
await page.locator('[data-customer-table]').screenshot({ path: '/opt/cursor/artifacts/margins-tables.png' });
await page.locator('[data-best3]').screenshot({ path: '/opt/cursor/artifacts/margins-best3.png' });
await page.locator('[data-margin-notes]').screenshot({ path: '/opt/cursor/artifacts/margins-notes.png' });

await browser.close();
server.close();
console.log('headless margins passed');
