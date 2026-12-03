const CACHE = 'forge-shell-v2-1-0';
const CORE = ['./', './index.html', './app.js', './styles.css', './manifest.webmanifest',
  './assets/icons/launcher-wake.png', './assets/icons/launcher-action.png', './assets/icons/launcher-study.png',
  './assets/icons/launcher-urgent.png', './assets/icons/launcher-celebrate.png', './assets/icons/launcher-recover.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
    const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); return response;
  }).catch(() => caches.match('./index.html'))));
});
