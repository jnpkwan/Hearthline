// Keeps a copy of the app on the phone so it opens without a signal.
// The page is always fetched fresh first, so updates arrive on the next open. Readings are never stored here.
var BOX = "hearthline-1", FILES = ["./", "app.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "privacy.html"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(BOX).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf("hearthline-") === 0 && n !== BOX; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin) return;
  var page = r.mode === "navigate", name = page && !/privacy/.test(u.pathname) ? "./" : u.pathname;
  e.respondWith(caches.open(BOX).then(function (c) {
    var net = fetch(r).then(function (a) { if (a.ok) c.put(name, a.clone()); return a; });
    if (!page) return c.match(name).then(function (hit) { if (hit) { net.catch(function () {}); return hit; } return net; });
    // Weak signal: after 3 seconds, show the saved copy instead of a blank screen.
    return new Promise(function (ok, no) {
      var old = function () { return c.match(name).then(function (hit) { if (hit) ok(hit); return hit; }); }, t = setTimeout(old, 3000);
      net.then(function (a) { clearTimeout(t); ok(a); }, function (err) { clearTimeout(t); old().then(function (hit) { if (!hit) no(err); }); });
    });
  }));
});
