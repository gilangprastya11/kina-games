// Keeps the whole game on the device, so it also works without internet.
// The build fills in the list of files and the versions (tools/build/offline-files.js).
const FILES = [];
const FILES_VERSION = 'dev';
const CACHE = 'kina-dev';
const AT_ONCE = 4; // saving must not slow down the game

/** The same address the game uses, so a file is not downloaded twice. */
function address(file) {
  if (file === './') return `./?v=${CACHE}`;
  if (file.startsWith('./assets/')) return file; // The name already changes with the contents.
  return `${file}?v=${FILES_VERSION}`;
}

async function save(cache, file) {
  const fresh = await fetch(address(file));
  if (!fresh.ok) throw new Error(`${file}: ${fresh.status}`);
  await cache.put(file, fresh);
}

async function saveAll() {
  const cache = await caches.open(CACHE);
  const queue = [...FILES];
  const worker = async () => {
    while (queue.length) await save(cache, queue.shift());
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  await self.skipWaiting();
}

async function forgetOldVersions() {
  const old = (await caches.keys()).filter((name) => name.startsWith('kina-') && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

/** A saved file, but never one of another version than the page asks for. */
async function saved(request) {
  const wanted = new URL(request.url).searchParams.get('v');
  if (wanted && wanted !== FILES_VERSION) return undefined;
  // The saved page opens at once. A newer game is fetched meanwhile, for next time.
  const file = request.mode === 'navigate' ? './' : request;
  // Servers may add a Vary header, and the game adds versions; the file is the same.
  return caches.match(file, { ignoreVary: true, ignoreSearch: true });
}

self.addEventListener('install', (e) => e.waitUntil(saveAll()));
self.addEventListener('activate', (e) => e.waitUntil(forgetOldVersions()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(saved(e.request).then((file) => file ?? fetch(e.request)));
});
