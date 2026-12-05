const CACHE_NAME = "faria-pwa-v1";
const ASSETS = ["./", "./index.html", "./manifest.json", "./firebase-config.js", "./backend-client.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || e.request.url.includes("googleapis.com") || e.request.url.includes("workers.dev")) return;
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
