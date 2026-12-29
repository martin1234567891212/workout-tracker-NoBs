// Keeps Spotter working with no signal. Always tries the network first, so updates arrive on the next open.
const CACHE = 'nobs-v31';
const FILES = ['./', 'index.html', 'app.css', 'lang.js', 'he.js', 'howto.js', 'data.js', 'core.js', 'app.js', 'archivo.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await c.add(LIB).catch(() => { }); }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('nobs-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (e.request.url === LIB) return e.respondWith(caches.match(LIB).then(r => r || fetch(e.request)));
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './' : e.request;
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    const slow = new Promise(ok => setTimeout(ok, 3000)); // weak gym signal: don't wait for ever
    try { return await Promise.race([net, slow.then(async () => await c.match(key, { ignoreSearch: true }) || net)]); }
    catch { return await c.match(key, { ignoreSearch: true }) || Response.error(); }
  })());
});
