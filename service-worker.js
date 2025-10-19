const CACHE = "rutasdr-v1";
const FILES = [
  "/",
  "/index.html",
  "/css/styles.css",
  "/js/app.js",
  "/data/barrios.json",
  "/data/rutas.json",
  "/data/alerts.json",
  "/data/i18n.json"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then(resp => resp || fetch(e.request))
  );
});
