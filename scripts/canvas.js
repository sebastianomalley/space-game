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
import { G } from './state.js?v=202612130946';

export const canvas = document.getElementById('gameCanvas');
export const ctx = canvas.getContext('2d', { alpha: false }); // Opaque: faster on phones.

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

export function resizeCanvas() {
  const upright = isTouch && window.innerHeight > window.innerWidth;
  const minWidth = upright ? MIN_WIDTH_UPRIGHT_PHONE : MIN_WIDTH;
  const scale = Math.max(1, minWidth / window.innerWidth, isTouch ? MIN_TOUCH_HEIGHT / window.innerHeight : 1);
  G.viewScale = scale;
  const oldW = canvas.width, oldH = canvas.height, first = !G.sizedOnce;
  canvas.width = Math.round(window.innerWidth * scale);
  canvas.height = Math.round(window.innerHeight * scale);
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
