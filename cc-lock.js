/* Runs from the document head. Hides the page before first paint.
   Also declares install metadata on pages that do not already have it,
   and registers a service worker that caches only the static shell. */
(function () {
  var html = document.documentElement;
  html.classList.add('cc-locked');
  var style = document.createElement('style');
  style.setAttribute('data-cc-lock', '1');
  style.textContent = [
    'html.cc-locked body{visibility:hidden}',
    'html.cc-locked #cc-gate{visibility:visible}',
    'html.cc-locked #cc-app{display:none!important}',
    'html.cc-open body{visibility:visible}',
    'html.cc-open #cc-gate{display:none!important}',
    '@media print{',
    'html.cc-locked #cc-app{display:none!important}',
    'html.cc-locked body>*:not(#cc-gate){display:none!important}',
    '}'
  ].join('');
  (document.head || html).appendChild(style);

  function has(sel) { return !!(document.head && document.head.querySelector(sel)); }
  function add(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs).forEach(function (key) { el.setAttribute(key, attrs[key]); });
    (document.head || html).appendChild(el);
  }
  if (!has('link[rel="manifest"]')) add('link', { rel: 'manifest', href: 'manifest.webmanifest' });
  if (!has('meta[name="theme-color"]')) add('meta', { name: 'theme-color', content: '#060808' });
  if (!has('meta[name="apple-mobile-web-app-capable"]')) {
    add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
    add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
    add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black' });
    add('meta', { name: 'apple-mobile-web-app-title', content: 'Command Center' });
  }
  if (!has('link[rel="apple-touch-icon"]')) add('link', { rel: 'apple-touch-icon', href: 'icons/apple-touch-icon.png', sizes: '180x180' });
  if (!has('link[rel="icon"]')) add('link', { rel: 'icon', href: 'icons/icon-192.png', type: 'image/png' });
  if (!has('link[data-cc-phone]')) add('link', { rel: 'stylesheet', href: 'cc-phone.css', 'data-cc-phone': '1' });

  function fitViewport() {
    var vp = document.querySelector('meta[name="viewport"]');
    if (!vp) return;
    var content = vp.getAttribute('content') || '';
    if (content.indexOf('viewport-fit') === -1) vp.setAttribute('content', content + ', viewport-fit=cover');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fitViewport);
  else fitViewport();

  function armWorker() {
    if (!('serviceWorker' in navigator)) return;
    var host = location.hostname;
    var local = host === 'localhost' || host === '127.0.0.1';
    if (location.protocol !== 'https:' && !local) return;
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  if (document.readyState === 'complete') armWorker();
  else window.addEventListener('load', armWorker);
})();
