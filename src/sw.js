// The build fills in the version and the file list. See offline() in vite.config.ts.
const CACHE = 'my-recipes-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  // "reload" skips the browser's own cache, so a new version never keeps an old file.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('my-recipes-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  const wanted = event.request.mode === 'navigate' ? 'index.html' : event.request;
  event.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(wanted, { ignoreVary: true })) ?? fetch(event.request)));
});
