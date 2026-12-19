// World 9's boss, The Undertaker: a salvage tug built out of other ships.
//   Phase 1, Towline: a hook draws a line at your height, then a solid plate
//     is dragged along it. Two cable knots hang in view: cut one and the
//     winch opens.
//   Phase 2, Backblast: a tank flashes in three growing bands, then shrapnel
//     fans out below. Hide behind a floating hull plate; right after, the
//     winch is open.
//   Phase 3, Reassembly: two hull halves are reeled in. Cut either line before
//     they lock. Do it twice and the winch stays open for good.
// Cut lines stay cut, and each phase has its own share of the health bar.
import { G } from './state.js?v=202612200600';
import { canvas, ctx as c } from './canvas.js?v=202612200600';
import { hurtRocket, fireEnemyShot } from './asteroids.js?v=202612200600';
import { createExplosion } from './effects.js?v=202612200600';
import { chime } from './sfx.js?v=202612200600';
import { castBeam, dotted, drawPiece, shotsHitPieces, solidHit } from './w8.js?v=202612200600';
import { W9, aimX, aimY, cable, covered, glow9, picture, pop9, runPlates } from './w9.js?v=202612200600';

const LILAC = '206, 172, 239', ORANGE = '255, 140, 50', RED = '255, 80, 80', tau = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const PART = [0.3, 0.62], KNOT = 9;
const size = () => Math.min(620, canvas.width * 0.86);
const fresh = () => performance.now() < (G.safeUntil || 0);

export function startUndertaker(boss) {
  Object.assign(boss, { phase: 1, stage: 'enter', t: 0, drop: -600, openFor: 0, knots: [], plates: [], halves: [], cuts: 0, bare: false, shielded: true, contactCooldown: 2, tows: 0 });
  const b = boss.bodies[0]; b.radius = size() * 0.115; b.x = canvas.width / 2; b.y = -200;
}
const stage = (boss, n) => { boss.stage = n; boss.t = 0; };
const open = (boss) => boss.bare || boss.openFor > 0;
function hangKnots(boss) {
  const W = canvas.width, H = canvas.height;
  boss.knots = [0, 1].map((i) => ({ x: W * (i ? 0.84 : 0.16), y: H * 0.43, hits: 0, i }));
}

export function updateUndertaker(boss, dt) {
  const s = dt / 60, b = boss.bodies[0], W = canvas.width, H = canvas.height, m = G.w9;
  boss.t += s; boss.clock = (boss.clock || 0) + s; m.solid = [];
  boss.drop += (0 - boss.drop) * Math.min(1, 0.045 * dt);
  b.x = W / 2 + Math.sin(boss.clock * 0.45) * W * 0.07; b.y = 175 + (G.safeTop || 0) + size() * 0.47 + boss.drop + Math.sin(boss.clock * 1.2) * 8;
  const was = boss.openFor; boss.openFor = Math.max(0, boss.openFor - s);

  if (boss.stage === 'enter') { if (boss.t > 2.4) { hangKnots(boss); stage(boss, 'rest'); pop9(W / 2, H * 0.6, 'CUT A CABLE KNOT', 30, 2.4); } }
  else if (boss.phase === 1) {
    if (boss.stage === 'rest') { if (boss.t > 1.1 && !open(boss) && !fresh()) { boss.side = boss.tows++ % 2 ? 1 : -1; boss.lane = clamp(aimY(), H * 0.56, H - 260); stage(boss, 'mark'); } }
    else if (boss.stage === 'mark') { if (boss.t > 1.4) { m.plates.push({ key: 'plate', x: boss.side < 0 ? W + 120 : -120, y: boss.lane, k: 0.22, rot: 0.001, vx: boss.side * 6, vy: 0, spin: 0.25 * boss.side, tow: true }); stage(boss, 'tow'); chime('surge'); } }
    else if (boss.stage === 'tow' && boss.t > 2.4) stage(boss, 'rest');
    if (was > 0 && !boss.openFor && !boss.knots.length) hangKnots(boss);
  } else if (boss.phase === 2) {
    if (!boss.plates.length) boss.plates = [0.24, 0.76].map((u, i) => ({ key: 'plate', x: W * u, home: W * u, y: H * 0.6, k: 0.25, rot: 0.001, ph: i * 2 }));
    boss.plates.forEach((p) => { p.px = p.x; p.py = p.y; p.x = p.home + Math.sin(boss.clock * 0.5 + p.ph) * 26; p.y = H * 0.6 + Math.sin(boss.clock * 0.8 + p.ph) * 12; p.rot = Math.sin(boss.clock * 0.6 + p.ph) * 0.1 || 0.001; m.solid.push(p); });
    if (boss.stage === 'rest') { if (boss.t > 1 && !open(boss) && !fresh()) stage(boss, 'fuse'); }
    else if (boss.stage === 'fuse') { if (boss.t > 2.1) { stage(boss, 'blast'); chime('rapid'); G.shake = Math.max(G.shake || 0, 16); createExplosion(b.x, b.y + 130, 80, 50, 24); } }
    else if (boss.stage === 'blast') {
      if (s > 0 && boss.t > 0.08 && boss.t < 0.75 && inFan(boss, b) && !covered(b.x, b.y + 120, boss.plates)) hurtRocket(16);
      if (boss.t > 0.9) { boss.openFor = 3.8; stage(boss, 'rest'); boss.t = -3.4; }
    }
  } else if (!boss.bare) {
    if (boss.stage === 'rest') { if (boss.t > 1 && !open(boss) && !fresh()) { boss.halves = [0, 1].map((i) => ({ i, hits: 0, off: false, drift: 0 })); stage(boss, 'reel'); if (!boss.told) { boss.told = true; pop9(W / 2, H * 0.62, 'CUT EITHER LINE BEFORE IT LOCKS', 28, 2.4); } } }
    else if (boss.stage === 'reel') { if (boss.t > 5.5) { stage(boss, 'locked'); chime('shield'); pop9(W / 2, H * 0.6, 'ARMOR LOCKED', 28); for (let i = -2; i <= 2; i++) fireEnemyShot(b.x, b.y + 60, i * 0.32, 5, '#ff7ad0'); } }
    else if (boss.stage === 'locked' && boss.t > 1.6) { boss.halves.forEach((h) => { h.off = true; }); stage(boss, 'rest'); }
  } else {                                                          // Almost bare: aimed fans until it falls.
    boss.fanIn = (boss.fanIn ?? 1.6) - s;
    if (boss.fanIn <= 0 && !fresh()) { boss.fanIn = 2.1; for (let i = -1; i <= 1; i++) fireEnemyShot(b.x, b.y + 60, i * 0.3, 5.2, '#ff7ad0'); }
  }
  boss.halves = boss.halves.filter((h) => { if (h.off) h.drift += s; return h.drift < 1.6; });
  runPlates(m, s, 0);
  shotsHitPieces([...m.solid]);
  const hit = s > 0 && m.solid.find(solidHit);
  if (hit && !fresh() && !(boss.bump > boss.clock)) { boss.bump = boss.clock + 0.9; hurtRocket(16); }
  // Cable knots and reeling lines take shots here.
  const cut = (x, y, o, done) => {
    G.laserPositions = G.laserPositions.filter((l) => { if (Math.hypot(l.x - x, l.y - y) > 46 || o.hits >= KNOT) return true; o.hits += l.power || 1; o.flash = 1; createExplosion(l.x, l.y, 10, 5, 10); if (o.hits >= KNOT) done(); return false; });
  };
  for (const k of [...boss.knots]) cut(k.x, k.y, k, () => { createExplosion(k.x, k.y, 50, 34, 18); boss.knots = []; boss.openFor = 5; G.charge = Math.min(1, (G.charge || 0) + 0.2); pop9(W / 2, H * 0.6, 'WINCH OPEN', 32); chime('surge'); });
  if (boss.stage === 'reel') for (const h of boss.halves) { if (h.off) continue; const [x, y] = halfAt(boss, h, 0.5); cut(x, y, h, () => {
    createExplosion(x, y, 50, 34, 18); boss.cuts++; boss.halves.forEach((q) => { q.off = true; }); chime('surge'); G.charge = Math.min(1, (G.charge || 0) + 0.2);
    if (boss.cuts >= 2) { boss.bare = true; pop9(W / 2, H * 0.6, 'NOTHING LEFT TO HIDE BEHIND!', 28, 2.2); } else { boss.openFor = 5; pop9(W / 2, H * 0.6, 'INTERRUPTED  ·  ONE MORE', 30); }
    stage(boss, 'rest');
  }); }
}
// Where a reeled-in half is (u = 1), or a point along its line.
function halfAt(boss, h, u) {
  const b = boss.bodies[0], W = canvas.width, side = h.i ? 1 : -1, k = boss.stage === 'reel' ? ease(clamp(boss.t / 5.5, 0, 1)) : 1;
  const far = [side < 0 ? 70 : W - 70, canvas.height * 0.46], near = [b.x + side * size() * 0.17, b.y + 10], hx = far[0] + (near[0] - far[0]) * k, hy = far[1] + (near[1] - far[1]) * k;
  return [b.x + (hx - b.x) * u, b.y + (hy - b.y) * u];
}
const inFan = (boss, b) => { const a = Math.atan2(G.targetX - b.x, G.targetY - b.y - 120); return G.targetY > b.y + 60 && Math.abs(a) < 0.95; };

export function undertakerTouch(boss) { if (boss.stage === 'enter' || fresh()) return false; const b = boss.bodies[0], S = size(); return ((G.targetX - b.x) / (S * 0.46)) ** 2 + ((G.targetY - b.y) / (S * 0.42)) ** 2 < 1; }
export function undertakerShot(boss, l, hurt) {
  const b = boss.bodies[0]; if (boss.stage === 'enter') return false;
  const locked = boss.stage === 'locked';
  if (Math.hypot(l.x - b.x, l.y - b.y) < b.radius) {
    const ok = open(boss) && !locked; createExplosion(l.x, l.y, ok ? 20 : 6, ok ? 8 : 4, 11);
    if (ok) {
      const limit = boss.phase === 1 ? PART[0] : boss.phase === 2 ? PART[1] : 1.01, room = limit * boss.hitsRequired - boss.currentHits;
      if (room > 0) hurt(Math.min(l.dmg || 1, room + 0.001));
      if (boss.phase < 3 && boss.currentHits >= limit * boss.hitsRequired - 0.01) next(boss);
    }
    return true;
  }
  return l.y < b.y - size() * 0.06 && Math.abs(l.x - b.x) < size() * 0.36;   // The hull above the winch stops the rest.
}
function next(boss) {
  const W = canvas.width, H = canvas.height, b = boss.bodies[0];
  boss.phase++; boss.openFor = 0; boss.knots = []; G.w9.plates = []; stage(boss, 'rest'); G.shake = Math.max(G.shake || 0, 16); chime('surge'); createExplosion(b.x, b.y, 90, 60, 24);
  if (boss.phase === 2) pop9(W / 2, H * 0.5, 'HIDE BEHIND THE PLATES', 30, 2.4);
  else { boss.plates.forEach((p) => createExplosion(p.x, p.y, 60, 30, 18)); boss.plates = []; }
}

export function drawUndertaker(boss) {
  const b = boss.bodies[0], S = size(), now = performance.now() / 1000, W = canvas.width, H = canvas.height, hot = open(boss) && boss.stage !== 'locked';
  if (boss.phase === 1 && (boss.stage === 'mark')) { const x0 = boss.side < 0 ? 40 : W - 40; dotted(x0, boss.lane, W - x0, boss.lane, RED, 0.5 + 0.5 * Math.min(1, boss.t / 1.4)); picture(W9.hook, x0, boss.lane, 70, boss.side < 0 ? Math.PI / 2 : -Math.PI / 2); }
  for (const p of G.w9.plates) if (p.tow) cable(p.vx > 0 ? W + 20 : -20, p.y, p.x, p.y);
  for (const k of boss.knots) { cable(b.x + (k.i ? 1 : -1) * S * 0.3, b.y + 40, k.x, k.y); cable(k.x, k.y, k.x < W / 2 ? -20 : W + 20, k.y + 90); }
  for (const h of boss.halves) {
    const [x, y] = halfAt(boss, h, 1), side = h.i ? 1 : -1, d = h.drift;
    if (!h.off && boss.stage === 'reel') cable(b.x, b.y, x, y);
    picture(h.i ? W9.shellR : W9.shellL, x + side * d * 260, y + d * 220, S * 0.42, side * d * 1.2, 1 - d / 1.6);
  }
  c.save(); c.translate(b.x, b.y); c.drawImage(W9.boss, -S / 2, -S / 2, S, S); c.restore();
  // The winch at its heart: dull while shut, bright and ringed while open.
  if (hot) glow9(b.x, b.y, b.radius * 2.2, LILAC, 0.8);
  else { c.save(); c.fillStyle = 'rgba(10, 5, 20, 0.55)'; c.beginPath(); c.arc(b.x, b.y, b.radius, 0, tau); c.fill(); c.restore(); }
  picture(W9.winch, b.x, b.y, b.radius * 2.5, 0, hot ? 1 : 0.6);
  if (b.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; picture(W9.winch, b.x, b.y, b.radius * 2.5, 0, b.flash / 12); c.restore(); b.flash--; }
  if (hot) { c.save(); c.strokeStyle = `rgba(${LILAC}, 0.95)`; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, b.radius * 1.3, -Math.PI / 2, -Math.PI / 2 + tau * (boss.bare ? 1 : Math.min(1, boss.openFor / 5))); c.stroke(); c.restore(); }
  const knot = (x, y, o) => { glow9(x, y, 78, ORANGE, 0.45 + 0.25 * Math.sin(now * 8)); picture(W9.hook, x, y, 60); c.save(); c.strokeStyle = `rgb(${ORANGE})`; c.lineWidth = 6; c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, 50, 0, tau); c.stroke(); c.globalAlpha = 1; c.beginPath(); c.arc(x, y, 50, -Math.PI / 2, -Math.PI / 2 + tau * o.hits / KNOT); c.stroke(); c.restore(); };
  for (const k of boss.knots) knot(k.x, k.y, k);
  if (boss.stage === 'reel') for (const h of boss.halves) if (!h.off) { const [x, y] = halfAt(boss, h, 0.5); knot(x, y, h); }
  for (const p of boss.plates) drawPiece(p);
  // Backblast: three growing bands, then the fan of shrapnel (with clear shadows behind the plates).
  if (boss.phase === 2 && (boss.stage === 'fuse' || boss.stage === 'blast')) {
    const y0 = b.y + 120, k = boss.stage === 'fuse' ? boss.t / 2.1 : 1, blast = boss.stage === 'blast' ? Math.min(1, boss.t / 0.3) * clamp((0.9 - boss.t) * 4, 0, 1) : 0;
    picture(W9.tank, b.x + Math.sin(now * 70) * 4 * k, y0, 120, 0, boss.stage === 'fuse' ? 1 : 0);
    c.save(); c.globalCompositeOperation = blast ? 'lighter' : 'source-over'; c.beginPath(); c.moveTo(b.x, y0);
    for (let i = 0; i <= 40; i++) { const a = Math.PI / 2 - 0.95 + 1.9 * i / 40, e = castBeam(b.x, y0, a, H, boss.plates); c.lineTo(e[0], e[1]); }
    c.closePath();
    if (blast) { const g = c.createRadialGradient(b.x, y0, 0, b.x, y0, H * 0.8); g.addColorStop(0, `rgba(255, 240, 210, ${0.9 * blast})`); g.addColorStop(0.5, `rgba(${ORANGE}, ${0.55 * blast})`); g.addColorStop(1, `rgba(${RED}, 0)`); c.fillStyle = g; c.fill(); }
    else { c.fillStyle = `rgba(${ORANGE}, ${0.06 + 0.12 * k})`; c.fill(); c.clip(); for (let i = 0; i < 3; i++) if (k > i / 3) { c.strokeStyle = `rgba(${ORANGE}, ${0.85 - i * 0.15})`; c.lineWidth = 10; c.beginPath(); c.arc(b.x, y0, 190 + i * 250 + 30 * Math.sin(now * 9), 0, tau); c.stroke(); } }
    c.restore();
  }
}
