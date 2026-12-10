const CACHE_NAME = 'family-ieum-v3';
const ASSETS = [
  './',
  './index.html',
  './intake.html',
  './css/styles.css',
  './js/config.js',
  './js/lunar.js',
  './js/zodiac-art.js',
  './js/kinship.js',
  './js/age-zodiac.js',
  './js/seed-data.js',
  './js/store.js',
  './js/kakao.js',
  './js/family-tree.js',
  './js/kids-ui.js',
  './js/adult-ui.js',
  './js/intake.js',
  './js/app.js',
  './manifest.json',
  './icons/icon-192.svg',
  './icons/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => null)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // 네트워크 우선: 새로 배포한 코드가 바로 반영되고, 오프라인일 때만 캐시를 씁니다.
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
