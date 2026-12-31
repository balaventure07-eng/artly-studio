// Artly Studio offline cache. Keeps every file so the app opens with no internet.
const CACHE = 'artly-studio-841d1065ff';
const FILES = ["./", "./index.html", "./logo-data.js", "./core.js", "./app.js", "./manifest.webmanifest", "./fonts/fonts.css", "./fonts/comic-neue-700-italic.woff2", "./fonts/comic-neue-700-normal.woff2", "./fonts/crimson-pro-500-italic.woff2", "./fonts/crimson-pro-500-normal.woff2", "./fonts/lora-500-italic.woff2", "./fonts/lora-500-normal.woff2", "./fonts/merriweather-400-italic.woff2", "./fonts/merriweather-400-normal.woff2", "./fonts/source-sans-3-400-normal.woff2", "./fonts/source-sans-3-500-italic.woff2", "./fonts/spectral-600-normal.woff2", "./fonts/spectral-700-normal.woff2", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // Cached copy first so it works offline; a fresh copy is fetched in the background for next time.
  e.respondWith(caches.open(CACHE).then((c) => c.match(r, { ignoreSearch: true }).then((hit) => {
    const net = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit || c.match('./index.html'));
    return hit || net;
  })));
});
