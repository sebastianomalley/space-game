// Keeps a copy of every NASA photo the game has shown on this device, so the
// title photo and level backgrounds load instantly (and the same way every
// time) after the first visit, even when NASA's servers are slow.
const CACHE = 'defender-photos-v4';
// (Also the DEFENDER logo font's website, so the logo is ready right away too.)
const PHOTO_HOSTS = ['images.weserv.nl', 'assets.science.nasa.gov', 'web.archive.org', 'apod.nasa.gov', 'fonts.cdnfonts.com'];
const MAX_PHOTOS = 60;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('defender-')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }

  // Photos: use the saved copy if there is one; otherwise download and save it.
  if (PHOTO_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(CACHE).then(async (cache) => {
      const saved = await cache.match(req, { ignoreVary: true });
      if (saved) return saved;
      const res = await fetch(req);   // (If this fails, the page tries its backup source.)
      if (res.ok || res.type === 'opaque') {
        cache.put(req, res.clone()).then(() => trim(cache)).catch(() => {});
      }
      return res;
    }));
    return;
  }

  // The game's music: once a track has been downloaded whole, it's kept,
  // and the player's requests for parts of it ("ranges") are answered from
  // that copy, so it never waits on the network mid-song.
  if (url.origin === self.location.origin && url.pathname.includes('/assets/sound_fx/')) {
    e.respondWith(caches.open(CACHE).then(async (cache) => {
      const key = new Request(url.href);
      const saved = await cache.match(key);
      const range = req.headers.get('range');
      if (saved && range) return slice(saved, range);
      if (saved) return saved;
      if (range) return fetch(req);           // Not saved yet: straight from the network.
      const res = await fetch(req);
      if (res.ok && res.status === 200) cache.put(key, res.clone()).catch(() => {});
      return res;
    }));
    return;
  }

  // The gallery's list of photos: answer from the saved copy right away and
  // refresh it in the background.
  if (url.hostname === 'sebastianomalley.github.io' && url.pathname.startsWith('/apod-viewer/data/')) {
    e.respondWith(caches.open(CACHE).then(async (cache) => {
      const saved = await cache.match(req);
      const fresh = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()).catch(() => {}); return res; });
      return saved || fresh;
    }));
  }
});

// Keep the saved photos from piling up forever (oldest go first).
async function trim(cache) {
  const keys = await cache.keys();
  const photos = keys.filter((k) => PHOTO_HOSTS.includes(new URL(k.url).hostname));
  for (let i = 0; i < photos.length - MAX_PHOTOS; i++) await cache.delete(photos[i]);
}

// Part of a saved file, the way a server answers a "range" request.
async function slice(res, range) {
  const buf = await res.clone().arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? parseInt(m[1], 10) : 0;
  let end = m[2] ? parseInt(m[2], 10) : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  end = Math.min(end, size - 1);
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
