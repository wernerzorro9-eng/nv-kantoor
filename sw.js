// Kantoor: werk sonder sein – bladsy eers van die net (3,5 s), anders uit die stoor; prente uit die stoor
const C = 'kantoor-v3';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.add('./')).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kantoor-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const isPage = r => r.mode === 'navigate' || /\.(html|json)$/.test(new URL(r.url).pathname);
async function netFirst(r) {
  const c = await caches.open(C);
  try {
    const res = await Promise.race([fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }), new Promise((_, j) => setTimeout(j, self.navigator && self.navigator.onLine === false ? 1 : 20000))]);
    if (res && res.ok) c.put(r, res.clone());
    return res;
  } catch (e) {
    return (await c.match(r, { ignoreSearch: true })) || (await c.match('./')) || Response.error();
  }
}
async function cacheFirst(r) {
  const c = await caches.open(C);
  const hit = await c.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res && (res.ok || res.type === 'opaque') && res.status !== 206) c.put(r, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (!/^https?:$/.test(u.protocol)) return;
  const same = u.origin === location.origin;
  if (!same && !/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|server\.arcgisonline\.com|tile\.openstreetmap\.org)$/.test(u.hostname)) return;
  e.respondWith(same && isPage(r) ? netFirst(r) : cacheFirst(r));
});
