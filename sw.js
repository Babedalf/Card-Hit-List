/* Keeps the app and card pictures on the phone so it opens fast with weak signal and works with none. */
const PAGE = 'hl-page-v1', IMG = 'hl-img-v1', IMGO = 'hl-img-opaque-v1', OFF = 'hl-offline-v1', API = 'hl-api-v1', LIB = 'hl-lib-v1', FONT = 'hl-font-v1';
const KEEP = [PAGE, IMG, IMGO, OFF, API, LIB, FONT];
// how many entries each cache may hold; oldest go first. Pictures saved without CORS count against the phone's
// storage at about 7 MB each in Chrome, so they get a tiny allowance. OFF holds pictures saved with "Save for offline".
const LIMIT = {[IMG]: 1500, [IMGO]: 30, [API]: 400, [OFF]: 5000};
const API_WAIT = 4000; // card database: after this long, use the saved answer if there is one

self.addEventListener('install', e => { e.waitUntil(caches.open(PAGE).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !KEEP.includes(k)).map(k => caches.delete(k))))
  .then(() => Promise.all(Object.keys(LIMIT).map(trim))).then(() => self.clients.claim())));

function trim(name) { const max = LIMIT[name]; if (!max) return; return caches.open(name).then(c => c.keys().then(ks => Promise.all(ks.slice(0, Math.max(0, ks.length - max)).map(k => c.delete(k))))).catch(() => {}); }
// the worker is stopped often, so a counter would reset; trimming on about 1 in 25 writes needs no memory
function keep(name, key, res) { return caches.open(name).then(c => c.put(key, res)).then(() => { if (Math.random() < 0.04) return trim(name); }).catch(() => {}); }
const isImg = u => /(^|\.)assets\.tcgdex\.net$|(^|\.)images\.pokemontcg\.io$/.test(u.hostname);
const later = ms => new Promise(r => setTimeout(r, ms));

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);

  if (req.mode === 'navigate' || u.origin === location.origin) {
    // the saved copy right away (opens instantly on weak signal); the newest copy is fetched behind it for next time
    const key = req.mode === 'navigate' ? './' : req;
    const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) return keep(PAGE, key, r.clone()).then(() => r); return r; });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.match(key, {ignoreSearch: true}).then(hit => hit || net).catch(() => net));
    return;
  }

  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) e.waitUntil(keep(FONT, req, r.clone())); return r; })));
    return;
  }

  if (isImg(u)) {
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req.url, {mode: 'cors', credentials: 'omit'})
      .then(r => { if (r.ok) e.waitUntil(keep(IMG, req.url, r.clone())); return r; })
      .catch(() => fetch(req).then(r => { if (r.type === 'opaque') e.waitUntil(keep(IMGO, req.url, r.clone())); return r; }))));
    return;
  }

  if (u.hostname === 'cdn.jsdelivr.net' && /tesseract/.test(u.pathname)) {
    // the card reader (pinned versions): keep it so scanning works with no signal
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req).then(r => { if (r.ok) e.waitUntil(keep(LIB, req.url, r.clone())); return r; })));
    return;
  }

  if (u.hostname === 'api.tcgdex.net') {
    // card database: fresh when it answers within a few seconds; the last good answer when it's slow, down or offline
    const saved = () => caches.match(req);
    const net = fetch(req).then(r => { if (r.ok) { e.waitUntil(keep(API, req, r.clone())); return r; } return saved().then(hit => hit || r); });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(Promise.race([net, later(API_WAIT).then(() => saved().then(r => r || net))])
      .catch(() => saved().then(r => r || Promise.reject(new Error('offline')))));
  }
});
