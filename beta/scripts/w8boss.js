// World 8's boss, Dockmaster: a construction gantry you can fly through.
//   Phase 1, Clamp: two of three lanes get stripes, then its jaws slam down
//     them. Take the clear lane and break one glowing shoulder hinge.
//   Phase 2, Spot Weld: the hinge's girder has fallen and is now your cover.
//     A dotted line follows you, locks, then burns. After each weld the cab
//     opens for a few seconds.
//   Phase 3, Launch Queue: tugs light up in two of three bays, then launch.
//     Take the empty one, fly up inside the frame and finish the cab.
// Each phase has its own share of the health bar, so none can be skipped.
import { G } from './state.js?v=202612200800';
import { canvas, ctx as c } from './canvas.js?v=202612200800';
import { hurtRocket } from './asteroids.js?v=202612200800';
import { createExplosion } from './effects.js?v=202612200800';
import { shipSize } from './ship.js?v=202612200800';
import { chime } from './sfx.js?v=202612200800';
import { drawRig, rigReady } from './w8rig.js?v=202612200800';
import { W8, boxesOf, castBeam, chevron, dotted, crashInto, drawBeam, drawPiece, nearBeam, pop, shipTouches, shotsHitPieces } from './w8.js?v=202612200800';

const GOLD = '255, 212, 113', RED = '255, 80, 80', tau = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const PART = [0.112, 0.49];   // Where phases 1 and 2 end on the health bar.
const size = () => Math.min(690, canvas.width * 0.94);
const top = () => 172 + (G.safeTop || 0);
const laneX = (i) => canvas.width * (i * 2 + 1) / 6;
const at = (boss, x, y) => [boss.fx + (x - 350) * size() / 700, top() + y * size() / 700];   // A spot in the frame's own picture (700 x 700).
const fresh = () => performance.now() < (G.safeUntil || 0);

export function startDockmaster(boss) {
  const b = boss.bodies[0];
  Object.assign(boss, { phase: 1, stage: 'enter', t: 0, fx: canvas.width / 2, drop: -size(), free: 0, round: 0, shielded: true, broken: 0, hinge: [0, 0], jaws: [0, 0], cover: null, aim: null, openFor: 0, tugs: [], contactCooldown: 2, glow: 0 });
  b.radius = size() * 0.1; b.x = boss.fx; b.y = top();
}
const stage = (boss, name) => { boss.stage = name; boss.t = 0; };
function pickFree(boss) {
  boss.round++;
  // Phase 1 sends you under a shoulder (the hinges are out there); later it's any bay.
  let f = boss.phase === 1 ? (boss.round % 2 ? 0 : 2) : Math.floor(Math.random() * 3);
  if (boss.phase === 3 && f === boss.free) f = (f + 1) % 3;
  boss.free = f;
}

export function updateDockmaster(boss, dt) {
  const s = dt / 60, b = boss.bodies[0], W = canvas.width, H = canvas.height;
  boss.t += s; boss.clock = (boss.clock || 0) + s;
  boss.fx = W / 2 + Math.sin(boss.clock * 0.5) * 14;
  boss.drop += (0 - boss.drop) * Math.min(1, 0.05 * dt);
  [b.x, b.y] = at(boss, 350, 268); b.y += boss.drop;
  boss.openFor = Math.max(0, boss.openFor - s);

  if (boss.stage === 'enter') { if (boss.t > 2.2) { pickFree(boss); stage(boss, 'warn'); pop(W / 2, H * 0.6, 'BREAK A GLOWING HINGE', 30, 2.4); } }
  else if (boss.phase === 1) {                                       // Clamp.
    if (boss.stage === 'warn') { if (boss.t > 1.5 && !fresh()) { stage(boss, 'slam'); chime('surge'); } }
    else if (boss.stage === 'slam') {
      const k = boss.t < 0.32 ? ease(boss.t / 0.32) : boss.t < 0.85 ? 1 : Math.max(0, 1 - (boss.t - 0.85) / 0.7);
      boss.jaws = [k, k];
      if (boss.t < 0.95 && s > 0) blocked(boss).forEach((x) => { if (Math.abs(G.targetX - x) < W / 6 - 16 && G.targetY > jawTop() && G.targetY < jawTop() + (H - 150 - jawTop()) * k + 70) hurtRocket(14); });
      if (boss.t > 1.6) { boss.jaws = [0, 0]; pickFree(boss); stage(boss, 'rest'); }
    } else if (boss.t > 0.8) stage(boss, 'warn');
  } else if (boss.phase === 2) {                                     // Spot Weld.
    const aimAt = () => Math.atan2(G.targetY - b.y, G.targetX - b.x);
    if (boss.stage === 'rest') { if (boss.t > 1.1) stage(boss, 'track'); }
    else if (boss.stage === 'track') { boss.aim = aimAt(); if (boss.t > 1.3) stage(boss, 'lock'); }
    else if (boss.stage === 'lock') { if (boss.t > 0.7) { stage(boss, 'burn'); chime('rapid'); } }
    else if (boss.stage === 'burn') {
      const end = castBeam(b.x, b.y + 40, boss.aim, 1800, boss.cover ? [boss.cover] : []); boss.beam = end;
      if (s > 0 && nearBeam(b.x, b.y + 40, end[0], end[1])) hurtRocket(14);
      if (boss.t > 0.9) { boss.beam = null; boss.openFor = 4.4; stage(boss, 'open'); }
    } else if (boss.stage === 'open' && boss.openFor <= 0) stage(boss, 'rest');
  } else {                                                           // Launch Queue.
    if (boss.stage === 'rest') { if (boss.t > 0.9) { pickFree(boss); stage(boss, 'queue'); } }
    else if (boss.stage === 'queue') { if (boss.t > 1.6 && !fresh()) { boss.tugs = blocked(boss).map((x) => ({ x, y: jawTop() - 120 })); stage(boss, 'launch'); chime('surge'); } }
    else if (boss.stage === 'launch') {
      boss.tugs = boss.tugs.filter((q) => { q.py = q.y; q.y += 15 * dt; if (s > 0 && shipTouches([[q.x - 56, q.y - 66, q.x + 56, q.y + 66]], 0, q.y - q.py)) hurtRocket(16); return q.y < H + 160; });
      if (!boss.tugs.length) { boss.openFor = 4.4; stage(boss, 'open'); if (!boss.told) { boss.told = true; pop(W / 2, H * 0.62, 'FLY UP INSIDE THE FRAME', 30, 2.2); } }
    } else if (boss.stage === 'open' && boss.openFor <= 0) stage(boss, 'rest');
  }
  // The fallen girder settles as cover.
  if (boss.cover && boss.cover.fall > 0) { boss.cover.fall -= s; boss.cover.y = H * 0.64 - ease(Math.max(0, boss.cover.fall)) * 340; }
  if (boss.cover) { shotsHitPieces([boss.cover]); crashInto([boss.cover]); solidCover(boss, dt); }
  boss.shipWas = [G.targetX, G.targetY];
}
// The fallen girder is solid to the ship too: it stops you and you slide along
// it, with no damage. Checked along the whole move, so a fast swipe can't jump
// through. It never traps you: if it settles on top of the ship, it eases you out.
function solidCover(boss, dt) {
  if (G.wreck || boss.cover.fall > 0.05 || !boss.shipWas || dt <= 0) return;
  const all = boxesOf(boss.cover); if (!all.length) return;
  const { w, h } = shipSize(), rx = w * 0.3, ry = h * 0.4;
  const L = Math.min(...all.map((q) => q[0])) - rx, T = Math.min(...all.map((q) => q[1])) - ry, R = Math.max(...all.map((q) => q[2])) + rx, B = Math.max(...all.map((q) => q[3])) + ry;
  const [px, py] = boss.shipWas, x = G.targetX, y = G.targetY, e = 0.01;
  if (px > L + e && px < R - e && py > T + e && py < B - e) {   // Caught inside: out by the nearest side.
    const step = 9 * dt, out = [[px - L, -1, 0], [R - px, 1, 0], [py - T, 0, -1], [B - py, 0, 1]].filter(([d, ax]) => !ax || (ax < 0 ? L > rx : R < canvas.width - rx)).sort((a, b) => a[0] - b[0])[0];
    G.targetX = px + out[1] * Math.min(step, out[0] + 0.02); G.targetY = py + out[2] * Math.min(step, out[0] + 0.02); return;
  }
  // When does this move cross into the girder, and through which side?
  const span = (p, q, a, b) => { const d = q - p; if (Math.abs(d) < 1e-6) return p > a && p < b ? [-1, 2] : [2, -1]; const s = (a - p) / d, t = (b - p) / d; return s < t ? [s, t] : [t, s]; };
  const sx = span(px, x, L, R), sy = span(py, y, T, B), enter = Math.max(sx[0], sy[0]), leave = Math.min(sx[1], sy[1]);
  if (enter >= leave || enter > 1 || leave <= 0 || enter < -1e-3) return;
  if (sx[0] > sy[0]) G.targetX = x > px ? L : R; else G.targetY = y > py ? T : B;   // Stop on that side; the rest of the move slides along it.
  if (Math.random() < 0.22 && Math.hypot(x - px, y - py) > 2) createExplosion(clamp(G.targetX, L + rx, R - rx), clamp(G.targetY, T + ry, B - ry), 5, 3, 8);   // A few sparks where it scrapes.
}
const jawTop = () => top() + size() * 0.9;
const blocked = (boss) => [0, 1, 2].filter((i) => i !== boss.free).map(laneX);

// Is the ship touching the frame itself?
export function dockmasterTouch(boss) {
  if (boss.stage === 'enter' || fresh()) return false;
  const box = (x0, y0, x1, y1) => [...at(boss, x0, y0), ...at(boss, x1, y1)], boxes = [box(70, 60, 630, 200)];
  if (boss.broken !== 1) boxes.push(box(30, 225, 190, 620));
  if (boss.broken !== 2) boxes.push(box(510, 225, 670, 620));
  return shipTouches(boxes);
}
const insideFrame = (boss) => Math.abs(G.targetX - boss.fx) < size() * 0.24 && G.targetY < top() + size() * 1.02;
// A laser against the boss. hurt(n) takes n off its health. True: the laser is used up.
export function dockmasterShot(boss, l, hurt) {
  if (boss.stage === 'enter') return false;
  const b = boss.bodies[0], dmg = l.dmg || 1, done = boss.currentHits / boss.hitsRequired;
  const take = (n, limit) => { const room = limit * boss.hitsRequired - boss.currentHits; if (room > 0) hurt(Math.min(n, room + 0.001)); };
  if (boss.phase === 1) {
    for (const i of [0, 1]) {
      const [x, y] = at(boss, i ? 636 : 64, 238);
      if (Math.hypot(l.x - x, l.y - y) > size() * 0.095) continue;
      createExplosion(l.x, l.y, 16, 7, 12); boss.hinge[i] = 1;
      take(dmg, PART[0]);
      if (boss.currentHits >= PART[0] * boss.hitsRequired - 0.01) breakHinge(boss, i);
      return true;
    }
  } else if (Math.hypot(l.x - b.x, l.y - b.y) < b.radius) {
    const open = boss.openFor > 0, share = boss.phase === 3 ? (insideFrame(boss) ? 1 : 0.25) : 1;
    createExplosion(l.x, l.y, open ? 18 : 6, open ? 8 : 4, 10);
    if (open) { take(dmg * share, boss.phase === 2 ? PART[1] : 1.01); if (boss.phase === 2 && boss.currentHits >= PART[1] * boss.hitsRequired - 0.01) lastPhase(boss); }
    return true;
  }
  return done >= 0 && l.y < at(boss, 0, 190)[1] && Math.abs(l.x - boss.fx) < size() * 0.4;   // The top beam stops the rest.
}
function breakHinge(boss, i) {
  boss.broken = i + 1; boss.phase = 2; boss.jaws = [0, 0]; stage(boss, 'rest');
  const W = canvas.width, [x, y] = at(boss, i ? 600 : 100, 420);
  createExplosion(x, y, 90, 60, 24); G.shake = Math.max(G.shake || 0, 16); chime('surge');
  boss.cover = { key: i ? 'girderR' : 'girderL', x: i ? W * 0.72 : W * 0.28, y: y, k: 0.36, turn: true, whole: true, fall: 1 };
  pop(W / 2, canvas.height * 0.5, 'HIDE BEHIND IT, THEN COME OUT AND FIRE', 30, 2.4);
}
function lastPhase(boss) {
  boss.phase = 3; boss.openFor = 0; boss.beam = null; stage(boss, 'rest'); G.shake = Math.max(G.shake || 0, 14); chime('surge');
  if (boss.cover) { createExplosion(boss.cover.x, boss.cover.y, 80, 40, 20); boss.cover = null; }
}

export function drawDockmaster(boss) {
  const S = size(), x0 = boss.fx - S / 2, y0 = top() + boss.drop, b = boss.bodies[0], now = performance.now() / 1000, W = canvas.width, H = canvas.height;
  // Lanes about to be hit: stripes of chevrons, with two ticks.
  if ((boss.phase === 1 && boss.stage === 'warn') || boss.stage === 'queue') {
    const k = boss.t / (boss.phase === 1 ? 1.5 : 1.6), tick = 0.35 + 0.65 * Math.abs(Math.sin(k * tau));
    blocked(boss).forEach((x) => {
      // (Soft at the edges and never solid, however long the wait.)
      const a = 0.1 + 0.16 * Math.min(1, k), half = W / 6 - 10, g = c.createLinearGradient(x - half, 0, x + half, 0); for (const [at, u] of [[0, 0], [0.18, 1], [0.5, 0.45], [0.82, 1], [1, 0]]) g.addColorStop(at, `rgba(255, 120, 40, ${a * u})`);
      c.save(); c.fillStyle = g; c.fillRect(x - half, jawTop() - 20, half * 2, H);
      const im = W8.lane, lw = 92, lh = lw * 1024 / 222; c.beginPath(); c.rect(x - half - lw, jawTop() - 20, (half + lw) * 2, H); c.clip(); c.globalAlpha = 0.45 + 0.55 * tick;   // Hazard lights down both sides, running the way the claw will.
      if (im.naturalWidth) for (const e of [-1, 1]) for (let y = jawTop() - 20 - lh + ((now * 260) % lh); y < H; y += lh) c.drawImage(im, x + e * (half - 14) - lw / 2, y, lw, lh + 1);
      c.restore();
      for (let y = jawTop() + 20; y < H - 150; y += 120) chevron(x, y + ((now * 160) % 120), 74, Math.PI, tick * 0.85);
      if (boss.stage === 'queue') { c.save(); c.globalAlpha = 0.35 + 0.5 * k; c.translate(x, jawTop() - 60); c.rotate(Math.PI); c.drawImage(W8.tug, -78, -78, 156, 156); c.restore(); }
    });
  }
  // The frame (without a broken arm).
  const part = (sx, sy, sw, sh) => c.drawImage(W8.boss, sx, sy, sw, sh, x0 + sx * S / 700, y0 + sy * S / 700, sw * S / 700, sh * S / 700);
  const rig = rigReady(), k1 = S / 700;
  if (rig) drawRig(boss, x0, y0, k1, now, (side) => {
    const i = side === 'L' ? 0 : 1, k = boss.phase === 1 ? boss.jaws[i] : 0; if (!(k > 0.02)) return null;
    const mid = side === 'L' ? 27 : -27;   // (The claw's middle is a little inside its joint.)
    return { x: (blocked(boss)[i] - x0) / k1 - mid, y: (H - 150 - y0) / k1 - 67, across: Math.min(1, k * 4), down: k };
  });
  else if (!boss.broken) part(0, 0, 700, 700);
  else { part(0, 0, 700, 262); if (boss.broken === 1) part(350, 262, 350, 438); else part(0, 262, 350, 438); }
  if (boss.broken) { const [hx, hy] = at(boss, boss.broken === 1 ? 70 : 630, 265); if (Math.random() < 0.3) createExplosion(hx, hy, 8, 3, 8); }
  // Hinges glow while they can be broken.
  if (boss.phase === 1) for (const i of [0, 1]) {
    const [x, y] = at(boss, i ? 636 : 64, 238), hit = boss.hinge[i]; boss.hinge[i] = Math.max(0, hit - 0.08);
    c.save(); c.globalCompositeOperation = 'lighter'; const r = S * 0.11, g = c.createRadialGradient(x, y + boss.drop, 0, x, y + boss.drop, r); g.addColorStop(0, `rgba(255, ${hit > 0 ? 240 : 150}, ${hit > 0 ? 200 : 50}, ${0.55 + 0.25 * Math.sin(now * 8)})`); g.addColorStop(1, 'rgba(255, 120, 30, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y + boss.drop, r, 0, tau); c.fill(); c.restore();
  }
  // The cab: dark glass while shut, bright and ringed while open.
  const open = boss.openFor > 0, z = S * 0.4;
  if (open) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, z * 0.6); g.addColorStop(0, `rgba(${GOLD}, 0.75)`); g.addColorStop(1, `rgba(${GOLD}, 0)`); c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, z * 0.6, 0, tau); c.fill(); c.restore(); }
  c.save(); c.translate(b.x, b.y); if (!open && boss.phase > 1) c.globalAlpha = 0.85; c.drawImage(W8.cab, -z / 2, -z / 2, z, z);
  if (b.flash > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = b.flash / 14; c.drawImage(W8.cab, -z / 2, -z / 2, z, z); b.flash--; } c.restore();
  if (open) { c.save(); c.strokeStyle = `rgba(${GOLD}, 0.9)`; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, b.radius * 1.25, -Math.PI / 2, -Math.PI / 2 + tau * Math.min(1, boss.openFor / (4.4))); c.stroke(); c.restore(); }
  // Jaws: at the ends of the arms, slamming down the two striped lanes.
  if (boss.phase === 1 && !rig) blocked(boss).forEach((x, i) => {   // (Only until the jointed arms have loaded.)
    const k = boss.jaws[i], [hx, hy] = at(boss, i ? 592 : 108, 640), go = Math.min(1, k * 4), jx = hx + (x - hx) * go, jy = hy + boss.drop + (H - 150 - hy) * k, q = S * 0.62;
    if (k > 0.02) { c.save(); c.strokeStyle = 'rgba(120, 110, 95, 0.95)'; c.lineWidth = 26; c.beginPath(); c.moveTo(hx, hy); c.lineTo(jx, hy + 40 * go); c.lineTo(jx, jy); c.stroke(); c.strokeStyle = `rgba(${GOLD}, 0.9)`; c.lineWidth = 6; c.stroke(); c.restore(); }
    c.save(); c.translate(jx, jy); c.rotate(i ? -Math.PI / 2 : Math.PI / 2); c.drawImage(i ? W8.jawL : W8.jawR, -q / 2, -q / 2, q, q); c.restore();
  });
  if (boss.cover) drawPiece(boss.cover);
  // The welding line: follows you, locks red, then burns.
  if (boss.stage === 'track' || boss.stage === 'lock') { const e = castBeam(b.x, b.y + 40, boss.aim ?? Math.PI / 2, 1800, boss.cover ? [boss.cover] : []); dotted(b.x, b.y + 40, e[0], e[1], boss.stage === 'lock' ? RED : GOLD, boss.stage === 'lock' ? 1 : 0.7); }
  if (boss.beam) drawBeam(b.x, b.y + 40, boss.beam[0], boss.beam[1], Math.min(1, boss.t * 9, (0.95 - boss.t) * 7));
  boss.tugs.forEach((q) => { c.save(); c.translate(q.x, q.y); c.rotate(Math.PI); c.drawImage(W8.tug, -82, -82, 164, 164); c.restore(); });
}
