// The newer power-ups (ideas from Jason's student):
//   Jet Boost (World 1+): the ship moves faster for 10 seconds, bigger flames.
//   Rockets (World 2+): homing missiles for 8 seconds.
//   Twin (World 3+): a copy of your ship flies beside you and fires with you.
//   Flame Shot (World 4+): fiery lasers that go through targets and set them burning.
//   Meteor Strike (World 5+): a shower of friendly meteors smashes everything.
// Each one shows up as a new kind of capsule from its world on (all of them
// in Endless and Boss Rush), and the first time you get one it says NEW.
import { G } from './state.js?v=202612180010';
import { cellsFactor, laserStyle } from './economy.js';
import { canvas, ctx } from './canvas.js?v=202612180010';
import { laserSpeed } from './config.js?v=202612180010';
import { createExplosion } from './effects.js?v=202612180010';
import { LASER_COLORS, LASER_DAMAGE, shipImage, shipMark, shipSize, shotPattern } from './ship.js?v=202612180010';
import { art } from './art.js?v=202612180010';
import { glowSprite, drawGlow } from './sprites.js?v=202612180010';
import { engines } from '/space-game/beta/plasma.js?v=202612180010';
import { checkLaserHit } from './weapons.js?v=202612180010';
import { damageBoss } from './boss.js?v=202612180010';
import { levelConfig } from './levels/index.js?v=202612180010';
import { MODE } from './mode.js?v=202612180010';
import { drawBankedShip } from './player.js?v=202612180010';

import { BOOSTS, JET_MS, ROCKET_MS, TWIN_MS, FLAME_MS } from './boostData.js';
export { BOOSTS };
const tau = Math.PI * 2;
const now = () => performance.now();
export const active = (key) => now() < (G[key] || 0);

// Which of these can drop on the current level.
export function boostAllowed(kind) {
  if (MODE.kind === 'endless' || MODE.kind === 'rush') return true;
  return (levelConfig(G.currentLevel).world || 1) >= BOOSTS[kind].world;
}
// A world's new power-up, until you've picked it up once.
const SEEN = 'starhalt-boosts-seen';
function seen() { try { return JSON.parse(localStorage.getItem(SEEN)) || {}; } catch (e) { return {}; } }
export function newBoostHere() {
  const s = seen();
  return Object.keys(BOOSTS).find((k) => boostAllowed(k) && !s[k] && BOOSTS[k].world === (levelConfig(G.currentLevel).world || 1)) || null;
}
export function markSeen(kind) {
  const s = seen(); if (s[kind]) return false;
  s[kind] = true; try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch (e) { /* fine */ }
  return true;
}

// ---------------------------------------------------------------------------
// Capsule icons, drawn in the same style as the others: a metal ring with
// two amber lights, colored glass, and a glowing white symbol.
// ---------------------------------------------------------------------------
function symbol(g, kind) {
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  if (kind === 'jet') {   // Two chevrons and a flame.
    for (const y of [-28, 2]) { g.moveTo(-34, y + 26); g.lineTo(0, y - 8); g.lineTo(34, y + 26); }
    g.stroke(); g.beginPath(); g.moveTo(-12, 40); g.quadraticCurveTo(0, 70, 12, 40); g.fill();
  } else if (kind === 'rockets') {   // A missile.
    g.moveTo(0, -56); g.quadraticCurveTo(18, -30, 16, 18); g.lineTo(-16, 18); g.quadraticCurveTo(-18, -30, 0, -56); g.fill();
    g.beginPath(); g.moveTo(-16, 4); g.lineTo(-32, 30); g.lineTo(-16, 22); g.moveTo(16, 4); g.lineTo(32, 30); g.lineTo(16, 22); g.fill();
    g.beginPath(); g.moveTo(-9, 26); g.quadraticCurveTo(0, 60, 9, 26); g.fill();
  } else if (kind === 'twin') {   // Two little ships side by side.
    for (const x of [-26, 26]) {
      g.beginPath(); g.moveTo(x, -40); g.lineTo(x + 20, 26); g.lineTo(x + 6, 18); g.lineTo(x, 34); g.lineTo(x - 6, 18); g.lineTo(x - 20, 26); g.closePath(); g.fill();
    }
  } else if (kind === 'flame') {   // A flame.
    g.moveTo(0, -58); g.bezierCurveTo(30, -20, 40, 10, 28, 34); g.quadraticCurveTo(14, 56, 0, 56); g.quadraticCurveTo(-14, 56, -28, 34);
    g.bezierCurveTo(-38, 12, -20, -4, -14, -24); g.quadraticCurveTo(-4, -8, 0, -58); g.fill();
  } else {   // Meteor: a rock with a streak.
    g.lineWidth = 9; g.moveTo(-50, -50); g.lineTo(-6, -6); g.moveTo(-26, -56); g.lineTo(4, -26); g.moveTo(-56, -26); g.lineTo(-26, 4); g.stroke();
    g.beginPath(); g.arc(16, 16, 26, 0, tau); g.fill();
  }
}
function makeIcon(kind) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), rgb = BOOSTS[kind].rgb, cx = S / 2;
  // Metal ring.
  const ring = g.createLinearGradient(0, 0, S, S);
  ring.addColorStop(0, '#d9dde3'); ring.addColorStop(0.45, '#6d737d'); ring.addColorStop(0.55, '#8b919b'); ring.addColorStop(1, '#3a3f48');
  g.fillStyle = ring; g.beginPath(); g.arc(cx, cx, 122, 0, tau); g.fill();
  g.fillStyle = '#1b1f27'; g.beginPath(); g.arc(cx, cx, 100, 0, tau); g.fill();
  for (let i = 0; i < 8; i++) {   // Rivets.
    const a = i * tau / 8 + tau / 16;
    g.fillStyle = '#b8bec8'; g.beginPath(); g.arc(cx + Math.cos(a) * 111, cx + Math.sin(a) * 111, 5, 0, tau); g.fill();
  }
  for (const y of [cx - 112, cx + 112]) { g.fillStyle = '#ffb63c'; g.shadowColor = '#ffb63c'; g.shadowBlur = 10; g.fillRect(cx - 12, y - 5, 24, 10); }
  g.shadowBlur = 0;
  // Glass.
  const glass = g.createRadialGradient(cx - 30, cx - 36, 10, cx, cx, 98);
  glass.addColorStop(0, `rgba(${rgb}, 1)`); glass.addColorStop(0.55, `rgba(${rgb}, 0.85)`); glass.addColorStop(1, 'rgba(8, 12, 24, 0.95)');
  g.fillStyle = glass; g.beginPath(); g.arc(cx, cx, 96, 0, tau); g.fill();
  const shine = g.createLinearGradient(0, cx - 96, 0, cx);
  shine.addColorStop(0, 'rgba(255,255,255,0.45)'); shine.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = shine; g.beginPath(); g.ellipse(cx, cx - 46, 72, 42, 0, 0, tau); g.fill();
  // Symbol, glowing.
  g.save(); g.translate(cx, cx + 4); g.shadowColor = `rgb(${rgb})`; g.shadowBlur = 24; symbol(g, kind); g.restore();
  g.save(); g.translate(cx, cx + 4); symbol(g, kind); g.restore();
  return c;
}
export function boostIcons() {
  const out = {};
  for (const k of Object.keys(BOOSTS)) out[k] = makeIcon(k);
  return out;
}

// ---------------------------------------------------------------------------
// Picking one up.
// ---------------------------------------------------------------------------
export function collectBoost(kind) {
  const t = now();
  const f = cellsFactor();   // Power Cells upgrade.
  if (kind === 'jet') G.jetUntil = Math.max(t, G.jetUntil || 0) + JET_MS * f;
  else if (kind === 'rockets') { G.rocketsUntil = Math.max(t, G.rocketsUntil || 0) + ROCKET_MS * f; G.nextRocketAt = 0; }
  else if (kind === 'twin') { if (!active('twinUntil')) G.twin = { x: G.targetX, y: G.targetY, side: G.targetX > canvas.width * 0.5 ? -1 : 1, fade: 0 }; G.twinUntil = Math.max(t, G.twinUntil || 0) + TWIN_MS * f; }
  else if (kind === 'flame') G.flameUntil = Math.max(t, G.flameUntil || 0) + FLAME_MS * f;
  else if (kind === 'meteor') meteorStrike();
}
export function resetBoosts() {
  G.jetUntil = G.rocketsUntil = G.twinUntil = G.flameUntil = 0;
  G.twin = null; G.meteors = [];
}

// Jet Boost: how much faster the ship moves (keyboard; dragging uses less).
export const jetFactor = (touch = false) => (active('jetUntil') ? (touch ? 1.35 : 1.6) : 1);
export const jetFlames = () => (active('jetUntil') ? 0.9 : 0);

// ---------------------------------------------------------------------------
// Firing: called with each normal volley.
// ---------------------------------------------------------------------------
export function boostVolley() {
  const t = now(), { h } = shipSize(), mark = shipMark();
  // Twin: the same volley from the copy's position.
  if (active('twinUntil') && G.twin && G.twin.fade > 0.6) {
    shotPattern().forEach(({ dx, a, extra }) => G.laserPositions.push({
      x: G.twin.x + dx, y: G.twin.y - h / 2 + (dx ? h * 0.25 : 6),
      vx: Math.sin(a) * laserSpeed, vy: -Math.cos(a) * laserSpeed,
      color: laserStyle() || LASER_COLORS[mark], dmg: LASER_DAMAGE[mark] * (extra ? 0.4 : 1) * 0.8, twin: true,
    }));
  }
  // Flame Shot: every shot in this volley burns.
  if (active('flameUntil')) {
    for (const l of G.laserPositions) if (!l.flame && !l.rocket && !l.special && l.vy < 0 && t - (l.born || t) < 20) {
      Object.assign(l, { flame: true, color: '#ff7a1a', power: 2, dmg: (l.dmg || 1) * 1.4, hitSet: new Set() });
    }
  }
  // Rockets: two missiles every half second (from the copy too).
  if (active('rocketsUntil') && t >= (G.nextRocketAt || 0)) {
    G.nextRocketAt = t + 480;
    const from = [[G.targetX, G.targetY]];
    if (active('twinUntil') && G.twin) from.push([G.twin.x, G.twin.y]);
    for (const [x, y] of from) for (const side of [-1, 1]) {
      G.laserPositions.push({ x: x + side * 26, y: y - h * 0.2, vx: side * 2.5, vy: -laserSpeed * 0.35, rocket: true,
        speed: laserSpeed * 0.75, power: 4, dmg: LASER_DAMAGE[mark] * 3, color: '#ffd9a0', age: 0, trail: [], side });
    }
  }
}
// Newly fired normal shots are marked with when they were fired (for Flame Shot).
export function stampNewShots() { const t = now(); for (const l of G.laserPositions) l.born ??= t; }

// The nearest thing for a rocket to chase.
function nearestTarget(x, y) {
  let best = null, d = Infinity;
  for (const a of G.asteroids) {
    if (a.isDestroyed || a.y < 0 || a.y > canvas.height || a.x < 0 || a.x > canvas.width) continue;
    const k = Math.hypot(a.x - x, a.y - y); if (k < d) { d = k; best = a; }
  }
  const boss = G.bossAsteroid;
  if (boss && !boss.isDestroyed) for (const b of boss.bodies) if (b.alive) { const k = Math.hypot(b.x - x, b.y - y) * 0.8; if (k < d) { d = k; best = b; } }
  return best;
}
// Rockets steer toward their target, speeding up, with a smoke trail.
export function steerRocket(l, dt) {
  l.age += dt / 60;
  if (!l.target || l.target.isDestroyed || l.target.alive === false) l.target = nearestTarget(l.x, l.y);
  const speed = Math.min(l.speed * 1.9, l.speed * (0.6 + l.age * 1.6));
  let want = Math.atan2(l.vy, l.vx);
  if (l.target && l.age > 0.12) want = Math.atan2(l.target.y - l.y, l.target.x - l.x);
  let cur = Math.atan2(l.vy, l.vx), diff = ((want - cur + Math.PI * 3) % tau) - Math.PI;
  cur += Math.max(-0.16, Math.min(0.16, diff)) * dt;
  l.vx = Math.cos(cur) * speed; l.vy = Math.sin(cur) * speed;
  l.trail.push([l.x, l.y]); if (l.trail.length > 14) l.trail.shift();
}
export function drawRocket(l) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < l.trail.length; i++) {   // Smoke.
    const f = i / l.trail.length, [x0, y0] = l.trail[i - 1], [x1, y1] = l.trail[i];
    ctx.strokeStyle = `rgba(210, 218, 232, ${0.45 * f})`; ctx.lineWidth = 5 + 10 * (1 - f);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.translate(l.x, l.y); ctx.rotate(Math.atan2(l.vy, l.vx)); ctx.scale(1.8, 1.8);
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, glowSprite('255, 170, 80', 0.9), -14, 0, 16, 0.9);
  ctx.globalCompositeOperation = 'source-over';
  const body = ctx.createLinearGradient(0, -4, 0, 4); body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#8a93a6');
  ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(-11, -3.5, 18, 7, 2); ctx.fill();
  ctx.fillStyle = '#ff4433'; ctx.beginPath(); ctx.moveTo(7, -3.5); ctx.quadraticCurveTo(15, -2, 16, 0); ctx.quadraticCurveTo(15, 2, 7, 3.5); ctx.fill();
  ctx.fillStyle = '#c23a2f'; ctx.beginPath(); ctx.moveTo(-11, -3.5); ctx.lineTo(-15, -8); ctx.lineTo(-6, -3.5); ctx.moveTo(-11, 3.5); ctx.lineTo(-15, 8); ctx.lineTo(-6, 3.5); ctx.fill();
  ctx.restore();
}
// A rocket bursts: it also damages anything close by.
export function rocketBlast(l) {
  createExplosion(l.x, l.y, 26, 14, 18);
  for (const a of G.asteroids) if (!a.isDestroyed && Math.hypot(a.x - l.x, a.y - l.y) < 70 + a.radius) checkLaserHit({ x: a.x, y: a.y, power: 2, quiet: true }, a);
}
export function drawFlameShot(l) {
  const k = 22 / Math.hypot(l.vx || 0, l.vy || -1);
  ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 90, 20, 0.45)'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x - l.vx * k * 1.3, l.y - l.vy * k * 1.3); ctx.stroke();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x - l.vx * k * 0.8, l.y - l.vy * k * 0.8); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Every frame: burning targets, meteors, and the twin.
// ---------------------------------------------------------------------------
export function updateBoosts(dt) {
  const t = now();
  // Burning: a little damage every third of a second, with flames on it.
  for (const a of G.asteroids) {
    if (!(a.burn > 0) || a.isDestroyed) continue;
    a.burn -= dt / 60; a.burnTick = (a.burnTick || 0) - dt / 60;
    if (a.burnTick <= 0) { a.burnTick = 0.33; checkLaserHit({ x: a.x, y: a.y, power: 1, quiet: true }, a); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const ang = t / 140 + i * 1.7, r = a.radius * (0.3 + 0.4 * ((i * 37 + t / 90) % 1));
      drawGlow(ctx, glowSprite(i % 2 ? '255, 120, 30' : '255, 200, 80', 0.85), a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r - a.radius * 0.2, a.radius * 0.45, 0.7);
    }
    ctx.restore();
  }
  // Meteors.
  if (G.meteors && G.meteors.length) {
    G.meteors = G.meteors.filter((m) => {
      if ((m.wait -= dt / 60) > 0) return true;
      m.x += m.vx * dt; m.y += m.vy * dt; m.spin += 0.08 * dt;
      for (const a of G.asteroids) if (!a.isDestroyed && Math.hypot(a.x - m.x, a.y - m.y) < m.r + a.radius) { checkLaserHit({ x: a.x, y: a.y, power: 99, quiet: true }, a); }
      G.enemyShots = (G.enemyShots || []).filter((s) => Math.hypot(s.x - m.x, s.y - m.y) > m.r + 10);
      const boss = G.bossAsteroid;
      if (boss && !boss.isDestroyed && !m.hitBoss) for (const b of boss.bodies) if (b.alive && Math.hypot(b.x - m.x, b.y - m.y) < m.r + b.radius) {
        m.hitBoss = true; createExplosion(m.x, m.y, 40, 20, 24); damageBoss(boss.hitsRequired * 0.025, b); break;
      }
      drawMeteor(m);
      return m.y < canvas.height + 80 && m.x > -120;
    });
  }
}
export function meteorStrike() {
  G.meteors = G.meteors || [];
  G.shake = Math.max(G.shake || 0, 8);
  for (let i = 0; i < 16; i++) {
    const r = 20 + Math.random() * 16;
    G.meteors.push({ x: canvas.width * (0.1 + Math.random() * 1.1), y: -60 - Math.random() * 120, vx: -5 - Math.random() * 2, vy: 13 + Math.random() * 5,
      r, spin: Math.random() * 6, wait: i * 0.1, img: art.rocks[i % art.rocks.length] });
  }
}
function drawMeteor(m) {
  ctx.save();
  const ang = Math.atan2(m.vy, m.vx), len = m.r * 6;
  const tail = ctx.createLinearGradient(m.x, m.y, m.x - Math.cos(ang) * len, m.y - Math.sin(ang) * len);
  tail.addColorStop(0, 'rgba(255, 220, 140, 0.9)'); tail.addColorStop(0.3, 'rgba(255, 110, 30, 0.6)'); tail.addColorStop(1, 'rgba(255, 60, 20, 0)');
  ctx.strokeStyle = tail; ctx.lineCap = 'round'; ctx.lineWidth = m.r * 1.5;
  ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - Math.cos(ang) * len, m.y - Math.sin(ang) * len); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, glowSprite('255, 140, 40', 0.9), m.x, m.y, m.r * 2.2, 0.9);
  ctx.globalCompositeOperation = 'source-over';
  ctx.translate(m.x, m.y); ctx.rotate(m.spin);
  if (m.img && m.img.naturalWidth) ctx.drawImage(m.img, -m.r, -m.r, m.r * 2, m.r * 2);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(255, 120, 40, 0.35)'; ctx.fillRect(-m.r, -m.r, m.r * 2, m.r * 2);
  ctx.restore();
}

// Twin: a holographic copy locked beside the ship. It mirrors every move,
// including the bank into a turn. It keeps to one side; at the wall the pair
// stops together (see keepShipInBounds in player.js), like a wider ship.
export const twinGap = () => shipSize().w * 1.25;
const holo = new WeakMap();
function hologram(img) {
  // The ship's shape, filled with a cyan-to-pink glow: drawn a touch larger
  // behind the twin, it makes a soft glowing edge.
  let c = holo.get(img);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  const grad = g.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, '#6fdcff'); grad.addColorStop(1, '#ff6ec8');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
  c.naturalWidth = c.width; c.naturalHeight = c.height;
  holo.set(img, c);
  return c;
}
export function drawTwin(dt) {
  const tw = G.twin; if (!tw) return;
  const on = active('twinUntil');
  tw.fade = Math.max(0, Math.min(1, tw.fade + (on ? 1 : -1) * dt / 30));
  if (!on && tw.fade <= 0) { G.twin = null; return; }
  const { w, h } = shipSize();
  // It slides out from your ship when it appears (and back in when it ends).
  const out = 1 - Math.pow(1 - tw.fade, 3);
  tw.x = G.targetX + tw.side * twinGap() * out; tw.y = G.targetY;
  const img = shipImage(), tilt = G.shipTilt || 0;
  const left = ((G.twinUntil || 0) - now()) / 1000;
  const blink = on && left < 2.5 && Math.floor(now() / 140) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = tw.fade * (blink ? 0.35 : 0.9);
  engines(ctx, tw.x, tw.y, w, h, shipMark(), tilt, jetFlames());
  if (img.naturalWidth) {
    const edge = hologram(img), k = 1.09, flick = 0.62 + 0.12 * Math.sin(now() / 90);
    ctx.save(); ctx.globalAlpha *= flick; ctx.globalCompositeOperation = 'lighter';
    drawBankedShip(edge, tw.x, tw.y, w * k, h * k, tilt);
    ctx.restore();
    drawBankedShip(img, tw.x, tw.y, w, h, tilt);
  }
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, glowSprite('255, 110, 200', 0.6), tw.x, tw.y, Math.max(w, h) * 0.55, 0.25 * tw.fade);
  ctx.restore();
}
