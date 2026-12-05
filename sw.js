/* Тихий ход — network-first + offline fallback. No external assets. */
const CACHE = "tihiy-khod-v2";
const CORE = [
  "./", "index.html", "style.css", "fx.js", "progress.js", "favicon.svg", "manifest.json",
  "arcade-100/", "arcade-100/index.html", "arcade-100/style.css", "arcade-100/script.js",
  "activity-tracker/", "activity-tracker/index.html", "activity-tracker/style.css", "activity-tracker/script.js",
  "relax-50/", "relax-50/index.html", "relax-50/style.css", "relax-50/script.js",
  "click-playground/", "click-playground/index.html", "click-playground/style.css", "click-playground/script.js",
  "snake-game/", "snake-game/index.html", "snake-game/style.css", "snake-game/script.js", "snake-game/arcade.js",
  "meowl-flight/", "meowl-flight/index.html", "meowl-flight/style.css", "meowl-flight/script.js"
];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).catch(() => {}))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // network-first: always try fresh (so layout/cache fixes reach phones), fall back to cache offline
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request).then((cached) => cached || caches.match("index.html")))
  );
});
