/* Keeps the app and card pictures on the phone so it opens fast with weak signal and works with none. */
const PAGE = 'hl-page-v1', IMG = 'hl-img-v1', IMGO = 'hl-img-opaque-v1', API = 'hl-api-v1', LIB = 'hl-lib-v1', FONT = 'hl-font-v1';
const KEEP = [PAGE, IMG, IMGO, API, LIB, FONT];
// how many entries each cache may hold; oldest go first. Pictures saved without CORS count against the phone's
// storage at a much larger size in Chrome, so they get a small allowance.
const LIMIT = {[IMG]: 1500, [IMGO]: 120, [API]: 400};
const SLOW = 2500; // after this long without a reply, show the saved copy of the app

self.addEventListener('install', e => { e.waitUntil(caches.open(PAGE).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

let puts = 0;
function trim(name) { const max = LIMIT[name]; if (!max) return; caches.open(name).then(c => c.keys().then(ks => { for (let i = 0; i < ks.length - max; i++) c.delete(ks[i]); })).catch(() => {}); }
function keep(name, key, res) { return caches.open(name).then(c => c.put(key, res)).then(() => { if (++puts % 25 === 0) trim(name); }).catch(() => {}); }
const isImg = u => /(^|\.)assets\.tcgdex\.net$|(^|\.)images\.pokemontcg\.io$/.test(u.hostname);
const later = ms => new Promise(r => setTimeout(r, ms));

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);

  if (req.mode === 'navigate' || u.origin === location.origin) {
    // newest copy when the network answers quickly; the saved copy when it's slow or gone
    const key = req.mode === 'navigate' ? './' : req;
    const saved = () => caches.match(key, {ignoreSearch: true}).then(r => r || (req.mode === 'navigate' ? caches.match('./') : null));
    const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) keep(PAGE, key, r.clone()); return r; });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise(resolve => {
      let done = false; const fin = r => { if (!done && r) { done = true; resolve(r); } };
      net.then(fin, () => saved().then(r => fin(r || Response.error())));
      later(SLOW).then(saved).then(fin);
    }));
    return;
  }

  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') keep(FONT, req, r.clone()); return r; })));
    return;
  }

  if (isImg(u)) {
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req.url, {mode: 'cors', credentials: 'omit'})
      .then(r => { if (r.ok) keep(IMG, req.url, r.clone()); return r; })
      .catch(() => fetch(req).then(r => { if (r.type === 'opaque') keep(IMGO, req.url, r.clone()); return r; }))));
    return;
  }

  if (u.hostname === 'cdn.jsdelivr.net' && /tesseract/.test(u.pathname)) {
    // the card reader (pinned versions): keep it so scanning works with no signal
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req).then(r => { if (r.ok) keep(LIB, req.url, r.clone()); return r; })));
    return;
  }

  if (u.hostname === 'api.tcgdex.net') {
    // card database: fresh when it answers within a few seconds, otherwise the last answer we saved
    const net = fetch(req).then(r => { if (r.ok) keep(API, req, r.clone()); return r; });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(Promise.race([net, later(6000).then(() => caches.match(req).then(r => r || net))]).catch(() => caches.match(req).then(r => r || Promise.reject(new Error('offline')))));
  }
});
