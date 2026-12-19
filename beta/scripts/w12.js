// World 12, The Beacon Network: its gates, enemies and level rules.
//   Shape gates: rows of circle, bars and triangle. The order stays on screen;
//     fly through the next shape. A wrong one only repeats that step, and
//     after two misses the right gate lights up. Crossing a gate never hurts.
//   Jammers: sit on the gate you need. The row waits until they're shot.
//   Mimics: hollow decoys drifting between the gates. Shoot or dodge them.
//   Mirrors (Level 57 only): line up under one and your next shot turns it
//     one step; it locks until you leave its lane. An Echo Key shows the way.
//   Loop (Mark XII): records two seconds of your shots, then plays them back
//     twice from where they were fired. Echoes turn no mirrors and charge nothing.
import { packImage } from './packart.js?v=202612200700';
import { G } from './state.js?v=202612200700';
import { canvas, ctx as c } from './canvas.js?v=202612200700';
import { levelConfig } from './levels/index.js?v=202612200700';
import { chime } from './sfx.js?v=202612200700';
import { shipSize } from './ship.js?v=202612200700';
import { powerupImages } from './art.js?v=202612200700';
import { saveArtifact, saveFeat, addScore } from './progress.js?v=202612200700';
import { fireEnemyShot } from './asteroids.js?v=202612200700';
import { createExplosion } from './effects.js?v=202612200700';
import { dotted } from './w8.js?v=202612200700';
import { glow9 as glow, picture } from './w9.js?v=202612200700';

const tau = Math.PI * 2;
const load = (name) => packImage(12, `/space-game/beta/artwork/w12/${name}.webp`);
export const SIGNAL = '131, 180, 255', GOLD = '255, 214, 120', RED = '255, 80, 90', GREEN = '130, 255, 180';
export const W12 = Object.fromEntries(Object.entries({ circle: 'w12-socket-circle', bar: 'w12-socket-bar', triangle: 'w12-socket-triangle', jam: 'w12-jammer', mimic: 'w12-mimic', mirror: 'w12-mirror', key: 'w12-echo-key',
  signal: 'w12-first-signal', petal: 'w12-petal', fork: 'w12-fork', dish: 'w12-receiver', gap: 'w12-link-gap', ring: 'w12-preview-ring', boss: 'boss-12' }).map(([k, f]) => [k, load(f)]));
powerupImages.echo = W12.key;
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cfg = () => levelConfig(G.currentLevel);
export const pop12 = (x, y, text, size = 30, t = 1.6, rgb = SIGNAL) => G.popups.push({ x, y, text, t, size, color: `rgb(${rgb})`, glow: 'rgb(40, 80, 200)' });
const SHAPES = ['circle', 'bar', 'triangle'];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const randomCall = () => shuffle(SHAPES);

// The plain outline of a shape, for the order strip.
export function glyph(shape, x, y, r, rgb, a = 1, w = 4) {
  c.save(); c.translate(x, y); c.strokeStyle = `rgba(${rgb}, ${a})`; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath();
  if (shape === 'circle') c.arc(0, 0, r * 0.8, 0, tau);
  else if (shape === 'bar') { c.moveTo(-r * 0.38, -r * 0.75); c.lineTo(-r * 0.38, r * 0.75); c.moveTo(r * 0.38, -r * 0.75); c.lineTo(r * 0.38, r * 0.75); c.lineWidth = w * 1.8; }
  else { c.moveTo(0, -r * 0.85); c.lineTo(r * 0.85, r * 0.65); c.lineTo(-r * 0.85, r * 0.65); c.closePath(); }
  c.stroke(); c.restore();
}
// The order, always in view: done steps lit green, the next one ringed.
export function drawOrder(m, y, r = 30) {
  const n = m.seq.length, gap = r * 3.1, x0 = canvas.width / 2 - gap * (n - 1) / 2;
  c.save(); c.fillStyle = 'rgba(4, 8, 28, 0.72)'; c.strokeStyle = `rgba(${SIGNAL}, 0.45)`; c.lineWidth = 2; c.beginPath(); c.roundRect(x0 - r * 1.7, y - r * 1.5, gap * (n - 1) + r * 3.4, r * 3, r * 1.5); c.fill(); c.stroke();
  c.strokeStyle = `rgba(${SIGNAL}, 0.35)`; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + gap * (n - 1), y); c.stroke(); c.restore();
  m.seq.forEach((shape, i) => {
    const x = x0 + gap * i, next = i === m.step, done = i < m.step;
    c.save(); c.fillStyle = '#081030'; c.beginPath(); c.arc(x, y, r * 1.12, 0, tau); c.fill(); c.restore();
    if (next) { glow(x, y, r * 2, GOLD, 0.35 + 0.25 * Math.sin(m.t * 7)); c.save(); c.strokeStyle = `rgb(${GOLD})`; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r * 1.22, 0, tau); c.stroke(); c.restore(); }
    glyph(shape, x, y, r * 0.8, done ? GREEN : next ? GOLD : SIGNAL, done || next ? 1 : 0.6);
  });
}

// ---------------------------------------------------------------------------
// Rows of gates
// ---------------------------------------------------------------------------
const gateSize = () => Math.min(236, canvas.width * 0.315);
export function makeRow(m, y = -150) {
  const W = canvas.width, kinds = m.pair ? ['circle', 'bar'] : SHAPES, n = kinds.length, mid = Math.min(W, 1100), xs = kinds.map((_, i) => W / 2 - mid / 2 + mid * (i * 2 + 1) / (n * 2));
  let order = shuffle(kinds); if (order.join() === (m.lastOrder || '')) order = [...order.slice(1), order[0]]; m.lastOrder = order.join();
  m.row = { y, gates: order.map((shape, i) => ({ shape, x: xs[i] })), born: 0 };
  return m.row;
}
const wanted = (m) => m.row && m.row.gates.find((g) => g.shape === m.seq[m.step]);
// Moves and draws the row. Returns 'right' or 'wrong' as the ship crosses it.
export function runRow(m, s, scroll, lead = false) {
  const r = m.row; if (!r) return null;
  const H = canvas.height, z = gateSize(), want = wanted(m), jammed = G.asteroids.some((a) => a.kind === 'jam' && a.gate === want && !a.isDestroyed);
  r.born += s; const hold = jammed && r.y > H * 0.34; r.slow = (r.slow ?? 1) + ((hold ? 0 : 1) - (r.slow ?? 1)) * Math.min(1, s * 7); r.y += scroll * r.slow;
  const a = Math.min(1, r.born / 0.5);
  c.save(); c.globalAlpha = a; c.strokeStyle = `rgba(${SIGNAL}, 0.4)`; c.lineWidth = 4; c.setLineDash([10, 14]); c.lineDashOffset = -m.t * 60; c.beginPath(); c.moveTo(r.gates[0].x, r.y); c.lineTo(r.gates[r.gates.length - 1].x, r.y); c.stroke(); c.restore();
  for (const g of r.gates) {
    const lit = g === want && (lead || m.misses >= 2);
    if (lit) { glow(g.x, r.y, z * 0.72, GOLD, 0.55 + 0.25 * Math.sin(m.t * 8)); dotted(g.x, r.y + z * 0.5, g.x, Math.max(r.y + z * 0.5 + 40, G.targetY - 90), GOLD, 0.6); } else glow(g.x, r.y, z * 0.55, SIGNAL, 0.22);
    picture(W12[g.shape], g.x, r.y, z * (lit ? 1.04 + 0.03 * Math.sin(m.t * 8) : 1), 0, a * (g === want && jammed ? 0.55 : 1));
  }
  // Gates break any rock that touches them, so the way through is always clear.
  if (s > 0) for (const q of G.asteroids) if (!q.isDestroyed && !q.w12 && r.gates.some((g) => Math.hypot(q.x - g.x, q.y - r.y) < z * 0.5 + (q.radius || 30))) { q.isDestroyed = true; createExplosion(q.x, q.y, q.radius || 30, 8, 9); }
  if (s <= 0 || r.y < G.targetY - 10) return null;
  const hit = r.gates.find((g) => Math.abs(G.targetX - g.x) < z * 0.36), ok = hit && hit === want && !G.wreck;
  for (const q of G.asteroids) if (q.kind === 'jam' && q.gate) q.isDestroyed = true;
  if (hit) createExplosion(hit.x, G.targetY, 40, ok ? 34 : 12, 18);
  m.row = null;
  if (ok) { m.step++; m.misses = 0; chime('surge'); addScore(150, G.targetX, G.targetY - 90); G.charge = Math.min(1, (G.charge || 0) + 0.2); return 'right'; }
  m.misses++; m.clean = false; chime('shield'); pop12(canvas.width / 2, G.targetY - 150, hit ? 'WRONG SHAPE  ·  SAME STEP AGAIN' : 'MISSED  ·  SAME STEP AGAIN', 26, 1.6, RED);
  return 'wrong';
}

// ---------------------------------------------------------------------------
// Jammers and Mimics (kept with the rest of the targets)
// ---------------------------------------------------------------------------
const foe = (o) => ({ w12: true, vx: 0, speed: 0, hits: 0, isDestroyed: false, hitFlashTime: 0, rotation: 0, rotationSpeed: 0, width: o.size, height: o.size, t: 0, ...o });
export function addJam(o) { const a = foe({ kind: 'jam', radius: 48, size: 132, maxHits: 7, fireIn: 1.3, x: 0, y: -100, ...o }); G.asteroids.push(a); return a; }
function addMimic() { const W = canvas.width; G.asteroids.push(foe({ kind: 'mimic', x: rand(0.15, 0.85) * W, y: -80, radius: 46, size: 134, maxHits: 4, speed: rand(3.4, 4.4), ph: rand(0, 6) })); }
export function updateW12Object(a, dt) {
  const s = dt / 60, m = G.w12; a.t += s; if (!m) { a.isDestroyed = true; return; }
  if (a.kind === 'mimic') { a.vx = Math.sin(a.t * 1.6 + a.ph) * 1.7; return; }
  if (a.gate) { if (!m.row || !m.row.gates.includes(a.gate)) { a.isDestroyed = true; return; } a.x = a.gate.x + Math.sin(a.t * 2.2) * 8; a.y = m.row.y; }
  else if (a.home) { a.x += (a.home[0] - a.x) * Math.min(1, 0.07 * dt); a.y += (a.home[1] - a.y) * Math.min(1, 0.07 * dt); }
  if (a.y > canvas.height * 0.12 && !a.quiet) { a.fireIn -= s; if (a.fireIn <= 0) { a.fireIn = 2.1; fireEnemyShot(a.x, a.y + 30, 0, 5.4, 'purple'); } }
}
export function drawW12Object(a) {
  if (a.kind === 'jam') {
    const r = 74 + 14 * Math.sin(a.t * 9); glow(a.x, a.y, 120, RED, 0.4 + (a.fireIn < 0.5 && !a.quiet ? 0.4 : 0));
    c.save(); c.strokeStyle = `rgba(${RED}, 0.7)`; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(a.x, a.y, r, a.t * 3 + i * tau / 3, a.t * 3 + i * tau / 3 + 1.2); c.stroke(); } c.restore();
    picture(W12.jam, a.x, a.y, a.size, a.t * 1.1);
    c.save(); c.strokeStyle = `rgb(${GOLD})`; c.lineWidth = 6; c.beginPath(); c.arc(a.x, a.y, 60, -Math.PI / 2, -Math.PI / 2 + tau * Math.min(1, a.hits / a.maxHits)); c.stroke(); c.restore();
  } else {                                                   // Hollow, broken and flickering: never mistaken for a gate.
    glow(a.x, a.y, 80, RED, 0.3); picture(W12.mimic, a.x + (Math.sin(a.t * 31) > 0.93 ? 8 : 0), a.y, a.size, a.t * 0.7, 0.78 + 0.22 * Math.sin(a.t * 13));
    c.save(); c.strokeStyle = `rgba(${RED}, 0.8)`; c.lineWidth = 4; c.setLineDash([16, 20]); c.beginPath(); c.arc(a.x, a.y, 38, -a.t * 2, -a.t * 2 + tau); c.stroke(); c.restore();
  }
  if (a.hitFlashTime > 0) { a.hitFlashTime--; c.save(); c.globalCompositeOperation = 'lighter'; picture(W12[a.kind], a.x, a.y, a.size, a.kind === 'jam' ? a.t * 1.1 : a.t * 0.7, 0.6); c.restore(); }
}

// ---------------------------------------------------------------------------
// Level rules, every frame
// ---------------------------------------------------------------------------
export function beginW12(level) {
  const l = levelConfig(level);
  G.w12 = l.w12 || l.boss === 'conductor' ? { kind: l.w12 || 'boss', t: 0, seq: l.seq ? l.seq[0] : ['circle'], step: 0, round: 0, links: 0, misses: 0, clean: true, show: 2.2, row: null, rows: 0, pair: !!l.seq && !l.seq.flat().includes('triangle'), mimicIn: 5, keyIn: 5, hint: 0, route: 0, routes: null, jamIn: 6 } : null;
  G.loop = null;
}
export const echoKey = () => { if (G.w12) G.w12.hint = 3; };
export function runW12(s) {
  loop(s);
  const m = G.w12; if (!m) return;
  m.t += s; if (m.kind === 'boss') return;
  const l = cfg(); (m.kind === 'mirrors' ? runMirrors : runGates)(m, l, s);
}
const orderY = () => 138 + (G.safeTop || 0);
function runGates(m, l, s) {
  const W = canvas.width, H = canvas.height;
  if (m.show > 0) {                                           // The order, shown big before it starts. Nothing new comes in.
    const k = Math.min(1, (2.2 - m.show) * 3, m.show * 3), n = m.seq.length, gap = Math.min(170, W * 0.24); m.show -= s;
    c.save(); c.globalAlpha = Math.max(0, k); m.seq.forEach((shape, i) => { const x = W / 2 + (i - (n - 1) / 2) * gap, on = (2.2 - m.show) > 0.3 + i * 0.35; if (on) glow(x, H * 0.52, 96, GOLD, 0.45); glyph(shape, x, H * 0.52, 52, on ? GOLD : SIGNAL, on ? 1 : 0.4, 8); }); c.restore();
  } else if (!m.row && s > 0 && m.links < l.goal.links) {
    const r = makeRow(m); m.rows++; if (m.rows % l.jamEvery === 0) addJam({ gate: wanted(m), x: wanted(m).x, y: r.y });
  }
  if (l.mimics && s > 0 && m.show <= 0) { m.mimicIn -= s; if (m.mimicIn <= 0 && G.asteroids.filter((a) => a.kind === 'mimic').length < 3) { m.mimicIn = rand(1.7, 2.8); addMimic(); } }
  if (runRow(m, s, l.scroll * s * 60) === 'right') {
    m.links++; pop12(W / 2, G.targetY - 150, `LINK ${m.links} / ${l.goal.links}`, 32, 1.4, GREEN);
    if (m.links >= l.goal.links) {
      if (l.stations) { if (saveArtifact(12)) pop12(W / 2, H * 0.42, 'FIRST SIGNAL FOUND', 34, 2.6, GOLD); if (m.clean) { saveFeat('perfectPitch'); pop12(W / 2, H * 0.5, 'PERFECT PITCH: NOT ONE WRONG NODE', 27, 2.6, GOLD); } }
      G.levelDone = true;
    } else if (m.step >= m.seq.length) { m.round++; m.seq = l.seq[m.round % l.seq.length]; m.step = 0; m.show = 2.2; m.misses = 0; chime('life'); if (l.stations) pop12(W / 2, H * 0.36, `STATION ${m.round + 1} OF 3`, 34, 1.8, GOLD); }
  }
}
// Level 57: two beams, each turned twice by mirrors on its way to a dish.
const ROUTES = [{ from: [0, 0.2], mirrors: [[0.8, 0.24], [0.27, 0.42]], to: [0.54, 0.585] }, { from: [1, 0.2], mirrors: [[0.2, 0.24], [0.73, 0.42]], to: [0.46, 0.585] }];
const OFF = [0, 0.75, 1.6, -0.85];
function setRoutes(m) {
  m.routes = ROUTES.map((q, r) => ({ ...q, held: 0, done: false, mirrors: q.mirrors.map(([x, y], i) => ({ u: [x, y], step: [2, 3][(i + r) % 2], lock: false, spin: 0 })) }));
}
function runMirrors(m, l, s) {
  if (!m.routes) setRoutes(m);
  const W = canvas.width, H = canvas.height, P = ([u, v]) => [u * W, v * H]; m.hint = Math.max(0, m.hint - s);
  if (l.keyEvery && s > 0) { m.keyIn -= s; if (m.keyIn <= 0 && G.powerups.length < 3) { m.keyIn = l.keyEvery; G.powerups.push({ kind: 'echo', x: rand(0.2, 0.8) * W, y: -40, t: 0 }); } }
  m.routes.forEach((q, r) => {
    const live = r === m.route, pts = [P(q.from), ...q.mirrors.map((o) => P(o.u)), P(q.to)], jam = G.asteroids.find((a) => a.kind === 'jam' && a.route === r && !a.isDestroyed);
    if (r > m.route) { picture(W12.dish, ...pts[3], 130, 0, 0.35); return; }
    // Follow the beam as far as it really goes.
    const path = [pts[0]]; let home = true;
    for (let i = 0; i < 3; i++) {
      const a = pts[i], b = pts[i + 1], good = Math.atan2(b[1] - a[1], b[0] - a[0]), o = i ? q.mirrors[i - 1] : null;
      if (jam && jam.leg === i) { path.push([jam.x, jam.y]); home = false; break; }
      if (o && o.step % 4 !== 0 && !q.done) { const t = good + OFF[o.step % 4]; path.push([a[0] + Math.cos(t) * 1500, a[1] + Math.sin(t) * 1500]); home = false; break; }
      path.push(b);
    }
    const rgb = q.done ? GREEN : SIGNAL;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, a] of [[22, 0.16], [9, 0.5], [3, 1]]) { c.strokeStyle = w === 3 ? `rgba(240, 250, 255, ${q.done ? 0.6 : 1})` : `rgba(${rgb}, ${a * (q.done ? 0.6 : 1)})`; c.lineWidth = w; c.beginPath(); path.forEach((p) => c.lineTo(...p)); c.stroke(); } c.restore();
    if (live && m.hint > 0) { const i = q.mirrors.findIndex((o) => o.step % 4 !== 0); if (i >= 0) dotted(...pts[i + 1], ...pts[i + 2], GOLD, 0.95); }   // The Echo Key's preview.
    glow(...pts[3], 90, home ? GREEN : SIGNAL, home ? 0.7 : 0.25); picture(W12.dish, ...pts[3], 150);
    q.mirrors.forEach((o, i) => {
      const [x, y] = pts[i + 1], under = live && Math.abs(G.targetX - x) < 66, right = o.step % 4 === 0; if (Math.abs(G.targetX - x) > 96) o.lock = false;
      o.spin += (0 - o.spin) * Math.min(1, s * 8);
      if (live) G.laserPositions = G.laserPositions.filter((b) => {
        if (b.y < 0 || Math.hypot(b.x - x, b.y - y) > 58) return true;
        createExplosion(b.x, b.y, 7, 4, 8); if (!o.lock && !b.echo && !b.special && Math.abs(G.targetX - x) < 80) { o.step = (o.step + 1) % 4; o.lock = true; o.spin = 1; chime(o.step === 0 ? 'surge' : 'rapid'); }
        return false;
      });
      glow(x, y, 86, right ? GREEN : GOLD, under ? 0.6 : 0.3); picture(W12.mirror, x, y, 138, (o.step % 4) * 0.42 - 0.42 * o.spin);
      if (live) { c.save(); c.strokeStyle = `rgba(${right ? GREEN : o.lock ? RED : GOLD}, 0.9)`; c.lineWidth = 4; if (!right) c.setLineDash(o.lock ? [5, 12] : [18, 10]); c.beginPath(); c.arc(x, y, 80, 0, tau); c.stroke(); c.restore(); }
    });
    if (live && s > 0) {
      q.held = home ? q.held + s : 0;
      if (q.held > 0.7) { q.done = true; m.route++; chime('life'); addScore(500, pts[3][0], pts[3][1]); G.charge = Math.min(1, (G.charge || 0) + 0.3); pop12(W / 2, H * 0.66, `BEAM ${m.route} / ${l.goal.routes} HOME`, 32, 1.8, GREEN); if (m.route >= l.goal.routes) G.levelDone = true; }
      m.jamIn -= s;
      if (m.jamIn <= 0 && !jam && !q.done) { m.jamIn = 8.5; const leg = q.mirrors[0].step % 4 === 0 ? 1 : 0, a = pts[leg], b = pts[leg + 1], at = [a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5]; addJam({ route: r, leg, x: at[0], y: -90, home: at }); pop12(at[0], at[1] + 110, 'SIGNAL JAMMED', 24, 1.4, RED); }
    }
  });
}

// ---------------------------------------------------------------------------
// Loop (Mark XII)
// ---------------------------------------------------------------------------
const SPAN = 2;
export function recordShots(list) { const q = G.loop; if (q && q.t < SPAN) for (const l of list) if (!l.echo && !l.rocket) q.shots.push({ at: q.t, l: { x: l.x, y: l.y, vx: l.vx, vy: l.vy, dmg: l.dmg, power: l.power } }); }
export const startLoop = () => { G.loop = { t: 0, shots: [] }; };
function loop(s) {
  const q = G.loop; if (!q) return; const was = q.t; q.t += s;
  const turn = Math.floor(q.t / SPAN), k = (q.t % SPAN) / SPAN, rec = q.t < SPAN;
  if (s > 0 && !rec) for (const e of q.shots) for (const n of [1, 2]) { const at = e.at + n * SPAN; if (at > was && at <= q.t) G.laserPositions.push({ ...e.l, color: '#9cc2ff', echo: true }); }
  if (q.t > SPAN * 3) { G.loop = null; return; }
  if (!rec) for (const e of q.shots) if (Math.abs(e.at + turn * SPAN - q.t) < 0.12) glow(e.l.x, e.l.y, 26, SIGNAL, 0.4);
  c.save(); c.strokeStyle = `rgba(${rec ? GOLD : SIGNAL}, 0.9)`; c.lineWidth = 5; c.beginPath(); c.arc(G.targetX, G.targetY, shipSize().h * 0.62, -Math.PI / 2, -Math.PI / 2 + tau * k); c.stroke(); c.restore();
}
export function w12Counter() {
  const m = G.w12, l = cfg(); if (!m || m.kind === 'boss') return null;
  if (m.kind !== 'mirrors') drawOrder(m, orderY());   // Drawn with the HUD, so rocks never cover it.
  return m.kind === 'mirrors' ? [`Beams: ${Math.min(m.route, l.goal.routes)}/${l.goal.routes}`, '', false] : [`Links: ${m.links}/${l.goal.links}`, '', false];
}
