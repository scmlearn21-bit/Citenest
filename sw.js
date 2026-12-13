/* Citenest offline support: always try the network first so updates show up right away,
   and fall back to the last saved copy when there's no connection. */
const CACHE = 'citenest-v1';
const SHELL = ['/', '/index.html', '/app.js', '/style.css', '/favicon.svg', '/cawley.webp', '/manifest.webmanifest', '/fonts/opendyslexic-400.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const cacheable = u => {
  if (u.origin === self.location.origin) return !/\.(mp4|webm|m4a)$/i.test(u.pathname);
  return /^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(u.hostname);
};
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (!cacheable(u)) return;
  e.respondWith(fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: u.origin === self.location.origin }).then(r => r || (req.mode === 'navigate' ? caches.match('/index.html') : undefined))));
});
