import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const require = createRequire(process.env.PLAYWRIGHT_CORE || '/tmp/pw/node_modules/playwright-core/package.json');
const { chromium } = require('playwright-core');
const localRequire = createRequire(import.meta.url);
const CCMarketing = localRequire('../cc-marketing.js');

const root = fileURLToPath(new URL('..', import.meta.url));
const shots = process.env.MKT_SHOTS || '/opt/cursor/artifacts';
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
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto('http://127.0.0.1:' + port + '/index.html', { waitUntil: 'domcontentloaded' });
await page.addScriptTag({ url: '/tests/mkt-memory.js' });

const pack = {
  ai: CCMarketing.baselineAiRows(),
  keywords: CCMarketing.QUESTIONS.map(function (q, index) {
    return { id: index + 1, phrase: q.text, sort_order: index + 1, active: true };
  }),
  fixes: CCMarketing.FIXES,
  plan: CCMarketing.PLAN,
  ranks: [],
  weeks: []
};

await page.evaluate(async function (seed) {
  document.documentElement.classList.add('cc-open');
  document.documentElement.classList.remove('cc-locked');
  document.querySelectorAll('.panel').forEach(function (panel) { panel.classList.remove('active'); });
  document.getElementById('panel-marketing').classList.add('active');
  document.querySelectorAll('#main-tabs .tab').forEach(function (tab) { tab.classList.remove('active'); });
  document.getElementById('tab-marketing').classList.add('active');
  window.__mktClient = window.MktMemory.create(seed);
  window.CCMarketing.open(window.__mktClient);
}, pack);

await page.waitForSelector('[data-mkt-root]');
await page.waitForFunction(function () {
  var el = document.querySelector('[data-mkt-rock-actual]');
  return el && el.textContent === '0';
});
const rockText = await page.locator('[data-mkt-root]').innerText();
assert.match(rockText, /0\s+of 26|0 of 26|of 26 line walks/);
assert.match(rockText, /\$1\.8M/);
assert.match(rockText, /3\s*\/\s*10|\/10/);
assert.doesNotMatch(rockText, /commission|salary|paycheck/i);

await mkdir(shots, { recursive: true });
await page.screenshot({ path: join(shots, 'marketing-desktop-rock.png'), fullPage: true });

await page.click('[data-mkt-view="week"]');
await page.waitForSelector('[data-mkt-week]');
await page.fill('[name="week.walks_linkedin"]', '2');
await page.fill('[name="week.form_fills"]', '1');
await page.click('[data-mkt-action="save-week"]');
await page.waitForSelector('[data-mkt-message]');
const saved = await page.locator('[data-mkt-message]').innerText();
assert.match(saved, /Saved the week of .+ and reloaded it/);
assert.equal(await page.locator('[name="week.walks_linkedin"]').inputValue(), '2');
assert.equal(await page.locator('[name="week.form_fills"]').inputValue(), '1');
assert.equal(await page.locator('[data-mkt-rock-actual]').innerText(), '0');

await page.locator('[data-mkt-message]').scrollIntoViewIfNeeded();
await page.screenshot({ path: join(shots, 'marketing-desktop-week.png') });

await page.setViewportSize({ width: 390, height: 844 });
await page.locator('[name="week.walks_linkedin"]').scrollIntoViewIfNeeded();
await page.screenshot({ path: join(shots, 'marketing-phone-week.png') });

await page.click('[data-mkt-view="rock"]');
await page.waitForSelector('[data-mkt-rock-label]');
await page.locator('[data-mkt-rock-label]').scrollIntoViewIfNeeded();
await page.screenshot({ path: join(shots, 'marketing-phone-rock.png') });

await page.click('[data-mkt-view="rank"]');
await page.waitForSelector('[data-mkt-ai-baseline]');
const rankText = await page.locator('[data-mkt-ai-baseline]').innerText();
assert.match(rankText, /3\s*\/\s*10/);
assert.equal(await page.locator('[data-mkt-fix]').count(), 10);
await page.locator('[data-mkt-ai-baseline]').scrollIntoViewIfNeeded();
await page.screenshot({ path: join(shots, 'marketing-phone-rank.png') });

await browser.close();
await new Promise(resolve => server.close(resolve));
console.log('marketing headless ok');
