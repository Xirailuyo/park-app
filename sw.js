// Keeps the app working with weak park signal. Tries the network first (3 seconds), so a new
// version shows straight away when there's signal, and falls back to the saved copy offline.
const CACHE = "pdh-v8";
const FILES = ["./", "index.html", "styles.css", "app.js", "data/typical.js", "data/parks.js", "data/rides.js", "data/days.js", "data/plan.js", "data/places.js", "data/catalog.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // live waits and fonts go straight to the network
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    const timeout = new Promise(res => setTimeout(() => res(hit), 3000));
    return Promise.race([net.catch(() => hit), timeout]);
  }));
});
