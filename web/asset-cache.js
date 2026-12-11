const cacheName = 'flanders-assets-demo-2026-12-10';
const assets = new URL('assets/', self.registration.scope);

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(assets.href) || request.headers.has('Range')) return;
  if (!/\.(?:glb|webp|jpe?g|png)$/i.test(new URL(request.url).pathname)) return;
  event.respondWith((async () => {
    let cache;
    try {
      cache = await caches.open(cacheName);
      const existing = await cache.match(request);
      if (existing) return existing;
    } catch { /* Continue online when storage is unavailable. */ }
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      if (cache) event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
    }
    return response;
  })());
});
