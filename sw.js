// Service worker: makes the app work offline (PWA-03).
// IMPORTANT: change CACHE whenever any file in app/ changes, so phones pick up the new version.
// It must equal "gp2-" + APP_VERSION in index.html (checked by tools/release-check.mjs).
const CACHE = "gp2-2.2.1";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./martian-mono-latin.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  // No skipWaiting here: the page shows "New version available" and the user chooses when to reload (PWA-04).
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("gp2-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });

// The app's own files come from the cache (they were all stored at install). Anything else goes to the network
// untouched and is never cached. Offline, any page navigation in scope gets index.html.
const APP_URLS = new Set(FILES.map(f => new URL(f, self.location).href));
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  url.search = ""; url.hash = "";                            // ?selftest and #tab still get the cached page
  if (APP_URLS.has(url.href)) {
    e.respondWith(caches.match(url.href).then(hit => hit || fetch(req)));
  } else if (req.mode === "navigate" && url.href.startsWith(self.registration.scope)) {
    e.respondWith(fetch(req).catch(() => caches.match(new URL("./index.html", self.location).href)));
  }
});
