/* global CACHE_PREFIX */
/* Publicado quando OFFLINE_ENABLED é false: apaga as cópias deste site e remove o service worker. */
async function leave() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name)),
  );
  await self.registration.unregister();
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(leave()));
