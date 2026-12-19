// World 12's boss, The Conductor: three antenna petals around a tuning fork.
//   Phase 1, Call: three shapes pulse in order above it. Fly through the
//     matching gates and the fork opens. Nothing shoots at you while you learn.
//   Phase 2, Interference: a Jammer cuts a cable while rings of sound roll
//     out, each with a marked gap. Shoot the Jammer and slip through a gap.
//   Phase 3, Return Path: follow the lit gates home, twice, through the rings.
//     Then the fork stays open until it breaks.
// Steps you've got right are kept. Each phase has its own share of the health bar.
import { G } from './state.js?v=202612200800';
import { canvas, ctx as c } from './canvas.js?v=202612200800';
import { hurtRocket, fireEnemyShot } from './asteroids.js?v=202612200800';
import { createExplosion } from './effects.js?v=202612200800';
import { chime } from './sfx.js?v=202612200800';
import { glow9 as glow, cable, picture } from './w9.js?v=202612200800';
import { GOLD, GREEN, RED, SIGNAL, W12, addJam, drawOrder, glyph, makeRow, pop12, randomCall, runRow } from './w12.js?v=202612200800';

const tau = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PART = [0.32, 0.64], GAP = 0.42;
const size = () => Math.min(590, canvas.width * 0.82);
const fresh = () => performance.now() < (G.safeUntil || 0);
const stage = (b, n) => { b.stage = n; b.t = 0; };

export function startConductor(boss) {
  Object.assign(boss, { phase: 1, stage: 'enter', t: 0, clock: 0, drop: -640, openFor: 0, waves: [], waveIn: 1, jam: null, passed: 0, returns: 0, bare: false, shielded: true, contactCooldown: 2, fire: 2 });
  const b = boss.bodies[0]; b.radius = size() * 0.135; b.x = canvas.width / 2; b.y = -240;
}
const open = (boss) => boss.bare || boss.openFor > 0;
const expose = (boss, secs, text = 'HIT THE TUNING FORK') => { boss.openFor = secs; boss.openMax = secs; boss.waves = []; stage(boss, 'open'); chime('surge'); pop12(canvas.width / 2, canvas.height * 0.56, text, 30, 1.7, GOLD); };
function call(boss) { const m = G.w12; m.seq = randomCall(); m.step = 0; m.misses = 0; m.row = null; stage(boss, 'call'); }
const rowTop = (boss) => boss.bodies[0].y + size() * 0.42;

export function updateConductor(boss, dt) {
  const s = dt / 60, b = boss.bodies[0], W = canvas.width, H = canvas.height, m = G.w12; if (!m) return;
  boss.t += s; boss.clock += s; boss.drop += (0 - boss.drop) * Math.min(1, 0.045 * dt);
  b.x = W / 2 + Math.sin(boss.clock * 0.5) * W * 0.04; b.y = 190 + (G.safeTop || 0) + size() * 0.44 + boss.drop + Math.sin(boss.clock * 1.3) * 7;
  const was = boss.openFor; boss.openFor = Math.max(0, boss.openFor - s);
  if (boss.stage === 'enter') { if (boss.t > 2.4) { call(boss); pop12(W / 2, H * 0.62, 'FLY THROUGH THE SHAPES IN ORDER', 27, 2.4); } }
  else if (boss.stage === 'open') { if (!boss.bare && was > 0 && !boss.openFor) { if (boss.phase === 2) stage(boss, 'rest'); else call(boss); } }
  else if (boss.stage === 'rest') { if (boss.t > 0.8 && !fresh()) { const side = boss.passes = (boss.passes || 0) + 1; boss.jam = addJam({ x: side % 2 ? -80 : W + 80, y: H * 0.5, home: [W * (side % 2 ? 0.2 : 0.8), H * 0.52], maxHits: 9 }); boss.passed = 0; boss.waveIn = 0.8; stage(boss, 'noise'); } }
  else if (boss.stage === 'noise') {
    if (boss.jam && boss.jam.isDestroyed) { boss.jam = null; pop12(W / 2, H * 0.6, boss.passed ? 'LINK RESTORED' : 'NOW SLIP THROUGH A GAP', 28, 1.6, GREEN); }
    if (!boss.jam && boss.passed > 0) expose(boss, 5);
  }
  if (boss.stage === 'call' && boss.t > 2.1) stage(boss, 'gates');
  if (boss.stage === 'gates') { if (!m.row && !fresh()) makeRow(m, rowTop(boss)); }
  // Rings of sound, each with one gap.
  const ringing = boss.stage === 'noise' || (boss.phase === 3 && boss.stage === 'gates');
  if (ringing && s > 0) { boss.waveIn -= s; if (boss.waveIn <= 0 && !fresh()) { boss.waveIn = boss.phase === 3 ? 4.2 : 2.7; const a = Math.PI / 2 + (Math.random() - 0.5) * 1.1; boss.waves.push({ r: size() * 0.2, a, hit: false, past: false }); } }
  boss.waves = boss.waves.filter((q) => {
    q.r += 4.9 * dt; const d = Math.hypot(G.targetX - b.x, G.targetY - b.y), a = Math.atan2(G.targetY - b.y, G.targetX - b.x), off = Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)));
    if (!q.hit && !q.past && Math.abs(d - q.r) < 24 && off > GAP && !fresh() && s > 0) { q.hit = true; hurtRocket(13); }
    if (!q.past && q.r > d + 30) { q.past = true; if (!q.hit) { boss.passed++; if (boss.stage === 'noise' && boss.jam) pop12(G.targetX, G.targetY - 130, 'THROUGH', 24, 1, GREEN); } }
    return q.r < H * 1.1;
  });
  if (boss.bare && !fresh()) { boss.fire -= s; if (boss.fire <= 0) { boss.fire = 1.9; for (const q of [-0.3, 0, 0.3]) fireEnemyShot(b.x, b.y + 60, q, 5.4, 'purple'); } }
}

export function conductorTouch(boss) { if (boss.stage === 'enter' || fresh()) return false; const b = boss.bodies[0], S = size(); return ((G.targetX - b.x) / (S * 0.4)) ** 2 + ((G.targetY - b.y) / (S * 0.4)) ** 2 < 1; }
export function conductorShot(boss, l, hurt) {
  const b = boss.bodies[0]; if (boss.stage === 'enter') return false;
  if (Math.hypot(l.x - b.x, l.y - b.y) < b.radius) {
    const ok = open(boss); createExplosion(l.x, l.y, ok ? 20 : 6, ok ? 8 : 4, 11);
    if (ok) {
      const limit = boss.phase < 3 ? PART[boss.phase - 1] : boss.bare ? 1.01 : 0.84, room = limit * boss.hitsRequired - boss.currentHits;
      if (room > 0) hurt(Math.min(l.dmg || 1, room + 0.001));
      if (boss.phase < 3 && boss.currentHits >= limit * boss.hitsRequired - 0.01) next(boss);
    }
    return true;
  }
  return l.y < b.y && Math.abs(l.x - b.x) < size() * 0.22;
}
function next(boss) {
  const b = boss.bodies[0], W = canvas.width, H = canvas.height;
  boss.phase++; boss.openFor = 0; boss.waves = []; G.w12.row = null; G.shake = Math.max(G.shake || 0, 16); createExplosion(b.x, b.y, 90, 60, 24); chime('surge');
  if (boss.phase === 2) { stage(boss, 'rest'); pop12(W / 2, H * 0.6, 'SHOOT THE JAMMER  ·  FIND THE GAP', 28, 2.4); } else { call(boss); pop12(W / 2, H * 0.6, 'FOLLOW THE LIT GATES HOME', 28, 2.4); }
}

export function drawConductor(boss) {
  const b = boss.bodies[0], S = size(), now = performance.now() / 1000, H = canvas.height, W = canvas.width, m = G.w12, hot = open(boss); if (!m) return;
  if (boss.stage === 'gates' || boss.stage === 'call') drawOrder(m, b.y + S * 0.5 - (boss.stage === 'call' ? 0 : 14), 24);
  for (const q of boss.waves) {
    c.save(); c.lineCap = 'round'; for (const [w, a] of [[26, 0.16], [10, 0.5], [4, 1]]) { c.strokeStyle = w === 4 ? 'rgba(240, 246, 255, 0.95)' : `rgba(${SIGNAL}, ${a})`; c.lineWidth = w; c.beginPath(); c.arc(b.x, b.y, q.r, q.a + GAP, q.a - GAP + tau); c.stroke(); }
    const gx = b.x + Math.cos(q.a) * q.r, gy = b.y + Math.sin(q.a) * q.r; c.restore(); glow(gx, gy, 80, GREEN, 0.5);
    for (const e of [-1, 1]) glow(b.x + Math.cos(q.a + e * GAP) * q.r, b.y + Math.sin(q.a + e * GAP) * q.r, 34, GOLD, 0.9);
  }
  if (boss.jam && !boss.jam.isDestroyed) cable(b.x, b.y, boss.jam.x, boss.jam.y, '131, 180, 255');
  // Loose petals circling slowly behind it.
  for (let i = 0; i < 3; i++) { const a = boss.clock * 0.35 + i * tau / 3; picture(W12.petal, b.x + Math.cos(a) * S * 0.36, b.y + Math.sin(a) * S * 0.36, S * 0.34, a + 0.9, 0.5); }
  c.save(); c.translate(b.x, b.y); c.rotate(Math.sin(boss.clock * 0.8) * 0.035); c.drawImage(W12.boss, -S / 2, -S / 2, S, S); c.restore();
  if (hot) glow(b.x, b.y, b.radius * 2.4, GOLD, 0.85); else { c.save(); c.fillStyle = 'rgba(4, 8, 30, 0.6)'; c.beginPath(); c.arc(b.x, b.y, b.radius, 0, tau); c.fill(); c.restore(); }
  const z = b.radius * (hot ? 4.1 : 3), x = b.x + (hot ? Math.sin(now * 60) * 2 : 0);
  picture(W12.fork, x, b.y, z, 0, hot ? 1 : 0.5);
  if (b.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; picture(W12.fork, x, b.y, z, 0, b.flash / 12); c.restore(); b.flash--; }
  if (hot) { c.save(); c.strokeStyle = `rgba(${GOLD}, 0.95)`; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, b.radius * 1.3, -Math.PI / 2, -Math.PI / 2 + tau * (boss.bare ? 1 : boss.openFor / (boss.openMax || 5))); c.stroke(); c.restore(); }
  // Call: the shapes pulse in order, big, where you can't miss them.
  if (boss.stage === 'call') m.seq.forEach((shape, i) => { const on = boss.t > 0.3 + i * 0.5, gx = W / 2 + (i - 1) * Math.min(170, W * 0.24); if (on) glow(gx, H * 0.62, 92, GOLD, 0.45); glyph(shape, gx, H * 0.62, 50, on ? GOLD : SIGNAL, on ? 1 : 0.35, 8); });
}
// The gates move with the level clock, so they're run with the world's rules (gameLoop).
export function runConductorRow(boss, s) {
  const m = G.w12; if (!m || boss.stage !== 'gates') return;
  if (runRow(m, s, (boss.phase === 3 ? 3.5 : 3.3) * s * 60, boss.phase === 3) !== 'right') return;
  pop12(canvas.width / 2, G.targetY - 150, `${m.step} / ${m.seq.length}`, 30, 1.2, GREEN);
  if (m.step < m.seq.length) return;
  if (boss.phase === 3 && ++boss.returns >= 2) { boss.bare = true; expose(boss, 1, 'THE FORK IS WIDE OPEN'); } else expose(boss, 5);
}
