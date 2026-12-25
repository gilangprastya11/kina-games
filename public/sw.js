// Keeps the whole game on the device, so it also works without internet.
// The build fills in the list of files and a version (see vite.config.js).
const FILES = [];
const CACHE = 'kina-dev';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n.startsWith('kina-') && n !== CACHE).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // Newest page when online, saved page when not.
    e.respondWith(fetch(e.request).catch(() => caches.match('./', { ignoreVary: true })));
    return;
  }
  // Servers may add a Vary header; the files are the same for everybody.
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then((saved) => saved ?? fetch(e.request)));
});
