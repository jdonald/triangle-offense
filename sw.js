// Offline support.
// - The app shell (page, fonts, icons) is cached on install.
// - Voice recordings are cached in their own cache. Each clip is saved the first time it
//   plays, and the page asks for the full set to be downloaded in the background once
//   the game is running, so an installed app plays offline with every voice.
//   audio/manifest.json lists each clip with a signature, so re-recorded lines are re-fetched.
const CACHE = 'triangle-offense-v6';
const AUDIO_CACHE = 'triangle-offense-audio';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'fonts/press-start-2p.woff2', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/favicon.png'
];
const SIGS = 'audio-signatures.json'; // our record of which signature each cached clip has

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache, which GitHub Pages lets hold files for 10 minutes.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== AUDIO_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

let syncing = null;
async function syncAudio() {
  const ac = await caches.open(AUDIO_CACHE);
  let want;
  try { want = await (await fetch('audio/manifest.json', {cache: 'no-cache'})).json(); } catch (e) { return report(null); }
  let have = {};
  try { const r = await ac.match(SIGS); if (r) have = await r.json(); } catch (e) {}
  const keys = Object.keys(want); let done = 0;
  const todo = [];
  for (const rel of keys) {
    const url = new URL('audio/' + rel, self.registration.scope).href;
    if (have[rel] === want[rel] && await ac.match(url)) done++; else todo.push([rel, url]);
  }
  report({done, total: keys.length});
  const worker = async () => {
    while (todo.length) {
      const [rel, url] = todo.shift();
      try { const r = await fetch(url, {cache: 'no-cache'}); if (r.ok) { await ac.put(url, r); have[rel] = want[rel]; done++; } } catch (e) {}
      report({done, total: keys.length});
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  for (const rel of Object.keys(have)) if (!(rel in want)) { delete have[rel]; await ac.delete(new URL('audio/' + rel, self.registration.scope).href); }
  await ac.put(SIGS, new Response(JSON.stringify(have), {headers: {'content-type': 'application/json'}}));
  report({done, total: keys.length, finished: true});
}
async function report(p) {
  for (const c of await self.clients.matchAll()) c.postMessage({type: 'audio-progress', progress: p});
}
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'cache-audio') {
    if (!syncing) syncing = syncAudio().finally(() => { syncing = null; });
    e.waitUntil(syncing);
  }
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    // Recordings: cache first, save on first play.
    e.respondWith(caches.open(AUDIO_CACHE).then(async c => {
      const hit = await c.match(e.request, {ignoreSearch: true});
      if (hit) return hit;
      const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r;
    }));
    return;
  }
  // The page itself: network first so updates show right away; the saved copy when offline.
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async c => {
      try {
        const r = await Promise.race([fetch(e.request, {cache: 'no-cache'}), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
        if (r && r.ok) { c.put('index.html', r.clone()); return r; }
        throw new Error('bad response');
      } catch (err) {
        return (await c.match('index.html')) || (await c.match('./')) || Response.error();
      }
    }));
    return;
  }
  // Fonts and icons: serve from cache, refresh in the background.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit || Response.error());
    return hit || net;
  }));
});
