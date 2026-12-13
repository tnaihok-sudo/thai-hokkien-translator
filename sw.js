// Service worker for the Thai-Hokkien translator PWA.
// - App shell (html/js/wasm/icons/manifest): cache-first with background refresh,
//   so the app still opens offline and picks up updates next time it's online.
// - Pronunciation audio (sutiau/...): cache-first and kept forever once fetched,
//   since a given recording never changes -- "listen once online, works offline
//   after that". Files are NOT all pre-downloaded on install (that would mean a
//   ~330MB download the moment the app is installed); they're cached one by one
//   as the person actually plays them.
var CACHE_VERSION = "v2";
var SHELL_CACHE = "thaihokkien-shell-" + CACHE_VERSION;
var AUDIO_CACHE = "thaihokkien-audio-" + CACHE_VERSION;

var SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./sql-wasm.js",
  "./sql-wasm.wasm",
  "./thaihokkien-data.wasm",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then(function (cache) {
        return cache.addAll(SHELL_ASSETS);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) { return k !== SHELL_CACHE && k !== AUDIO_CACHE; })
            .map(function (k) { return caches.delete(k); })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = new URL(event.request.url);
  var isAudio = url.pathname.indexOf("/sutiau/") !== -1;
  var cacheName = isAudio ? AUDIO_CACHE : SHELL_CACHE;

  event.respondWith(
    caches.open(cacheName).then(function (cache) {
      return cache.match(event.request).then(function (cached) {
        if (isAudio && cached) return cached; // audio never changes once fetched
        var networkFetch = fetch(event.request)
          .then(function (resp) {
            if (resp && resp.ok) cache.put(event.request, resp.clone());
            return resp;
          })
          .catch(function () {
            return cached;
          });
        return cached || networkFetch;
      });
    })
  );
});
