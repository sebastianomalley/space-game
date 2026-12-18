// World hazards beyond falling objects: lightning storms (Gas Giants),
// energy clouds that slow the ship (Nebula), the black hole's pull (Black
// Hole), plus how mines and drones behave once they're on screen.
import { G } from './state.js?v=202612191300';
import { canvas, ctx } from './canvas.js?v=202612191300';
import { createExplosion, hurtEffect } from './effects.js?v=202612191300';
import { glowSprite, drawGlow } from './sprites.js?v=202612191300';
import { fireEnemyShot, hurtRocket } from './asteroids.js?v=202612191300';
import { addScore } from './progress.js?v=202612191300';
import { fxImages, drawFx, ready } from './art.js?v=202612191300';

const sec = (dt) => dt / 60;

// ===========================
// Lightning storms: a warning band, then a bolt straight across the screen.
// ===========================
export function spawnStorm() {
  const y = canvas.height * (0.4 + Math.random() * 0.45);
  const n = Math.ceil(canvas.width / 320) + 1;
  const puffs = Array.from({ length: n }, (_, i) => ({ x: (i + 0.5) * canvas.width / n + (Math.random() - 0.5) * 80, rot: Math.random() * 6, d: 300 + Math.random() * 120 }));
  G.storms.push({ y, warn: 1.3, strike: 0.35, puffs });
}

function updateStorms(dt) {
  G.storms = G.storms.filter((s) => {
    if (s.warn > 0) {
      s.warn -= sec(dt);
      // Storm clouds gather along the line (fading in), with a flicker inside.
      const gather = Math.min(1, (1.3 - s.warn) / 0.6);
      (s.puffs || []).forEach((p) => drawFx(ctx, fxImages.storm, p.x, s.y, p.d, p.rot, gather * (0.75 + 0.25 * Math.random())));
      // Warning: a soft red glow band (feathered edges, no hard lines) that
      // pulses faster as the strike nears, with a thin charging line that
      // sweeps across from both sides to meet in the middle.
      const k = 1 - Math.max(0, s.warn) / 1.3;                 // 0 to 1 as it charges.
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / (110 - k * 60));
      const band = ctx.createLinearGradient(0, s.y - 60, 0, s.y + 60);
      const a = (0.1 + 0.16 * pulse) * Math.min(1, k * 3);
      band.addColorStop(0, 'rgba(255, 40, 60, 0)');
      band.addColorStop(0.5, `rgba(255, 40, 60, ${a})`);
      band.addColorStop(1, 'rgba(255, 40, 60, 0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, s.y - 60, canvas.width, 120);
      const reach = canvas.width / 2 * k;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 120, 130, ${0.35 + 0.4 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, s.y); ctx.lineTo(reach, s.y);
      ctx.moveTo(canvas.width, s.y); ctx.lineTo(canvas.width - reach, s.y);
      ctx.stroke();
      drawGlow(ctx, glowSprite('255, 80, 100', 0.8), reach, s.y, 22, 0.8);
      drawGlow(ctx, glowSprite('255, 80, 100', 0.8), canvas.width - reach, s.y, 22, 0.8);
      ctx.restore();
      return true;
    }
    s.strike -= sec(dt);
    // The clouds light up as the bolt fires.
    (s.puffs || []).forEach((p) => drawFx(ctx, fxImages.storm, p.x, s.y, p.d, p.rot, 1.6));
    // The bolt: a jagged line with a bright core.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [w, c] of [[14, 'rgba(120, 170, 255, 0.35)'], [5, 'rgba(200, 225, 255, 0.9)'], [2, '#ffffff']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      ctx.moveTo(0, s.y);
      for (let x = 0; x <= canvas.width; x += 40) ctx.lineTo(x, s.y + (Math.random() - 0.5) * 34);
      ctx.stroke();
    }
    ctx.restore();
    if (!s.hit && Math.abs(G.targetY - s.y) < 40 && !G.isGameOver && performance.now() >= (G.safeUntil || 0)) {
      s.hit = true;
      hurtRocket(20);
    }
    // Anything else caught in it is destroyed.
    G.asteroids.forEach((a) => { if (!a.isDestroyed && Math.abs(a.y - s.y) < 30 && a.kind !== 'drone') { a.isDestroyed = true; createExplosion(a.x, a.y, a.radius, 10, 10); } });
    return s.strike > 0;
  });
}

// ===========================
// Energy clouds: soft purple patches drifting down; inside one, engines slow.
// ===========================
export function spawnCloud() {
  const r = 150 + Math.random() * 110;
  G.clouds.push({ x: r * 0.6 + Math.random() * (canvas.width - r * 1.2), y: -r, r, vy: 0.9, phase: Math.random() * 6 });
}

function updateClouds(dt) {
  G.slowFactor = 1;
  const glow = glowSprite('170, 70, 255', 0.55);
  const core = glowSprite('230, 140, 255', 0.35);
  G.clouds = G.clouds.filter((c) => {
    c.y += c.vy * dt;
    c.phase += 0.02 * dt;
    const r = c.r * (1 + Math.sin(c.phase) * 0.05);
    if (ready(fxImages.gas)) {
      // The painted gas cloud, slowly turning and breathing.
      drawFx(ctx, fxImages.gas, c.x, c.y, r * 2.3, c.phase * 0.15, 0.85);
      drawFx(ctx, fxImages.gas, c.x + Math.sin(c.phase) * 15, c.y, r * 1.6, -c.phase * 0.25 + 2, 0.35);
    } else {
      drawGlow(ctx, glow, c.x, c.y, r * 1.3, 0.85);
      drawGlow(ctx, core, c.x + Math.sin(c.phase) * 20, c.y, r * 0.7, 0.7);
    }
    if (Math.hypot(G.targetX - c.x, G.targetY - c.y) < r * 0.85) G.slowFactor = 0.45;
    return c.y - c.r < canvas.height;
  });
  if (G.slowFactor < 1) {
    // Show it: a purple shimmer on the ship.
    drawGlow(ctx, glowSprite('190, 90, 255', 0.6), G.targetX, G.targetY, 70, 0.6 + Math.sin(performance.now() / 120) * 0.2);
  }
}

// ===========================
// The black hole's pull: a swirling well that drifts around and pulls the
// ship and everything else toward it. Touching its core hurts.
// ===========================
function updateGravity(dt, settings) {
  if (!settings.gravity) { G.well = null; return; }
  if (!G.well) G.well = { x: canvas.width / 2, y: canvas.height * 0.4, t: 0 };
  const w = G.well;
  w.t += sec(dt);
  w.x = canvas.width / 2 + Math.sin(w.t * 0.25) * canvas.width * 0.32;
  w.y = canvas.height * (0.38 + Math.sin(w.t * 0.17) * 0.12);

  // Draw: a whirlpool of glowing gas spiraling into a black core. Two
  // copies of the painted vortex turn at different speeds for depth.
  if (ready(fxImages.vortex)) {
    drawGlow(ctx, glowSprite('120, 40, 220', 0.5), w.x, w.y, 170, 0.6);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(w.x, w.y, 40, 0, Math.PI * 2); ctx.fill();
    drawFx(ctx, fxImages.vortex, w.x, w.y, 380, w.t * 0.9, 0.95);
    drawFx(ctx, fxImages.vortex, w.x, w.y, 300, w.t * 1.7 + 1, 0.45);
  }
  ctx.save();ctx.translate(w.x,w.y)
  const depth=ctx.createRadialGradient(0,0,9,0,0,65)
  for(const [at,col] of [[0,'#010109'],[.32,'#13072b'],[.55,'#56216d'],[.63,'#ffa364'],[.68,'#70245cbb'],[1,'#33146600']])depth.addColorStop(at,col)
  ctx.fillStyle=depth;ctx.fillRect(-66,-66,132,132)
  ctx.lineCap='round'
  for(let j=0;j<12;j++){
    ctx.beginPath()
    for(let i=0;i<=40;i++){
      const f=i/40,r=11+f*f*49,a=j*2.4+w.t*(1.1+.12*(j%3))-f*4.7
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r*.92)
    }
    ctx.lineWidth=1+j%3;ctx.strokeStyle=['#ffb561ad','#c98bff88','#ffe5bb8a'][j%3];ctx.stroke()
  }
  const throat=ctx.createRadialGradient(0,0,10,0,0,30)
  throat.addColorStop(0,'#02010a');throat.addColorStop(1,'#11072900')
  ctx.fillStyle=throat;ctx.fillRect(-30,-30,60,60);ctx.restore()

  // Pull the ship (stronger when close), and nudge everything else.
  const dx = w.x - G.targetX, dy = w.y - G.targetY, d = Math.hypot(dx, dy) || 1;
  const pull = Math.min(2, 900 / d) * 0.35 * dt;
  if (!G.isGameOver && !G.levelAdvancing) { G.targetX += (dx / d) * pull; G.targetY += (dy / d) * pull; }
  // Everything near it gets pulled in, spiraling: faster the closer it
  // gets, and smaller as it falls toward the center.
  G.asteroids.forEach((a) => {
    const ax = w.x - a.x, ay = w.y - a.y, ad = Math.hypot(ax, ay) || 1;
    if (ad < 430) {
      const pull = Math.min(1.4, 30 / ad) * 0.2 * dt;
      a.gx = (a.gx || 0) + (ax / ad) * pull - (ay / ad) * pull * 0.4;
      a.gy = (a.gy || 0) + (ay / ad) * pull + (ax / ad) * pull * 0.4;
    }
    if (a.gx || a.gy) {
      const drag = Math.pow(0.985, dt);
      a.gx *= drag; a.gy *= drag;
      a.x += a.gx * dt; a.y += a.gy * dt;
    }
    a.sink = Math.max(0.12, Math.min(1, (ad - 36) / 170));
    if (a.sink < 1) a.rotation = (a.rotation || 0) + 0.12 * (1 - a.sink) * dt;
    if (ad < 40 && !a.isDestroyed) {   // Swallowed: a little flash at the core.
      a.isDestroyed = true;
      drawGlow(ctx, glowSprite('255, 190, 120', 0.9), w.x, w.y, 60, 0.8);
    }
  });
  if (d < 40 + 18 && !G.levelAdvancing && performance.now() >= (G.safeUntil || 0)) {
    hurtRocket(25,w);
    // Flung back out, with a moment before it can hurt again.
    G.safeUntil = performance.now() + 1200;
    G.targetX -= (dx / d) * 160; G.targetY -= (dy / d) * 160;
  }
}

// ===========================
// Mines and drones (called for each one while it's on screen).
// ===========================
export function updateHazardObject(o, dt) {
  if (o.kind === 'mine') {
    // Arms once it's well on screen, blinks faster and faster, then blows.
    if (o.y > canvas.height * 0.2) o.fuse += sec(dt);
    const left = 3.5 - o.fuse;
    const blink = o.fuse > 0 && Math.floor(performance.now() / (left < 1 ? 70 : left < 2 ? 160 : 320)) % 2 === 0;
    if (blink) drawGlow(ctx, glowSprite('255, 40, 40', 0.9), o.x, o.y, o.radius * 1.4 + (1 - Math.max(0, left) / 3.5) * 30, 0.8);
    if (left <= 0) explodeMine(o);
  } else if (o.kind === 'drone') {
    o.life += sec(dt);
    if (o.y < o.hoverY && o.life < 8) {
      o.speed = 2.2;
    } else if (o.life < 8) {
      // Hover, sliding toward the ship and firing.
      o.speed = 0;
      o.vx = Math.max(-3, Math.min(3, (G.targetX - o.x) * 0.02));
      o.fireIn -= sec(dt);
      if (o.fireIn < 0.5) drawGlow(ctx, glowSprite('200, 60, 255', 0.8), o.x, o.y + 10, 16 + (0.5 - o.fireIn) * 50, 0.9);
      if (o.fireIn <= 0) { fireEnemyShot(o.x, o.y + o.radius, 0, 5.5, 'purple'); o.fireIn = 2.4 + Math.random() * 1.2; }
    } else {
      // Then it dives off the bottom of the screen.
      o.vx = 0;
      o.speed = Math.min(9, o.speed + 0.25 * dt);
    }
  }
}

// A mine's blast: hurts the ship if close, and destroys anything nearby
// (shoot a mine in a crowd for a big bonus).
export function explodeMine(m) {
  if (m.exploded) return;
  m.exploded = true;
  m.isDestroyed = true;
  const R = 140;
  createExplosion(m.x, m.y, R * 0.6, 25, 60);
  G.blasts.push({ x: m.x, y: m.y, r: R, t: 1 });
  let caught = 0;
  G.asteroids.forEach((a) => {
    if (a !== m && !a.isDestroyed && Math.hypot(a.x - m.x, a.y - m.y) < R) {
      a.isDestroyed = true; caught++;
      createExplosion(a.x, a.y, a.radius, 10, 10);
      if (!G.goalKind || a.kind === G.goalKind) G.asteroidsDestroyed++;
    }
  });
  if (caught) addScore(caught * 30, m.x, m.y);
  if (Math.hypot(G.targetX - m.x, G.targetY - m.y) < R && !G.isGameOver && performance.now() >= (G.safeUntil || 0)) hurtRocket(25,m);
  G.shake = Math.max(G.shake || 0, 10); // The screen jolts.
}

function updateBlasts(dt) {
  G.blasts = G.blasts.filter((b) => {
    b.t -= sec(dt) * 2.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, glowSprite('255, 120, 40', 0.9), b.x, b.y, b.r * (1.2 - b.t * 0.4), b.t);
    ctx.strokeStyle = `rgba(255, 220, 160, ${b.t})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 - b.t * 0.6), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    return b.t > 0;
  });
}

// ===========================
// Each frame: timed hazards for this level.
// ===========================
export function updateHazards(dt, settings, spawning) {
  if (spawning) {
    if (settings.stormEvery) {
      G.stormTimer = (G.stormTimer ?? settings.stormEvery) - sec(dt);
      if (G.stormTimer <= 0) { spawnStorm(); G.stormTimer = settings.stormEvery * (0.8 + Math.random() * 0.4); }
    }
    if (settings.cloudEvery) {
      G.cloudTimer = (G.cloudTimer ?? 2) - sec(dt);
      if (G.cloudTimer <= 0) { spawnCloud(); G.cloudTimer = settings.cloudEvery * (0.8 + Math.random() * 0.4); }
    }
  }
  updateClouds(dt);
  updateGravity(dt, settings);
  updateStorms(dt);
  updateBlasts(dt);
}

// Fresh start for a new level.
export function resetHazards() {
  G.storms = [];
  G.clouds = [];
  G.blasts = [];
  G.well = null;
  G.slowFactor = 1;
  G.stormTimer = undefined;
  G.cloudTimer = undefined;
}
