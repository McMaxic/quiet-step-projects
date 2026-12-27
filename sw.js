/* Тихий ход — network-first cache with safe, same-project cleanup. */
const CACHE_PREFIX = "tihiy-khod-";
const CACHE = "tihiy-khod-v18";
const CORE = [
  "./", "index.html", "style.css", "fx.js", "progress.js", "favicon.svg", "manifest.json",
  "arcade-100/", "arcade-100/index.html", "arcade-100/style.css", "arcade-100/script.js",
  "activity-tracker/", "activity-tracker/index.html", "activity-tracker/style.css", "activity-tracker/script.js",
  "relax-50/", "relax-50/index.html", "relax-50/style.css", "relax-50/script.js",
  "click-playground/", "click-playground/index.html", "click-playground/style.css", "click-playground/script.js",
  "new-year/", "new-year/index.html", "new-year/style.css", "new-year/script.js",
  "snake-game/", "snake-game/index.html", "snake-game/style.css", "snake-game/script.js", "snake-game/arcade.js",
  "meowl-flight/", "meowl-flight/index.html", "meowl-flight/style.css", "meowl-flight/script.js",
  "account/", "account/index.html", "account/style.css", "account/script.js",
  "supabase-config.js", "presence.js", "vendor/supabase-js-2.120.0.js",
  "admin/", "admin/index.html", "admin/style.css", "admin/script.js",
  "rooms/", "rooms/index.html", "rooms/style.css", "rooms/script.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE)
        .map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {}));
      }
      return response;
    } catch (error) {
      // Query strings (e.g. ?v=7) are build cache-busters; ignore them only for fallback lookup.
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;

      // Only a navigation may fall back to the app shell. Never return HTML for a missing JS/CSS/image.
      if (request.mode === "navigate") {
        const fallback = await cache.match(new URL("index.html", self.registration.scope).href);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
