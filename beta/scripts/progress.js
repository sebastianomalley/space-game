// Score, high score and saved progress (which world you've reached).
import { fullGame, LAST_FREE_WORLD } from './edition.js?v=202612140642';
import { G } from './state.js?v=202612140642';
import { bestScore } from './scoreboard.js?v=202612140642';
import { ctx } from './canvas.js?v=202612140642';
import { isBossLevel } from './levels/index.js?v=202612140642';
import { maxRocketHealth } from './config.js?v=202612140642';

// Saved under the game's old name on purpose, so players keep their progress.
const KEY = 'defender-progress';

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}
function write(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* private mode: just don't save */ }
}

// (The free version never continues past its last free world.)
export const savedWorld = () => Math.max(1, Math.min(fullGame() ? 6 : LAST_FREE_WORLD, read().world || 1));
export const highScore = () => Math.max(read().highScore || 0, bestScore());

// Reaching a new world unlocks it for "Continue".
export function saveWorldReached(world) {
  const p = read();
  if (world > (p.world || 1)) { p.world = world; write(p); }
}

// The furthest level reached in a story run (for LEVEL SELECT). Older saves
// only know the world, so the start of that world counts too.
export function levelReached() {
  const p = read();
  return Math.max(p.reached || 1, ((p.world || 1) - 1) * 5 + 1);
}
export function saveLevelReached(level) {
  const p = read();
  if (level > (p.reached || 1)) { p.reached = level; write(p); }
}

// Medals, one per level, the best ever earned (1 bronze, 2 silver, 3 gold).
export const medals = () => read().medals || {};
export function saveMedal(level, medal) {
  const p = read();
  p.medals = p.medals || {};
  const before = p.medals[level] || 0;
  if (medal > before) { p.medals[level] = medal; write(p); }
  return medal > before;
}

export const MEDAL_NAMES = ['', 'BRONZE', 'SILVER', 'GOLD'];

// The medal for the level just cleared.
//   Regular levels: gold with no hits, silver if you lost one life, bronze otherwise.
//   Boss levels: gold with 70% of your health left, silver with 35%, bronze otherwise.
export function levelMedal(level) {
  if (isBossLevel(level)) {
    const left = (G.rocketHealth || 0) / maxRocketHealth;
    return left >= 0.7 ? 3 : left >= 0.35 ? 2 : 1;
  }
  const lost = Math.max(0, (G.levelLivesStart ?? G.lives) - G.lives);
  return lost === 0 && G.levelHitFree ? 3 : lost <= 1 ? 2 : 1;
}

// Save the medal; returns { medal, better } (better: a new best for that level).
export function awardMedal(level) {
  const medal = levelMedal(level);
  const better = saveMedal(level, medal);
  G.lastMedal = { level, medal, better };
  return G.lastMedal;
}

// Beating the final boss (unlocks hard mode in the full game).
export const gameBeaten = () => !!read().beaten;
export function saveGameBeaten() { const p = read(); if (!p.beaten) { p.beaten = true; write(p); } }

// Endless mode's best run.
export const endlessBest = () => read().endless || { wave: 0, score: 0 };
export function saveEndless(wave, score) {
  const p = read(), b = p.endless || { wave: 0, score: 0 };
  const better = score > b.score || (score === b.score && wave > b.wave);
  if (better) { p.endless = { wave: Math.max(wave, b.wave), score }; write(p); }
  else if (wave > b.wave) { p.endless = { wave, score: b.score }; write(p); }
  return better;
}

// Keep the best score.
export function saveScore() {
  const p = read();
  if ((G.score || 0) > (p.highScore || 0)) { p.highScore = G.score; write(p); return true; }
  return false;
}

// Points, with a small "+50" that floats up where they were earned.
export function addScore(points, x, y) {
  G.score = (G.score || 0) + points;
  if (x !== undefined && G.popups.length < 25) G.popups.push({ x, y, text: `+${points}`, t: 1 });
}

// Points for destroying each kind of thing.
export const POINTS = { rock: 10, shard: 5, splitter: 20, ice: 20, meteor: 10, satellite: 25, junk: 20, gunsat: 50, mine: 40, drone: 60, comet: 75, thrown: 10 };

export function drawPopups(dt) {
  if (!G.popups.length) return;
  ctx.save();
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  G.popups = G.popups.filter((p) => {
    p.t -= dt / 60;
    p.y -= 0.8 * dt;
    ctx.globalAlpha = Math.max(0, p.t);
    ctx.fillStyle = '#ffe680';
    ctx.fillText(p.text, p.x, p.y);
    return p.t > 0;
  });
  ctx.restore();
}
