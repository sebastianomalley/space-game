// Pause: tap the SCORE box (or P / Esc on a keyboard), or leave the game
// (another app, a call, the screen locking) and it pauses by itself. It
// freezes the game and shows a short menu: RESUME, or CHANGE THIS LEVEL'S
// PHOTO, which opens the photo gallery set to the level you're on.
//
// Freezing works by holding the game's clock still: every timer in the game
// reads performance.now(), so while paused that clock stops, and when play
// resumes it picks up exactly where it left off.
import { G } from './state.js?v=202612192200';
import { canvas, ctx, fitFont } from './canvas.js?v=202612192200';
import { drawShinyWord, arcadeText } from './titleScreen.js?v=202612192200';
import { openGallery } from './galleryOverlay.js?v=202612192200';
import { MODE } from './mode.js?v=202612192200';
import { backToTitle, endlessOver } from './runs.js?v=202612192200';
import { loadLevel } from './levels.js?v=202612192200';
import { maxRocketHealth } from './config.js?v=202612192200';
import { drawScore } from './hud.js?v=202612192200';

const realNow = performance.now.bind(performance);
let heldFor = 0, heldSince = null;
performance.now = () => (heldSince !== null ? heldSince : realNow()) - heldFor;

const BASE = [
  { label: 'RESUME', action: 'resume' },
  { label: "CHANGE BACKGROUND", action: 'photo' },
];
const RESTART = { label: 'RESTART MISSION', action: 'restart', ask: 'RESTART MISSION?', note: 'Back to the start of this level. Points from this try are lost.', quiet: true };
// A way out: the campaign, a LEVEL SELECT level, an endless run, Boss Rush.
const menu = () => MODE.kind === 'single' ? [...BASE, RESTART, { label: 'LEVEL SELECT', action: 'levels', quiet: true }]
  : MODE.kind === 'endless' ? [...BASE, { label: 'END RUN', action: 'end', ask: 'END RUN?', note: 'Your best waves and score are kept.', quiet: true }]
  : MODE.kind === 'rush' ? [...BASE, { label: 'END RUN', action: 'quit', ask: 'END RUN?', note: 'This Boss Rush time won\'t count.', quiet: true }]
  : [...BASE, RESTART, { label: 'ABORT MISSION', action: 'abort', ask: 'ABORT MISSION?', note: 'Back to the World Map. Everything you\'ve earned is kept.', quiet: true }];
// Restart and quit ask once first (YES / NO), so a stray tap can't end a run.
const items = () => G.pauseAsk ? [{ label: 'YES', action: 'yes' }, { label: 'NO', action: 'no' }] : menu();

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
  G.paused = false; G.pauseAsk = null;
  if (heldSince !== null) { heldFor += realNow() - heldSince; heldSince = null; }
  G.lastTime = null;   // No jump in movement after the break.
  const m = G.pausedMusic; G.pausedMusic = null;
  if (m && m === G.gameMusic) m.play().catch(() => {});
}

// RESTART MISSION: the level from its start, with the score and lives it
// began with (this attempt's points never become Stardust).
function restartMission() {
  const lvl = G.currentLevel;
  resumeGame();
  G.score = G.levelScoreStart || 0; G.scoreShown = null;
  G.dustPending = 0;   // This attempt's points don't become Stardust.
  if (G.levelLivesStart) { G.lives = G.levelLivesStart; G.lifeImages = new Array(G.lives).fill(G.lifeImages[0] || true); }
  G.rocketHealth = maxRocketHealth;
  G.wreck = null; G.safeUntil = 0;
  G.laserPositions = []; G.powerups = []; G.popups = []; G.storms = []; G.clouds = []; G.blasts = [];
  G.bossAsteroid = null;
  loadLevel(lvl);
}

function choose(action) {
  const it = items().find((x) => x.action === action);
  if (it && it.ask) { G.pauseAsk = it; G.pauseSel = 1; return; }   // Ask first (NO is ready).
  if (action === 'no') { const back = G.pauseAsk; G.pauseAsk = null; G.pauseSel = Math.max(0, menu().indexOf(back)); return; }
  if (action === 'yes') { action = G.pauseAsk.action; G.pauseAsk = null; G.pauseSel = 0; return run(action); }
  run(action);
}
function run(action) {
  if (action === 'resume') resumeGame();
  else if (action === 'restart') restartMission();
  else if (action === 'abort') {
    // Back to the world map (everything earned is kept; only this attempt is lost).
    if (new URLSearchParams(location.search).has('campaign')) location.href = '/space-game/beta/deck.html#map';
    else backToTitle();
  }
  else if (action === 'quit') backToTitle();
  else if (action === 'photo') openGallery(G.currentLevel, true);
  else if (action === 'levels') backToTitle(`levels:${G.currentLevel}`);
  else if (action === 'end') { endlessOver(); backToTitle(); }   // Keeps the run's best.
}

// ---------------------------------------------------------------------------
// The first time anyone plays: the game holds for a moment, the screen dims,
// the pause button lights up gold and a note says what it does. Any tap,
// click or key closes it and play begins. Shown once.
// ---------------------------------------------------------------------------
const COACH_KEY = 'starhalt-tip-pause';
let coachDone = null;
function coachSeen() {
  if (coachDone === null) { try { coachDone = !!localStorage.getItem(COACH_KEY); } catch (e) { coachDone = true; } }
  return coachDone;
}
function startCoach() {
  pauseGame();
  G.coach = performance.now();
  G.coachAt = realNow();
}
function endCoach() {
  if (realNow() - (G.coachAt || 0) < 500) return;   // Not on the same tap that was already under way.
  G.coach = 0;
  coachDone = true;
  try { localStorage.setItem(COACH_KEY, '1'); } catch (e) { /* fine */ }
  resumeGame();
}

function drawCoach() {
  const W = canvas.width, H = canvas.height;
  const r = buttonRect(), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const t = (realNow() - (G.coachAt || 0)) / 1000;
  const fade = Math.min(1, t / 0.3);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const capsule = (grow) => { ctx.beginPath(); ctx.roundRect(r.x - grow, r.y - grow, r.w + grow * 2, r.h + grow * 2, r.h / 2 + grow); };
  ctx.save();
  ctx.globalAlpha = fade;
  // Dim everything but the score box.
  ctx.fillStyle = 'rgba(0, 0, 8, 0.72)';
  ctx.beginPath(); ctx.rect(0, 0, W, H);
  ctx.roundRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16, r.h / 2 + 8);
  ctx.fill('evenodd');
  // A gold, pulsing outline around it.
  ctx.shadowColor = '#ffd278'; ctx.shadowBlur = 18 + pulse * 14;
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffd278';
  capsule(6); ctx.stroke();
  ctx.globalAlpha = fade * (0.35 + 0.4 * (1 - pulse));
  capsule(14 + pulse * 10); ctx.stroke();
  ctx.globalAlpha = fade; ctx.shadowBlur = 0;
  // The note: a box below, with a line up to the score.
  const px = Math.round(Math.min(22, W / 26));
  const lines = G.touchMode ? ['TAP THE SCORE TO PAUSE', 'TAP IT AGAIN TO PLAY'] : ['CLICK THE SCORE TO PAUSE', 'OR PRESS P OR ESC'];
  ctx.font = `${px}px "Arcade", monospace`;
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const bwid = tw + px * 2.4, bhgt = px * 4.6;
  const bx = Math.max(px, Math.min(W - bwid - px, cx - bwid / 2)), by = cy + r.h / 2 + px * 3.2;
  ctx.strokeStyle = '#ffd278'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy + r.h / 2 + 8); ctx.lineTo(cx, by); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(bx, by, bwid, bhgt, px * 0.7);
  ctx.fillStyle = 'rgba(20, 10, 48, 0.95)'; ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  arcadeText(lines[0], bx + bwid / 2, by + px * 1.55, '#ffd278');
  arcadeText(lines[1], bx + bwid / 2, by + px * 3.1, '#ffffff');
  // How to carry on.
  ctx.globalAlpha = fade * (0.55 + 0.45 * Math.sin(t * 3));
  ctx.font = `${Math.round(px * 0.85)}px "Arcade", monospace`;
  arcadeText(G.touchMode ? 'TAP ANYWHERE TO PLAY' : 'CLICK OR PRESS ANY KEY TO PLAY', W / 2, by + bhgt + px * 2.6, '#9ff0ff');
  ctx.restore();
}

// The pause spot: the SCORE box itself (canvas pixels).
function buttonRect() {
  return G.scoreRect || { x: canvas.width / 2 - 150, y: 136, w: 300, h: 48 };
}

// Called every frame during play. Nothing is drawn (the score box is the
// button); the first game ever, once the level banner is gone, shows the tip.
export function drawPauseButton() {
  if (G.paused || !canPause()) return;
  if (!coachSeen() && !(G.levelTextDisplayTime > 0) && G.lastTime) startCoach();
}

// Leaving the game (another app, a call, the screen locking, another tab)
// pauses it, so you come back to the pause menu, not mid-crash.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' || G.paused || !canPause()) return;
  const m = G.gameMusic;
  pauseGame();
  if (m) G.pausedMusic = m;   // Picked back up on Resume, not on return.
});

// Drawn over the frozen game while paused.
export function drawPauseMenu() {
  if (!G.paused) return;
  if (G.coach) { drawCoach(); return; }
  const W = canvas.width, H = canvas.height;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 8, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  drawScore();   // On top of the dim: tap it again to play.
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
  fitFont(G.pauseAsk ? G.pauseAsk.ask : 'PAUSED', W * 0.9);
  arcadeText(G.pauseAsk ? G.pauseAsk.ask : 'PAUSED', W / 2, top - step * 1.3, G.pauseAsk ? '#ffd66e' : '#ff5fa2');
  ctx.restore();
  // What the choice costs, under the question.
  if (G.pauseAsk && G.pauseAsk.note) {
    ctx.save(); ctx.font = `600 ${Math.round(px * 0.95)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(G.pauseAsk.note, W * 0.88); ctx.fillStyle = '#c9d6ea'; ctx.fillText(G.pauseAsk.note, W / 2, top - step * 0.78); ctx.restore();
  }
  // RESUME leads, larger; the choices that end or restart a run sit apart,
  // smaller and quieter, so they're never tapped by mistake.
  G.pauseRects = [];
  let yy = top;
  items().forEach((it, i) => {
    const size = it.action === 'resume' ? Math.round(ms * 1.2) : it.quiet ? Math.round(ms * 0.82) : ms;
    if (it.quiet && i && !items()[i - 1].quiet) yy += step * 0.55;   // A gap before them.
    const sel = (G.pauseSel || 0) === i;
    drawShinyWord(it.label, yy, size, (i * 50 + 200) % 360, i, (G.touchMode || sel ? 1 : 0.45) * (it.quiet ? 0.75 : 1));
    ctx.save(); ctx.font = `${size}px "Arcade", monospace`;
    const w = ctx.measureText(it.label).width; ctx.restore();
    G.pauseRects.push({ x: W / 2 - w / 2 - size, y: yy - step * 0.45, w: w + size * 2, h: step * 0.9, i });
    yy += step;
  });
}

// A tap or click in canvas pixels. Returns true if pause handled it.
export function pauseTap(cx, cy) {
  if (G.galleryOpen) return true;
  if (G.coach) { endCoach(); return true; }
  if (G.paused) {
    const sr = buttonRect(), sp = sr.h * 0.4;
    if (cx > sr.x - sp && cx < sr.x + sr.w + sp && cy > sr.y - sp && cy < sr.y + sr.h + sp) { resumeGame(); return true; }
    const hit = (G.pauseRects || []).find((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h);
    if (hit) { G.pauseSel = hit.i; choose(items()[hit.i].action); }
    return true;   // While paused, taps never reach the game.
  }
  if (!canPause()) return false;
  const r = buttonRect(), pad = r.h * 0.4;   // A little around the box counts too.
  if (cx > r.x - pad && cx < r.x + r.w + pad && cy > r.y - pad && cy < r.y + r.h + pad) { pauseGame(); return true; }
  return false;
}

// Keys: P or Esc pause and resume; while paused, up/down choose and Enter or
// Space picks. Returns true if pause handled the key.
export function pauseKey(e) {
  if (G.galleryOpen) return true;
  if (G.coach) { e.preventDefault(); endCoach(); return true; }
  const k = e.keyCode;
  if (!G.paused) {
    if ((k === 80 || k === 27) && canPause()) { e.preventDefault(); pauseGame(); return true; }
    return false;
  }
  e.preventDefault();
  if (k === 80 || k === 27) { if (G.pauseAsk) choose('no'); else resumeGame(); }
  else if (k === 38 || k === 40) G.pauseSel = ((G.pauseSel || 0) + (k === 40 ? 1 : -1) + items().length) % items().length;
  else if (k === 13 || k === 32) choose(items()[G.pauseSel || 0].action);
  return true;
}

// BACK TO GAME from the Skies picker: resume right away, with a moment of
// protection so nothing hits the ship before the player has their bearings.
window.addEventListener('starhalt:resume', () => {
  if (!G.paused) return;
  resumeGame();
  G.safeUntil = Math.max(G.safeUntil || 0, performance.now() + 1500);
});
