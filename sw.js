// ============================================================================
// #SERVICE-WORKER   Keeps a copy of the editor for days without internet
// 🟢 HOW IT WORKS: the browser runs this file in the background. Every time the editor asks for a file, this one tries the internet
//    first, so you always have the newest version. No internet, or too slow? Then it takes the copy.
// 🟣 BEGINNER TIP: a new file in the editor? Add it to FILES, so it is copied right away. If you forget, it is copied the first time
//    somebody uses it.
// 🔴 DEBUG: something works online but not offline? Its file is missing in FILES, or its name is spelled differently.
// ============================================================================
const COPY = 'codestream-1';
const WAIT = 4000;  // After 4 seconds without an answer, take the copy.
const FILES = [
  './', 'index.html', 'style.css', 'favicon.svg', 'app.webmanifest', 'images/icon-192.png', 'images/icon-512.png',
  ...['tools', 'colors', 'check', 'buddy', 'editor', 'projects', 'run', 'examples', 'packs', 'learn', 'ai', 'ask', 'change', 'offline', 'main'].map((name) => `scripts/${name}.js`),
  ...['python', 'javascript', 'html', 'css', 'c', 'processing', 'swift', 'gdscript', 'rust'].map((name) => `languages/${name}.js`),
  ...['console.js', 'console.css', 'page.js', 'python.js', 'c.js', 'c-engine.js', 'processing.js'].map((name) => `inside/${name}`),
  ...['skulpt.min.js', 'skulpt-stdlib.js', 'acorn.min.js', 'processing.min.js'].map((name) => `vendor/${name}`),
  'packs/list.json', 'AGENTS.md',
];

// Copies one file. If one fails, the others still work.
async function copyFile(cache, name) {
  const answer = await fetch(name, { cache: 'no-cache' });
  if (answer.ok) await cache.put(new URL(name, self.registration.scope), answer);
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(COPY).then((cache) => Promise.allSettled(FILES.map((name) => copyFile(cache, name)))));
});

// Starts working for pages that are already open, and throws away old copies of this editor. Other pages of the same website keep theirs.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith('codestream-') && name !== COPY).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Only our own files. Never AI answers, and nothing that is sent away.
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request, event));
});

// Internet first, then the copy.
async function answer(request, event) {
  const cache = await caches.open(COPY);
  const copy = () => cache.match(request, { ignoreSearch: true });
  const online = fetch(request).then((fresh) => {
    if (fresh.ok) event.waitUntil(cache.put(request.url.split(/[?#]/)[0], fresh.clone()));
    return fresh;
  });
  try {
    const slow = new Promise((_, stop) => setTimeout(() => stop(new Error('too slow')), WAIT));
    return await Promise.race([online, slow]);
  } catch {
    return (await copy()) || online;
  }
}

// The editor asks how complete the copy is. Missing files are loaded now.
self.addEventListener('message', (event) => {
  if (event.data !== 'count') return;
  event.waitUntil((async () => {
    const cache = await caches.open(COPY), missing = async () => {
      const found = await Promise.all(FILES.map((name) => cache.match(new URL(name, self.registration.scope))));
      return FILES.filter((_, i) => !found[i]);
    };
    await Promise.allSettled((await missing()).map((name) => copyFile(cache, name)));
    event.ports[0].postMessage({ missing: (await missing()).length });
  })());
});
