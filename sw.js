// Bump CACHE_VERSION with each published release.
const CACHE_VERSION = 'moy-tabel-pwa-5.1.1';
const SCOPE = self.registration.scope;
const CACHE = CACHE_VERSION + ':' + SCOPE;
const url = path => new URL(path, SCOPE).href;
const SHELL = ['./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./icon-maskable.png'].map(url);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map(u => new Request(u, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('moy-tabel-pwa-') && k.endsWith(':'+SCOPE) && k!==CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(SCOPE)) return;
  const target = new URL(req.url);
  const scope = new URL(SCOPE);
  if (target.origin !== scope.origin) return;
  const isApp = target.pathname === scope.pathname || target.pathname === new URL('index.html', SCOPE).pathname;
  if (req.mode === 'navigate' && isApp) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(req, {cache:'no-cache'});
        if (response.ok && (response.headers.get('content-type')||'').includes('text/html')) {
          try {await cache.put(url('./index.html'), response.clone());} catch(e) {}
          return response;
        }
      } catch(e) {}
      return (await cache.match(url('./index.html'))) || new Response('Приложение ещё не загружено. Подключитесь к интернету.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());
  } else if (SHELL.includes(req.url)) {
    event.respondWith((async () => (await caches.match(req,{cacheName:CACHE})) || fetch(req))());
  }
});

