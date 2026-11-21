// Minimal offline shell cache (PWA-ready). Never caches user data: that lives in IndexedDB only.
const C = 'hideora-shell-v1';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'styles/main.css', 'scripts/app.js']))));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(fetch(e.request).catch(() => caches.match(e.request))); });
