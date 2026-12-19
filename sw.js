const CACHE = 'srt-v25';
const ASSETS = [
  './',
  './index.html',
  './css/index.css?v=25',
  './js/app.js?v=25',
  './js/backup.js?v=25',
  './js/export.js?v=25',
  './js/hotkeys.js?v=25',
  './js/i18n.js?v=25',
  './js/main.js?v=25',
  './js/sessionClock.js?v=25',
  './js/state.js?v=25',
  './js/storage.js?v=25',
  './js/summary.js?v=25',
  './js/templates.js?v=25',
  './js/ui.js?v=25',
  './js/utils.js?v=25',
  './js/voiceTagging.js?v=25',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/logo-arrow.svg',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    // addAll falla si falta un archivo: mejor no instalar que dejar el modo offline a medias.
    // 'reload' saltea el cache HTTP para guardar siempre la copia fresca.
    caches.open(CACHE).then((cache) =>
      cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    // No se recarga ninguna pestaña: una sesión en vivo no se debe interrumpir.
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    // 'no-cache' obliga a revalidar con el servidor aunque el cache HTTP o un CDN tengan copia.
    fetch(event.request, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(event.request))
  );
});
