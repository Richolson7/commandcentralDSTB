/* App-shell cache only. Cross-origin calls (Supabase, CDNs) are not intercepted,
   so finance figures and API responses are never written into Cache Storage. */
importScripts('cc-cache-policy.js');

var CACHE = 'cc-shell-v1';

function shellUrl(name) {
  return new URL(name, self.registration.scope).toString();
}

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(CCCachePolicy.SHELL.map(shellUrl));
  }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key !== CACHE;
    }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () {
    return self.clients.claim();
  }));
});

function cacheable(response) {
  if (!response || !response.ok || response.type !== 'basic') return false;
  var type = (response.headers.get('content-type') || '').toLowerCase();
  if (type.indexOf('json') !== -1) return false;
  return true;
}

self.addEventListener('fetch', function (event) {
  if (CCCachePolicy.decide(event.request.url, event.request.method, self.registration.scope) !== 'shell') return;
  var request = event.request;
  event.respondWith(fetch(request).then(function (response) {
    if (cacheable(response)) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) {
        return cache.put(request, copy);
      });
    }
    return response;
  }).catch(function () {
    return caches.match(request).then(function (cached) {
      if (cached) return cached;
      return caches.match(shellUrl('index.html'));
    });
  }));
});
