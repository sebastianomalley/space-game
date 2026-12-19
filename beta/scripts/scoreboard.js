import { MODE } from './mode.js?v=202612200700'
// The TOP 5 board: arcade-style high scores with three-letter initials,
// saved on this device. When a run earns a spot, the player enters their
// initials (tap the arrows, or use the arrow keys and Enter).
import { G } from './state.js?v=202612200700';
import { canvas, ctx } from './canvas.js?v=202612200700';

// Saved under the game's old name on purpose, so players keep their scores.
const campaign = new URLSearchParams(location.search).has('campaign');
const KEY = campaign ? 'starhalt-campaign-top' : 'defender-top';
const scoreKey=()=>MODE.hard?KEY+'-hard-'+(MODE.fixed||0):KEY
const LAST = 'defender-initials';
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SIZE = 5;

function load() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(scoreKey())) || []; } catch (e) { list = []; }
  if (!list.length && !MODE.hard) {
    // Carry over a best score saved before the board existed.
    try {
      const old = (JSON.parse(localStorage.getItem(campaign?'starhalt-campaign-v6':'defender-progress')) || {}).highScore;
      if (old > 0) { list = [{ i: '---', s: old }]; save(list); }   // Saved once, so it can't be copied again.
    } catch (e) { /* nothing saved */ }
  }
  // A carried-over "---" score that matches a real entry is the same score: drop it.
  list = list.filter((e) => e.i !== '---' || !list.some((o) => o !== e && o.i !== '---' && o.s === e.s));
  return list.sort((a, b) => b.s - a.s).slice(0, SIZE);
}
function save(list) { try { localStorage.setItem(scoreKey(), JSON.stringify(list)); } catch (e) { /* private mode */ } }

export const topScores = () => load();
export const bestScore = () => (load()[0] || { s: 0 }).s;
export function qualifies(score) {
  if (!(score > 0)) return false;
  const t = load();
  return t.length < SIZE || score > t[t.length - 1].s;
}
export function addTop(initials, score) {
  const t = load().filter((e) => !(e.i === '---' && e.s === score));   // Replaces its own carried-over copy.
  const entry = { i: initials, s: score, d: Date.now() };
  t.push(entry);
  t.sort((a, b) => b.s - a.s || (a === entry ? -1 : 1));
  const top = t.slice(0, SIZE);
  save(top);
  try { localStorage.setItem(LAST, initials); } catch (e) { /* fine */ }
  return top.indexOf(entry);
}

// ---------------------------------------------------------------- Drawing
function arcade(text, x, y, color, size, align = 'center') {
  ctx.font = `${size}px "Arcade", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const d = Math.max(2, Math.round(size / 9));
  ctx.fillStyle = '#000'; ctx.fillText(text, x + d, y + d);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
const RANK = ['1ST', '2ND', '3RD', '4TH', '5TH'];
// Colors: gold, silver and bronze for the top three, each a metal with a
// slow shine sweeping across; any lower places use the in-game score colors.
const METALS = [
  ['#9a6412', '#ffd66e', '#fff6d0'],   // Gold.
  ['#6d7686', '#dfe6f1', '#ffffff'],   // Silver.
  ['#7a3f1a', '#e0955a', '#ffd9b5'],   // Bronze.
];
function rankFill(i, x0, x1) {
  const m = METALS[i];
  if (m) {
    // The shine runs down the board in order: 1st, then 2nd, then 3rd, a
    // short pause, and again. Between shines each row is plain metal.
    const cycle = (performance.now() / 1000) % 3.6, t = (cycle - i * 0.9) / 0.9, w = x1 - x0;
    if (t < 0 || t > 1) {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, m[0]); g.addColorStop(0.5, m[1]); g.addColorStop(1, m[0]);
      return g;
    }
    const g = ctx.createLinearGradient(x0 - w + t * 2 * w, 0, x0 + t * 2 * w, 0);
    g.addColorStop(0, m[0]); g.addColorStop(0.42, m[1]); g.addColorStop(0.5, m[2]);
    g.addColorStop(0.58, m[1]); g.addColorStop(1, m[0]);
    return g;
  }
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#6fdcff'); g.addColorStop(1, '#c77dff');
  return g;
}

// The board itself. Returns the height it used. `slots` (the title screen
// uses 3) always shows that many rows, with empty ones as dim placeholders,
// so the layout never moves as scores are added.
export function drawBoard(cx, top, px, highlight = -1, slots = 0) {
  const list = load().slice(0, slots || 5);
  const W = canvas.width;
  arcade('HI-SCORES', cx, top, '#ff5fa2', px);
  const rows = slots || list.length;
  if (!rows) { arcade('000000', cx, top + px * 2.2, rankFill(1, cx - px * 4, cx + px * 4), Math.round(px * 1.3)); return px * 3.2; }
  const row = px * 1.75;
  const colW = Math.min(W * 0.8, px * 17);
  const x0 = cx - colW / 2, x1 = cx + colW / 2;
  for (let i = 0; i < rows; i++) {
    const e = list[i];
    const y = top + px * 2.2 + i * row;
    if (!e) {
      ctx.save(); ctx.globalAlpha = 0.5;   // An empty place: its metal, faded.
      const dim = METALS[i]?.[1] || '#b8c0dc';
      arcade(RANK[i], x0, y, dim, px, 'left');
      arcade('---', cx - colW * 0.08, y, dim, px, 'center');
      arcade('000000', x1, y, dim, px, 'right');
      ctx.restore();
      continue;
    }
    const on = i === highlight && Math.floor(performance.now() / 300) % 2 === 0;
    const c = on ? '#ffffff' : rankFill(i, x0, x1);
    if (i === highlight) {
      ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = ['#ffd66e', '#dfe6f1', '#e0955a'][i] || '#6fdcff';
      ctx.fillRect(x0 - px * 0.6, y - row * 0.45, colW + px * 1.2, row * 0.9); ctx.restore();
    }
    arcade(RANK[i], x0, y, c, px, 'left');
    arcade(e.i, cx - colW * 0.08, y, c, px, 'center');
    arcade(String(e.s).padStart(6, '0'), x1, y, c, px, 'right');
  }
  ctx.textAlign = 'center';
  return px * 2.2 + rows * row;
}

// ---------------------------------------------------------------- Initials entry
export function startInitials(score, done) {
  let last = 'AAA';
  try { last = (localStorage.getItem(LAST) || 'AAA').toUpperCase().replace(/[^A-Z]/g, 'A').padEnd(3, 'A').slice(0, 3); } catch (e) { /* default */ }
  G.initials = { score, letters: [...last].map((c) => ABC.indexOf(c)), pos: 0, done, rects: [], t0: performance.now() };
}
function finish() {
  const e = G.initials; if (!e) return;
  const name = e.letters.map((i) => ABC[i]).join('');
  const rank = addTop(name, e.score);
  G.initials = null;
  e.done(rank, name);
}
function bump(slot, dir) {
  const e = G.initials;
  e.pos = slot;
  e.letters[slot] = (e.letters[slot] + dir + ABC.length) % ABC.length;
}
export function initialsKey(code) {
  const e = G.initials; if (!e) return false;
  if (code === 38) bump(e.pos, -1);          // Up.
  else if (code === 40) bump(e.pos, 1);      // Down.
  else if (code === 37) e.pos = Math.max(0, e.pos - 1);
  else if (code === 39) e.pos = Math.min(2, e.pos + 1);
  else if (code === 13 || code === 32) { if (e.pos < 2 && code === 32) e.pos++; else finish(); }
  else if (code >= 65 && code <= 90) { e.letters[e.pos] = code - 65; e.pos = Math.min(2, e.pos + 1); }
  return true;
}
export function initialsTap(x, y) {
  const e = G.initials; if (!e) return false;
  const hit = e.rects.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  if (!hit) return true;
  if (hit.ok) finish();
  else if (hit.dir) bump(hit.slot, hit.dir);
  else e.pos = hit.slot;
  return true;
}
export function drawInitials() {
  const e = G.initials; if (!e) return;
  const W = canvas.width, H = canvas.height;
  const t = (performance.now() - e.t0) / 1000;
  const k = Math.min(1, t / 0.3);
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(0, 0, 12, 0.82)';
  ctx.fillRect(0, 0, W, H);
  const px = Math.min(26, W / 26);
  const cy = H * 0.42;
  arcade('NEW HIGH SCORE!', W / 2, cy - px * 9, Math.floor(t * 3) % 2 ? '#ffe14d' : '#ffffff', Math.round(px * 1.3));
  arcade(String(e.score).padStart(6, '0'), W / 2, cy - px * 6.6, '#ffffff', Math.round(px * 1.3));
  arcade('ENTER YOUR INITIALS', W / 2, cy - px * 4, '#5fe8ff', Math.round(px * 0.8));
  // Three letters, each with an up and a down arrow.
  const L = Math.round(Math.min(96, W / 8)), gap = L * 1.7;
  e.rects = [];
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + (i - 1) * gap;
    const sel = i === e.pos;
    arcade('▲', x, cy - L * 1.05, sel ? '#ffe14d' : '#8890a8', Math.round(L * 0.45));
    arcade(ABC[e.letters[i]], x, cy, sel ? '#ffe14d' : '#ffffff', L);
    arcade('▼', x, cy + L * 1.05, sel ? '#ffe14d' : '#8890a8', Math.round(L * 0.45));
    if (sel && Math.floor(t * 2.5) % 2 === 0) { ctx.fillStyle = '#ffe14d'; ctx.fillRect(x - L * 0.45, cy + L * 0.6, L * 0.9, 6); }
    e.rects.push({ x: x - gap / 2, y: cy - L * 1.6, w: gap, h: L * 1.1, slot: i, dir: -1 });
    e.rects.push({ x: x - gap / 2, y: cy + L * 0.5, w: gap, h: L * 1.1, slot: i, dir: 1 });
    e.rects.push({ x: x - gap / 2, y: cy - L * 0.5, w: gap, h: L, slot: i });
  }
  // OK button.
  const bw = px * 8, bh = px * 2.6, bx = W / 2 - bw / 2, by = cy + L * 2.1;
  const face = ctx.createLinearGradient(0, by, 0, by + bh);
  face.addColorStop(0, '#ff5cf0'); face.addColorStop(1, '#8a2cff');
  ctx.fillStyle = '#5a1180'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by + 6, bw, bh, 12) : ctx.rect(bx, by + 6, bw, bh); ctx.fill();
  ctx.fillStyle = face; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 12) : ctx.rect(bx, by, bw, bh); ctx.fill();
  ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.stroke();
  arcade('OK', W / 2, by + bh / 2 + 2, '#ffffff', px);
  e.rects.push({ x: bx, y: by, w: bw, h: bh + 6, ok: true });
  arcade(G.touchMode ? 'TAP THE ARROWS, THEN OK' : 'ARROWS TO PICK · ENTER WHEN DONE', W / 2, by + bh + px * 2.4, '#8890a8', Math.round(px * 0.7));
  ctx.restore();
}
