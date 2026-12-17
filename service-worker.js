const CACHE_NAME = "domino-puntos-pro-v2-20261217";
const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if(event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then(cacheResponse => cacheResponse || fetch(event.request).then(networkResponse => {
      const copy = networkResponse.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      return networkResponse;
    }).catch(() => caches.match("./index.html")))
  );
});
