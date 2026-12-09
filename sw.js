// Rituals service worker.
// App files: network first, so every open shows the latest version when online.
// If the network fails or takes longer than 3 seconds, the saved copy is used instead.
// Fonts: cache first (they never change at a given URL).
const VERSION = "rituals-v56";
const SHELL = ["./", "index.html", "app.js", "journal.js", "colouring.js", "draw.js", "look.js", "cover-designs.js", "bin.js", "textcolour.js", "ritual-library.js", "dayplan.js", "ritual-form.js", "trial.js", "settings.js", "perfect-freehand.js", "book.js", "stickers.js", "sticker-library.js", "sticker-seasons.js", "manifest.webmanifest", "icon.svg", "favicon-64.png", "apple-touch-icon.png",
  "icon-152.png", "icon-167.png", "icon-180.png", "icon-192.png", "icon-512.png"];
const TIMEOUT_MS = 3000;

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

function fromNetwork(req, cache) {
  return fetch(req, { cache: "no-cache" }).then(res => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(v => { clearTimeout(t); resolve(v); }, err => { clearTimeout(t); reject(err); });
  });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(
      caches.open(VERSION).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { c.put(req, res.clone()); return res; })))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  const cacheP = caches.open(VERSION);
  const net = cacheP.then(c => fromNetwork(req, c));
  e.waitUntil(net.catch(() => {}));  // a slow fetch keeps going and still updates the cache
  e.respondWith((async () => {
    try {
      return await withTimeout(net, TIMEOUT_MS);
    } catch (err) {
      const c = await cacheP;
      const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await c.match("index.html") : null);
      return hit || net;  // nothing saved yet: wait for the network after all
    }
  })());
});
