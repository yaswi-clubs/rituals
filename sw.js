// Rituals service worker: offline-first app shell, cached fonts.
const VERSION = "rituals-v5";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon.svg", "favicon-64.png", "apple-touch-icon.png",
  "icon-152.png", "icon-167.png", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  // cache: "reload" skips the browser HTTP cache, so a new version never installs stale files.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fonts: cache first, then network (they never change at a given URL).
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(
      caches.open(VERSION).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { c.put(req, res.clone()); return res; })))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // App shell: serve from cache straight away, refresh in the background
  // (no-cache makes the refresh revalidate with the server, not the 10-minute HTTP cache).
  e.respondWith(
    caches.open(VERSION).then(c =>
      c.match(req, { ignoreSearch: true }).then(hit => {
        const net = fetch(req, { cache: "no-cache" }).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit || c.match("index.html"));
        return hit || net;
      })
    )
  );
});
