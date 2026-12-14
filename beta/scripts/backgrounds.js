// Level backgrounds from NASA's Astronomy Picture of the Day.
import { G } from './state.js?v=202612140619';
import { checkAllImagesLoaded } from './assets.js?v=202612140619';
import { levels } from './levels/index.js?v=202612140619';

// ---------------------------------------------------------------------------
// Each level's background is a day from the APOD gallery's archive (same
// site), which is kept up to date from NASA's current APOD site. The image
// loads straight from NASA, sized to the screen. Results are cached, and every
// level's background is fetched while the title screen is up.
// ---------------------------------------------------------------------------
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
  // The gallery's archive is updated daily from NASA's current site, so it
  // has every day; NASA's old API is no longer used. Only photos that are
  // free to use (no copyright holder in APOD's credit line) and checked clear
  // of people (p: 0) and of writing on the image (x: 0) are ever shown.
  return freeToUse(e) ? e.u : null;
}
const freeToUse = (e) => !!e && e.m === 'image' && e.c === 'NA' && e.p === 0 && e.x === 0;

// Drops any level photo picked in the gallery that isn't free to use or shows
// people (picked before the gallery started hiding those), so that level goes
// back to its original photo.
export async function dropUnusablePicks() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem('backgrounds') || '{}') || {}; } catch (e) { return; }
  let changed = false;
  for (const [level, date] of Object.entries(saved)) {
    const year = String(date).slice(0, 4);
    if (!(year in archiveYears)) {
      archiveYears[year] = fetch(`https://sebastianomalley.github.io/apod-viewer/data/apod-${year}.json`)
        .then(r => (r.ok ? r.json() : {})).catch(() => ({}));
    }
    const data = await archiveYears[year];
    if (!Object.keys(data).length) continue;          // Couldn't check (offline): leave it.
    if (!freeToUse(data[date])) { delete saved[level]; changed = true; }
  }
  if (changed) try { localStorage.setItem('backgrounds', JSON.stringify(saved)); } catch (e) { /* fine */ }
}

// Resolves to a loaded, ready-to-draw image URL for the date (or null).
export function resolveBackground(dateInput, small = false) {
  const dateParam = toDateParam(dateInput);
  const key = dateParam + (small ? ':small' : '');
  if (!resolved[key]) {
    resolved[key] = apodImageUrl(dateParam).then(url => {
      if (!url) return null;
      const bare = url.replace(/^https?:\/\//, '');
      // Ask for a copy at least as big as the screen in both directions
      // (fit=outside keeps the shape), so cropping to fill never looks soft.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const round = n => Math.round(n / 80) * 80;
      let w = Math.min(2400, Math.max(960, round((window.innerWidth || 1280) * dpr)));
      let h = Math.min(2400, Math.max(640, round((window.innerHeight || 800) * dpr)));
      // The title photo on an upright phone only needs to be screen-wide
      // (it's fitted, not stretched to fill), so ask for a much smaller file.
      if (small) { w = Math.max(640, round((window.innerWidth || 390) * dpr)); h = 80; }
      const viaCdn = (u) => 'https://images.weserv.nl/?url=' + encodeURIComponent('ssl:' + u) + '&w=' + w + '&h=' + h + '&fit=outside&we&output=webp&q=80';
      let sources;
      if (/^assets\.science\.nasa\.gov\/dynamicimage\//.test(bare)) {
        // NASA's current site resizes its own images: ask for one big enough
        // to fill the screen, with the image CDN as a backup.
        const base = url.split('?')[0];
        sources = [base + '?w=' + Math.max(w, h) + '&fit=clip', viaCdn(bare.split('?')[0])];
      } else if (/^apod\.nasa\.gov\//.test(bare)) {
        // Days not yet moved to NASA's current site: the Internet Archive's
        // copy of the old link. (Being phased out.)
        const archived = 'web.archive.org/web/2025id_/https://' + bare;
        sources = [viaCdn(archived), 'https://' + archived];
      } else {
        sources = [url, viaCdn(bare)];
      }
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
  return resolved[key];
}

// The background date for a level: the player's pick if it's in the archive,
// otherwise the level's default.
export function levelBackgroundDate(levelIndex) {
  const saved = JSON.parse(localStorage.getItem('backgrounds') || '{}');
  const pick = saved[`level${levelIndex + 1}`];
  if (pick && pick >= '2007-01-01' && pick <= new Date().toISOString().slice(0, 10)) return pick;
  return levels[levelIndex].backgroundAPI.date;
}

// How many levels use a photo the player picked in the gallery (instead of
// the level's original).
export function customPhotoCount() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('backgrounds') || '{}') || {}; } catch (e) { return 0; }
  return levels.filter((lv, i) => {
    const pick = saved[`level${i + 1}`];
    return pick && pick !== lv.backgroundAPI.date && levelBackgroundDate(i) === pick;
  }).length;
}
// Put every level back on its original photo.
export function restoreOriginalPhotos() {
  try { localStorage.removeItem('backgrounds'); } catch (e) { /* private mode: nothing saved anyway */ }
}

export async function fetchImage(dateInput, imgElement, imgKey, small = false) {
  const finish = () => { G.imagesLoaded[imgKey] = true; checkAllImagesLoaded(); };
  const src = await resolveBackground(dateInput, small);
  if (!src) { console.error(`No background image for ${toDateParam(dateInput)}`); finish(); return; }
  if (imgElement.src === src && imgElement.complete && imgElement.naturalWidth) { finish(); return; }
  // Decode the photo fully before it's used, so it appears all at once.
  const ready = new Image();
  ready.src = src;
  try { await ready.decode(); } catch (e) { /* drawn anyway when it loads */ }
  // Level backgrounds swap in whole (no blank frame between the old photo and the new one).
  if (imgKey === 'background' && ready.naturalWidth) G.bgImg = ready;
  return new Promise((resolve) => {
    const done = () => { finish(); resolve(); };
    imgElement.onload = done;
    imgElement.onerror = done;
    imgElement.src = src;   // already downloaded and decoded above, so this is instant
  });
}
