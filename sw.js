/* Keeps the app and card pictures on the phone so it opens with no signal. */
const PAGE = 'hl-page-v1', IMG = 'hl-img-v1', API = 'hl-api-v1', LIB = 'hl-lib-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(PAGE).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const isImg = u => /(^|\.)assets\.tcgdex\.net$|(^|\.)images\.pokemontcg\.io$/.test(u.hostname);
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (req.mode === 'navigate' || (u.origin === location.origin)) {
    // newest page when online (so updates show up right away), saved copy when offline
    e.respondWith(fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) { const cp = r.clone(); caches.open(PAGE).then(c => c.put(req.mode === 'navigate' ? './' : req, cp)); } return r; })
      .catch(() => caches.match(req.mode === 'navigate' ? './' : req, {ignoreSearch: true}).then(r => r || caches.match('./'))));
    return;
  }
  if (isImg(u)) {
    e.respondWith(caches.open(IMG).then(c => c.match(req.url).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req.url, r.clone()).catch(() => {}); return r; }))));
    return;
  }
  if (u.hostname === 'cdn.jsdelivr.net' && /tesseract/.test(u.pathname)) {
    // the card reader (pinned versions): keep it so scanning works with no signal
    e.respondWith(caches.open(LIB).then(c => c.match(req.url).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req.url, r.clone()).catch(() => {}); return r; }))));
    return;
  }
  if (u.hostname === 'api.tcgdex.net') {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(API).then(c => c.put(req, cp)); } return r; }).catch(() => caches.match(req).then(r => r || Promise.reject(new Error('offline')))));
  }
});
