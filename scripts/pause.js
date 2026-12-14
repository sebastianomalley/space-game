// Pause: a small button in the top-left corner (or P / Esc on a keyboard)
// freezes the game and shows a short menu: RESUME, or CHANGE THIS LEVEL'S
// PHOTO, which opens the photo gallery set to the level you're on.
//
// Freezing works by holding the game's clock still: every timer in the game
// reads performance.now(), so while paused that clock stops, and when play
// resumes it picks up exactly where it left off.
import { G } from './state.js?v=202612140642';
import { canvas, ctx } from './canvas.js?v=202612140642';
import { drawShinyWord, arcadeText } from './titleScreen.js?v=202612140642';
import { openGallery } from './galleryOverlay.js?v=202612140642';
import { MODE } from './mode.js?v=202612140642';
import { backToTitle, endlessOver } from './runs.js?v=202612140642';

const realNow = performance.now.bind(performance);
let heldFor = 0, heldSince = null;
performance.now = () => (heldSince !== null ? heldSince : realNow()) - heldFor;

const BASE = [
  { label: 'RESUME', action: 'resume' },
  { label: "CHANGE THIS LEVEL'S PHOTO", action: 'photo' },
];
// A way out of a LEVEL SELECT level or an endless run.
const items = () => MODE.kind === 'single' ? [...BASE, { label: 'LEVEL SELECT', action: 'levels' }]
  : MODE.kind === 'endless' ? [...BASE, { label: 'END RUN', action: 'end' }] : BASE;

// Pausing is allowed during normal play only (not during story pages, level
// changes, celebrations, game over or the ending).
export function canPause() {
  return G.gameStarted && !G.isGameOver && !G.gameOverFlag && !G.victoryScreenActive && !G.storyActive &&
    !G.levelAdvancing && !G.celebration && !G.initials;
}

export function pauseGame() {
  if (G.paused || !canPause()) return;
  G.paused = true;
  G.pauseSel = 0;
  heldSince = realNow();
  const m = G.gameMusic;
  if (m && !m.paused) { G.pausedMusic = m; m.pause(); }
}

export function resumeGame() {
  if (!G.paused) return;
  G.paused = false;
  if (heldSince !== null) { heldFor += realNow() - heldSince; heldSince = null; }
  G.lastTime = null;   // No jump in movement after the break.
  const m = G.pausedMusic; G.pausedMusic = null;
  if (m && m === G.gameMusic) m.play().catch(() => {});
}

function choose(action) {
  if (action === 'resume') resumeGame();
  else if (action === 'photo') openGallery(G.currentLevel, true);
  else if (action === 'levels') backToTitle(`levels:${G.currentLevel}`);
  else if (action === 'end') { endlessOver(); backToTitle(); }   // Keeps the run's best.
}

// The pause button's spot, in canvas pixels.
function buttonRect() {
  // A small round button just right of the SCORE box, the same height.
  const sr = G.scoreRect || { x: canvas.width / 2 - 150, y: 136, w: 300, h: 48 };
  const s = sr.h;
  return { x: sr.x + sr.w + Math.round(s * 0.3), y: sr.y, w: s, h: s };
}

// Drawn every frame during play: faint, so it doesn't pull the eye.
export function drawPauseButton() {
  if (G.paused || !canPause()) return;
  const r = buttonRect(), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.arc(cx, cy, r.w / 2 - 1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6, 10, 30, 0.35)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(159, 240, 255, 0.75)'; ctx.stroke();
  ctx.fillStyle = '#9ff0ff';
  const bw = r.w * 0.13, bh = r.h * 0.4, gap = r.w * 0.13;
  ctx.beginPath();
  ctx.roundRect(cx - gap / 2 - bw, cy - bh / 2, bw, bh, bw / 3);
  ctx.roundRect(cx + gap / 2, cy - bh / 2, bw, bh, bw / 3);
  ctx.fill();
  ctx.restore();
}

// Drawn over the frozen game while paused.
export function drawPauseMenu() {
  if (!G.paused) return;
  const W = canvas.width, H = canvas.height;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 8, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  const px = Math.min(22, W / 30, H / 40);
  // The menu words fit the screen's width (the photo choice is the long one).
  ctx.save();
  let ms = Math.round(px * 1.25);
  ctx.font = `${ms}px "Arcade", monospace`;
  const widest = Math.max(...items().map((it) => ctx.measureText(it.label).width));
  if (widest > W * 0.86) ms = Math.floor(ms * (W * 0.86) / widest);
  ctx.restore();
  const step = ms * 2.6;
  const head = Math.round(px * 2.2);
  const top = H / 2 - step * 0.5;
  ctx.save();
  ctx.font = `${head}px "Arcade", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  arcadeText('PAUSED', W / 2, top - step * 1.3, '#ff5fa2');
  ctx.restore();
  G.pauseRects = [];
  items().forEach((it, i) => {
    const yy = top + i * step;
    const sel = (G.pauseSel || 0) === i;
    drawShinyWord(it.label, yy, ms, (i * 50 + 200) % 360, i, G.touchMode || sel ? 1 : 0.45);
    ctx.save(); ctx.font = `${ms}px "Arcade", monospace`;
    const w = ctx.measureText(it.label).width; ctx.restore();
    G.pauseRects.push({ x: W / 2 - w / 2 - ms, y: yy - step * 0.45, w: w + ms * 2, h: step * 0.9, i });
  });
}

// A tap or click in canvas pixels. Returns true if pause handled it.
export function pauseTap(cx, cy) {
  if (G.galleryOpen) return true;
  if (G.paused) {
    const hit = (G.pauseRects || []).find((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h);
    if (hit) { G.pauseSel = hit.i; choose(items()[hit.i].action); }
    return true;   // While paused, taps never reach the game.
  }
  if (!canPause()) return false;
  const r = buttonRect(), pad = r.w * 0.6;   // A bigger tap area than the button looks.
  if (cx > r.x - pad && cx < r.x + r.w + pad && cy > r.y - pad && cy < r.y + r.h + pad) { pauseGame(); return true; }
  return false;
}

// Keys: P or Esc pause and resume; while paused, up/down choose and Enter or
// Space picks. Returns true if pause handled the key.
export function pauseKey(e) {
  if (G.galleryOpen) return true;
  const k = e.keyCode;
  if (!G.paused) {
    if ((k === 80 || k === 27) && canPause()) { e.preventDefault(); pauseGame(); return true; }
    return false;
  }
  e.preventDefault();
  if (k === 80 || k === 27) resumeGame();
  else if (k === 38 || k === 40) G.pauseSel = ((G.pauseSel || 0) + (k === 40 ? 1 : -1) + items().length) % items().length;
  else if (k === 13 || k === 32) choose(items()[G.pauseSel || 0].action);
  return true;
}
