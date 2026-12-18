// Glows without canvas shadows: iPhones draw a text shadow blur as a
// visible band across the screen. Text with a glow is drawn with a few soft
// outlines in the glow color instead; shapes simply skip the shadow.
{
  const proto = CanvasRenderingContext2D.prototype;
  const fillText = proto.fillText, strokeText = proto.strokeText;
  const clear = (c) => !c || /rgba\([^)]*,\s*0(\.0+)?\s*\)$/.test(c) || c === 'transparent';
  proto.fillText = function (text, x, y, maxWidth) {
    const blur = this.shadowBlur;
    if (!(blur > 0) || clear(this.shadowColor) || this.canvas.id !== 'gameCanvas') return fillText.call(this, text, x, y, maxWidth);
    const color = this.shadowColor;
    this.save();
    this.shadowBlur = 0; this.shadowColor = 'transparent';
    this.lineJoin = 'round'; this.strokeStyle = color;
    const a = this.globalAlpha;
    if (!(a > 0.004)) { this.restore(); return; }   // Fully see-through: nothing to draw.
    [[blur * 1.1, 0.18], [blur * 0.7, 0.28], [blur * 0.35, 0.45]].forEach(([w, k]) => {
      this.globalAlpha = a * k; this.lineWidth = w;
      maxWidth === undefined ? strokeText.call(this, text, x, y) : strokeText.call(this, text, x, y, maxWidth);
    });
    this.globalAlpha = a;
    maxWidth === undefined ? fillText.call(this, text, x, y) : fillText.call(this, text, x, y, maxWidth);
    this.restore();
  };
  for (const name of ['fill', 'fillRect', 'stroke', 'strokeText']) {
    const orig = proto[name];
    proto[name] = function (...args) {
      if (this.shadowBlur > 0 && this.canvas.id === 'gameCanvas') {
        const b = this.shadowBlur; this.shadowBlur = 0;
        try { return orig.apply(this, args); } finally { this.shadowBlur = b; }
      }
      return orig.apply(this, args);
    };
  }
}

// Safety net: a picture that hasn't finished downloading (or failed) is
// simply skipped instead of throwing an error that could stall the game.
{
  const proto = CanvasRenderingContext2D.prototype;
  const drawImage = proto.drawImage;
  proto.drawImage = function (img, ...rest) {
    if (!img) return;
    if (img instanceof HTMLImageElement && (!img.complete || !img.naturalWidth)) return;
    try { return drawImage.call(this, img, ...rest); } catch (e) { /* skip this one picture */ }
  };
}

// The drawing surface, sized to fill the window.
import { G } from './state.js?v=202612191300';

export const canvas = document.getElementById('gameCanvas');
export const ctx = canvas.getContext('2d', { alpha: false }); // Opaque: faster on phones.

// ---------------------------------------------------------------------------
// Sharp drawing. All the game's code works in "game pixels" (canvas.width and
// canvas.height, as before), but the canvas's real pixel grid matches the
// screen (iPhones and Macs have 2-3 screen pixels per point), so the same
// pictures, text and shapes come out crisp instead of stretched. Nothing
// moves or changes size. Add ?sharp=0 to the address to turn it off.
// If a device can't keep up (frames getting slow), it steps the detail down
// a little on its own.
// ---------------------------------------------------------------------------
const SHARP = new URLSearchParams(location.search).get('sharp') !== '0';
const MAX_PIXELS = 4.2e6;   // Cap on real pixels (e.g. a big Retina window).
let gameW = canvas.width, gameH = canvas.height, sharp = 1, quality = 1;
export const pixelScale = () => sharp;
const realWidth = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
const realHeight = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'height');
const proto2d = CanvasRenderingContext2D.prototype;
const rawSetTransform = proto2d.setTransform, rawGetTransform = proto2d.getTransform;
function applySharp() {
  let k = 1;
  if (SHARP && gameW && window.innerWidth) {
    k = (window.innerWidth * (window.devicePixelRatio || 1)) / gameW;
    k = Math.min(k, 3, Math.sqrt(MAX_PIXELS / Math.max(1, gameW * gameH))) * quality;
    k = Math.max(1, k);
  }
  sharp = k;
  realWidth.set.call(canvas, Math.round(gameW * k));
  realHeight.set.call(canvas, Math.round(gameH * k));
  rawSetTransform.call(ctx, k, 0, 0, k, 0, 0);
}
Object.defineProperty(canvas, 'width', { configurable: true, get: () => gameW, set: (v) => { gameW = Math.round(+v) || 0; applySharp(); } });
Object.defineProperty(canvas, 'height', { configurable: true, get: () => gameH, set: (v) => { gameH = Math.round(+v) || 0; applySharp(); } });
// Code that resets or reads the drawing position keeps working in game pixels.
ctx.setTransform = function (a, b, c, d, e, f) {
  if (a && typeof a === 'object') ({ a, b, c, d, e, f } = a);
  return rawSetTransform.call(this, a * sharp, b * sharp, c * sharp, d * sharp, e * sharp, f * sharp);
};
ctx.resetTransform = function () { return rawSetTransform.call(this, sharp, 0, 0, sharp, 0, 0); };
ctx.getTransform = function () {
  const m = rawGetTransform.call(this);
  return new DOMMatrix([m.a / sharp, m.b / sharp, m.c / sharp, m.d / sharp, m.e / sharp, m.f / sharp]);
};
// Glows and shadows are measured in real pixels, so scale them to match.
for (const name of ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']) {
  const real = Object.getOwnPropertyDescriptor(proto2d, name);
  Object.defineProperty(ctx, name, { configurable: true, get() { return real.get.call(this) / sharp; }, set(v) { real.set.call(this, v * sharp); } });
}
// Fading to nothing: some phones skip an exact 0 (leaving the old, more
// solid setting in place for a frame, a visible flicker), so a fade that
// reaches 0 is set to a value too faint to see instead. Over 1 is capped.
{
  const real = Object.getOwnPropertyDescriptor(proto2d, 'globalAlpha');
  Object.defineProperty(ctx, 'globalAlpha', { configurable: true, get() { return real.get.call(this); },
    set(v) { v = +v; if (Number.isNaN(v)) return; if (v <= 0) v = 0.0001; else if (v > 1) v = 1; real.set.call(this, v); } });
}
// Called every frame during play: if frames are consistently slow, use a
// little less detail (never less than before this change).
let frameTimes = [], lastFrameAt = 0;
export function watchFrameRate(now) {
  if (sharp <= 1) return;
  if (lastFrameAt) { const d = now - lastFrameAt; if (d > 0 && d < 100) frameTimes.push(d); }
  lastFrameAt = now;
  if (frameTimes.length < 120) return;
  const sorted = frameTimes.sort((a, b) => a - b), middle = sorted[sorted.length >> 1];
  frameTimes = [];
  if (middle > 24) { quality *= 0.8; applySharp(); }
}

// Narrow screens (phones) draw the game at this width or wider and shrink it
// to fit, so text, ship and asteroids keep their proportions. Desktop windows
// wider than this are unchanged.
const MIN_WIDTH = 1000;
// Phones held sideways are short, so they also get at least this much height.
const MIN_TOUCH_HEIGHT = 640;
const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

// Shrink the current font, if needed, so `text` fits within maxWidth.
// Big headlines can run wider than a narrow screen; on wide screens this
// leaves them exactly as they were.
export function fitFont(text, maxWidth) {
  const w = ctx.measureText(text).width;
  if (w <= maxWidth) return;
  ctx.font = ctx.font.replace(/(\d+(?:\.\d+)?)px/, (m, px) => (parseFloat(px) * maxWidth / w).toFixed(1) + 'px');
}

// Resize canvas and re-center target.
// Phones held upright see the game zoomed in (a narrower slice of sky),
// so the ship, asteroids and bosses are bigger and easier to see.
const MIN_WIDTH_UPRIGHT_PHONE = 720;

let probe;
function safeInset() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
  }
  return Math.max(0, probe.getBoundingClientRect().height - 8);
}

export function resizeCanvas() {
  const upright = isTouch && window.innerHeight > window.innerWidth;
  const minWidth = upright ? MIN_WIDTH_UPRIGHT_PHONE : MIN_WIDTH;
  const scale = Math.max(1, minWidth / window.innerWidth, isTouch ? MIN_TOUCH_HEIGHT / window.innerHeight : 1);
  G.viewScale = scale;
  const oldW = canvas.width, oldH = canvas.height, first = !G.sizedOnce;
  canvas.width = Math.round(window.innerWidth * scale);
  canvas.height = Math.round(window.innerHeight * scale);
  // iPhone notch / Dynamic Island: in the app the game fills the whole screen,
  // so the top HUD row moves down below the clock and battery.
  G.safeTop = safeInset() * scale;
  if (first) {
    G.sizedOnce = true;
    G.targetX = canvas.width / 2;
    G.targetY = canvas.height * 0.55;
  } else if (oldW && oldH) {
    // Browser bars sliding in and out resize the screen: keep the rocket in
    // the same spot instead of snapping it back to the middle.
    G.targetX = G.targetX * canvas.width / oldW;
    G.targetY = G.targetY * canvas.height / oldH;
  }
}
