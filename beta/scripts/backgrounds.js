// Level backgrounds from NASA's Astronomy Picture of the Day.
import { G } from './state.js?v=202612111306';
import { checkAllImagesLoaded } from './assets.js?v=202612111306';
import { levels } from './levels/index.js?v=202612111306';

// Fetch image from NASA's APOD API for a specific date.
// ---------------------------------------------------------------------------
// Backgrounds
// NASA's API stopped returning each day's image in 2026, so dates are looked up
// in the gallery's archive (same site). Each image is requested from an image
// proxy, the Internet Archive and NASA at once, and the first copy to arrive
// wins. Results are cached, and every level's background is fetched while the
// title screen is up, so levels never start on a blank sky.
// ---------------------------------------------------------------------------
const APOD_KEY = 'REMOVED_KEY';
const archiveYears = {};
const resolved = {};

export function toDateParam(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return d.toISOString().split('T')[0];
}

export async function apodImageUrl(dateParam) {
  const year = dateParam.slice(0, 4);
  if (!(year in archiveYears)) {
    archiveYears[year] = fetch(`https://sebastianomalley.github.io/apod-viewer/data/apod-${year}.json`)
      .then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  }
  const e = (await archiveYears[year])[dateParam];
  if (e && e.m === 'image') return e.u;
  try {
    const r = await fetch(`https://api.nasa.gov/planetary/apod?api_key=${APOD_KEY}&date=${dateParam}`);
    const data = r.ok ? await r.json() : null;
    return data && data.media_type === 'image' && !/nasa-logo/i.test(data.url || '') ? data.url : null;
  } catch (err) { return null; }
}

// Resolves to a loaded, ready-to-draw image URL for the date (or null).
export function resolveBackground(dateInput) {
  const dateParam = toDateParam(dateInput);
  if (!resolved[dateParam]) {
    resolved[dateParam] = apodImageUrl(dateParam).then(url => {
      if (!url) return null;
      const bare = url.replace(/^https?:\/\//, '');
      // Ask for a copy at least as big as the screen in both directions
      // (fit=outside keeps the shape), so cropping to fill never looks soft.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const round = n => Math.round(n / 80) * 80;
      const w = Math.min(2400, Math.max(960, round((window.innerWidth || 1280) * dpr)));
      const h = Math.min(2400, Math.max(640, round((window.innerHeight || 800) * dpr)));
      const viaCdn = (u) => 'https://images.weserv.nl/?url=' + encodeURIComponent('ssl:' + u) + '&w=' + w + '&h=' + h + '&fit=outside&we&output=webp&q=80';
      const archived = 'web.archive.org/web/2025id_/https://' + bare;
      // apod.nasa.gov image links stopped working after NASA's 2026 move, so
      // for those the Internet Archive copy goes first. The two small copies
      // are requested together; full-size ones only if both stall.
      const oldNasa = /^apod\.nasa\.gov\//.test(bare);
      const sources = oldNasa
        ? [viaCdn(archived), viaCdn(bare), 'https://' + archived, url]
        : [viaCdn(bare), viaCdn(archived), url, 'https://' + archived];
      return new Promise(resolve => {
        let settled = false, failed = 0, started = 0, timer = null;
        const next = () => {
          if (settled || started >= sources.length) return;
          const src = sources[started++];
          const probe = new Image();
          probe.onload = () => { if (!settled) { settled = true; clearTimeout(timer); resolve(src); } };
          probe.onerror = () => {
            if (settled) return;
            if (++failed === sources.length) { resolve(null); return; }
            if (failed < 2 && started === 2) return; // the other small copy is still trying
            clearTimeout(timer); next();
          };
          probe.src = src;
          if (started === 1) next();              // start both small copies together
          else timer = setTimeout(next, 3000);
        };
        next();
      });
    });
  }
  return resolved[dateParam];
}

// The background date for a level: the player's pick if it's in the archive,
// otherwise the level's default.
export function levelBackgroundDate(levelIndex) {
  const saved = JSON.parse(localStorage.getItem('backgrounds') || '{}');
  const pick = saved[`level${levelIndex + 1}`];
  if (pick && pick >= '2007-01-01' && pick <= new Date().toISOString().slice(0, 10)) return pick;
  return levels[levelIndex].backgroundAPI.date;
}

export async function fetchImage(dateInput, imgElement, imgKey) {
  const finish = () => { G.imagesLoaded[imgKey] = true; checkAllImagesLoaded(); };
  const src = await resolveBackground(dateInput);
  if (!src) { console.error(`No background image for ${toDateParam(dateInput)}`); finish(); return; }
  if (imgElement.src === src && imgElement.complete && imgElement.naturalWidth) { finish(); return; }
  imgElement.onload = finish;
  imgElement.onerror = finish;
  imgElement.src = src;   // already downloaded by resolveBackground, so this is instant
}
