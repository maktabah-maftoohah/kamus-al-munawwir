const CACHE_NAME = 'kamus-al-munawwir-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './flipbook.html',
  './404.html',
  './css/fonts.css?v=1',
  './css/main.css?v=1',
  './css/flipbook.css?v=1',
  './fonts/amiri-arabic-400.woff2',
  './fonts/amiri-arabic-700.woff2',
  './fonts/amiri-latin-400.woff2',
  './fonts/inter-latin-400.woff2',
  './fonts/inter-latin-600.woff2',
  './fonts/inter-latin-700.woff2',
  './js/app.js?v=1',
  './js/flipbook.js?v=1',
  './js/search-utils.js',
  './data/collection.json',
  './data/search-index.json',
  './data/flipbook-manifest.json',
  './manifest.webmanifest',
  './opensearch.xml',
  './icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cachedResponse) => {
        const networkFetch = fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse || cache.match('./index.html'));
        return cachedResponse || networkFetch;
      })
    )
  );
});
