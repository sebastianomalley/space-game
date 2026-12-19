// World 11's boss, The Dust Walker: a six-legged crawler marching on the city.
//   Phase 1, Footfall: three shadows tighten into footprints, then the legs
//     land. Only the landing hurts. After three rounds it catches its breath
//     and the heat tower comes up.
//   Phase 2, Sand Curtain: two walls of dust roll down, each with one blue
//     arch. Follow the arch; the trench beyond makes it stumble.
//   Phase 3, Siege: a line points at one dome and a mortar shell falls. Shoot
//     two shells down and the walker kneels. Keep a dome lit.
// Each phase has its own share of the health bar.
import { G } from './state.js?v=202612200600';
import { canvas, ctx as c } from './canvas.js?v=202612200600';
import { hurtRocket, fireEnemyShot } from './asteroids.js?v=202612200600';
import { createExplosion } from './effects.js?v=202612200600';
import { chime } from './sfx.js?v=202612200600';
import { shipSize } from './ship.js?v=202612200600';
import { dotted } from './w8.js?v=202612200600';
import { glow9 as glow, picture } from './w9.js?v=202612200600';
import { BLUE, CORAL, DUST, RED, W11, drawDomes, hitDome, litDomes, pop11 } from './w11.js?v=202612200600';

const tau = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const PART = [0.32, 0.64], FOOT = 98, STEP = 1.25, SHELL_HP = 5;
const size = () => Math.min(580, canvas.width * 0.82);
const fresh = () => performance.now() < (G.safeUntil || 0);
const stage = (b, n) => { b.stage = n; b.t = 0; };

export function startWalker(boss) {
  Object.assign(boss, { phase: 1, stage: 'enter', t: 0, clock: 0, drop: -640, openFor: 0, marks: [], round: 0, walls: [], shell: null, caught: 0, shielded: true, contactCooldown: 2, fire: 2.5 });
  const b = boss.bodies[0]; b.radius = size() * 0.14; b.x = canvas.width / 2; b.y = -240;
}
const expose = (boss, secs) => { boss.openFor = secs; boss.openMax = secs; stage(boss, 'open'); chime('surge'); G.charge = Math.min(1, (G.charge || 0) + 0.15); pop11(canvas.width / 2, canvas.height * 0.58, 'HIT THE TOWER', 30, 1.6, BLUE); };
function plant(boss) {                                        // One footprint where you are, two where you might go.
  const W = canvas.width, H = canvas.height, low = H * 0.55, x = G.targetX;
  boss.marks = [[x, G.targetY], [x < W / 2 ? x + W * 0.36 : x - W * 0.36, clamp(G.targetY + (Math.random() - 0.5) * 220, low, H - 220)], [W * (0.15 + 0.7 * Math.random()), low + Math.random() * (H * 0.28)]].map(([mx, my]) => ({ x: clamp(mx, 70, W - 70), y: clamp(my, low - 60, H - 190) }));
}
function raise(boss, n) {                                     // A curtain of dust with one way through.
  const W = canvas.width, at = [0.26, 0.72, 0.46, 0.8, 0.2][(boss.round * 2 + n) % 5] * W;
  boss.walls.push({ y: boss.bodies[0].y + size() * 0.3, at, x: at, ph: Math.random() * 6, wait: 0.9 + n * 1.25, hit: false });
}

export function updateWalker(boss, dt) {
  const s = dt / 60, b = boss.bodies[0], W = canvas.width, H = canvas.height, m = G.w11; if (!m) return;
  boss.t += s; boss.clock += s; boss.drop += (0 - boss.drop) * Math.min(1, 0.045 * dt);
  const kneel = boss.openFor > 0 ? 1 : 0; boss.kneel = (boss.kneel || 0) + (kneel - (boss.kneel || 0)) * Math.min(1, 0.09 * dt);
  b.x = W / 2 + Math.sin(boss.clock * 0.5) * W * 0.07 * (1 - boss.kneel); b.y = 168 + (G.safeTop || 0) + size() * 0.45 + boss.drop + Math.abs(Math.sin(boss.clock * 2.4)) * -10 * (1 - boss.kneel) + 24 * boss.kneel;
  const was = boss.openFor; boss.openFor = Math.max(0, boss.openFor - s);
  if (boss.stage === 'enter') { if (boss.t > 2.4) { stage(boss, 'rest'); pop11(W / 2, H * 0.62, 'LEAVE THE SHADOWS BEFORE IT STEPS', 27, 2.4); } }
  else if (boss.stage === 'open') { if (was > 0 && !boss.openFor) { boss.round++; stage(boss, 'rest'); } }
  else if (boss.phase === 1) {
    if (boss.stage === 'rest') { if (boss.t > 0.8 && !fresh()) { boss.steps = 0; plant(boss); stage(boss, 'march'); } }
    else if (boss.t > STEP && !boss.down) {
      boss.down = true; G.shake = Math.max(G.shake || 0, 16); chime('rapid');
      for (const q of boss.marks) { createExplosion(q.x, q.y, 60, 30, 20); if (!fresh() && Math.hypot(G.targetX - q.x, (G.targetY - q.y) * 1.2) < FOOT) hurtRocket(15); }
    } else if (boss.t > STEP + 0.45) { boss.down = false; boss.steps++; if (boss.steps >= 3) { boss.marks = []; expose(boss, 4.4); } else { plant(boss); boss.t = 0; } }
  } else if (boss.phase === 2) {
    if (boss.stage === 'rest') { if (boss.t > 0.8 && !fresh()) { raise(boss, 0); raise(boss, 1); stage(boss, 'curtain'); } }
    else if (!boss.walls.length) expose(boss, 4.6);
  } else {
    if (boss.stage === 'rest') { if (boss.t > 0.9) { const lit = litDomes(m); boss.aim = lit[Math.floor(Math.random() * lit.length)] || m.domes[1]; stage(boss, 'point'); } }
    else if (boss.stage === 'point') { if (boss.t > 1.1) { boss.shell = { x: b.x, y: b.y + size() * 0.16, x0: b.x, y0: b.y + size() * 0.16, d: boss.aim, t: 0, hits: 0 }; stage(boss, 'shell'); chime('surge'); } }
    else if (boss.stage === 'shell') shellStep(boss, m, s);
    boss.fire -= s; if (boss.fire <= 0 && boss.stage !== 'open' && !fresh()) { boss.fire = 2.3; for (const q of [-0.16, 0.16]) fireEnemyShot(b.x, b.y + 60, q, 5.6); }
  }
  const half = shipSize().w * 1.12;
  boss.walls = boss.walls.filter((q) => {
    if (q.wait > 0) { q.wait -= s; return true; }
    q.y += 6.4 * dt; q.x = clamp(q.at + Math.sin((q.y / H) * 5 + q.ph) * W * 0.12, half, W - half);
    if (!q.hit && !fresh() && Math.abs(q.y - G.targetY) < 58 && Math.abs(G.targetX - q.x) > half) { q.hit = true; hurtRocket(15); }
    return q.y < H + 90;
  });
}
function shellStep(boss, m, s) {
  const q = boss.shell; if (!q) return; q.t += s / 3.3; const k = Math.min(1, q.t);
  q.px = q.x; q.x = q.x0 + (q.d.x - q.x0) * k; q.y = q.y0 + (q.d.y - 30 - q.y0) * k;
  G.laserPositions = G.laserPositions.filter((l) => { if (q.hits >= SHELL_HP || Math.hypot(l.x - q.x, l.y - q.y) > 50) return true; q.hits += l.power || 1; q.flash = 1; createExplosion(l.x, l.y, 10, 5, 10); return false; });
  if (q.hits >= SHELL_HP) {
    createExplosion(q.x, q.y, 90, 60, 24); boss.shell = null; boss.caught++; chime('life'); pop11(q.x, q.y - 60, `INTERCEPTED ${boss.caught} / 2`, 28, 1.5, BLUE);
    if (boss.caught >= 2) { boss.caught = 0; expose(boss, 5.6); } else stage(boss, 'rest');
  } else if (k >= 1) {
    hitDome(m, q.d, 9); boss.shell = null; stage(boss, 'rest');
    if (!litDomes(m).length) { hurtRocket(28); const d = m.domes[1]; d.hp = 2; pop11(canvas.width / 2, canvas.height * 0.55, 'LAST DOME  ·  ON EMERGENCY POWER', 26, 2.2, RED); }
  }
}

export function walkerTouch(boss) { if (boss.stage === 'enter' || fresh()) return false; const b = boss.bodies[0], S = size(); return ((G.targetX - b.x) / (S * 0.42)) ** 2 + ((G.targetY - b.y) / (S * 0.38)) ** 2 < 1; }
export function walkerShot(boss, l, hurt) {
  const b = boss.bodies[0]; if (boss.stage === 'enter') return false;
  if (Math.hypot(l.x - b.x, l.y - b.y) < b.radius) {
    const ok = boss.openFor > 0; createExplosion(l.x, l.y, ok ? 20 : 6, ok ? 8 : 4, 11);
    if (ok) {
      const limit = boss.phase < 3 ? PART[boss.phase - 1] : 1.01, room = limit * boss.hitsRequired - boss.currentHits;
      if (room > 0) hurt(Math.min(l.dmg || 1, room + 0.001));
      if (boss.phase < 3 && boss.currentHits >= limit * boss.hitsRequired - 0.01) next(boss);
    }
    return true;
  }
  return l.y < b.y && Math.abs(l.x - b.x) < size() * 0.26;
}
function next(boss) {
  const b = boss.bodies[0], W = canvas.width, H = canvas.height;
  boss.phase++; boss.openFor = 0; boss.marks = []; boss.walls = []; stage(boss, 'rest'); G.shake = Math.max(G.shake || 0, 16); createExplosion(b.x, b.y, 90, 60, 24); chime('surge');
  pop11(W / 2, H * 0.6, boss.phase === 2 ? 'FOLLOW THE BLUE ARCH' : 'SHOOT THE SHELLS DOWN', 30, 2.4);
}

export function drawWalker(boss) {
  const b = boss.bodies[0], S = size(), now = performance.now() / 1000, W = canvas.width, H = canvas.height, m = G.w11, open = boss.openFor > 0; if (!m) return;
  if (boss.phase === 3) drawDomes(m, 0.016);
  // Footprints: shadows tightening, then the leg itself.
  for (const q of boss.marks) {
    const k = clamp(boss.t / STEP, 0, 1), r = FOOT * (2.1 - 1.1 * ease(k)), land = boss.down ? 1 : 0;
    c.save(); c.globalAlpha = 0.35 + 0.45 * k; c.fillStyle = '#160508'; c.beginPath(); c.ellipse(q.x, q.y, r, r / 1.2, 0, 0, tau); c.fill();
    c.globalAlpha = 1; c.strokeStyle = `rgba(${k > 0.65 ? RED : CORAL}, ${0.55 + 0.45 * k})`; c.lineWidth = 6; c.beginPath(); c.ellipse(q.x, q.y, r, r / 1.2, 0, 0, tau); c.stroke(); c.setLineDash([14, 12]); c.lineWidth = 3; c.beginPath(); c.ellipse(q.x, q.y, FOOT, FOOT / 1.2, 0, 0, tau); c.stroke(); c.restore();
    const fall = land ? 0 : (1 - clamp((boss.t - STEP + 0.22) / 0.22, 0, 1)) * H * 0.7; if (boss.t > STEP - 0.22) picture(W11.leg, q.x, q.y - 120 - fall, 360, 0, 1);
  }
  // Curtains: dust with one lit way through.
  const half = shipSize().w * 1.12;
  for (const q of boss.walls) {
    if (q.wait > 0.9) continue; const warn = q.wait > 0, y = q.y, z = half * 2 / 0.46;
    if (!warn) {
      c.save(); const g = c.createLinearGradient(0, y - 90, 0, y + 70); g.addColorStop(0, `rgba(${DUST}, 0)`); g.addColorStop(0.6, `rgba(${DUST}, 0.95)`); g.addColorStop(1, `rgba(${DUST}, 0)`); c.fillStyle = g; c.fillRect(0, y - 90, q.x - half, 160); c.fillRect(q.x + half, y - 90, W, 160);
      c.fillStyle = `rgba(255, 170, 110, 0.5)`; for (let i = 0; i < 22; i++) { const x = (i * 97 + now * 240) % W; if (Math.abs(x - q.x) > half) { c.beginPath(); c.arc(x, y + Math.sin(i * 5 + now * 8) * 30, 5 + (i % 4) * 3, 0, tau); c.fill(); } } c.restore();
    }
    glow(q.x, y, half * 1.3, BLUE, warn ? 0.35 + 0.3 * Math.sin(now * 16) : 0.4); picture(W11.arch, q.x, y, z, 0, warn ? 0.65 : 1);
    if (warn) dotted(q.x, y + 60, q.x, H - 180, BLUE, 0.6);
  }
  glow(b.x, b.y + S * 0.1, S * 0.5, DUST, 0.35);
  c.save(); c.translate(b.x, b.y); c.rotate(Math.sin(boss.clock * 2.4) * 0.012 * (1 - (boss.kneel || 0))); c.scale(1, 1 - 0.05 * (boss.kneel || 0)); c.drawImage(W11.boss, -S / 2, -S / 2, S, S); c.restore();
  // The heat tower: sunk and dull, or raised, bright and ringed.
  const k = boss.kneel || 0, z = b.radius * (2.4 + 1.1 * k);
  if (open) glow(b.x, b.y, b.radius * 2.3, BLUE, 0.85); else { c.save(); c.fillStyle = 'rgba(16, 6, 6, 0.5)'; c.beginPath(); c.arc(b.x, b.y, b.radius * 0.9, 0, tau); c.fill(); c.restore(); }
  picture(W11.tower, b.x, b.y, z, 0, 0.45 + 0.55 * k);
  if (b.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; picture(W11.tower, b.x, b.y, z, 0, b.flash / 12); c.restore(); b.flash--; }
  if (open) { c.save(); c.strokeStyle = `rgba(${BLUE}, 0.95)`; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, b.radius * 1.25, -Math.PI / 2, -Math.PI / 2 + tau * boss.openFor / (boss.openMax || 5)); c.stroke(); c.restore(); }
  if (boss.phase === 3 && !open) picture(W11.launcher, b.x, b.y + S * 0.15, S * 0.3);
  if (boss.stage === 'point' || boss.shell) { const d = boss.shell ? boss.shell.d : boss.aim; dotted(boss.shell ? boss.shell.x : b.x, boss.shell ? boss.shell.y : b.y + S * 0.16, d.x, d.y - 40, RED, 0.9); c.save(); c.strokeStyle = `rgba(${RED}, 0.9)`; c.lineWidth = 6; c.beginPath(); c.arc(d.x, d.y, 84 + 8 * Math.sin(now * 12), 0, tau); c.stroke(); c.restore(); }
  const q = boss.shell; if (q) {
    glow(q.x, q.y, 84, RED, 0.6); picture(W11.mortar, q.x, q.y, 150, Math.PI - Math.atan2(q.d.x - q.x0, q.d.y - q.y0));
    if (q.flash > 0) { q.flash -= 0.12; c.save(); c.globalCompositeOperation = 'lighter'; picture(W11.mortar, q.x, q.y, 150, Math.PI - Math.atan2(q.d.x - q.x0, q.d.y - q.y0), q.flash); c.restore(); }
    c.save(); c.strokeStyle = `rgb(${CORAL})`; c.lineWidth = 6; c.beginPath(); c.arc(q.x, q.y, 58, -Math.PI / 2, -Math.PI / 2 + tau * Math.min(1, q.hits / SHELL_HP)); c.stroke(); c.restore();
  }
}
