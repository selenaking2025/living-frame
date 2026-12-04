const CACHE_NAME = 'living-frame-v3';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon.svg',
  './js/almanac.js',
  './js/weather.js',
  './js/audio.js',
  './js/art-ink.js',
  './js/art-pixel.js',
  './js/art-music.js',
  './js/art-daily.js',
  './js/app.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  const url = new URL(req.url);

  // Never cache local Mac API or external weather API in SW
  if (url.pathname.indexOf('/api/') !== -1 || url.origin !== self.location.origin) {
    return;
  }

  // Network-first so local updates take effect immediately, falling back to cache when Mac is offline
  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, clone);
          });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
  );
});
