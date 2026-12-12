// The drawing surface, sized to fill the window.
import { G } from './state.js?v=202612111937';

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
export function resizeCanvas() {
  const scale = Math.max(1, MIN_WIDTH / window.innerWidth, isTouch ? MIN_TOUCH_HEIGHT / window.innerHeight : 1);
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
