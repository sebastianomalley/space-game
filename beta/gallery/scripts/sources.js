// apod.nasa.gov is slow or unreachable since NASA's 2026 move. The image proxy
// (weserv) resizes and caches each photo on a fast CDN, so it goes first, sized
// to the screen and sent as WebP. Backups only start if it is slow, one at a
// time, so they never fight it for bandwidth.
function fitWidth() {
  const frame = document.getElementById('apod-frame');
  const css = (frame && frame.clientWidth) || window.innerWidth || 1000;
  return Math.min(1600, Math.max(480, Math.round(css * Math.min(window.devicePixelRatio || 1, 2) / 160) * 160));
}
function proxied(bare, w, extra = '') {
  return 'https://images.weserv.nl/?url=' + encodeURIComponent('ssl:' + bare) + '&w=' + w + '&we&output=webp&q=78' + extra;
}
// NASA's current site resizes its own images: add ?w= to the address.
const NASA_SIZED = /^https:\/\/assets\.science\.nasa\.gov\/dynamicimage\//;
function nasaSized(url, w) {
  return NASA_SIZED.test(url) ? url.split('?')[0] + '?w=' + w + '&fit=clip' : url;
}
function isOldNasa(url) { return /^https?:\/\/apod\.nasa\.gov\//.test(url); }

export function imageSources(url) {
  if (url.startsWith('/space-game/beta/gallery/data/')) return {local:url};
  const bare = url.replace(/^https?:\/\//, '');
  const w = fitWidth();
  if (!isOldNasa(url)) {
    // Photos on NASA's current site: straight from NASA, sized to the screen,
    // with the image CDN as a backup.
    return {
      nasa: nasaSized(url, w),
      proxy: proxied(bare.split('?')[0], w),
    };
  }
  // Days not yet moved to NASA's current site: the Internet Archive's copy
  // of the old link, through the image CDN. (Being phased out.)
  return {
    proxyArchive: proxied('web.archive.org/web/2025id_/https://' + bare, w),
    archive: 'https://web.archive.org/web/2025id_/https://' + bare,
  };
}
// A tiny, blurred copy (about 1 KB) shows right away while the real photo loads.
export function previewSrc(url) {
  if (url.startsWith('/space-game/beta/gallery/data/')) return url;
  return NASA_SIZED.test(url) ? nasaSized(url, 48) : proxied(url.replace(/^https?:\/\//, ''), 48, '&blur=2');
}
// Smaller copy for the Liked Images thumbnails.
export function thumbSrc(src) {
  if (src.startsWith('/space-game/beta/gallery/data/')) return src;
  if (NASA_SIZED.test(src)) return nasaSized(src, 360);
  return /images\.weserv\.nl/.test(src) ? src.replace(/([?&])w=\d+/, '$1w=360').replace(/&blur=\d+/, '') : src;
}

const raceCache = {};
export const ready = {};   // photos already downloaded
let fastest = null;
const BACKUP_DELAY = 2000; // ms to wait on a source before also trying the next
export function raceImage(url) {
  if (raceCache[url]) return raceCache[url];
  const sources = imageSources(url);
  const keys = Object.keys(sources);
  const order = fastest && keys.includes(fastest) ? [fastest, ...keys.filter(k => k !== fastest)] : keys;
  raceCache[url] = new Promise((resolve, reject) => {
    let failed = 0, started = 0, done = false, timer = null;
    const next = () => {
      if (done || started >= order.length) return;
      const key = order[started++];
      const probe = new Image();
      probe.decoding = 'async';
      probe.onload = () => {
        if (done) return;
        done = true; clearTimeout(timer); fastest = key; ready[url] = sources[key]; resolve(sources[key]);
      };
      probe.onerror = () => {
        if (done) return;
        if (++failed === order.length) { delete raceCache[url]; reject(new Error('No source loaded')); return; }
        clearTimeout(timer); next();
      };
      probe.src = sources[key];
      // The first two start together; any others wait a bit.
      if (started < 2) next();
      else timer = setTimeout(next, BACKUP_DELAY);
    };
    next();
  });
  return raceCache[url];
}
