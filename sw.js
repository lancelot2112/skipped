/* Skipped — offline shell.
 *
 * Strategy: stale-while-revalidate. Serve the cached copy immediately so the
 * app opens instantly and works with no signal — which is the point, since the
 * moment of use is standing somewhere deciding not to buy something. Then
 * refetch in the background so the next launch has the new version.
 *
 * No user data passes through here. Tallies live in localStorage, never in the
 * cache and never on the network.
 */
var CACHE = "skipped-v1";
var SHELL = ["./", "./index.html"];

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

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        var fresh = fetch(req).then(function (res) {
          if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
          return res;
        }).catch(function () {
          // Offline: fall back to whatever we have, then to the shell for navigations.
          return cached || (req.mode === "navigate"
            ? cache.match("./", { ignoreSearch: true })
            : Response.error());
        });
        // Cached copy wins the race; `fresh` still runs and refreshes the cache.
        return cached || fresh;
      });
    })
  );
});
