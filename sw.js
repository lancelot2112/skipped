/* Skipped — offline shell.
 *
 * Strategy for the page itself: NETWORK-FIRST with a short timeout, falling
 * back to cache. The earlier cache-first version opened marginally faster but
 * served a stale copy for a whole launch, which is confusing while the app is
 * still changing — you fix something, reopen, and see the old build. Freshness
 * is worth more than the ~200ms here.
 *
 * Offline is unaffected: when the network fails or is slow, the cached copy is
 * served immediately, so the app still opens with no signal.
 *
 * No user data passes through here. Tallies live in localStorage, never in the
 * cache and never on the network.
 */
var CACHE = "skipped-v2";
var SHELL = ["./", "./index.html"];
var NET_TIMEOUT = 2500;

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) {
          return k === CACHE ? null : caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function fromCache(cache, req) {
  return cache.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || cache.match("./", { ignoreSearch: true });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== self.location.origin) return;

  var isPage = req.mode === "navigate" || req.destination === "document";

  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      if (isPage) {
        // Race the network against a timeout; whichever resolves first wins,
        // and a successful response refreshes the cache on its way through.
        return new Promise(function (resolve) {
          var settled = false;
          function done(res) { if (!settled) { settled = true; resolve(res); } }

          var timer = setTimeout(function () {
            fromCache(cache, req).then(function (hit) { if (hit) done(hit); });
          }, NET_TIMEOUT);

          fetch(req).then(function (res) {
            clearTimeout(timer);
            if (res && res.ok) cache.put(req, res.clone());
            done(res);
          }).catch(function () {
            clearTimeout(timer);
            fromCache(cache, req).then(function (hit) {
              done(hit || Response.error());
            });
          });
        });
      }

      // Everything else: cache first, refresh in the background.
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        var fresh = fetch(req).then(function (res) {
          if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
          return res;
        }).catch(function () { return cached || Response.error(); });
        return cached || fresh;
      });
    })
  );
});
