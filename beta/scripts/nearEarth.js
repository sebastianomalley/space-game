// World 1's five skies (levels 1-5), drawn by the art package in
// beta/assets/world1/ (sky.js and its art/ folder, kept exactly as delivered;
// index.html loads it as a plain script). This file only connects it:
// it loads a sky while its level gets ready, redraws it into its own small
// canvas up to 30 times a second, and lays that canvas behind play.
//
// Only World 1's own pictures on their own levels use it. A sky or photo
// chosen in the gallery, or one of these pictures put on another level, stays
// the plain painting. The painting also shows if the art can't load.
//
// Detail (the package's "quality"): 2 everything, 1 fewer layers,
// 0 one still drawing (a struggling phone, reduced motion, or MOTION: OFF).
import { G } from './state.js?v=202612200400';
import { canvas } from './canvas.js?v=202612200400';
import { testSky, skyDetail, watchFrames } from './skymotion.js?v=202612200400';

const ART = '/space-game/beta/assets/world1/art/';
const picOf = (img) => { const m = /\/artwork\/([1-5])\.webp/.exec(img && (img.currentSrc || img.src) || ''); return m ? +m[1] : 0; };

// Loaded skies: the one showing and the next one, no more.
const skies = new Map();
export function prepareNear(n) {
  if (!(n >= 1 && n <= 5) || !globalThis.StarhaltSky) return Promise.resolve();
  let s = skies.get(n);
  if (!s) {
    s = { draw: null };
    s.done = globalThis.StarhaltSky.load(n, ART).then((draw) => { s.draw = draw; })
      .catch((e) => { console.warn('World 1 sky layer missing, using the still:', e.message); if (skies.get(n) === s) skies.delete(n); });
    for (const k of skies.keys()) if (skies.size > 1 && !(now && k === now.n)) skies.delete(k);
    skies.set(n, s);
  }
  return s.done;
}

let now = null, buf = null, old = null;   // The sky on screen, its canvas, and a fading copy of the last look.
function leave() { now = null; skies.clear(); for (const c of [buf, old]) if (c) c.width = c.height = 0; }

// 540 wide on a phone, 960 high on anything wider, in the screen's own shape.
function bufferSize(W, H) {
  let w = 540, h = 540 * H / W;
  if (h < 960) { h = 960; w = 960 * W / H; }
  const k = Math.min(1, Math.sqrt(1.25e6 / (w * h)));
  return [Math.round(w * k), Math.round(h * k)];
}

// How much of the live sky covers the still this frame: 0 (not in use) to 1.
export function nearReady(img) {
  const n = picOf(img);
  const same = now && now.img === img;
  if (!n || !(same || testSky !== null || G.currentLevel === n)) { if (now) leave(); return 0; }
  if (!same) { for (const k of skies.keys()) if (k !== n) skies.delete(k); now = { n, img, t: 0, steer: 0, drawn: -1, quality: -1, fade: 0, shown: 0, waited: false }; }
  const s = skies.get(n);
  if (!s) { if (!now.asked) { now.asked = true; prepareNear(n); } now.waited = true; return 0; }
  if (!s.draw) { now.waited = true; return 0; }
  now.draw = s.draw;
  return now.waited ? Math.max(0.01, now.shown) : 1;       // Arrived late: it fades in over the painting.
}

// dt in milliseconds (0 while paused).
export function drawNear(c, W, H, dt) {
  const s = Math.min(100, dt) / 1000;
  watchFrames(dt);
  now.t += s; now.shown = Math.min(1, now.shown + s / 0.8);
  now.steer += ((G.targetX / W) * 2 - 1 - now.steer) * Math.min(1, s * 1.5);
  const { quality, every } = skyDetail();
  const [w, h] = bufferSize(W, H);
  buf = buf || document.createElement('canvas');
  const resized = buf.width !== w || buf.height !== h;
  if (!resized && now.quality >= 0 && now.quality !== quality) {   // Layers come and go softly.
    old = old || document.createElement('canvas');
    old.width = w; old.height = h; old.getContext('2d').drawImage(buf, 0, 0); now.fade = 1;
  }
  if (resized) { buf.width = w; buf.height = h; now.fade = 0; }
  if (resized || now.quality !== quality || now.drawn < 0 || (quality && now.t - now.drawn > every)) {
    now.drawn = now.t; now.quality = quality;
    now.draw(buf.getContext('2d', { alpha: false }), w, h, now.t, { quality, steer: quality ? now.steer : 0 });
  }
  const a = now.waited ? now.shown : 1;
  // The ship and its surroundings shake on a hit; the far sky doesn't.
  const shift = shakeAhead();
  c.save(); c.globalAlpha = a;
  c.drawImage(buf, 0, 0, W, H);
  if (shift) c.drawImage(buf, -shift.x, -shift.y, W, H);
  if (now.fade > 0) { c.globalAlpha = a * now.fade; c.drawImage(old, 0, 0, W, H); now.fade -= s / 1.2; if (now.fade <= 0) old.width = old.height = 0; }
  c.restore();
}
// The screen shake moves the whole canvas (effects.js). Its next jolt is
// picked here, so the sky can be drawn the opposite way and stay put.
function shakeAhead() {
  if (!(G.shake > 1)) { G.shakeNext = null; return null; }
  const m = (G.shake - 1) * 0.8, k = canvas.width / (canvas.clientWidth || canvas.width);
  G.shakeNext = { x: (Math.random() - 0.5) * m, y: (Math.random() - 0.5) * m };
  return { x: G.shakeNext.x * k, y: G.shakeNext.y * k };
}
export const nearState = () => ({ level: now && now.n, quality: now && now.quality, t: now && now.t, ready: !!(now && now.draw), loaded: [...skies.keys()], buffer: buf && [buf.width, buf.height] });

// Level 1's art is fetched while the title screen is up.
setTimeout(() => { if (!G.gameStarted) prepareNear(1); }, 2500);
