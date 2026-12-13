// Score, high score and saved progress (which world you've reached).
import { fullGame, LAST_FREE_WORLD } from './edition.js?v=202612131752';
import { G } from './state.js?v=202612131752';
import { bestScore } from './scoreboard.js?v=202612131752';
import { ctx } from './canvas.js?v=202612131752';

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
