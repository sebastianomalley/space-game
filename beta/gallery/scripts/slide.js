import {neighbor, changeDate} from './api.js?v=46';
import {raceImage, previewSrc} from './sources.js';
import {shownDate} from './ui.js?v=44';

// Keep the two neighboring photos ready while the current one is on screen.
const neighbors = new Map();
let active;
function prepare(day, direction) {
  const item = {};
  item.result = neighbor(day, direction).then(entry => {
    item.entry = entry;
    if (!entry) return null;
    const image = new Image();
    item.image = image;
    image.alt = '';
    image.draggable = false;
    image.src = previewSrc(entry.url);
    // The blurred border uses the same small copy as the main page's border,
    // so nothing changes when the slide hands over.
    item.bg = previewSrc(entry.url);
    const warm = new Image(); warm.src = item.bg; item.bgReady = warm.decode().catch(() => {});
    raceImage(entry.url).then(src => { image.src = src; }).catch(() => {});
    return entry;
  }).catch(() => null);
  return item;
}
document.addEventListener('apod:shown', () => {
  if (active && !active.committed) discard();
  const day = shownDate();
  neighbors.clear();
  if (day) for (const d of [-1,1]) neighbors.set(d,prepare(day,d));
});

function panel(image, full, bgSrc) {
  const box = document.createElement('div');
  box.className = 'photo-panel';
  if (!full) {
    const bg = document.createElement('div');
    bg.className = 'slide-backdrop';
    bg.style.backgroundImage = bgSrc ? 'url("' + bgSrc + '")' : 'url("' + image.src + '")';
    box.append(bg);
  }
  box.append(image);
  return box;
}
function discard() {
  active?.track.remove();
  active = null;
}
function position(x) { return 'translate3d(' + x + 'px,0,0)'; }
export function drag(surface, image, dx) {
  if (!dx || !shownDate() || !image.naturalWidth) return;
  const direction = -Math.sign(dx);
  if (active?.committed) discard();
  if (active && (active.direction !== direction || active.surface !== surface)) discard();
  if (!active) {
    const item = neighbors.get(direction);
    if (!item) return;
    const full = surface.id === 'viewer';
    const track = document.createElement('div');
    track.className = 'slide-track';
    track.setAttribute('aria-hidden','true');
    const photo = image.cloneNode(false);
    photo.removeAttribute('id');
    photo.removeAttribute('style');
    photo.className = '';
    const shownBg = document.getElementById('apod-backdrop')?.style.backgroundImage.replace(/^url\(["']?|["']?\)$/g, '');
    track.append(panel(photo,full,shownBg));
    surface.append(track);
    const state = active = {surface,track,direction,item,width:surface.clientWidth};
    const attach = () => {
      if (state !== active || !item.image) return;
      const next = panel(item.image,full,item.bg);
      next.style.left = direction * 100 + '%';
      track.append(next);
    };
    if (item.image) attach(); else item.result.then(attach);
  }
  const a = active;
  a.x = a.item.entry === null ? dx * .13 : Math.sign(dx)*Math.min(Math.abs(dx),a.width);
  a.track.style.transform = position(a.x);
}
export function cancelSlide() { discard(); }
export async function settle(surface,image,dx,commit) {
  if (commit) drag(surface,image,dx);
  const a = active;
  if (!a || a.committed) {
    if (commit) changeDate(-Math.sign(dx));
    return;
  }
  a.committed = true;
  const entry = commit && await a.item.result;
  if (active !== a) return;
  const end = entry ? -a.direction*a.width : 0;
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 :
    Math.round(125 + 145*Math.abs(end-a.x)/a.width);
  const animation = a.track.animate([{transform:position(a.x)},{transform:position(end)}],
    {duration,easing:'cubic-bezier(.2,.68,.26,1)',fill:'forwards'});
  const update = commit ? changeDate(a.direction) : Promise.resolve();
  await Promise.all([animation.finished.catch(()=>{}),update]);
  // Hand over only once the page's own photo and blurred border are ready
  // underneath (so they don't pop in after), then fade the slide away.
  if (entry) {
    const img = surface.querySelector('#apod-image,#viewer-image');
    const ready = [a.item.bgReady, img && img.decode ? img.decode().catch(()=>{}) : null].filter(Boolean);
    await Promise.race([Promise.all(ready), new Promise(r => setTimeout(r, 600))]);
  }
  if (active !== a) return;
  const fade = a.track.animate([{opacity:1},{opacity:0}],{duration:entry?140:0,fill:'forwards'});
  await fade.finished.catch(()=>{});
  if (active === a) discard();
}
