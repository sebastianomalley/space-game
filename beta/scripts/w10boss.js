// World 10's boss, The Borer: a wedge-shaped cutter behind three drill collars.
//   Every strike works the same way: a punch mark follows you, locks red, then
//   the drill slams down that lane. Lure it onto the glowing fault, step
//   aside, and the strike cracks a collar: its shaft is open for a while.
//   Phase 1, Bore: just the drill and the fault.
//   Phase 2, Crush: two rams close in first. Shoot one of the brittle stops
//     or the fault stays covered.
//   Phase 3, Tailings: slag fills two of three lanes and the cool lane moves
//     one step at a time. A second lane cools before each strike, so there is
//     always somewhere to step.
// Broken collars stay broken, and each phase has its own share of the health bar.
import { G } from './state.js?v=202612200700';
import { canvas, ctx as c } from './canvas.js?v=202612200700';
import { hurtRocket } from './asteroids.js?v=202612200700';
import { createExplosion } from './effects.js?v=202612200700';
import { chime } from './sfx.js?v=202612200700';
import { shipSize } from './ship.js?v=202612200700';
import { dotted, shipTouches } from './w8.js?v=202612200700';
import { glow9 as glow, picture } from './w9.js?v=202612200700';
import { COPPER, HOT, RED, W10, drawRivet, pop10 } from './w10.js?v=202612200700';

const tau = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const PART = [0.33, 0.66], STOP = 8, TRACK = 1.5, LOCK = 0.95, OPEN = [5, 5, 6.5];
const size = () => Math.min(540, canvas.width * 0.76);
const field = () => Math.min(canvas.width, 760);               // The lanes, centered on wide screens.
const laneW = () => field() / 3, laneX = (i) => canvas.width / 2 + (i - 1) * laneW();
const faultY = () => canvas.height * 0.72, floor = () => canvas.height - 120;
const fresh = () => performance.now() < (G.safeUntil || 0);
const stage = (boss, n) => { boss.stage = n; boss.t = 0; };
const newFault = (boss) => { let f; do f = Math.floor(Math.random() * 3); while (f === boss.fault); boss.fault = f; };

export function startBorer(boss) {
  Object.assign(boss, { phase: 1, stage: 'enter', t: 0, drop: -650, openFor: 0, fault: 1, punch: null, drill: 0, rams: [0, 0], stops: null, cool: [0, 1, 2], heat: [0, 0, 0], shifts: 0, shielded: true, contactCooldown: 2, rattle: 0, lane: 1 });
  const b = boss.bodies[0]; b.radius = size() * 0.15; b.x = canvas.width / 2; b.y = -200;
}
export function updateBorer(boss, dt) {
  const s = dt / 60, b = boss.bodies[0], W = canvas.width, H = canvas.height, S = size();
  boss.t += s; boss.clock = (boss.clock || 0) + s;
  boss.drop += (0 - boss.drop) * Math.min(1, 0.045 * dt); boss.rattle = Math.max(0, boss.rattle - s * 2);
  const goX = boss.stage === 'strike' || boss.stage === 'lock' ? boss.punch : boss.stage === 'track' ? G.targetX : W / 2 + Math.sin(boss.clock * 0.5) * W * 0.05;
  boss.bx = (boss.bx ?? W / 2) + clamp(goX - (boss.bx ?? W / 2), -7, 7) * dt * (boss.stage === 'lock' ? 1.6 : 0.7);
  boss.bx = clamp(boss.bx, S * 0.3, W - S * 0.3);
  boss.cy = 165 + (G.safeTop || 0) + S * 0.48 + boss.drop;
  b.x = boss.bx; b.y = boss.cy + S * 0.22;                          // The shaft, in the nose behind the drill.
  boss.openFor = Math.max(0, boss.openFor - s);

  if (boss.stage === 'enter') { if (boss.t > 2.4) { newFault(boss); stage(boss, 'track'); pop10(W / 2, H * 0.55, 'LURE THE DRILL ONTO THE FAULT', 28, 2.6); } }
  else if (boss.stage === 'open') { if (boss.openFor <= 0) begin(boss); }
  else if (boss.stage === 'rest') { if (boss.t > 0.9 && !fresh()) begin(boss); }
  else if (boss.stage === 'rams') rams(boss, s);
  else if (boss.stage === 'shift') { if (boss.t > 2.6) { if (++boss.shifts < 2) { moveCool(boss); boss.t = 0; } else { boss.fault = boss.lane; const n = boss.lane === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1; boss.cool = [boss.lane, n]; stage(boss, 'track'); } } }
  else if (boss.stage === 'track') { boss.punch = clamp(G.targetX, laneX(0) - laneW() * 0.4, laneX(2) + laneW() * 0.4); if (boss.t > TRACK) { stage(boss, 'lock'); chime('rapid'); } }
  else if (boss.stage === 'lock') { if (boss.t > LOCK) { stage(boss, 'strike'); chime('surge'); } }
  else if (boss.stage === 'strike') {
    const k = boss.t < 0.18 ? ease(boss.t / 0.18) : boss.t < 0.75 ? 1 : Math.max(0, 1 - (boss.t - 0.75) / 0.5); boss.drill = k;
    if (s > 0 && boss.t < 0.85 && Math.abs(G.targetX - boss.punch) < 58 + shipSize().w * 0.27 && G.targetY > boss.cy + S * 0.3) hurtRocket(18);
    if (!boss.landed && boss.t > 0.18) {
      boss.landed = true; G.shake = Math.max(G.shake || 0, 18); createExplosion(boss.punch, floor(), 70, 40, 22);
      if (Math.abs(boss.punch - laneX(boss.fault)) < laneW() * 0.46) { boss.hitFault = true; createExplosion(laneX(boss.fault), faultY(), 100, 60, 24); } else { boss.hitFault = false; pop10(W / 2, H * 0.5, 'MISSED THE FAULT', 24); }
    }
    if (boss.t > 1.25) {
      boss.landed = false; boss.drill = 0;
      if (boss.hitFault) { if ((boss.broken || 0) < boss.phase) { boss.broken = boss.phase; pop10(W / 2, H * 0.5, `COLLAR ${boss.phase} BROKEN  ·  FIRE INTO THE SHAFT`, 26, 2); } boss.openFor = OPEN[boss.phase - 1]; boss.cool = [0, 1, 2]; stage(boss, 'open'); } else stage(boss, 'rest');
    }
  }
  // Slag heats and cools smoothly, with a glow before it can burn.
  const hotNow = boss.phase === 3 && !['rest', 'open', 'enter'].includes(boss.stage);
  boss.heat = boss.heat.map((h, i) => clamp(h + (hotNow && !boss.cool.includes(i) ? s / 1.1 : -s * 2), 0, 1));
  if (s > 0) boss.heat.forEach((h, i) => { if (h >= 1 && Math.abs(G.targetX - laneX(i)) < laneW() * 0.5 - shipSize().w * 0.3 && G.targetY > boss.cy + S * 0.35) hurtRocket(10); });
  if (boss.stage === 'rest' || boss.stage === 'open') boss.cool = [0, 1, 2];
  G.w8ShipX = G.targetX; G.w8ShipY = G.targetY;
}
// What comes before a strike, by phase.
function begin(boss) {
  boss.openFor = 0; boss.punch = null;
  if (boss.phase === 1) { newFault(boss); stage(boss, 'track'); }
  else if (boss.phase === 2) { boss.fault = Math.floor(Math.random() * 3); boss.stops = [0, 1].map(() => ({ hits: 0, flash: 0 })); boss.snapped = -1; boss.ramY = faultY(); stage(boss, 'rams'); }
  else { boss.shifts = 0; boss.fault = -1; boss.lane = clamp(Math.round((G.targetX - canvas.width / 2) / laneW()) + 1, 0, 2); boss.cool = [boss.lane]; stage(boss, 'shift'); }
}
function moveCool(boss) { const o = boss.lane; boss.lane = o === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1; boss.cool = [boss.lane]; }
// Rams: left, then right. Breaking a stop sends that ram home and bares the fault.
const ramReach = (boss, i) => { const full = field() / 2 - shipSize().w * 1.04; return full * (boss.rams[i] || 0); };
const stopAt = (i) => [canvas.width / 2 + (i ? 1 : -1) * field() * 0.4, canvas.height * 0.5];
function rams(boss, s) {
  const W = canvas.width;
  for (const i of [0, 1]) {
    const q = boss.stops[i], t = boss.t - 1.3 - i * 0.5;                 // 1.3 s of warning, then one after the other.
    const want = boss.snapped === i ? 0 : t < 0 ? 0 : boss.t > 5.4 ? 0 : ease(Math.min(1, t / 0.5));
    boss.rams[i] += clamp(want - boss.rams[i], -s * 2.2, s * 2.4);
    const [x, y] = stopAt(i);
    if (boss.snapped < 0 && boss.t < 5.2) G.laserPositions = G.laserPositions.filter((l) => { if (Math.hypot(l.x - x, l.y - y) > 46 || boss.snapped >= 0) return true; q.hits += l.power || 1; q.flash = 1; createExplosion(l.x, l.y, 9, 5, 10); if (q.hits >= STOP) { boss.snapped = i; createExplosion(x, y, 60, 40, 20); chime('surge'); pop10(W / 2, canvas.height * 0.44, 'STOP BROKEN  ·  FAULT EXPOSED', 24, 1.8); G.charge = Math.min(1, (G.charge || 0) + 0.2); } return false; });
  }
  if (s > 0) {
    const h = 64, L = W / 2 - field() / 2, R = W / 2 + field() / 2, boxes = [];
    if (boss.rams[0] > 0.03) boxes.push([-100, boss.ramY - h, L + ramReach(boss, 0), boss.ramY + h]);
    if (boss.rams[1] > 0.03) boxes.push([R - ramReach(boss, 1), boss.ramY - h, W + 100, boss.ramY + h]);
    if (boxes.length && !fresh() && shipTouches(boxes)) hurtRocket(14);
  }
  if (boss.snapped >= 0 && boss.t > 2.6) { boss.backing = true; if (boss.t < 5.4) boss.t = 5.4; }
  if (boss.t > 5.4 && boss.rams[0] < 0.03 && boss.rams[1] < 0.03) { boss.rams = [0, 0]; boss.backing = false; if (boss.snapped >= 0) stage(boss, 'track'); else { pop10(W / 2, canvas.height * 0.5, 'SHOOT A STOP', 26); stage(boss, 'rest'); } }
}
export function borerTouch(boss) { if (boss.stage === 'enter' || fresh()) return false; const S = size(), dy = G.targetY - boss.cy, k = clamp((dy + S * 0.1) / (S * 0.58), 0, 1); return dy < S * 0.52 && Math.abs(G.targetX - boss.bx) < S * 0.46 * (1 - k) + 34; }
export function borerShot(boss, l, hurt) {
  const b = boss.bodies[0]; if (boss.stage === 'enter') return false;
  if (Math.hypot(l.x - b.x, l.y - b.y) < b.radius) {
    if (G.rivet === 'ready') { G.rivet = null; boss.rivet = performance.now() + 1000; chime('shield'); }
    const riv = boss.rivet && performance.now() > boss.rivet && performance.now() < boss.rivet + 4000, ok = boss.openFor > 0 || riv;
    createExplosion(l.x, l.y, ok ? 20 : 6, ok ? 8 : 4, 11);
    if (ok) {
      const limit = boss.phase < 3 ? PART[boss.phase - 1] : 1.01, room = limit * boss.hitsRequired - boss.currentHits;
      if (room > 0) hurt(Math.min((l.dmg || 1) * (riv && boss.openFor > 0 ? 1.6 : riv ? 0.5 : 1), room + 0.001));
      if (boss.phase < 3 && boss.currentHits >= limit * boss.hitsRequired - 0.01) {
        boss.broken = boss.phase; boss.phase++; boss.openFor = 0; boss.rams = [0, 0]; boss.drill = 0; boss.landed = false; boss.cool = [0, 1, 2]; stage(boss, 'rest'); G.shake = Math.max(G.shake || 0, 16); createExplosion(b.x, b.y, 90, 60, 24); chime('surge');
        pop10(canvas.width / 2, canvas.height * 0.5, boss.phase === 2 ? 'SHOOT A STOP BEFORE THE RAMS CLOSE' : 'FOLLOW THE COOL LANE', 26, 2.4);
      }
    }
    return true;
  }
  return l.y < boss.cy && Math.abs(l.x - boss.bx) < size() * 0.42;
}

// The piston rod picture, end to end, from (x0, y0) to (x1, y1).
function rod(x0, y0, x1, y1, w, slide = 0) {
  const L = Math.hypot(x1 - x0, y1 - y0), img = W10.rod; if (L < 2 || !img.naturalWidth) return;
  const k = w / 72, tw = img.naturalWidth * k, th = img.naturalHeight * k;
  c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); c.beginPath(); c.rect(-tw / 2, 0, tw, L); c.clip();
  for (let q = (slide % th) - th; q < L; q += th) c.drawImage(img, -tw / 2, q, tw, th + 1);
  c.restore();
}
// A danger area: bright at its edges, clear in the middle, soft all round.
function danger(x, y, w, h, a, across = true) {
  const g = across ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h); for (const [at, u] of [[0, 0], [0.14, 1], [0.5, 0.35], [0.86, 1], [1, 0]]) g.addColorStop(at, `rgba(${RED}, ${a * u})`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
}

export function drawBorer(boss) {
  const S = size(), W = canvas.width, H = canvas.height, b = boss.bodies[0], now = performance.now() / 1000, open = boss.openFor > 0, top = boss.cy + S * 0.3;
  // Slag: a warning glow first, then molten rock pouring down the lane.
  boss.heat.forEach((h, i) => {
    if (h <= 0.01) return; const x = laneX(i), w = laneW() - 14, hot = h >= 1;
    c.save(); c.beginPath(); c.rect(x - w / 2, top, w, H - top); c.clip();
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, `rgba(90, 14, 0, ${0.75 * h})`); g.addColorStop(0.5, `rgba(255, ${hot ? 120 : 70}, 20, ${(hot ? 0.75 : 0.3) * h})`); g.addColorStop(1, `rgba(90, 14, 0, ${0.75 * h})`); c.fillStyle = g; c.fillRect(x - w / 2, top, w, H);
    if (hot) for (let y = top - 300 + (now * 420) % 250; y < H + 200; y += 250) picture(W10.flow, x, y, w * 1.25, 0.25, 0.95);
    c.restore();
    if (!hot) danger(x - w / 2, top, w, H - top + 20, 0.45 + 0.35 * Math.sin(now * 16));
  });
  if (boss.phase === 3 && boss.stage === 'shift') { const x = laneX(boss.lane); c.save(); c.strokeStyle = 'rgba(150, 220, 255, 0.7)'; c.lineWidth = 5; c.strokeRect(x - laneW() / 2 + 8, top, laneW() - 16, H); c.restore(); }
  // The fault to lure it onto (covered while the rams are in play).
  const covered = boss.stage === 'rams' && boss.snapped < 0;
  if (boss.fault >= 0 && ['track', 'lock', 'strike', 'rams'].includes(boss.stage) && !covered) {
    const x = laneX(boss.fault), y = faultY(), beat = 0.6 + 0.4 * Math.sin(now * 6); glow(x, y, 130, HOT, 0.35 + 0.3 * beat); picture(W10.seam, x, y, 190, 0.2);
    c.save(); c.strokeStyle = 'rgba(245, 240, 230, 0.75)'; c.lineWidth = 4; c.setLineDash([14, 12]); c.beginPath(); c.ellipse(x, y, laneW() * 0.44, 92, 0, 0, tau); c.stroke(); c.restore();
  }
  // The punch mark.
  if (boss.punch !== null && (boss.stage === 'track' || boss.stage === 'lock')) {
    const locked = boss.stage === 'lock', rgb = locked ? RED : COPPER, y = locked ? faultY() : G.targetY, k = boss.t / (locked ? LOCK : TRACK);
    if (locked) { danger(boss.punch - 66, top, 132, H - top, 0.3 + 0.35 * Math.min(1, k)); }
    dotted(boss.punch, top, boss.punch, H, rgb, locked ? 1 : 0.6);
    c.save(); c.strokeStyle = `rgb(${rgb})`; c.lineWidth = 6; const r = locked ? 58 : 100 - 42 * k; c.beginPath(); c.arc(boss.punch, y, r, 0, tau); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.beginPath(); c.moveTo(boss.punch + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14)); c.lineTo(boss.punch + Math.cos(a) * (r + 16), y + Math.sin(a) * (r + 16)); c.stroke(); } c.restore();
  }
  // Rams and their stops.
  if (boss.stage === 'rams') {
    const L = W / 2 - field() / 2, R = W / 2 + field() / 2, y = boss.ramY;
    for (const i of [0, 1]) {
      const side = i ? -1 : 1, edge = i ? R : L, len = ramReach(boss, i), x = edge + side * len, full = field() / 2 - shipSize().w * 1.04;
      if (boss.t < 1.3 + i * 0.5 && boss.snapped !== i) { const a = 0.5 + 0.5 * Math.sin(boss.t * 14); danger(Math.min(edge, edge + side * full), y - 70, full, 140, 0.3 + 0.4 * a, false); }
      if (len > 4) { rod(x - side * 40, y, edge - side * 60, y, 68); c.save(); c.translate(x - side * 118, y); c.rotate(side > 0 ? -Math.PI / 2 : Math.PI / 2); c.drawImage(W10.ram, -190, -190, 380, 380); c.restore(); }
      if (boss.snapped < 0 && boss.t < 5.2) {
        const [sx, sy] = stopAt(i), q = boss.stops[i]; glow(sx, sy, 80, HOT, 0.45 + 0.25 * Math.sin(now * 8)); picture(W10.collar, sx, sy, 150, now * 0.6);
        c.save(); c.lineWidth = 7; c.strokeStyle = `rgb(${HOT})`; c.beginPath(); c.arc(sx, sy, 52, -Math.PI / 2, -Math.PI / 2 + tau * q.hits / STOP); c.stroke(); c.restore();
      }
    }
  }
  // The drill on its shaft, slamming down the locked lane.
  if (boss.drill > 0.01) {
    const y = top + (floor() - top) * boss.drill, x = boss.punch; rod(x, top - 60, x, y - 50, 60, now * 600);
    picture(W10.drill, x + Math.sin(now * 90) * 3, y - 60, 330);
  }
  const shake = boss.stage === 'lock' || boss.stage === 'strike' ? Math.sin(now * 80) * 3 : 0;
  c.save(); c.translate(boss.bx + shake, boss.cy); c.drawImage(W10.boss, -S / 2, -S / 2, S, S); c.restore();
  // Collars still holding, one inside the other; the shaft shows when open.
  if (open) { glow(b.x, b.y, b.radius * 1.9, HOT, 0.6); c.save(); c.fillStyle = '#1a0a06'; c.beginPath(); c.arc(b.x, b.y, b.radius * 0.8, 0, tau); c.fill(); const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.radius * 0.8); g.addColorStop(0, '#fff3c8'); g.addColorStop(0.5, `rgb(${HOT})`); g.addColorStop(1, 'rgba(200, 50, 0, 0)'); c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, b.radius * 0.8, 0, tau); c.fill(); c.strokeStyle = `rgb(${HOT})`; c.lineWidth = 6; c.beginPath(); c.arc(b.x, b.y, b.radius * 1.2, -Math.PI / 2, -Math.PI / 2 + tau * Math.min(1, boss.openFor / OPEN[boss.phase - 1])); c.stroke(); c.restore(); }
  else for (let i = boss.broken || 0; i < 3; i++) picture(W10.collar, b.x, b.y, S * (0.62 - i * 0.14), now * (i % 2 ? -0.5 : 0.5));
  if (b.flash > 0) { glow(b.x, b.y, b.radius * 1.5, '255, 255, 230', b.flash / 12); b.flash--; }
  if (boss.rivet) drawRivet(Object.assign({ x: b.x, y: b.y }, { rivet: boss.rivet }));
}
