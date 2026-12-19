// World 10, Mining Frontier: its tunnel, rock faces, machines and level rules.
//   Rock faces: three plugs across the tunnel, one with a bright seam in a
//     chalk ring. Cut the seam and it falls away with its neighbor, leaving
//     room for two ships or more. The conveyor slows near an uncut face, and
//     stops before it can reach you.
//   Drill mites: crawl to a plug and bolt one armor collar over its seam.
//     Shoot the mite first, or cut through both. One collar at most.
//   Carbide Tip: the next three volleys go through armor and rock together.
//   Crushers: two heads, each on its own clock, with 1.3 s of warning. Never
//     less than two ship widths.
//   Blast carts: roll in, stop, show their blast at full size, then blow.
//     Hitting one starts the same countdown early. They never set each other off.
// Rivet (Mark X): a charge on the next solid hit. One second later the armor
// there is gone for four seconds (or, on bare targets, hits land harder).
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
import { addPieces, chevron, crashInto, drawPiece, shipTouches, shotsHitPieces, solidHit } from './w8.js?v=202612200800';
import { covered, glow9 as glow, picture } from './w9.js?v=202612200800';

const dir = '/space-game/beta/artwork/w10/', tau = Math.PI * 2;
export const COPPER = '255, 148, 87', HOT = '255, 190, 90', RED = '255, 70, 50';
const load = (name) => packImage(10, `${dir}${name}.webp`);
export const W10 = Object.fromEntries(Object.entries({ tunnelL: 'w10-tunnel-l', tunnelR: 'w10-tunnel-r', plug: 'w10-plug', brace: 'w10-brace', crushL: 'w10-crusher-l', crushR: 'w10-crusher-r', mite: 'w10-drill-mite', cart: 'w10-blast-cart', ring: 'w10-blast-radius',
  rod: 'w10-piston-rod', core: 'w10-survey-core', lump: 'w10-slag-lump', tip: 'w10-carbide-tip', sample: 'w10-mantle-sample', collar: 'w10-collar', drill: 'w10-drill', ram: 'w10-ram', seam: 'w10-fault-line', flow: 'w10-slag-flow', boss: 'boss-10' }).map(([k, f]) => [k, load(f)]));
powerupImages.tip = W10.tip;
addPieces(dir, { tunnelL: 'w10-tunnel-l.png', tunnelR: 'w10-tunnel-r.png', plug: 'w10-plug.png', brace: 'w10-brace.png', crushL: 'w10-crusher-l.png', crushR: 'w10-crusher-r.png' }, W10);
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const cfg = () => levelConfig(G.currentLevel), hull = () => shipSize().w;
const safe = () => performance.now() < (G.safeUntil || 0);
export const pop10 = (x, y, text, size = 28, t = 1.5, rgb = COPPER) => G.popups.push({ x, y, text, t, size, color: `rgb(${rgb})`, glow: 'rgb(200, 70, 20)' });

// ---------------------------------------------------------------------------
// The tunnel: tiled walls down both sides, rock beyond them.
// ---------------------------------------------------------------------------
const WALL = 0.2, TILE = 992 * WALL;
function tunnel(m, l, scroll) {
  const W = canvas.width, H = canvas.height, cx = W / 2, half = Math.min(W / 2 - 66, l.wide || 270);
  m.cx = cx; m.half = half; m.roll = ((m.roll || 0) + scroll) % TILE;
  c.save();
  for (const s of [-1, 1]) {
    const x = s < 0 ? 0 : cx + half + 60, w = cx - half - 60; if (w <= 0) continue;
    const g = c.createLinearGradient(s < 0 ? w : x, 0, s < 0 ? 0 : x + w, 0); const ice = l.skin === 'ice'; g.addColorStop(0, ice ? '#0a1a2c' : '#15100f'); g.addColorStop(1, ice ? '#040a14' : '#070506'); c.fillStyle = g; c.fillRect(x, 0, w, H);
  }
  c.restore();
  for (let y = m.roll - TILE / 2; y < H + TILE; y += TILE) for (const [key, x] of [['tunnelL', cx - half - 383 * WALL], ['tunnelR', cx + half + 441 * WALL]]) {
    const p = { key, x, y, k: WALL, px: x, py: y - scroll }; drawPiece(p);
  }
  // The walls themselves are tested as two long sides: simple, and no seams to catch on.
  const sides = [[-400, -50, cx - half - 4, H + 50], [cx + half + 4, -50, W + 400, H + 50]];
  if (!safe() && m.moving && shipTouches(sides)) { hurtRocket(12); G.targetX = clamp(G.targetX, cx - half + hull() * 0.4, cx + half - hull() * 0.4); }
  G.laserPositions = G.laserPositions.filter((q) => q.x > cx - half - 6 && q.x < cx + half + 6);
}
const dust = (x, y, n = 3) => { for (let i = 0; i < n; i++) createExplosion(x + rand(-50, 50), y + rand(-40, 40), rand(20, 50), 14, 14); };

// ---------------------------------------------------------------------------
// Seams
// ---------------------------------------------------------------------------
const CUT = 9, ARMOR = 8;
const seam = (x, y) => ({ x, y, hits: 0, armor: 0, flash: 0, rivet: 0 });
// Shots on a seam. Carbide volleys count once each, and go through everything.
function cutSeam(m, q, r = 62) {
  let done = false;
  G.laserPositions = G.laserPositions.filter((l) => {
    if (done || l.y < 0 || Math.abs(l.x - q.x) > r || Math.abs(l.y - q.y) > r) return true;
    let n = l.power || 1; createExplosion(l.x, l.y, 10, 5, 10); q.flash = 1;
    if (G.rivet === 'ready') plant(q);
    if (m.tips > 0) { n *= 4; if (G.lastShotAt !== m.tipShot) { m.tipShot = G.lastShotAt; m.tips--; } q.armor = 0; }
    if (q.armor > 0 && !stripped(q)) { q.armor -= n; if (q.armor <= 0) { chime('rapid'); createExplosion(q.x, q.y, 40, 24, 16); } } else { q.armor = 0; q.hits += n; }
    if (q.hits >= CUT) done = true;
    return false;
  });
  return done;
}
function drawSeam(m, q, size = 120) {
  const t = m.t, beat = 0.6 + 0.4 * Math.sin(t * 6);
  glow(q.x, q.y, size * 0.75, HOT, 0.35 + 0.3 * beat);
  picture(W10.seam, q.x, q.y, size, 0.3, 1);
  if (q.flash > 0) { q.flash -= 0.12; c.save(); c.globalCompositeOperation = 'lighter'; picture(W10.seam, q.x, q.y, size * 1.06, 0.3, q.flash); c.restore(); }
  // The chalk ring, filling as it's cut.
  c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(245, 240, 230, 0.75)'; c.lineWidth = 4; c.setLineDash([13, 11]); c.beginPath(); c.arc(q.x, q.y, size * 0.6, 0, tau); c.stroke(); c.setLineDash([]);
  c.strokeStyle = `rgb(${HOT})`; c.lineWidth = 8; c.beginPath(); c.arc(q.x, q.y, size * 0.6, -Math.PI / 2, -Math.PI / 2 + tau * Math.min(1, q.hits / CUT)); c.stroke(); c.restore();
  if (q.armor > 0) { picture(W10.collar, q.x, q.y, size * 2.1, 0, stripped(q) ? 0.3 : 1); }
  if (q.rivet) drawRivet(q);
}
// Rivet: planted on a seam, an enemy or a boss.
const plant = (q) => { G.rivet = null; q.rivet = performance.now() + 1000; chime('shield'); };
const stripped = (q) => q.rivet && performance.now() > q.rivet && performance.now() < q.rivet + 4000;
export function drawRivet(q) {
  const left = q.rivet - performance.now(); if (left < -4000) { q.rivet = 0; return; }
  const a = left > 0 ? 0.6 + 0.4 * Math.sin(left / 30) : 0.5;
  glow(q.x, q.y, left > 0 ? 34 : 80, left > 0 ? RED : HOT, a);
  c.save(); c.strokeStyle = `rgba(255, 230, 180, ${a})`; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y, left > 0 ? 10 + left / 25 : 44, 0, tau); c.stroke(); c.restore();
}
// A shot with Rivet ready hits an ordinary enemy: a second later it's half as tough.
export function rivetHit(a) {
  if (G.rivet !== 'ready' || a.rivet) return;
  plant(a); const ship = a; setTimeout(() => { if (!ship.isDestroyed && ship.maxHits) ship.maxHits = Math.max(ship.hits + 1, Math.ceil(ship.maxHits / 2)); }, 1000);
}

// ---------------------------------------------------------------------------
// Rock faces: three plugs across the tunnel.
// ---------------------------------------------------------------------------
function face(m, kind = 'plain') {
  const slot = m.half * 2 / 3, at = [0, 2, 1, 2, 0, 1][m.made++ % 6], f = { y: -170, kind, slot, k: slot / 912 * 1.02, mark: at, open: [], cut: false, seam: null, passed: false, credit: true };
  f.x = (i) => m.cx - m.half + slot * (i + 0.5);
  f.gone = at === 1 ? [1, Math.random() < 0.5 ? 0 : 2] : [at, 1];
  f.seam = seam(f.x(at), f.y);
  return f;
}
function runFace(m, f, s, scroll) {
  f.y += scroll; f.seam.y = f.y; f.seam.x = f.x(f.mark);
  for (let i = 0; i < 3; i++) {
    if (f.cut && f.gone.includes(i)) continue;       // Cut rock stops being solid on the same frame.
    if (f.brace && f.brace.i === i) continue;
    const p = { key: 'plug', x: f.x(i), y: f.y, k: f.k, px: f.x(i), py: f.y - scroll, host: f }; drawPiece(p); m.solid.push(p);
  }
  if (!f.cut) {
    if (s > 0 && f.y > -30 && cutSeam(m, f.seam, f.slot * 0.52)) { openFace(m, f); return; }
    drawSeam(m, f.seam);
  }
}
function openFace(m, f) {
  f.cut = true; m.seams++; for (const i of f.gone) dust(f.x(i), f.y); G.shake = Math.max(G.shake || 0, 10); chime('surge');
  addScore(200, f.seam.x, f.seam.y); G.charge = Math.min(1, (G.charge || 0) + 0.2);
}
// The conveyor eases near a face that's still shut, and stops short of the ship.
function belt(m, scroll) {
  let k = 1;
  if (cfg().mix) {   // In an original level the wall slows but never stops: it has to be cut.
    for (const f of m.faces) if (!f.cut && f.y < G.targetY + 60) k = G.targetY - f.y < 560 ? 0.42 : 1;
    m.belt = (m.belt ?? 1) + (k - (m.belt ?? 1)) * 0.12;
    return scroll * m.belt;
  }
  for (const f of m.faces) if (!f.cut && f.y < G.targetY + 60) { const room = G.targetY - f.y; k = Math.min(k, room < 330 ? 0 : room < 560 ? 0.3 : 1); if (m.kind === 'cut' && m.seams === 0 && f.y > canvas.height * 0.36) k = 0; }
  m.belt = (m.belt ?? 1) + (k - (m.belt ?? 1)) * 0.12; if (k === 0 && m.belt < 0.05) m.belt = 0;
  return scroll * m.belt;
}

// ---------------------------------------------------------------------------
// Drill mites (kept with the rest of the targets) and blast carts
// ---------------------------------------------------------------------------
function addMite(m, f) {
  const side = f.mark === 2 ? 1 : -1;
  G.asteroids.push({ w10: true, kind: 'mite', host: f, side, x: m.cx + side * (m.half - 20), y: -60, vx: 0, speed: 0, radius: 38, size: 104, width: 104, height: 104, hits: 0, maxHits: 4, isDestroyed: false, hitFlashTime: 0, rotation: 0, rotationSpeed: 0, stage: 'crawl', wait: 1.7, t: 0 });
}
export function updateW10Object(a, dt) {
  const s = dt / 60, f = a.host, m = G.w10; a.t += s; if (!m) { a.isDestroyed = true; return; }
  if (a.stage === 'leave' || f.cut || f.seam.armor > 0 || f.y > canvas.height * 0.42) { a.stage = 'leave'; a.x += a.side * 3 * dt; a.y -= 1.5 * dt; a.rotation = a.side * 0.5; if (a.y < -90 || a.x < -80 || a.x > canvas.width + 80) a.isDestroyed = true; return; }
  const tx = f.seam.x + a.side * 24, ty = f.y + 92;
  if (a.stage === 'crawl') {
    a.x += clamp(tx - a.x, -2.6, 2.6) * dt; a.y += clamp(ty - a.y, -3.4, 3.4) * dt; a.rotation = Math.sin(a.t * 14) * 0.08 + Math.PI;
    if (f.y > 70 && Math.abs(tx - a.x) < 8 && Math.abs(ty - a.y) < 14) a.stage = 'drill';
  } else if (a.stage === 'drill') {
    a.x = tx + Math.sin(a.t * 60) * 2; a.y = ty - 10; a.rotation = Math.PI; a.wait -= s;
    if (a.wait <= 0) { f.seam.armor = ARMOR; chime('shield'); pop10(f.seam.x, f.y - 80, 'REINFORCED', 24); a.stage = 'leave'; }
  }
}
export function drawW10Object(a) {
  const hot = a.stage === 'drill';
  glow(a.x, a.y, 70, hot ? RED : COPPER, hot ? 0.6 : 0.3);
  if (hot) { c.save(); c.strokeStyle = `rgb(${RED})`; c.lineWidth = 6; c.beginPath(); c.arc(a.x, a.y, 58, -Math.PI / 2, -Math.PI / 2 + tau * (1 - a.wait / 1.7)); c.stroke(); c.restore(); if (Math.random() < 0.4) createExplosion(a.x, a.y - 50, 8, 3, 8); }
  picture(W10.mite, a.x, a.y, a.size, a.rotation);
  if (a.hitFlashTime > 0) { a.hitFlashTime--; c.save(); c.globalCompositeOperation = 'lighter'; picture(W10.mite, a.x, a.y, a.size, a.rotation, 0.6); c.restore(); }
  if (a.rivet) drawRivet(a);
}
const BLAST = 205, FUSE = 1.8;
function runCarts(m, s, scroll) {
  m.carts = m.carts.filter((q) => {
    if (!q.fuse) { q.y += (scroll || 0) + (q.stopAt > q.y ? 2.6 * s * 60 : 0); if (q.y >= q.stopAt) light(q); } else q.y += scroll;
    G.laserPositions = G.laserPositions.filter((l) => { if (q.y < canvas.height * 0.16 || Math.abs(l.x - q.x) > 50 || Math.abs(l.y - q.y) > 44) return true; createExplosion(l.x, l.y, 6, 4, 8); light(q); return false; });
    // Its blast, at full size from the moment it rolls in.
    const k = q.fuse ? 1 - q.fuse / FUSE : 0;
    c.save(); c.globalAlpha = q.fuse ? 0.75 + 0.25 * Math.sin(m.t * (14 + 20 * k)) : 0.4; c.drawImage(W10.ring, q.x - BLAST * 1.2, q.y - BLAST * 1.2, BLAST * 2.4, BLAST * 2.4); c.restore();
    if (q.fuse) { c.save(); c.fillStyle = `rgba(${RED}, ${0.1 + 0.2 * k})`; c.beginPath(); c.arc(q.x, q.y, BLAST * k, 0, tau); c.fill(); c.restore(); }
    picture(W10.cart, q.x + (q.fuse ? Math.sin(m.t * 80) * 3 * k : 0), q.y, 124);
    if (s > 0 && !safe() && Math.hypot(G.targetX - q.x, G.targetY - q.y) < 70) { hurtRocket(15); dust(q.x, q.y, 2); return false; }
    if (q.fuse) {
      q.fuse -= s;
      if (q.fuse <= 0) {
        createExplosion(q.x, q.y, 120, 70, 26); dust(q.x, q.y, 4); G.shake = Math.max(G.shake || 0, 14); m.flash = { x: q.x, y: q.y, t: 0 };
        if (Math.hypot(G.targetX - q.x, G.targetY - q.y) < BLAST - 8 && !covered(q.x, q.y, m.solid)) hurtRocket(18);
        return false;
      }
    }
    return q.y < canvas.height + 160;
  });
  if (m.flash) { const f = m.flash; f.t += s; const k = f.t / 0.45; if (k > 1) m.flash = null; else { glow(f.x, f.y, BLAST * (0.6 + k * 0.6), '255, 220, 160', (1 - k) * 0.9); } }
}
const light = (q) => { if (!q.fuse) { q.fuse = FUSE; chime('rapid'); } };

// ---------------------------------------------------------------------------
// Level rules, every frame
// ---------------------------------------------------------------------------
export function beginW10(level) {
  const l = levelConfig(level);
  G.w10 = l.w10 || l.boss === 'borer' ? { kind: l.w10 || 'boss', t: 0, solid: [], faces: [], crushers: [], carts: [], rubble: [], cores: [], made: 0, seams: 0, passed: 0, got: 0, tips: 0, tipIn: 7, braceBroken: false, gap: 0, next: 'crush', forks: [], cx: canvas.width / 2, half: 270 } : null;
  G.rivet = null;
}
export const addTips = () => { if (G.w10) G.w10.tips = 3; };
export function runW10(s) {
  const m = G.w10; if (!m) return;
  const l = cfg(); m.t += s; m.solid = []; m.moving = s > 0;
  if (m.kind === 'boss') return;
  if (!l.mix) { c.fillStyle = 'rgba(6, 3, 4, 0.25)'; c.fillRect(0, 0, canvas.width, canvas.height); }
  const base = (l.scroll || 2.3) * s * 60, scroll = belt(m, base * (m.fast || 1));
  m.gap -= scroll;
  ({ cut: runCut, run: runConveyor, cores: runCores, forks: runForks })[m.kind](m, l, s, scroll);
  m.faces = m.faces.filter((f) => { runFace(m, f, s, scroll); return f.y < canvas.height + 220; });
  runCarts(m, s, scroll);
  tunnel(m, l, scroll);
  if (l.tipEvery && s > 0) { m.tipIn -= s; if (m.tipIn <= 0 && G.powerups.length < 3) { m.tipIn = l.tipEvery; G.powerups.push({ kind: 'tip', x: m.cx + rand(-0.5, 0.5) * m.half, y: -40, t: 0 }); } }
  shotsHitPieces(m.solid);
  if (l.mix) {
    crashInto(m.solid);
    // Everything that falls comes down inside the tunnel.
    const into = (q, r) => { if (q.y < 60 && Math.abs(q.x - m.cx) > m.half - r) q.x = m.cx + rand(-1, 1) * (m.half - r); };
    G.asteroids.forEach((a) => into(a, a.radius + 6)); G.powerups.forEach((p) => into(p, 50));
  }
  const hit = s > 0 && m.solid.find(solidHit);
  if (hit) { if (safe()) { if (G.safeUntil !== Infinity) G.safeUntil = Math.max(G.safeUntil, performance.now() + 350); } else { if (hit.host) hit.host.credit = false; hurtRocket(15); } }
  if (m.tips > 0) for (let i = 0; i < m.tips; i++) glow(G.targetX - 24 + i * 24, G.targetY + shipSize().h * 0.66, 15, HOT, 0.9);
  if (G.rivet === 'ready') { glow(G.targetX, G.targetY - shipSize().h * 0.5, 34, RED, 0.6 + 0.3 * Math.sin(m.t * 9)); }
  G.w8ShipX = G.targetX; G.w8ShipY = G.targetY;
}
const win = (m) => { if (!m.won) { m.won = true; G.levelDone = true; } };
// 46: five faces, one after another.
function runCut(m, l, s) {
  if (l.mix && m.t < 4) return;
  if (s > 0 && m.gap <= 0 && m.faces.filter((f) => !f.cut).length === 0 && (l.mix || m.seams < l.goal.seams)) { m.gap = canvas.height * (l.mix ? 0.8 : 0.42); m.faces.push(face(m)); }
  if (m.seams >= l.goal.seams) win(m);
}
// 47: crushers and reinforced faces take turns.
const CYCLE = 5.6;
function runConveyor(m, l, s, scroll) {
  const H = canvas.height, h = hull();
  if (s > 0 && m.gap <= 0 && m.passed < l.goal.pass) {
    if (m.next === 'crush') { m.crushers.push({ y: -150, x: m.cx + rand(-1, 1) * m.half * 0.3, clock: rand(0, 1), open: [h * 1.5, h * 1.5], credit: true, passed: false }); m.next = 'face'; m.gap = H * 0.4; }
    else { const f = face(m); m.faces.push(f); addMite(m, f); m.next = 'crush'; m.gap = H * 0.4; }
  }
  m.crushers = m.crushers.filter((q) => {
    q.y += scroll;
    // Two heads, each on its own clock. They wait for a ship that just came back, and hold open if a shut face blocks the way ahead.
    const jam = m.faces.some((f) => !f.cut && f.y < q.y && q.y - f.y < 520), wide = h * 1.5, tight = h * 1.06;
    if (safe() || jam) { q.open = q.open.map((v) => Math.min(wide, v + 170 * s)); q.warn = [0, 0]; q.clock = 0; }
    else if (s > 0) {
      q.clock += s; const at = (off) => (q.clock + CYCLE - off) % CYCLE;
      q.open = [0, 0.7].map((off) => { const t = at(off), k = t < 2.4 ? 0 : t < 3 ? ease((t - 2.4) / 0.6) : t < 4 ? 1 : 1 - ease(Math.min(1, (t - 4) / 1.2)); return wide + (tight - wide) * k; });
      q.warn = [0, 0.7].map((off) => { const t = at(off); return t > 1.1 && t < 2.4 ? (t - 1.1) / 1.3 : 0; });
    }
    const k = 0.24;
    for (const i of [0, 1]) {
      const side = i ? 1 : -1, x = q.x + side * (q.open[i] + (i ? 416 : 448) * k), p = { key: i ? 'crushR' : 'crushL', x, y: q.y, k, px: q.last ? q.last[i] : x, py: q.y - scroll, host: q };
      // The ram behind each head, back to the wall.
      const wx = m.cx + side * (m.half + 10); c.save(); c.strokeStyle = '#2b2422'; c.lineWidth = 46; c.beginPath(); c.moveTo(x, q.y); c.lineTo(wx, q.y); c.stroke(); c.strokeStyle = `rgba(${COPPER}, 0.8)`; c.lineWidth = 8; c.stroke(); c.restore();
      drawPiece(p); m.solid.push(p); (q.now = q.now || [])[i] = x;
      if (q.warn && q.warn[i] > 0) { const e = q.x + side * q.open[i], a = 0.5 + 0.5 * Math.sin(q.warn[i] * 28); glow(e, q.y, 90, RED, 0.3 + 0.4 * a); for (const dy of [-58, 0, 58]) chevron(e - side * (24 + 16 * q.warn[i]), q.y + dy, 42, -side * Math.PI / 2, a); }
    }
    q.last = [...q.now];
    if (!q.passed && q.y > G.targetY + 140) { q.passed = true; if (q.credit && !G.wreck) { m.passed++; chime('rapid'); addScore(200, G.targetX, G.targetY - 90); G.charge = Math.min(1, (G.charge || 0) + 0.2); pop10(m.cx, G.targetY - 150, `${m.passed} / ${l.goal.pass}`, 32); } else pop10(m.cx, G.targetY - 150, 'ONE MORE', 26); }
    return q.y < H + 180;
  });
  if (m.passed >= l.goal.pass) win(m);
}
// 48: a core behind each seam, with a brace holding the roof beside it.
const BRACE = 11;
function runCores(m, l, s, scroll) {
  const H = canvas.height;
  if (s > 0 && m.gap <= 0 && m.got < l.goal.cores && !m.faces.some((f) => !f.core?.done && f.y < H)) {
    const f = face(m, 'core'); f.mark = m.made % 2 ? 0 : 2; f.gone = [f.mark, 1]; f.brace = { i: 2 - f.mark, hits: 0, broken: false, flash: 0 }; f.core = { done: false }; m.faces.push(f); m.gap = H * 0.5;
  }
  for (const f of m.faces) {
    const b = f.brace, bx = f.x(b.i), q = f.core, qx = (f.x(f.mark) + f.x(1)) / 2, qy = f.y - 170;
    if (!b.broken) {
      const p = { key: 'brace', x: bx, y: f.y + 10, k: f.slot / 928, px: bx, py: f.y + 10 - scroll, host: f };
      picture(W10.plug, bx, f.y - 78, f.slot * 0.9, 0, 1); drawPiece(p); m.solid.push(p);
      if (b.hits > 0) { c.save(); c.strokeStyle = `rgb(${RED})`; c.lineWidth = 7; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(bx - 60, f.y + 62); c.lineTo(bx - 60 + 120 * (1 - b.hits / BRACE), f.y + 62); c.stroke(); c.restore(); }
      G.laserPositions = G.laserPositions.filter((z) => { if (z.y < 0 || Math.abs(z.x - bx) > f.slot * 0.46 || Math.abs(z.y - f.y - 10) > 36) return true; b.hits += z.power || 1; createExplosion(z.x, z.y, 8, 4, 9); return false; });
      if (b.hits >= BRACE && s > 0) {
        b.broken = true; m.braceBroken = true; G.shake = Math.max(G.shake || 0, 18); chime('surge'); dust(bx, f.y, 5); f.cut = true; f.gone = [0, 1, 2];
        if (!q.done) { q.done = true; q.lost = true; pop10(m.cx, H * 0.4, 'ROOF DOWN  ·  ANOTHER CORE IS COMING', 24, 2); }
        for (let i = 0; i < 5; i++) m.rubble.push({ x: m.cx + rand(-0.85, 0.85) * m.half, y: f.y - 60 - i * 95, v: rand(3, 4.2), r: rand(34, 48), a: rand(0, 6) });
      }
    }
    if (!q.done) {
      const beat = 0.6 + 0.4 * Math.sin(m.t * 5); glow(qx, qy, 110, HOT, 0.35 + 0.3 * beat); picture(W10.core, qx, qy + Math.sin(m.t * 3) * 5, 124);
      if (s > 0 && f.cut && !G.wreck && Math.hypot(G.targetX - qx, G.targetY - qy) < 105) {
        q.done = true; m.got++; chime('life'); createExplosion(qx, qy, 40, 24, 16); addScore(400, qx, qy); pop10(m.cx, H * 0.4, `CORE ${m.got} / ${l.goal.cores}`, 32);
        if (m.got >= l.goal.cores) { if (saveArtifact(10)) pop10(m.cx, H * 0.47, 'MANTLE SAMPLE FOUND', 30, 2.6); if (!m.braceBroken) { saveFeat('cleanCut'); pop10(m.cx, H * 0.54, 'CLEAN CUT: EVERY BRACE STANDING', 24, 2.6); } win(m); }
      } else if (qy > H + 60) { q.done = true; pop10(m.cx, H * 0.4, 'MISSED IT  ·  ANOTHER IS COMING', 24, 1.8); }
    }
  }
  m.rubble = m.rubble.filter((r) => {
    r.y += r.v * s * 60; r.a += 0.02; picture(W10.lump, r.x, r.y, r.r * 2.5, r.a);
    G.laserPositions = G.laserPositions.filter((z) => { if (Math.hypot(z.x - r.x, z.y - r.y) > r.r || z.y < 0) return true; r.hits = (r.hits || 0) + (z.power || 1); createExplosion(z.x, z.y, 7, 4, 9); return false; });
    if (r.hits >= 4) { dust(r.x, r.y, 1); addScore(30, r.x, r.y); return false; }
    if (s > 0 && !safe() && shipTouches([[r.x - r.r * 0.75, r.y - r.r * 0.75, r.x + r.r * 0.75, r.y + r.r * 0.75]])) { hurtRocket(15); dust(r.x, r.y, 1); return false; }
    return r.y < H + 80;
  });
}
// 49: forks. One side is shut but quick; the other is open, with carts.
function runForks(m, l, s, scroll) {
  const H = canvas.height, last = m.forks[m.forks.length - 1];
  if (s > 0 && m.passed < l.goal.pass && (!last || last.y - last.len > H * 0.55)) {
    const n = m.made++, side = n % 2 ? 1 : -1, len = 860, f = { y: -60, len, side, passed: false, credit: true, said: false, cartIn: [0.9, 3.4] };
    m.forks.push(f); const x = m.cx + side * m.half / 2; f.seam = seam(x, f.y - 150); f.seam.armor = ARMOR; f.k = (m.half - 24) / 912;
  }
  m.fast = 1;
  m.forks = m.forks.filter((f) => {
    f.y += scroll; const x = m.cx + f.side * (m.half + 12) / 2, ox = m.cx - f.side * (m.half + 12) / 2, sy = f.y - 170;
    // The rib between the two routes: braces on end.
    for (let i = 0; i < 4; i++) { const p = { key: 'brace', x: m.cx, y: f.y - 60 - i * 215, k: 0.232, turn: true, px: m.cx, py: f.y - 60 - i * 215 - scroll, host: f }; if (p.y > -160 && p.y < H + 160) { drawPiece(p); m.solid.push(p); } }
    f.seam.x = x; f.seam.y = sy;
    if (!f.cut) {
      const p = { key: 'plug', x, y: sy, k: f.k, px: x, py: sy - scroll, host: f }; drawPiece(p); m.solid.push(p);
      if (s > 0 && sy > -30 && cutSeam(m, f.seam, f.k * 480)) { f.cut = true; dust(x, sy, 4); chime('surge'); G.shake = Math.max(G.shake || 0, 10); addScore(300, x, sy); pop10(x, sy, 'SHORTCUT OPEN', 24); } else drawSeam(m, f.seam);
    }
    // In the shortcut the conveyor runs nearly twice as fast.
    const inIt = G.targetY < f.y && G.targetY > f.y - f.len;
    if (inIt && f.cut && (G.targetX - m.cx) * f.side > 0) { m.fast = 1.8; for (let i = 0; i < 3; i++) chevron(x, ((m.t * 420 + i * 190) % 570) + f.y - 650, 46, Math.PI, 0.35); }
    if (!inIt && f.y > 0 && f.y < G.targetY) { label(x, f.y + 34, 'SHORTCUT', HOT); label(ox, f.y + 34, 'OPEN  ·  CARTS', RED); }
    if (s > 0 && f.y > 100) f.cartIn = f.cartIn.filter((t, i) => { if ((f.age || 0) < t) return true; if (f.y - f.len < -40 || i === 0) m.carts.push({ x: ox, y: -110, stopAt: clamp(G.targetY - 300, H * 0.22, H * 0.6), fuse: 0 }); return false; });
    if (f.y > 100) f.age = (f.age || 0) + s;
    if (!f.passed && f.y - f.len > G.targetY) { f.passed = true; if (f.credit && !G.wreck) { m.passed++; chime('rapid'); G.charge = Math.min(1, (G.charge || 0) + 0.25); pop10(m.cx, G.targetY - 150, `${m.passed} / ${l.goal.pass}`, 32); } else pop10(m.cx, G.targetY - 150, 'ONE MORE', 26); }
    return f.y - f.len < H + 200;
  });
  // A shut shortcut holds the belt too, but only if you're lined up under it.
  for (const f of m.forks) if (!f.cut && (G.targetX - m.cx) * f.side > 20 && G.targetY - f.seam.y < 330 && G.targetY > f.seam.y) m.hold = true;
  m.belt = m.hold ? 0 : m.belt; m.hold = false;
  if (m.passed >= l.goal.pass) win(m);
}
function label(x, y, text, rgb) { c.save(); c.font = '20px "Starhalt Bold", sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(4, 3, 8, 0.85)'; c.strokeText(text, x, y); c.fillStyle = `rgb(${rgb})`; c.fillText(text, x, y); c.restore(); }
export function w10Counter() {
  const m = G.w10, l = cfg(); if (!m || m.kind === 'boss' || l.mix) return null;
  const tips = m.tips ? `CARBIDE ×${m.tips}` : '';
  if (m.kind === 'cut') return [`Seams: ${Math.min(m.seams, l.goal.seams)}/${l.goal.seams}`, tips, false];
  if (m.kind === 'cores') return [`Cores: ${m.got}/${l.goal.cores}`, tips, false];
  return [`${m.kind === 'run' ? 'Crushers' : 'Forks'}: ${Math.min(m.passed, l.goal.pass)}/${l.goal.pass}`, tips, false];
}
