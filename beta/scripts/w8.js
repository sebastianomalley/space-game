// World 8, The Colony: its solid pieces, enemies and level rules.
//   Girders: fixed walls with one opening (three ship widths).
//   Sliding gates: each side moves on its own clock. Chevrons close in for
//     1.2 s before they move, and they never leave less than two ship widths.
//     A Clearance Key holds the next gate open.
//   Clamp bots: let go of a girder, mark a line, then dash along it. One that
//     catches you slows your steering until you pass a clear span.
//   Solar bays: fly into the side bay and shoot the jammed latch. A missed
//     bay comes around again.
//   Cargo lanes: tugs cross one way; Welders trace a dotted path, then sweep
//     a cutting beam along it. Girders stop the beam.
// Solid shapes come from artwork/w8/structures.json, tested along the whole
// move each frame. After a lost life nothing closes on you.
import { packImage } from './packart.js?v=202612200800';
import { G } from './state.js?v=202612200800';
import { canvas, ctx as c } from './canvas.js?v=202612200800';
import { levelConfig } from './levels/index.js?v=202612200800';
import { chime } from './sfx.js?v=202612200800';
import { shipSize } from './ship.js?v=202612200800';
import { powerupImages } from './art.js?v=202612200800';
import { saveArtifact, saveFeat, addScore } from './progress.js?v=202612200800';
import { hurtRocket } from './asteroids.js?v=202612200800';
import { createExplosion } from './effects.js?v=202612200800';

const dir = '/space-game/beta/artwork/w8/', tau = Math.PI * 2;
const GOLD = '255, 212, 113', AMBER = '255, 170, 50', RED = '255, 80, 80';
const load = (name) => packImage(8, `${dir}${name}.webp`);
export const W8 = Object.fromEntries(Object.entries({ girderL: 'w8-girder-l', girderR: 'w8-girder-r', gateL: 'w8-gate-l', gateR: 'w8-gate-r', stop: 'w8-bay-backstop', lane: 'w8-lane-warning', chevron: 'w8-bay-chevron',
  clamp: 'w8-clamp', welder: 'w8-welder', tug: 'w8-cargo-tug', latch: 'w8-solar-latch', wing: 'w8-solar-wing', cell: 'w8-dawn-cell', key: 'w8-clearance-key', cab: 'w8-cab', jawL: 'w8-jaw-l', jawR: 'w8-jaw-r', boss: 'boss-8' }).map(([k, f]) => [k, load(f)]));
powerupImages.key = W8.key;
// Solid shapes: row-by-row boxes in each picture's own pixels, from its center.
const FILES = { girderL: 'w8-girder-l.png', girderR: 'w8-girder-r.png', gateL: 'w8-gate-l.png', gateR: 'w8-gate-r.png', stop: 'w8-bay-backstop.png' };
const shapes = {}, pics = {};
// (Later worlds add their own pieces from their own folders.)
export function addPieces(folder, files, images) { Object.assign(pics, images); return fetch(folder + 'structures.json').then((r) => r.json()).then(({ sprites }) => {
  for (const [k, f] of Object.entries(files)) {
    const s = sprites[f];
    shapes[k] = { w: s.width, h: s.height, boxes: s.convex.map((p) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs) - s.anchor[0], Math.min(...ys) - s.anchor[1], Math.max(...xs) - s.anchor[0], Math.max(...ys) - s.anchor[1]]; }) };
  }
}).catch(() => {}); }
addPieces(dir, FILES, W8);
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const cfg = () => levelConfig(G.currentLevel);
const hull = () => shipSize().w;
const safe = () => performance.now() < (G.safeUntil || 0);
export const braking = () => performance.now() < (G.brakeUntil || 0);   // Mark VIII's Vector Brake.
export const pop = (x, y, text, size = 32, t = 1.4, rgb = GOLD) => G.popups.push({ x, y, text, t, size, color: `rgb(${rgb})`, glow: `rgb(${AMBER})` });

// ---------------------------------------------------------------------------
// Solid pieces: { key, x, y, k (scale), turn (lying on its side) }
// ---------------------------------------------------------------------------
// Each piece with a dark edge around it (made once per size), so anything solid
// stands out from the painted shipyard behind it.
const framedCache = new Map();
// Structures in the original worlds (levels 8, 13, 18) wear that world's look:
// same shapes, their own pictures. (ChatGPT's art, in
// artwork/pilot/.) Until one has loaded, the piece's usual picture shows.
const SKINS = {
  belt: { girderL: 'belt-girder-l', girderR: 'belt-girder-r', gateL: 'belt-gate-l', gateR: 'belt-gate-r' },
  giant: { bowL: 'giant-bow-l', bowR: 'giant-bow-r', ribL: 'giant-rib-l', ribR: 'giant-rib-r' },
  ice: { plug: 'ice-plug', tunnelL: 'ice-tunnel-l', tunnelR: 'ice-tunnel-r' },
};
let skin = '';
function wearSkin(name) {
  skin = name;
}
for (const [name, set] of Object.entries(SKINS)) set.pics = Object.fromEntries(Object.entries(set).map(([k, file]) => [k, packImage(name, `/space-game/beta/artwork/pilot/${file}.webp?v=3`)]));
function framed(key, k) {
  const worn = SKINS[skin]?.pics?.[key], dressed = worn && worn.complete && worn.naturalWidth;
  const id = (dressed ? skin : '') + key + k; if (framedCache.has(id)) return framedCache.get(id);
  const img = dressed ? worn : pics[key], s = shapes[key]; if (!img.complete || !img.naturalWidth) return null;
  const w = s.w * k * 2, h = s.h * k * 2, pad = 40, cv = document.createElement('canvas'); cv.width = Math.round(w + pad * 2); cv.height = Math.round(h + pad * 2);   // (Twice the size, for sharp screens.)
  const g = cv.getContext('2d'); g.shadowColor = 'rgba(2, 4, 14, 0.95)'; g.shadowBlur = 26;
  for (let i = 0; i < 3; i++) g.drawImage(img, pad, pad, w, h);
  framedCache.set(id, cv); return cv;
}
export function drawPiece(p, alpha = 1) {
  const s = shapes[p.key], img = s && framed(p.key, p.k);
  if (!img) return;
  c.save(); c.globalAlpha = alpha; c.translate(p.x, p.y); if (p.turn) c.rotate(Math.PI / 2); else if (p.rot) c.rotate(p.rot);
  c.drawImage(img, -img.width / 4, -img.height / 4, img.width / 2, img.height / 2); c.restore();
}
export function boxesOf(p) {
  const s = shapes[p.key]; if (!s) return [];
  return s.boxes.map(([a, b, d, e]) => (p.turn ? [p.x - e * p.k, p.y + a * p.k, p.x - b * p.k, p.y + d * p.k] : [p.x + a * p.k, p.y + b * p.k, p.x + d * p.k, p.y + e * p.k]));
}
// A point in a tumbling piece's own pixels.
const local = (x, y, p) => { const a = -p.rot, dx = (x - p.x) / p.k, dy = (y - p.y) / p.k; return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; };
export const inside = (x, y, p) => { const s = shapes[p.key]; if (!s) return false; if (p.whole) { const q = boxesOf(p); return x > Math.min(...q.map((b) => b[0])) && x < Math.max(...q.map((b) => b[2])) && y > Math.min(...q.map((b) => b[1])) && y < Math.max(...q.map((b) => b[3])); } const R = Math.max(s.w, s.h) * p.k / 2; if (Math.abs(x - p.x) > R * 1.3 || Math.abs(y - p.y) > R * 1.3) return false; if (p.rot) { const [lx, ly] = local(x, y, p); return s.boxes.some((b) => lx > b[0] && lx < b[2] && ly > b[1] && ly < b[3]); } return boxesOf(p).some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]); };
// The ship (an oval a little smaller than it looks) against boxes, along its whole move.
export function shipTouches(boxes, dx = 0, dy = 0) {
  const { w, h } = shipSize(), rx = w * 0.27, ry = h * 0.36;
  const px = G.w8ShipX ?? G.targetX, py = G.w8ShipY ?? G.targetY, mx = G.targetX - px - dx, my = G.targetY - py - dy;
  const n = Math.min(12, Math.max(1, Math.ceil(Math.hypot(mx, my) / 14)));
  for (let i = 1; i <= n; i++) {
    const back = 1 - i / n, x = G.targetX - mx * back, y = G.targetY - my * back;
    for (const b of boxes) { const ex = (clamp(x, b[0], b[2]) - x) / rx, ey = (clamp(y, b[1], b[3]) - y) / ry; if (ex * ex + ey * ey < 1) return true; }
  }
  return false;
}
export function solidHit(p) {
  const s = shapes[p.key]; if (!s) return false;
  const R = Math.max(s.w, s.h) * p.k / 2 + 120;
  if (Math.abs(G.targetX - p.x) > R || Math.abs(G.targetY - p.y) > R) return false;
  if (p.rot) {   // Tumbling: the ship as a circle, in the piece's own frame, along the whole move.
    const { w, h } = shipSize(), r = (w * 0.27 + h * 0.36) / 2 / p.k, q = { ...p };
    const px = G.w8ShipX ?? G.targetX, py = G.w8ShipY ?? G.targetY, ox = p.px ?? p.x, oy = p.py ?? p.y, n = Math.min(10, Math.max(1, Math.ceil(Math.hypot(G.targetX - px - p.x + ox, G.targetY - py - p.y + oy) / 14)));
    for (let i = 1; i <= n; i++) {
      const u = i / n; q.x = ox + (p.x - ox) * u; q.y = oy + (p.y - oy) * u;
      const [lx, ly] = local(px + (G.targetX - px) * u, py + (G.targetY - py) * u, q);
      for (const b of s.boxes) { const ex = clamp(lx, b[0], b[2]) - lx, ey = clamp(ly, b[1], b[3]) - ly; if (ex * ex + ey * ey < r * r) return true; }
    }
    return false;
  }
  return shipTouches(boxesOf(p), p.x - (p.px ?? p.x), p.y - (p.py ?? p.y));
}
// Mixed into an original level: falling rocks and enemy fire break against
// anything solid, so a wall is cover as well as an obstacle.
export function crashInto(pieces) {
  if (!pieces.length) return;
  for (const a of G.asteroids) if (!a.isDestroyed && a.y > 0 && pieces.some((p) => inside(a.x, a.y + a.radius * 0.5, p))) { a.isDestroyed = true; createExplosion(a.x, a.y, a.radius, 10, 10); }
  G.enemyShots = G.enemyShots.filter((q) => { if (!pieces.some((p) => inside(q.x, q.y, p))) return true; createExplosion(q.x, q.y, 6, 4, 8); return false; });
}
const keepPrev = (p) => { p.px = p.x; p.py = p.y; };
export function shotsHitPieces(pieces) {
  if (!pieces.length) return;
  G.laserPositions = G.laserPositions.filter((l) => {
    if (l.y < 0 || !pieces.some((p) => inside(l.x, l.y, p))) return true;
    createExplosion(l.x, l.y, 5, 3, 7); return false;
  });
}
// A beam from (x, y) at an angle, stopped by the first solid piece. Returns its end.
export function castBeam(x, y, a, len, pieces) {
  const cx = Math.cos(a), cy = Math.sin(a);
  for (let d = 30; d < len; d += 10) { const px = x + cx * d, py = y + cy * d; if (pieces.some((p) => inside(px, py, p))) return [px, py]; }
  return [x + cx * len, y + cy * len];
}
export function nearBeam(x1, y1, x2, y2) {
  const L = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1, u = clamp(((G.targetX - x1) * (x2 - x1) + (G.targetY - y1) * (y2 - y1)) / L, 0, 1);
  return Math.hypot(G.targetX - x1 - u * (x2 - x1), G.targetY - y1 - u * (y2 - y1)) < hull() * 0.3;
}
export function drawBeam(x1, y1, x2, y2, k = 1) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (const [w, col] of [[40, `rgba(${AMBER}, ${0.18 * k})`], [18, `rgba(255, 130, 60, ${0.5 * k})`], [6, `rgba(255, 255, 235, ${k})`]]) { c.strokeStyle = col; c.lineWidth = w + Math.sin(performance.now() / 22) * 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  const g = c.createRadialGradient(x2, y2, 0, x2, y2, 46); g.addColorStop(0, `rgba(255,255,230,${k})`); g.addColorStop(1, `rgba(${AMBER}, 0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x2, y2, 46, 0, tau); c.fill(); c.restore();
}
export function dotted(x1, y1, x2, y2, rgb, a = 1) {
  c.save(); c.strokeStyle = `rgba(${rgb}, ${a})`; c.lineWidth = 6; c.lineCap = 'round'; c.setLineDash([1, 20]); c.lineDashOffset = -performance.now() / 30;
  c.shadowColor = `rgb(${rgb})`; c.shadowBlur = 10; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
}
export function chevron(x, y, size, turn, a = 1) { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(turn); c.drawImage(W8.chevron, -size / 2, -size / 2, size, size); c.restore(); }

// ---------------------------------------------------------------------------
// Walls with one opening.
// ---------------------------------------------------------------------------
const THICK = 0.21, GATE = 0.185;
function wall(gate) {
  const W = canvas.width, m = G.w8, h = hull(), edge = h * 1.9;
  const cx = clamp((m.lastX ?? W / 2) + rand(-1, 1) * W * 0.34, edge, W - edge);
  m.lastX = cx;
  const room = cfg().mix ? 1.8 : 1.55;   // (Wider in the original worlds, where rocks fall too and a crash costs a ship.)
  return { gate, y: -130, cx, open: [h * room, h * room], clock: rand(0, 1), credit: true, passed: false, pieces: [], held: false };
}
function layWall(w) {
  // From the opening out to each edge: the gate (if any), then girders on their sides.
  const old = w.pieces, out = [], W = canvas.width;
  const add = (key, x, k, turn) => { const p = { key, x, y: w.y, k, turn }, o = old[out.length]; p.px = o ? o.x : x; p.py = o ? o.y : w.y; out.push(p); };
  for (const side of [-1, 1]) {
    let x = w.cx + side * w.open[side < 0 ? 0 : 1];
    if (w.gate) { const s = 830 * GATE; add(side < 0 ? 'gateL' : 'gateR', x + side * s / 2, GATE, false); x += side * (s + 2); }
    const len = 930 * THICK;
    for (let i = 0; i < 6 && x > -20 && x < W + 20; i++) { add(side < 0 ? 'girderL' : 'girderR', x + side * len / 2, THICK, true); x += side * len; }
  }
  w.pieces = out;
}
const CYCLE = 5.2;   // open, warn (1.2 s), close, hold, open
function gateClock(w, s) {
  const mix = cfg().mix, h = hull(), wide = h * (mix ? 1.8 : 1.55), narrow = h * (mix ? 1.35 : 1.08);
  if (w.held) { w.open = w.open.map((v) => Math.min(wide * 1.15, v + 260 * s)); w.warn = 0; return; }
  if (safe()) { w.open = w.open.map((v) => Math.min(wide, v + 160 * s)); w.warn = 0; return; }   // Nothing closes on a fresh ship.
  w.clock += s;
  const at = (off) => { const t = (w.clock - off + CYCLE) % CYCLE; return t < 2.3 ? 0 : t < 3.1 ? ease((t - 2.3) / 0.8) : t < 4.2 ? 1 : 1 - ease((t - 4.2) / 1); };
  w.open = [0, 0.28].map((off) => wide + (narrow - wide) * at(off));   // Each side on its own clock.
  const t = w.clock % CYCLE; w.warn = t > 1.1 && t < 2.3 ? (t - 1.1) / 1.2 : 0;
}

// ---------------------------------------------------------------------------
// Enemies (kept with the rest of the targets, so shots, scores and abilities
// treat them the same).
// ---------------------------------------------------------------------------
const foe = (o) => ({ w8: true, vx: 0, speed: 0, hits: 0, isDestroyed: false, hitFlashTime: 0, rotation: 0, rotationSpeed: 0, width: o.size, height: o.size, t: 0, ...o });
function addClamp(x, y, host) { G.asteroids.push(foe({ kind: 'clamp', x, y, radius: 34, size: 92, maxHits: 4, stage: 'grip', wait: 0.8, host, dx: host ? x - host.cx : 0 })); }
export function updateW8Object(a, dt) {
  const s = dt / 60; a.t += s;
  if (a.kind === 'clamp') {
    if (a.stage === 'grip') {
      if (a.host) a.y = a.host.y + 62;
      if (a.y > 60) a.wait -= s;
      a.rotation = Math.PI / 2;
      if (a.wait <= 0) { a.stage = 'mark'; a.wait = 0.9; a.aim = Math.atan2(G.targetY - a.y, G.targetX - a.x); }
    } else if (a.stage === 'mark') {
      a.wait -= s; if (a.host) a.y = a.host.y + 62;
      a.rotation = a.aim;
      if (a.wait <= 0) { a.stage = 'dash'; a.host = null; a.vx = Math.cos(a.aim) * 10.5; a.speed = Math.sin(a.aim) * 10.5; }
    } else if (a.y < -80) a.isDestroyed = true;
  } else if (a.kind === 'welder') {
    if (a.host) a.y = a.host.y + a.dy;
    if (a.y > canvas.height * 0.86) a.stage = 'idle';
    else if (a.stage === 'idle') { a.wait -= s; if (a.wait <= 0 && a.y > 120) { a.stage = 'trace'; a.wait = 1.4; } }
    else if (a.stage === 'trace') { a.wait -= s; if (a.wait <= 0) { a.stage = 'cut'; a.wait = 1.3; chime('rapid'); } }
    else if (a.stage === 'cut') {
      a.wait -= s; const k = 1 - a.wait / 1.3, ang = welderAngle(a, k), [x, y] = castBeam(a.x, a.y, ang, reach(), G.w8.solid || []);
      a.beam = [x, y];
      if (s > 0 && nearBeam(a.x, a.y, x, y)) hurtRocket(12);
      if (a.wait <= 0) { a.stage = 'idle'; a.wait = 2.3; a.beam = null; a.flip = !a.flip; }
    }
    a.rotation = a.stage === 'idle' ? 0 : welderAngle(a, a.stage === 'cut' ? 1 - a.wait / 1.3 : 0) - Math.PI / 2;
  }
}
const reach = () => Math.min(520, canvas.width * 0.64);   // A short beam: the far side of the lane is always clear.
const welderAngle = (a, k) => { const u = a.flip ? 1 - k : k, deg = 12 + 62 * u; return (a.side < 0 ? deg : 180 - deg) * Math.PI / 180; };
export function drawW8Object(a) {
  const img = W8[a.kind], now = performance.now() / 1000;
  if (a.kind === 'clamp' && a.stage === 'mark') dotted(a.x, a.y, a.x + Math.cos(a.aim) * 1500, a.y + Math.sin(a.aim) * 1500, RED, 0.5 + 0.5 * (1 - a.wait / 0.9));
  if (a.kind === 'welder' && a.stage === 'trace') {
    const k = 1 - a.wait / 1.4;
    for (let i = 0; i <= 4; i++) { if (i / 4 > k * 1.3) break; const [x, y] = castBeam(a.x, a.y, welderAngle(a, i / 4), reach(), G.w8.solid || []); dotted(a.x, a.y, x, y, i ? AMBER : RED, 0.75 - i * 0.12); }
  }
  if (a.beam && a.stage === 'cut') drawBeam(a.x, a.y, a.beam[0], a.beam[1], Math.min(1, a.wait * 5, (1.3 - a.wait) * 8));
  c.save(); c.translate(a.x, a.y);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, a.size * 0.7); g.addColorStop(0, `rgba(${a.stage === 'mark' || a.stage === 'trace' || a.stage === 'cut' ? RED : AMBER}, 0.4)`); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(0, 0, a.size * 0.7, 0, tau); c.fill(); c.globalCompositeOperation = 'source-over';
  c.rotate(a.rotation); const z = a.size * (a.stage === 'mark' ? 1.08 + 0.05 * Math.sin(now * 30) : 1); c.drawImage(img, -z / 2, -z / 2, z, z);
  if (a.hitFlashTime > 0) { a.hitFlashTime--; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.drawImage(img, -z / 2, -z / 2, z, z); }
  c.restore();
}
// A Clamp that reaches you holds on instead of hurting. Returns true if handled.
export function w8Touch(a) {
  if (a.kind !== 'clamp' || !G.w8) return false;
  a.isDestroyed = true;
  if (G.shield || G.w8.cling > 0) { createExplosion(a.x, a.y, 24, 12, 14); return true; }   // (Slowdowns never stack.)
  G.w8.cling = 5; chime('shield'); pop(G.targetX, G.targetY - 110, 'CLAMPED! CROSS A CLEAR SPAN', 24, 1.6);
  return true;
}
export const clinging = () => !!(G.w8 && G.w8.cling > 0);
function drawCling(s) {
  const m = G.w8; if (!(m.cling > 0)) return;
  m.cling -= s;
  c.save(); c.translate(G.targetX, G.targetY - 10); c.rotate(Math.sin(performance.now() / 60) * 0.12 + Math.PI / 2); c.drawImage(W8.clamp, -46, -46, 92, 92); c.restore();
}
export const holdNextGate = () => { if (G.w8) G.w8.keys = 1; };

// ---------------------------------------------------------------------------
// Level rules, every frame (s: seconds, 0 while nothing should move).
// ---------------------------------------------------------------------------
export function beginW8(level) {
  const l = levelConfig(level);
  wearSkin(l.skin || '');
  G.w8 = l.w8 || l.boss === 'dockmaster' ? { kind: l.w8 || 'boss', t: 0, walls: [], made: 0, passed: 0, cling: 0, keys: 0, keyIn: 6, solid: [], clean: true, clampIn: 3, battery: 1, wings: [0, 0, 0], bay: null, bayIn: 0.6, lanes: [], laneIn: 0.5, scraped: 0 } : null;
  G.w8ShipX = G.w8ShipY = undefined; G.brakeUntil = 0;
}
export function runW8(s) {
  const m = G.w8; if (!m) return;
  const l = cfg(), dt = s * 60, scroll = braking() ? 0 : (l.scroll || 2.4) * dt;
  m.t += s;
  if (m.kind !== 'boss' && !l.mix) { c.fillStyle = 'rgba(2, 4, 16, 0.28)'; c.fillRect(0, 0, canvas.width, canvas.height); }   // The painting steps back a little behind the solid pieces.
  if (m.kind === 'spans' || m.kind === 'gates') runWalls(m, l, s, scroll);
  else if (m.kind === 'solar') runSolar(m, s, scroll);
  else if (m.kind === 'rush') runRush(m, s, scroll);
  if (m.kind !== 'boss') {
    shotsHitPieces(m.solid); if (l.mix) crashInto(m.solid);
    scrape(m, s);
  }
  drawCling(s); drawBrake();
  G.w8ShipX = G.targetX; G.w8ShipY = G.targetY;
}
// Flying into something solid.
function scrape(m, s) {
  if (s <= 0) return;
  const hit = m.solid.find(solidHit);
  if (!hit) return;
  if (safe()) { if (G.safeUntil !== Infinity) G.safeUntil = Math.max(G.safeUntil, performance.now() + 350); return; }   // Back from a lost life: safe until clear of it.
  m.clean = false; if (hit.wall) hit.wall.credit = false;
  hurtRocket(15);
}
function credit(m, l, n = 1) {
  m.passed += n; m.cling = 0; chime('rapid'); addScore(150, G.targetX, G.targetY - 90);
  G.charge = Math.min(1, (G.charge || 0) + 0.2);   // Few things to shoot here, so flying well charges the ability.
  if (m.passed >= l.goal.pass) G.levelDone = true;
}
function runWalls(m, l, s, scroll) {
  const H = canvas.height, gates = m.kind === 'gates', last = m.walls[m.walls.length - 1];
  if (s > 0 && (l.mix || m.passed < l.goal.pass) && (!last || last.y > H * (l.mix ? 0.85 : 0.44)) && (!l.mix || m.t > 4)) {
    const w = wall(gates); m.walls.push(w); m.made++;
    // Clamp bots ride in from the third girder pair on (never on closing gates).
    if (!gates && m.made > 2) { const side = w.cx > canvas.width / 2 ? -1 : 1; addClamp(clamp(w.cx + side * hull() * 2.1, 50, canvas.width - 50), w.y, w); if (m.made > 4 && Math.random() < 0.5) addClamp(clamp(w.cx - side * hull() * 2.1, 50, canvas.width - 50), w.y, w); }
  }
  if (l.keyEvery && s > 0) { m.keyIn -= s; if (m.keyIn <= 0 && G.powerups.length < 3) { m.keyIn = l.keyEvery; G.powerups.push({ kind: 'key', x: rand(0.25, 0.75) * canvas.width, y: -40, t: 0 }); } }
  if (m.keys) { const next = m.walls.filter((w) => !w.passed && !w.held && w.y < G.targetY - 40).sort((a, b) => b.y - a.y)[0]; if (next) { next.held = true; m.keys = 0; pop(next.cx, next.y, 'HELD OPEN', 28, 1.6); } }
  m.solid = [];
  m.walls = m.walls.filter((w) => {
    w.y += scroll; if (w.gate && s > 0) gateClock(w, s);
    layWall(w); w.pieces.forEach((p) => { p.wall = w; drawPiece(p); m.solid.push(p); });
    drawOpening(w);
    if (!w.passed && w.y > G.targetY + shipSize().h * 0.45) {
      w.passed = true;
      if (w.credit && !G.wreck) { credit(m, l); if (!l.mix) pop(w.cx, G.targetY - 130, `${m.passed} / ${l.goal.pass}`, 34); } else if (!l.mix) pop(w.cx, G.targetY - 130, 'ONE MORE', 26);
    }
    return w.y < H + 160;
  });
}
// The way through: soft gold light, and chevrons closing in before a gate moves.
function drawOpening(w) {
  const x0 = w.cx - w.open[0], x1 = w.cx + w.open[1];
  c.save(); c.globalCompositeOperation = 'lighter';
  const rgb = w.held ? '120, 255, 150' : GOLD;
  for (const x of [x0, x1]) { const g = c.createRadialGradient(x, w.y, 0, x, w.y, 80); g.addColorStop(0, `rgba(${rgb}, 0.6)`); g.addColorStop(1, `rgba(${rgb}, 0)`); c.fillStyle = g; c.beginPath(); c.arc(x, w.y, 80, 0, tau); c.fill(); }
  c.restore();
  if (w.warn > 0) { const far = hull() * 0.5 * (1 - w.warn); chevron(x0 + 26 + far * 0.3, w.y, 54, Math.PI / 2, 0.5 + 0.5 * Math.sin(w.warn * 25)); chevron(x1 - 26 - far * 0.3, w.y, 54, -Math.PI / 2, 0.5 + 0.5 * Math.sin(w.warn * 25)); }
}

// Level 38: three jammed solar wings in side bays, against the batteries.
const LATCH_HP = 14;
function runSolar(m, s, scroll) {
  const W = canvas.width, H = canvas.height, col = hull() * 2.35;
  districts(m);
  if (s > 0) {
    m.battery -= s / 85;
    if (m.battery <= 0) { m.battery = 0.5; pop(W / 2, H * 0.3, 'BATTERIES FAILED', 36); hurtRocket(15); }
    m.clampIn -= s;
    if (m.clampIn <= 0 && m.bay && m.bay.y < -60) { m.clampIn = 5; addClamp(rand(0.2, 0.8) * W, 40, null); }
  }
  if (!m.bay) {
    m.bayIn -= s;
    if (m.bayIn <= 0 && s > 0) {
      m.turn = ((m.turn ?? -1) + 1) % 3; while (m.wings[m.turn]) m.turn = (m.turn + 1) % 3;   // Restored wings stay restored.
      m.bay = { i: m.turn, side: m.turn % 2 ? 1 : -1, y: -420, hits: 0, flash: 0, done: 0 };
    }
  }
  m.solid = [];
  const b = m.bay; if (!b) return;
  // The scroll eases while a bay is in reach.
  const near = !b.done && b.y > H * 0.2 && b.y < H * 0.46;
  b.y += scroll * (near ? 0.28 : b.done ? 0.4 : 1.15);
  // Restored: it lights up, then swings back out of the way (and can't be hit).
  const away = b.side * ease(clamp((b.done - 1) / 0.9, 0, 1)) * col * 1.9;
  const x = (b.side < 0 ? col / 2 : W - col / 2) + away, inner = (b.side < 0 ? col + 42 : W - col - 42) + away, len = 930 * THICK;
  const old = b.pieces || [], put = (key, px, py, k, turn) => { const o = old[m.solid.length]; m.solid.push({ key, x: px, y: py, k, turn, px: o ? o.x : px, py: o ? o.y : py }); };
  put('stop', x, b.y - 120, col / 900, false);
  put(b.side < 0 ? 'girderL' : 'girderR', inner, b.y - 60, THICK, false);
  put(b.side < 0 ? 'girderL' : 'girderR', inner, b.y - 60 + len, THICK, false);
  b.pieces = m.solid.slice();
  // The wing folds out once its latch is gone.
  const open = b.done ? ease(Math.min(1, b.done / 0.9)) : 0, size = 150 + 210 * open;
  c.save(); c.translate(x, b.y - 8); c.rotate((b.side < 0 ? 1 : -1) * (0.75 - 0.75 * open) + Math.PI / 4); c.globalAlpha = 0.75 + 0.25 * open; c.drawImage(W8.wing, -size / 2, -size / 2, size, size); c.restore();
  m.solid.forEach((p) => drawPiece(p));
  if (b.done) m.solid = [];
  if (!b.done) {
    if (near || b.y > 0) chevron(b.side < 0 ? inner + 70 : inner - 70, b.y + len * 1.55, 60, b.side < 0 ? -Math.PI / 2 : Math.PI / 2, 0.5 + 0.5 * Math.sin(m.t * 8));
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, b.y + 12, 0, x, b.y + 12, 90); g.addColorStop(0, `rgba(${AMBER}, ${0.55 + 0.2 * Math.sin(m.t * 7)})`); g.addColorStop(1, `rgba(${AMBER}, 0)`); c.fillStyle = g; c.beginPath(); c.arc(x, b.y + 12, 90, 0, tau); c.fill(); c.restore();
    c.save(); c.translate(x, b.y + 12); if (b.flash > 0) { b.flash -= s * 8; c.filter = 'none'; c.globalAlpha = 0.7; } c.drawImage(W8.latch, -52, -52, 104, 104); c.restore();
    c.save(); c.strokeStyle = `rgb(${GOLD})`; c.lineWidth = 7; c.beginPath(); c.arc(x, b.y + 12, 62, -Math.PI / 2, -Math.PI / 2 + tau * (b.hits / LATCH_HP)); c.stroke(); c.restore();
    G.laserPositions = G.laserPositions.filter((q) => {
      if (Math.hypot(q.x - x, q.y - b.y - 12) > 52) return true;
      b.hits += q.power || 1; b.flash = 1; createExplosion(q.x, q.y, 10, 5, 10); return false;
    });
    if (b.hits >= LATCH_HP) {
      b.done = 0.01; m.wings[b.i] = 1; chime('surge'); createExplosion(x, b.y, 60, 40, 22); addScore(400, x, b.y);
      G.charge = Math.min(1, (G.charge || 0) + 0.35);
      const n = m.wings.reduce((a, v) => a + v); pop(W / 2, H * 0.34, n < 3 ? `WING ${n} OF 3 RESTORED` : 'THE CITY IS LIT', 36, 2);
      if (n === 3) { if (saveArtifact(8)) pop(W / 2, H * 0.42, 'DAWN CELL FOUND', 34, 2.6); if (m.clean) { saveFeat('onSchedule'); pop(W / 2, H * 0.5, 'ON SCHEDULE: NOT A SCRATCH', 28, 2.6); } G.levelDone = true; }
    }
  } else b.done += s;
  if (b.y > H + 520 || b.done > 2) { m.bay = null; m.bayIn = 0.4; m.solid = []; if (!b.done) pop(W / 2, H * 0.4, 'IT WILL COME AROUND AGAIN', 24); }
}
// Each restored wing lights a part of the skyline.
function districts(m) {
  const W = canvas.width, H = canvas.height;
  m.lit = (m.lit || [0, 0, 0]).map((v, i) => v + (m.wings[i] - v) * 0.02);
  c.save(); c.globalCompositeOperation = 'lighter';
  m.lit.forEach((v, i) => { if (v < 0.01) return; const x = W * (0.2 + 0.3 * i), y = H * 0.3, r = W * 0.34, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${GOLD}, ${0.34 * v * (0.92 + 0.08 * Math.sin(m.t * 3 + i))})`); g.addColorStop(1, `rgba(${GOLD}, 0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); });
  c.restore();
}

// Level 39: cargo lanes, with girders to hide behind and Welders at the sides.
function runRush(m, s, scroll) {
  const W = canvas.width, H = canvas.height, l = cfg(), last = m.lanes[m.lanes.length - 1];
  if (s > 0 && m.passed < l.goal.pass && (!last || last.y > H * 0.5)) {
    const n = m.made++, L = { y: -150, dir: n % 2 ? -1 : 1, next: 0.2, tugs: [], credit: true, passed: false, cover: { key: n % 2 ? 'girderR' : 'girderL', x: W * (n % 2 ? 0.36 : 0.64), dy: -260, k: THICK * 1.15 } };
    m.lanes.push(L);
    const side = n % 2 ? 1 : -1;
    if (n > 0) G.asteroids.push(foe({ kind: 'welder', x: side < 0 ? 62 : W - 62, y: L.y - 330, dy: -330, host: L, side, radius: 40, size: 108, maxHits: 6, stage: 'idle', wait: 1 }));
  }
  m.solid = [];
  m.lanes = m.lanes.filter((L) => {
    L.y += scroll;
    const p = { ...L.cover, y: L.y + L.cover.dy, px: L.cover.x, py: L.y + L.cover.dy - scroll }; m.solid.push(p); drawPiece(p);
    // The lane: a faint amber band, with chevrons pointing the way the tugs go.
    c.save(); const g = c.createLinearGradient(0, L.y - 80, 0, L.y + 80); g.addColorStop(0, `rgba(${AMBER}, 0)`); g.addColorStop(0.5, `rgba(${AMBER}, 0.16)`); g.addColorStop(1, `rgba(${AMBER}, 0)`); c.fillStyle = g; c.fillRect(0, L.y - 80, W, 160); c.restore();
    for (let i = 0; i < 4; i++) { const u = ((i / 4 + m.t * 0.16) % 1), x = L.dir > 0 ? u * W : W - u * W; chevron(x, L.y, 40, L.dir * Math.PI / 2, 0.35 * Math.sin(u * Math.PI)); }
    L.next -= s;
    if (L.next <= 0 && s > 0 && L.y > -120) { L.next = 3.3; L.tugs.push({ x: L.dir > 0 ? -90 : W + 90 }); }
    L.tugs = L.tugs.filter((q) => {
      q.x += L.dir * 4.2 * s * 60;
      c.save(); c.translate(q.x, L.y); c.rotate(L.dir * Math.PI / 2); c.drawImage(W8.tug, -76, -76, 152, 152); c.restore();
      G.laserPositions = G.laserPositions.filter((z) => { if (Math.abs(z.x - q.x) > 66 || Math.abs(z.y - L.y) > 46) return true; createExplosion(z.x, z.y, 5, 3, 7); return false; });   // Solid cargo.
      if (s > 0 && !safe() && shipTouches([[q.x - 62, L.y - 42, q.x + 62, L.y + 42]])) { L.credit = false; m.clean = false; hurtRocket(15); }
      return q.x > -120 && q.x < W + 120;
    });
    if (!L.passed && L.y > G.targetY + 110) { L.passed = true; if (L.credit) { credit(m, l); pop(W / 2, G.targetY - 150, `${m.passed} / ${l.goal.pass}`, 34); } else pop(W / 2, G.targetY - 150, 'ONE MORE', 26); }
    return L.y < H + 420;
  });
  G.asteroids.forEach((a) => { if (a.kind === 'welder' && a.y > H + 60) a.isDestroyed = true; });
}
// Vector Brake: streaks of still air around the ship while the world holds.
function drawBrake() {
  if (!braking()) return;
  const k = (G.brakeUntil - performance.now()) / 2000, { w, h } = shipSize();
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${GOLD}, ${0.35 + 0.4 * k})`; c.lineWidth = 5; c.lineCap = 'round';
  for (const side of [-1, 1]) { c.beginPath(); c.arc(G.targetX, G.targetY, h * 0.62, side < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, side < 0 ? Math.PI * 1.2 : Math.PI * 0.2); c.stroke(); }
  c.beginPath(); c.arc(G.targetX, G.targetY, h * 0.74, -Math.PI / 2, -Math.PI / 2 + tau * k); c.lineWidth = 3; c.stroke(); c.restore();
}
// The top-right counter: [main, small line] or null.
export function w8Counter() {
  const m = G.w8, l = cfg(); if (!m || m.kind === 'boss' || l.mix) return null;
  if (m.kind === 'solar') return [`Wings: ${m.wings.reduce((a, v) => a + v)}/3`, `BATTERY ${Math.max(0, Math.ceil(m.battery * 100))}%`, m.battery < 0.25];
  return [`${l.goalLabel}: ${m.passed}/${l.goal.pass}`, '', false];
}
