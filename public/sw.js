// Parish Connect service worker: lets prayers open without data.
//  - Pages: network first, saved copy when offline
//  - App code, images: saved copy first
//  - Voice audio and parish songs: saved copy first (so prayers heard once can be heard offline)
const PAGES = 'pc-pages-v1';  // sw v4: giving, chat pages and private files never cached
const STATIC = 'pc-static-v1';
const MEDIA = 'pc-media-v1';
const KEEP = [PAGES, STATIC, MEDIA];
const MEDIA_LIMIT = 600;

// Save the offline page AND the app code it needs, so it can open with no network at all.
async function saveOfflinePage() {
  const res = await fetch('/offline', { credentials: 'same-origin' });
  if (!res.ok) return;
  const html = await res.clone().text();
  await (await caches.open(PAGES)).put('/offline', res);
  const stat = await caches.open(STATIC);
  for (const m of new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])) {
    if (await stat.match(m)) continue;
    try { const r = await fetch(m); if (r.ok) await stat.put(m, r); } catch {}
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(saveOfflinePage().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (!KEEP.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trim(cacheName, max) {
  const c = await caches.open(cacheName);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

async function cacheFirst(req, cacheName, { full = false } = {}) {
  const c = await caches.open(cacheName);
  // Audio players ask for byte ranges; we store and serve the whole file instead.
  const key = full ? new Request(req.url, { credentials: 'same-origin' }) : req;
  const hit = await c.match(key, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(key);
  if (res.ok && res.status === 200) {
    c.put(key, res.clone()).then(() => cacheName === MEDIA && trim(MEDIA, MEDIA_LIMIT)).catch(() => {});
  }
  return res;
}

async function networkFirstPage(req) {
  const c = await caches.open(PAGES);
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected && new URL(req.url).pathname.startsWith('/app')) c.put(req.url, res.clone()).catch(() => {});
    return res;
  } catch {
    const saved = (await c.match(req.url, { ignoreVary: true })) || (await c.match(req.url, { ignoreVary: true, ignoreSearch: true }));
    if (saved) return saved;
    // Not saved: send the browser to the offline page itself (serving its HTML under another address breaks the page).
    if (await c.match('/offline')) return Response.redirect('/offline', 302);
    return new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (p.startsWith('/_next/static/') || p.startsWith('/images/')) return e.respondWith(cacheFirst(req, STATIC));
  if (p === '/api/tts' || p.startsWith('/api/files/')) {
    if (p.endsWith('.apk') || p.includes('/proof/') || p.includes('/chat/')) return;
    return e.respondWith(cacheFirst(req, MEDIA, { full: true }));
  }
  if (req.mode === 'navigate') {
    if (p.startsWith('/admin/giving') || p.startsWith('/app/give/done') || p.includes('/chat')) return; // money pages: always live
    return e.respondWith(networkFirstPage(req));
  }
});

// "Save prayers for offline": fetch and store a list of pages plus the app code they use.
self.addEventListener('message', (e) => {
  const msg = e.data || {};
  if (msg.type === 'clear') {
    e.waitUntil((async () => {
      for (const k of await caches.keys()) await caches.delete(k);
      try { await saveOfflinePage(); } catch {}
    })());
  }
  if (msg.type !== 'precache' || !Array.isArray(msg.urls)) return;
  const port = e.ports[0];
  e.waitUntil((async () => {
    const pages = await caches.open(PAGES), stat = await caches.open(STATIC);
    const assets = new Set();
    let done = 0, failed = 0;
    for (const u of msg.urls) {
      try {
        const res = await fetch(u, { credentials: 'same-origin' });
        if (!res.ok || res.redirected) throw new Error(String(res.status));
        const html = await res.clone().text();
        for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) assets.add(m[0]);
        await pages.put(u, res);
      } catch { failed++; }
      done++;
      port?.postMessage({ type: 'progress', done, total: msg.urls.length });
    }
    for (const a of assets) {
      if (await stat.match(a)) continue;
      try { const r = await fetch(a); if (r.ok) await stat.put(a, r); } catch {}
    }
    port?.postMessage({ type: 'finished', done, failed });
  })());
});

// ---- Notifications (web push) ----
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Parish Connect', {
    body: d.body || '', icon: '/images/icon-192.png', badge: '/images/icon-192.png', tag: d.tag, renotify: Boolean(d.tag), data: { url: d.url || '/app' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/app', self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) if (new URL(w.url).origin === self.location.origin) { await w.focus(); return w.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
