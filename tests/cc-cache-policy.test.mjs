import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const policy = require('../cc-cache-policy.js');

const local = 'http://127.0.0.1:9/';
const pages = 'https://richolson7.github.io/commandcentralDSTB/';

function shell(url, scope, method) {
  assert.equal(policy.decide(url, method || 'GET', scope), 'shell', url);
}
function bypass(url, scope, method) {
  assert.equal(policy.decide(url, method || 'GET', scope), 'bypass', url);
}

shell(local, local);
shell(local + 'index.html', local);
shell(pages, pages);
shell(pages + 'index.html', pages);
shell(pages + 'icons/icon-192.png', pages);
shell(pages + 'cc-phone.css', pages);
shell(pages + 'manifest.webmanifest', pages);

bypass('https://igaylyhkssahczubiztb.supabase.co/rest/v1/rpc/fin_portal_read', local);
bypass('https://igaylyhkssahczubiztb.supabase.co/auth/v1/token', pages);
bypass('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', pages);
bypass(pages + 'index.html?code=secret', pages);
bypass(pages + 'sql/fin_portal_read.sql', pages);
bypass(pages + 'finance-accountability.html', pages);
bypass(pages + 'sw.js', pages);
bypass(pages + 'index.html', pages, 'POST');
bypass('https://richolson7.github.io/other/index.html', pages);
bypass(pages + 'icons/../sql/fin_portal_read.sql', pages);

assert.equal(policy.SHELL.includes('sw.js'), false);
assert.equal(policy.SHELL.includes('driven-finance.js'), true);

console.log('cache policy tests passed');
