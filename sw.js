/* Back Bar service worker: opens the app with no internet and brings in new versions.
   APP_V changes with every release (the build writes it), so phones know there is something new. */
const APP_V = "bb-0b541ceaa9ff";
const CORE = ["./", "index.html", "manifest.webmanifest", "fonts/cormorant-garamond-latin-ext.woff2", "fonts/cormorant-garamond-latin.woff2", "fonts/inter-latin-ext.woff2", "fonts/inter-latin.woff2", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png", "app.bin?v=bb-0b541ceaa9ff"];
const INDEX = "index.html";

self.addEventListener("install", e => {
  // always take fresh copies, and only finish when every file is saved
  e.waitUntil((async () => {
    const c = await caches.open(APP_V);
    await c.addAll(CORE.map(u => new Request(u, { cache: "reload" })));
    const page = await (await c.match(INDEX)).text();   // the page and this file must be from the same release
    if (!page.includes(APP_V)) { await caches.delete(APP_V); throw new Error("mixed release, try again later"); }
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("bb-") && k !== APP_V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "go") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (!url.href.startsWith(self.registration.scope)) return;
  // saved copy first: it opens fast on weak wifi, and with no wifi
  e.respondWith((async () => {
    const c = await caches.open(APP_V);
    const hit = await c.match(req.mode === "navigate" ? INDEX : req, { ignoreSearch: true });
    return hit || fetch(req);
  })());
});
