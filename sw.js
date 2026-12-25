/* HW Fix Gallery service worker.
   - Shell + core data precached at install.
   - Brand JSON: network-first with a short timeout fallback to cache.
   - Photos: cache-first.
   - Explicit "Save for offline" writes to "hwfg-saved", never evicted. */
var VERSION = "hwfg-v3";
var CORE = VERSION + "-core";
var DATA = VERSION + "-data";
var PHOTOS = VERSION + "-photos";
var PHOTO_CAP = 400;
var BRAND_TIMEOUT = 2500;
var PRECACHE = [
  "./",
  "./index.html",
  "./404.html",
  "./manifest.webmanifest",
  "./styles.css",
  "./js/state.js",
  "./js/util.js",
  "./js/storage.js",
  "./js/data.js",
  "./js/search.js",
  "./js/lightbox.js",
  "./js/offline.js",
  "./js/views.js",
  "./js/app.js",
  "./assets/favicon.svg",
  "./assets/favicon.ico",
  "./assets/favicon-32.png",
  "./assets/apple-touch-icon.png",
  "./assets/img-unavailable.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./data/index.json",
  "./data/search.json",
  "./data/issues.json",
  "./data/compat.json",
  "./data/components.json"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CORE)
      .then(function (c) {
        return Promise.all(PRECACHE.map(function (u) {
          return c.add(u).catch(function () {});
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k.indexOf(VERSION) !== 0 && k !== "hwfg-saved"; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function trimPhotos(cache) {
  return cache.keys().then(function (keys) {
    if (keys.length <= PHOTO_CAP) return;
    var extra = keys.slice(0, keys.length - PHOTO_CAP);
    return Promise.all(extra.map(function (k) { return cache.delete(k); }));
  });
}

function networkFirst(request) {
  return caches.open(DATA).then(function (cache) {
    return new Promise(function (resolve) {
      var done = false;
      function finish(r) { if (!done) { done = true; resolve(r); } }
      var timer = setTimeout(function () {
        caches.match(request).then(function (hit) { if (hit) finish(hit); });
      }, BRAND_TIMEOUT);
      fetch(request).then(function (r) {
        clearTimeout(timer);
        if (r && r.ok) { cache.put(request, r.clone()); finish(r); return; }
        caches.match(request).then(function (hit) { finish(hit || r); });
      }).catch(function () {
        clearTimeout(timer);
        caches.match(request).then(function (hit) { finish(hit || Response.error()); });
      });
    });
  });
}

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  var path = url.pathname;

  if (e.request.headers.get("X-HWFG-Save") === "1") {
    e.respondWith(fetch(e.request));
    return;
  }

  if (/\/data\/brands\/[a-z0-9-]+\.json$/.test(path)) {
    e.respondWith(networkFirst(e.request));
    return;
  }

  /* MP4s stay on the network so the first PWA load stays small and
     the browser can range-request / stream. Posters cache like photos. */
  if (path.indexOf("/videos/") !== -1 && /\.mp4$/i.test(path)) return;

  if (path.indexOf("/photos/") !== -1 || (path.indexOf("/videos/") !== -1 && /\.(jpe?g|webp|png)$/i.test(path))) {
    e.respondWith(
      caches.match(e.request).then(function (hit) {
        if (hit) return hit;
        return fetch(e.request).then(function (r) {
          if (r.ok) {
            var copy = r.clone();
            caches.open(PHOTOS).then(function (cache) {
              cache.put(e.request, copy);
              trimPhotos(cache);
            });
          }
          return r;
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.open(CORE).then(function (cache) {
      return new Promise(function (resolve) {
        var done = false;
        function finish(r) { if (!done) { done = true; resolve(r); } }
        function fallback(r) {
          cache.match(e.request).then(function (hit) {
            if (hit) finish(hit);
            else if (r) finish(r);
            else if (e.request.mode === "navigate") caches.match("./404.html").then(finish);
            else finish(Response.error());
          });
        }
        var timer = setTimeout(function () { fallback(null); }, BRAND_TIMEOUT);
        fetch(e.request).then(function (r) {
          clearTimeout(timer);
          if (r.ok) { cache.put(e.request, r.clone()); finish(r); }
          else fallback(r);
        }).catch(function () { clearTimeout(timer); fallback(null); });
      });
    })
  );
});
