const CACHE_NAME = 'living-frame-v16';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon.svg',
  './fonts/song-400.woff2',
  './fonts/song-600.woff2',
  './fonts/bodoni-400.woff2',
  './fonts/bodoni-500-text.woff2',
  './data/masterpieces-cn.json',
  './data/masterpieces-365.json',
  './js/almanac.js',
  './js/quotes.js',
  './js/weather.js',
  './js/art-masterpiece.js',
  './js/app.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(CORE_ASSETS); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) { if (key !== CACHE_NAME) return caches.delete(key); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  const url = new URL(req.url);
  if (url.pathname.indexOf('/api/') !== -1 || url.origin !== self.location.origin) return;

  // Paintings and fonts never change: serve from cache first, keep a copy after first view
  const immutable = url.pathname.indexOf('/artworks/') !== -1 || url.pathname.indexOf('/fonts/') !== -1;
  if (immutable) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
          }
          return res;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match('./index.html'); });
      })
  );
});
