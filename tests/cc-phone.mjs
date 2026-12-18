import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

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
const shots = '/opt/cursor/artifacts';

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
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream', 'cache-control': 'no-cache' });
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

function context(width, height) {
  return browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
}

async function layout(page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const wide = [];
    function insideScroller(el, rect) {
      let node = el.parentElement;
      while (node && node !== document.body) {
        const ox = getComputedStyle(node).overflowX;
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') {
          const box = node.getBoundingClientRect();
          if (box.width > 0 && box.left >= -1 && box.right <= vw + 1 && (rect.right > box.right + 1 || rect.left < box.left - 1)) return true;
        }
        node = node.parentElement;
      }
      return false;
    }
    document.querySelectorAll('body *').forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      if ((rect.right > vw + 1 || rect.left < -1) && !insideScroller(el, rect)) {
        const name = (el.id ? '#' + el.id + ' ' : '') + (el.className && el.className.baseVal === undefined ? String(el.className) : el.tagName);
        wide.push(name.slice(0, 80) + ' ' + Math.round(rect.left) + '..' + Math.round(rect.right));
      }
    });
    const small = [];
    document.querySelectorAll('button, .tbtn, .fin-tab, .link-chip, .co-btn, .section-jump, .cc-gate-card button, .cc-gate-card input, .kpi-week input, .task-del, .task-check').forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      if (rect.width < 44 || rect.height < 44) small.push((el.id || el.className || el.tagName) + ' ' + Math.round(rect.width) + 'x' + Math.round(rect.height));
    });
    return {
      scroll: document.documentElement.scrollWidth,
      client: vw,
      wide: wide.slice(0, 8),
      small: small.slice(0, 8)
    };
  });
}

function assertLayout(info, label) {
  assert.ok(info.scroll <= info.client + 1, label + ' scrolls sideways ' + info.scroll + '>' + info.client + ' ' + info.wide.join(' | '));
  assert.equal(info.wide.length, 0, label + ' wide: ' + info.wide.join(' | '));
  assert.equal(info.small.length, 0, label + ' small targets: ' + info.small.join(' | '));
}

await mkdir(shots, { recursive: true });
const phone = await context(390, 844);
const page = await phone.newPage();
await page.route('**/*supabase.co/**', route => route.abort());
await page.goto(base + '/index.html', { waitUntil: 'networkidle' });
await page.waitForSelector('#cc-gate h1');
assertLayout(await layout(page), 'sign-in 390');
const manifest = await page.evaluate(async () => {
  const link = document.querySelector('link[rel="manifest"]');
  const res = await fetch(link.href);
  const data = await res.json();
  const apple = document.querySelector('link[rel="apple-touch-icon"]');
  return {
    name: data.name,
    display: data.display,
    start: data.start_url,
    theme: document.querySelector('meta[name="theme-color"]').content,
    apple: apple && apple.getAttribute('href'),
    title: document.querySelector('meta[name="apple-mobile-web-app-title"]').content,
    capable: document.querySelector('meta[name="apple-mobile-web-app-capable"]').content
  };
});
assert.equal(manifest.name, 'Command Center');
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.theme, '#060808');
assert.equal(manifest.title, 'Command Center');
assert.equal(manifest.capable, 'yes');
assert.match(manifest.apple, /apple-touch-icon/);
assert.match(manifest.start, /index\.html$/);
await page.screenshot({ path: join(shots, 'phone-signin.png') });

await page.evaluate(() => {
  document.documentElement.classList.add('cc-open');
  document.documentElement.classList.remove('cc-locked');
  ccAccess = { state: 'ready', email: 'rich@drivensol.com', role: 'owner', displayName: 'Rich' };
  ccSections = ['dashboard', 'sales', 'ops', 'finance', 'finance_desk', 'pnl', 'projections', 'charts', 'tasks', 'history', 'budget', 'path', 'customer_mix'].map(key => ({
    section_key: key, visibility: key === 'path' ? 'owner' : 'allowlist'
  }));
  state.driven.data = {
    revenue_weekly_w1: 12000, revenue_weekly_w2: 14000, revenue_weekly_w3: 16000, revenue_weekly_w4: 18420,
    quote_close_rate_w4: 38, vendor_performance_w4: 96, cash_on_hand_w4: 48250
  };
  const rev = KPIS.driven.Sales.find(k => k.key === 'revenue_weekly');
  rev.target = 20000;
  rev.floor = 10000;
  state.driven.tasks = [{ id: 1, text: 'Call the sample account', owner: 'Rich', due: '2026-12-12', done: false }];
  state.driven.history = [{ date: '2026-12-05', revenue_weekly: 18420, cash_on_hand: 48250 }];
  state.driven.pnl = {
    source: 'Sample book', as_of: 'Dec 2026', pulled: 'today',
    week: { start: 'Dec 1', end: 'Dec 7', income: 18000, cogs: 9000, gross_profit: 9000, expenses: 4000, net_operating_income: 5000, net_other_income: 0, net_income: 5000 },
    d90: { start: 'Sep 1', end: 'Dec 7', income: 54000, cogs: 27000, gross_profit: 27000, expenses: 12000, net_operating_income: 15000, net_other_income: 0, net_income: 15000 },
    ar_balance: 18640, ar_days: 21
  };
  db.rpc = async function (name) {
    if (name !== 'fin_portal_read') return { data: null, error: { message: 'sample only' } };
    return { data: { snapshots: [{
      id: 1,
      action: 'portal_source_snapshot',
      logged_at: '2026-12-09T15:00:00Z',
      payload: {
        source: 'Sample book',
        confirmation_status: 'Sample figures for layout only',
        qbo_as_of_central: '2026-12-09T15:00:00Z',
        qbo_bank_cash: 48250.25,
        amber_last_known_gross_bank_unmapped: 47000,
        ar_open_invoices: 18640,
        ap_open_bills: 12330.5,
        ap_past45: 2100,
        future_dated_bills_next_14d: [{ vendor: 'Sample Vendor', bill_id: 'S-100', bill_date: '2026-12-18', open_balance: 6400, age_days: 0 }],
        sba_loans: [{ name: 'Sample SBA note', balance: 84000, monthly_payment: 1250, next_due: '2027-01-06', status: 'Current' }],
        qbo_accounts: [{ name: 'Sample Checking', balance: 48250.25 }]
      }
    }] }, error: null };
  };
  renderAll();
  applySectionVisibility();
  document.getElementById('budget-mount').innerHTML = '<div class="path-table-wrap"><table class="path-table budget-table"><thead><tr><th>Line</th><th>Cap</th><th>This week</th><th>Status</th></tr></thead><tbody><tr><td>Sample supplies</td><td>$1,000</td><td><input class="actual-inp budget-week" value="250"></td><td>Under cap</td></tr></tbody></table></div>';
  labelWideTables(document.getElementById('budget-mount'));
  document.getElementById('path-mount').innerHTML = '<div class="path-table-wrap"><table class="path-table"><thead><tr><th>Seat</th><th>Focus</th><th>Pay</th></tr></thead><tbody><tr><td>Sample seat</td><td>Quotes</td><td>On the private plan</td></tr></tbody></table></div>';
  labelWideTables(document.getElementById('path-mount'));
  CCMix.render(document.getElementById('cc-mix-mount'), CCAccess.buildCustomerMix([
    { customer_name: 'Anchor Sample Co', ttm_sales: 4000, last_order_date: '2026-11-01', open_ar: 0, days_past_due: 0 },
    { customer_name: 'Past Due Sample', ttm_sales: 800, last_order_date: '2026-06-01', open_ar: 120, days_past_due: 12 },
    { customer_name: 'Small Sample Co', ttm_sales: 200, last_order_date: '2026-04-01', open_ar: 0, days_past_due: 0 }
  ]));
  labelWideTables(document.getElementById('cc-mix-mount'));
});

const panels = ['dashboard', 'path', 'budget', 'Sales', 'marketing', 'Ops', 'Finance', 'findesk', 'margins', 'pnl', 'proj', 'charts', 'tasks', 'history'];
for (const id of panels) {
  await page.evaluate(panel => {
    const tab = document.querySelector('#main-tabs .tab[data-panel="' + panel + '"]');
    if (panel === 'findesk') openFinanceDesk();
    else showPanel(panel, tab);
  }, id);
  await page.waitForTimeout(50);
  assertLayout(await layout(page), id + ' 390');
}

const financeText = await page.evaluate(() => document.getElementById('fin-phone-glance').innerText);
assert.match(financeText, /Cash/);
assert.match(financeText, /AR/);
assert.match(financeText, /AP/);
assert.match(financeText, /Obligations/);
assert.match(financeText, /Sample SBA note/);
assert.match(financeText, /Sample Vendor/);
await page.evaluate(() => {
  openFinanceDesk();
  const glance = document.getElementById('fin-phone-glance');
  glance.scrollIntoView({ block: 'start' });
});
await page.screenshot({ path: join(shots, 'phone-finance.png') });

await page.evaluate(() => showPanel('dashboard', document.querySelector('#main-tabs .tab[data-panel="dashboard"]')));
await page.screenshot({ path: join(shots, 'phone-dashboard.png') });
await page.evaluate(() => {
  showPanel('Sales', document.querySelector('#main-tabs .tab[data-panel="Sales"]'));
  const card = document.querySelector('.kpi-phone');
  if (card) card.scrollIntoView({ block: 'start' });
});
await page.screenshot({ path: join(shots, 'phone-sales.png') });

const phoneUi = await page.evaluate(() => ({
  tabs: getComputedStyle(document.querySelector('.tabs')).display,
  jump: getComputedStyle(document.querySelector('.section-jump-wrap')).display,
  phoneKpi: getComputedStyle(document.querySelector('.kpi-phone')).display,
  deskKpi: getComputedStyle(document.querySelector('.kpi-desk')).display,
  glance: getComputedStyle(document.querySelector('.fin-phone-only')).display
}));
assert.equal(phoneUi.tabs, 'none');
assert.equal(phoneUi.jump, 'flex');
assert.equal(phoneUi.phoneKpi, 'flex');
assert.equal(phoneUi.deskKpi, 'none');

for (const width of [375, 430]) {
  await page.setViewportSize({ width, height: 844 });
  for (const id of ['dashboard', 'Sales', 'marketing', 'findesk', 'history', 'budget']) {
    await page.evaluate(panel => {
      const tab = document.querySelector('#main-tabs .tab[data-panel="' + panel + '"]');
      if (panel === 'findesk') openFinanceDesk();
      else showPanel(panel, tab);
    }, id);
    assertLayout(await layout(page), id + ' ' + width);
  }
}

await page.setViewportSize({ width: 1280, height: 800 });
await page.evaluate(() => showPanel('dashboard', document.querySelector('#main-tabs .tab[data-panel="dashboard"]')));
const desktop = await page.evaluate(() => {
  const grid = document.querySelector('#panel-dashboard .summary-grid');
  const tbtn = document.querySelector('.h-action-row .tbtn');
  return {
    tabs: getComputedStyle(document.querySelector('.tabs')).display,
    jump: getComputedStyle(document.querySelector('.section-jump-wrap')).display,
    phoneKpi: getComputedStyle(document.querySelector('.kpi-phone')).display,
    deskTable: getComputedStyle(document.querySelector('.kpi-desk table')).display,
    tracks: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
    dashGrid: getComputedStyle(grid).display,
    contentPad: getComputedStyle(document.querySelector('.content')).paddingLeft,
    tbtn: tbtn.getBoundingClientRect().height,
    switcher: document.querySelector('.co-switcher').getBoundingClientRect().height,
    glance: getComputedStyle(document.querySelector('.fin-phone-only')).display
  };
});
assert.equal(desktop.tabs, 'flex');
assert.equal(desktop.jump, 'none');
assert.equal(desktop.phoneKpi, 'none');
assert.equal(desktop.deskTable, 'table');
assert.equal(desktop.tracks, 5);
assert.notEqual(desktop.dashGrid, 'none');
assert.equal(desktop.contentPad, '36px');
assert.ok(desktop.tbtn < 40, 'desktop button grew to ' + desktop.tbtn);
assert.equal(desktop.switcher, 48);
assert.equal(desktop.glance, 'none');
const deskLayout = await layout(page);
assert.ok(deskLayout.scroll <= deskLayout.client + 1, 'desktop scrolls sideways ' + deskLayout.wide.join(' | '));
assert.equal(deskLayout.wide.length, 0, 'desktop wide: ' + deskLayout.wide.join(' | '));

await page.evaluate(() => showPanel('Sales', document.querySelector('#main-tabs .tab[data-panel="Sales"]')));
const deskMix = await page.evaluate(() => getComputedStyle(document.querySelector('#cc-mix-mount table')).display);
assert.equal(deskMix, 'table');

const reg = await page.evaluate(async () => {
  const ready = await navigator.serviceWorker.ready;
  return ready.scope;
});
assert.match(reg, /127\.0\.0\.1/);
await page.waitForFunction(async () => {
  const keys = await caches.keys();
  if (!keys.length) return false;
  const cache = await caches.open(keys[0]);
  const reqs = await cache.keys();
  return reqs.length >= 8;
});
const cached = await page.evaluate(async () => {
  const keys = await caches.keys();
  const urls = [];
  const bodies = [];
  for (const key of keys) {
    const cache = await caches.open(key);
    for (const req of await cache.keys()) {
      urls.push(req.url);
      if (req.url.endsWith('/index.html')) bodies.push(await (await cache.match(req)).text());
    }
  }
  return { keys, urls, index: bodies.join('\n') };
});
assert.equal(cached.keys.includes('cc-shell-v1') || cached.keys.some(key => key.startsWith('cc-shell-')), true);
for (const url of cached.urls) {
  assert.equal(/supabase\.co|cdn\.jsdelivr|fonts\.googleapis|fonts\.gstatic/i.test(url), false, url);
  assert.equal(url.includes('?'), false, url);
  assert.equal(/fin_portal|dashboard_data|cc_allowlist/.test(url), false, url);
}
assert.equal(cached.index.includes('48250'), false);
assert.equal(cached.index.includes('Sample SBA'), false);
assert.equal(cached.index.includes('Anchor Sample'), false);

for (const file of ['drivenppl.html', 'tbpl.html', 'finance-accountability.html', 'submit.html', 'submit_driven.html']) {
  const extra = await context(390, 844);
  const view = await extra.newPage();
  await view.route('**/*supabase.co/**', route => route.abort());
  await view.goto(base + '/' + file, { waitUntil: 'domcontentloaded' });
  await view.evaluate(() => {
    document.documentElement.classList.add('cc-open');
    document.documentElement.classList.remove('cc-locked');
  });
  await view.waitForTimeout(30);
  assertLayout(await layout(view), file);
  await extra.close();
}

await phone.close();
await browser.close();
server.close();
console.log('phone layout tests passed');
