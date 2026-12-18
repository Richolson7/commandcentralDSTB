/* Decides what the service worker may store.
   Shell files only. Never an API response, a finance payload, or a URL with a query. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCCachePolicy = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var SHELL = [
    'index.html',
    'cc-lock.js',
    'cc-gate.css',
    'cc-gate.js',
    'cc-access.js',
    'cc-mix.js',
    'driven-finance.js',
    'cc-cache-policy.js',
    'cc-phone.css',
    'manifest.webmanifest',
    'icons/favicon-32.png',
    'icons/apple-touch-icon.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable.png'
  ];

  function decide(urlString, method, scopeString) {
    if (method && method !== 'GET' && method !== 'HEAD') return 'bypass';
    var url = new URL(urlString);
    var scope = new URL(scopeString);
    if (url.origin !== scope.origin) return 'bypass';
    if (url.search) return 'bypass';
    var base = scope.pathname;
    if (base.slice(-1) !== '/') base += '/';
    if (url.pathname.indexOf(base) !== 0) return 'bypass';
    var rel = url.pathname.slice(base.length);
    if (rel === '' || rel === '/') rel = 'index.html';
    if (rel.indexOf('..') !== -1 || rel.indexOf('\\') !== -1) return 'bypass';
    if (rel === 'sw.js') return 'bypass';
    if (SHELL.indexOf(rel) === -1) return 'bypass';
    return 'shell';
  }

  return { SHELL: SHELL, decide: decide };
});
