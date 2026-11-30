// Service worker: caches the app so it works offline once installed.
// CACHE names the app's version (see VERSION in modes.js and "Versions" in
// CLAUDE.md): change both together for every release, so phones pick it up.
// Every cache this app makes starts with CACHE_PREFIX (see 'activate').
const CACHE_PREFIX = 'multi-puzzle-';
const CACHE = `${CACHE_PREFIX}v4.3`;
const FILES = [
  './',
  'index.html',
  'style.css',
  'sudoku.js',
  'app.js',
  'theme.js',
  'modes.js',
  'scores.js',
  'groups.js',
  'groups-app.js',
  'sort.js',
  'sort-app.js',
  'arrows.js',
  'arrows-cube.js',
  'arrows-app.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    // Only this app's old caches: other apps on the same site (zekeinc.github.io,
    // e.g. Memory Games) share the browser's cache storage, so deleting every
    // other cache would wipe their offline copies.
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network first so updates show up when online; fall back to the cache offline.
// 'no-cache' makes the browser check with the server instead of reusing a
// stale copy from its own HTTP cache, so a new page never gets old files.
// On a weak connection, the cached copy is used if the network hasn't answered
// within TIMEOUT_MS (the network copy is still saved for next time).
const TIMEOUT_MS = 3000;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  let saving;
  const network = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
    .then((response) => {
      if (response.ok) {
        const copy = response.clone();
        saving = caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return response;
    });
  event.waitUntil(network.then(() => saving, () => {}));
  const cached = () => caches.match(req, { ignoreSearch: true });
  const slow = new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS)).then(cached);
  event.respondWith(
    Promise.race([network, slow.then((r) => r || network)])
      .catch(() => cached().then((r) => r || network))
  );
});
