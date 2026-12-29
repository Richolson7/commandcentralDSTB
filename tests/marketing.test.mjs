import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const CCMarketing = require('../cc-marketing.js');
const MktMemory = require('./mkt-memory.js');

assert.equal(CCMarketing.mondayOf('2026-12-15'), '2026-12-14');
assert.equal(CCMarketing.mondayOf('2027-01-04'), '2027-01-04');
assert.equal(CCMarketing.onTrackAsOf('2026-12-15'), 0);
assert.equal(CCMarketing.onTrackAsOf('2027-01-01'), 0);
assert.equal(CCMarketing.onTrackAsOf('2027-01-31'), 8);
assert.equal(CCMarketing.onTrackAsOf('2027-02-28'), 17);
assert.equal(CCMarketing.onTrackAsOf('2027-03-31'), 26);
assert.equal(CCMarketing.onTrackAsOf('2027-01-16'), 4);
assert.equal(CCMarketing.onTrackAsOf('2027-02-14'), 12.5);

const before = CCMarketing.rockProgress([
  { week_of: '2026-12-14', walks_linkedin: 5 },
  { week_of: '2027-01-04', walks_linkedin: 2, walks_email: 1 },
  { week_of: '2027-04-05', walks_linkedin: 9 }
], '2026-12-15');
assert.equal(before.actual, 3);
assert.equal(before.goal, 26);
assert.equal(before.onTrack, 0);
assert.equal(before.status, 'before');

const empty = CCMarketing.rockProgress([], '2026-12-15');
assert.equal(empty.actual, 0);
assert.equal(empty.status, 'before');

const behind = CCMarketing.rockProgress([], '2027-01-31');
assert.equal(behind.onTrack, 8);
assert.equal(behind.status, 'behind');

const score = CCMarketing.aiScore(CCMarketing.baselineAiRows(), 'web_search');
assert.equal(score.yes, 3);
assert.equal(score.of, 10);
assert.equal(score.checkedOn, '2026-12-14');
assert.equal(CCMarketing.aiScore([], 'chatgpt'), null);
assert.equal(CCMarketing.QUESTIONS.filter(function (q) { return q.baseline; }).length, 3);
assert.equal(CCMarketing.FIXES.length, 10);
assert.equal(CCMarketing.PLAN.filter(function (item) { return item.status === 'done'; }).length, 1);
assert.equal(CCMarketing.PLAN.filter(function (item) { return item.item_key === 'blog-approved'; })[0].status, 'open');
assert.equal(CCMarketing.CHANNELS.length, 9);
assert.deepEqual(CCMarketing.CHANNELS.map(function (row) { return row.call; }), [
  'KEEP',
  'KEEP',
  'KEEP, fix first',
  'KEEP, 1 a week',
  '5 a week',
  'TEST',
  'PAUSE',
  'MONTHLY',
  'PAUSE'
]);
assert.deepEqual(CCMarketing.POST_FIELDS.map(function (field) { return field.planned; }), [3, 2, 5, 1, 1]);

const badDay = CCMarketing.cleanWeek({ week_of: '2026-12-13', walks_linkedin: 1 });
assert.match(badDay.error, /Monday/);
const badCount = CCMarketing.cleanWeek({ week_of: '2026-12-14', walks_linkedin: -1 });
assert.match(badCount.error, /whole number/);
const cleaned = CCMarketing.cleanWeek({ week_of: '2026-12-14', walks_linkedin: '2', walks_website: '', notes: '  ' });
assert.equal(cleaned.error, undefined);
assert.equal(cleaned.row.walks_linkedin, 2);
assert.equal(cleaned.row.walks_website, null);
assert.equal(cleaned.row.notes, null);
assert.equal(cleaned.row.rhythm_monday, false);

const state = CCMarketing.initialState('2026-12-15');
assert.equal(state.view, 'reach');
const rockHtml = CCMarketing.viewHtml(state);
assert.match(rockHtml, /Target market/);
assert.match(rockHtml, /Target customer/);
assert.match(rockHtml, /Marketing plan/);
assert.match(rockHtml, /Marketing schedule/);
assert.match(rockHtml, /Marketing walkthrough/);
assert.match(rockHtml, /How We Show Up playbook and Reels plan/);
assert.match(rockHtml, /8 marketing-sourced line walks/);
assert.match(rockHtml, /Brand reach/);
assert.match(rockHtml, /Who we talk to/);
assert.match(rockHtml, /2,880 touches/);
assert.match(rockHtml, /Search &amp; Reviews/);
assert.match(rockHtml, /Google rankings/);
assert.match(rockHtml, /5\.0/);
assert.match(rockHtml, /data-mkt-review-count>3</);
assert.match(rockHtml, /Target: 25 reviews by the end of Q1 2027/);
assert.match(rockHtml, /custom packaging/);
assert.match(rockHtml, /St\. Paul/);
assert.match(rockHtml, /wood-crates returns 404/);
assert.match(rockHtml, /corrugated-boxes returns 404/);
assert.match(rockHtml, /shrink-film returns 404/);
assert.match(rockHtml, /MapQuest/);
assert.match(rockHtml, /Grok/);
assert.match(rockHtml, /ChatGPT/);
assert.match(rockHtml, /Claude/);
assert.match(rockHtml, /Not checked/);
assert.equal(CCMarketing.rankTone(2, true), 'top');
assert.equal(CCMarketing.rankTone(7, true), 'mid');
assert.equal(CCMarketing.rankTone(null, true), 'out');
assert.equal(CCMarketing.rankTone(null, false), 'none');
const ranked = CCMarketing.initialState('2026-12-29');
ranked.google = [{
  week_of: '2026-12-28',
  keyword: 'custom packaging',
  town: 'River Falls',
  engine: 'google',
  map_pack_pos: 2,
  organic_pos: null,
  notes: ''
}];
ranked.engines = [{
  prompt: 'packaging supplier River Falls WI',
  engine: 'grok',
  mentioned: true,
  checked_at: '2026-12-29T12:00:00Z'
}];
const rankedHtml = CCMarketing.viewHtml(ranked);
assert.match(rankedHtml, /mkt-rank-top/);
assert.match(rankedHtml, /#2/);
assert.match(rankedHtml, /Not ranked/);
assert.match(rankedHtml, /Mentioned/);
assert.equal(CCMarketing.metricSource('Map/local: #1. Method: Google Search via WebFetch; Google Places local pack.', 'google', 'map'), 'Google');
assert.equal(CCMarketing.metricSource('Organic: #1. Method: APPROXIMATE - Brave Search via WebFetch, not Google.', 'brave', 'organic'), 'Brave');
assert.equal(CCMarketing.metricSource('Organic: #1. Method: APPROXIMATE - generic WebSearch tool, not Google.', 'google', 'organic'), 'Approx.');
assert.equal(CCMarketing.metricState('Map/local: not checked. Method: NOT CHECKED - Google local pack unavailable.', 'map', null), 'unchecked');
const mixed = CCMarketing.initialState('2026-12-29');
mixed.google = [
  {
    week_of: '2026-12-28',
    keyword: 'custom packaging River Falls WI',
    town: 'River Falls WI',
    engine: 'google',
    map_pack_pos: 1,
    organic_pos: null,
    notes: 'Map/local: #1. Method: Google Search via WebFetch; Google Places local pack. | Organic: not found in top 10. Method: Google Search via WebFetch; first page only.'
  },
  {
    week_of: '2026-12-28',
    keyword: 'stretch film River Falls WI',
    town: 'River Falls WI',
    engine: 'google',
    map_pack_pos: null,
    organic_pos: null,
    notes: 'Map/local: not checked. Method: NOT CHECKED - Google local pack unavailable. | Organic: not found in top 5. Method: APPROXIMATE - generic WebSearch tool, not Google.'
  },
  {
    week_of: '2026-12-28',
    keyword: 'stretch film River Falls WI',
    town: 'River Falls WI',
    engine: 'brave',
    map_pack_pos: null,
    organic_pos: 1,
    notes: 'Map/local: not provided in baseline. | Organic: #1. Method: APPROXIMATE - Brave Search via WebFetch, not Google.'
  }
];
const mixedHtml = CCMarketing.viewHtml(mixed);
assert.match(mixedHtml, /Google rankings by product category/);
assert.match(mixedHtml, /Stretch wrap\/film\/hoods/);
assert.match(mixedHtml, /data-mkt-category="Tape"[\s\S]*No data yet/);
assert.match(mixedHtml, /Best available/);
assert.match(mixedHtml, /Google rows/);
assert.match(mixedHtml, /Brave rows/);
assert.match(mixedHtml, /mkt-rank-src">Google</);
assert.match(mixedHtml, /mkt-rank-src">Brave</);
assert.match(mixedHtml, /#1/);
mixed.rankEngine = 'google';
const googleHtml = CCMarketing.viewHtml(mixed);
assert.match(googleHtml, /mkt-rank-src">Approx\.</);
assert.doesNotMatch(googleHtml, /stretch film River Falls WI[\s\S]*mkt-rank-src">Brave</);
assert.equal((mixedHtml.match(/data-label="Town"/g) || []).length, 2);
assert.doesNotMatch(rockHtml, /\$600/);
assert.doesNotMatch(rockHtml, /30% gross margin|15% net/);
state.showOwnerBudget = true;
assert.match(CCMarketing.viewHtml(state), /\$600/);
state.showOwnerBudget = false;
assert.match(rockHtml, /0 of 26/);
assert.match(rockHtml, /\$1\.8M/);
assert.match(rockHtml, /at least 8 by January 31/);
assert.match(rockHtml, /at least 17 by February 28/);
assert.match(rockHtml, /3<span[^>]*>\/10/);
state.view = 'rank';
const rankHtml = CCMarketing.viewHtml(state);
assert.match(rankHtml, /3 \/ 10/);
assert.match(rankHtml, /AI answers were not tested yet/);
assert.match(rankHtml, /Not tested/);
assert.match(rankHtml, /AI visibility/);
assert.match(rankHtml, /best custom packaging supplier near River Falls WI/);
assert.match(rankHtml, /who makes custom wood crates in western Wisconsin/);
assert.match(rankHtml, /stretch film supplier Twin Cities/);
assert.match(rankHtml, /ChatGPT/);
assert.match(rankHtml, /Claude/);
assert.match(rankHtml, /Grok/);
assert.match(rankHtml, /Google AI Overview/);
assert.match(rankHtml, /Not checked yet/);
assert.equal((rankHtml.match(/data-mkt-fix=/g) || []).length, 10);
const filled = CCMarketing.initialState('2026-12-15');
filled.view = 'rank';
filled.engines = [{
  prompt: 'stretch film supplier Twin Cities',
  engine: 'grok',
  mentioned: true,
  position: 2,
  competitors: ['Uline', 'Veritiv'],
  snippet: 'Driven Solutions is named second.',
  checked_at: '2026-12-29T12:00:00Z'
}];
const filledHtml = CCMarketing.viewHtml(filled);
assert.match(filledHtml, /Mentioned/);
assert.match(filledHtml, /Position 2/);
assert.match(filledHtml, /Uline, Veritiv/);
assert.match(filledHtml, /Driven Solutions is named second/);
state.view = 'week';
const weekHtml = CCMarketing.viewHtml(state);
assert.match(weekHtml, /570057647/);
assert.match(weekHtml, /G-SMBRYWWZH9/);
assert.match(weekHtml, /10 in Nov 2 to Dec 1/);
assert.match(weekHtml, /Planned 5/);
assert.match(weekHtml, /Monday through Friday, next to LinkedIn/);
assert.match(weekHtml, /does not count toward the 26/);
state.view = 'channels';
const channelHtml = CCMarketing.viewHtml(state);
assert.match(channelHtml, /5 a week/);
assert.equal(channelHtml.includes('CUT to 3 a week'), false);
assert.match(channelHtml, /Held until after \$2M/);
state.view = 'plan';
const planHtml = CCMarketing.viewHtml(state);
assert.match(planHtml, /waits on Rich saying publish the blog/);
assert.match(planHtml, /Not approved and not published/);
assert.equal(planHtml.includes('Batch approved'), false);
assert.match(planHtml, /Draft and approve next week's batch for Monday through Friday/);
assert.match(planHtml, /Dec 7 to Mar 7/);
assert.match(planHtml, /value="done" selected/);

const banned = /commission|salary|paycheck|hourly wage|staffing plan/i;
assert.equal(banned.test(rockHtml + rankHtml + weekHtml + channelHtml + planHtml), false);

const db = MktMemory.create({
  ai: CCMarketing.baselineAiRows(),
  keywords: CCMarketing.QUESTIONS.map(function (q, index) {
    return { id: index + 1, phrase: q.text, sort_order: index + 1, active: true };
  }),
  fixes: CCMarketing.FIXES,
  plan: CCMarketing.PLAN,
  reviews: [CCMarketing.REVIEW_BASELINE]
});

const draft = CCMarketing.emptyWeek('2026-12-14');
draft.walks_linkedin = 2;
draft.form_fills = 1;
draft.website_sessions = 40;
const saved = await CCMarketing.saveWeek(db, draft);
assert.equal(saved.error, undefined);
assert.equal(saved.row.walks_linkedin, 2);
const loaded = await CCMarketing.load(db);
assert.equal(loaded.error, '');
assert.equal(loaded.weeks.length, 1);
assert.equal(loaded.weeks[0].walks_linkedin, 2);
assert.equal(loaded.weeks[0].website_sessions, 40);
assert.equal(loaded.ai.filter(function (row) { return row.showed_up === true; }).length, 3);
assert.equal(CCMarketing.rockProgress(loaded.weeks, '2026-12-15').actual, 0);

draft.walks_linkedin = 4;
const again = await CCMarketing.saveWeek(db, draft);
assert.equal(again.row.walks_linkedin, 4);
const reloaded = await CCMarketing.load(db);
assert.equal(reloaded.weeks.length, 1);
assert.equal(reloaded.weeks[0].walks_linkedin, 4);
assert.equal(reloaded.weeks[0].form_fills, 1);

const q1 = CCMarketing.emptyWeek('2027-01-04');
q1.walks_website = 3;
await CCMarketing.saveWeek(db, q1);
const q1Load = await CCMarketing.load(db);
assert.equal(CCMarketing.rockProgress(q1Load.weeks, '2027-01-16').actual, 3);
assert.equal(CCMarketing.rockProgress(q1Load.weeks, '2027-01-16').status, 'behind');

const file = await readFile(fileURLToPath(new URL('../cc-marketing.js', import.meta.url)), 'utf8');
assert.equal(/service_role|secret key/i.test(file), false);
assert.equal(file.includes('570057647'), true);
assert.equal(file.includes('G-SMBRYWWZH9'), true);
