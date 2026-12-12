// Bosses: the Storm (level 3), the Comet (6), the Twins (9) and Dark Star (12).
// Each boss has one or more bodies; the health bar shows them all together.
import { G } from './state.js?v=202612111937';
import { stopGameMusic } from './audio.js?v=202612111937';
import { canvas, ctx } from './canvas.js?v=202612111937';
import { freezeDuration, targetRadius } from './config.js?v=202612111937';
import { createExplosion } from './effects.js?v=202612111937';
import { freezeRocket } from './player.js?v=202612111937';
import { displayVictoryScreen } from './screens.js?v=202612111937';
import { bossExplosionSound } from './sounds.js?v=202612111937';
import { fireEnemyShot, hurtRocket, throwRock } from './asteroids.js?v=202612111937';
import { levelConfig, isFinalLevel } from './levels/index.js?v=202612111937';
import { showLevelText } from './hud.js?v=202612111937';
import { loadLevel } from './levels.js?v=202612111937';

const TOP = 140; // Bosses stay below the health bar...
const sec = (dt) => dt / 60; // Frames (at 60fps) to seconds.

// ===========================
// Boss Health Bar Rendering
// ===========================
export function drawBossHealthBar() {
  if (!G.bossAsteroid) return; // Add this check to prevent errors if bossAsteroid is null.

  const maxBarWidth = canvas.width * 0.5; // 50% of canvas width.
  const barHeight = 30; // Height of the health bar.
  const extraLivesHeight = 70; // Adjust this to match the height of extra lives display.
  const margin = 20; // Space between extra lives and the health bar.
  const labelMargin = 25; // Space between the label and the health bar.

  // Calculate position for the health bar.
  const x = (canvas.width - maxBarWidth) / 2; // Center the bar horizontally.
  const y = extraLivesHeight + margin; // Place it below the extra lives with extra spacing.

  const healthRatio = G.bossAsteroid.currentHits / G.bossAsteroid.hitsRequired;

  // Interpolate colors based on healthRatio (green → yellow → red).
  const r = Math.min(255, Math.max(0, Math.floor(510 * healthRatio))); // Red increases with healthRatio.
  const g = Math.min(255, Math.max(0, Math.floor(510 * (1 - healthRatio)))); // Green decreases with healthRatio.
  const barColor = `rgb(${r}, ${g}, 0)`; // Smooth gradient from green to yellow to red.

  // Create gradient for the label.
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, "orange");
  gradient.addColorStop(0.5, "gold");
  gradient.addColorStop(1, "red");

  // Draw label above the health bar.
  ctx.font = '60px "Nasalization", sans-serif'; // Label font.
  ctx.fillStyle = gradient; // Gradient color for the text.
  ctx.textAlign = 'center';
  ctx.fillText(G.bossAsteroid.name || "Boss", canvas.width / 2, y - labelMargin);

  // Draw background (gray bar).
  ctx.fillStyle = 'gray';
  ctx.fillRect(x, y, maxBarWidth, barHeight);

  // Draw foreground (dynamic color bar based on remaining health).
  ctx.fillStyle = barColor;
  ctx.fillRect(x, y, maxBarWidth * (1 - healthRatio), barHeight);

  // Add a border for better visibility.
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, maxBarWidth, barHeight);
}

// ===========================
// Starting a boss
// ===========================
function body(x, y, radius, hp) {
  return { x, y, radius, hp, maxHp: hp, alive: true, vx: 0, vy: 0, fireIn: 2 + Math.random() * 2 };
}

export function spawnBossAsteroid() {
  const level = levelConfig(G.currentLevel);
  const kind = level.boss || 'lightning';
  const hits = level.bossHits || 50;
  const boss = {
    kind,
    name: level.bossName || 'Boss',
    hitsRequired: hits,
    currentHits: 0,
    isDestroyed: false,
    bodies: [],
    mode: 'patrol',
    modeTime: 0,
    dives: 0,
    angle: 0,
    cx: canvas.width / 2,
    cy: 300,
    contactCooldown: 2, // The rocket stays where it was, so no bumping it right away.
  };
  if (kind === 'twin') {
    boss.bodies = [body(canvas.width / 2 - 160, 300, 75, hits / 2), body(canvas.width / 2 + 160, 300, 75, hits / 2)];
    boss.bodies[1].hue = 'purple';
  } else {
    boss.bodies = [body(canvas.width / 2, 100, kind === 'final' ? 120 : kind === 'comet' ? 80 : 100, hits)];
  }
  if (kind === 'comet') boss.modeTime = 3;
  if (kind === 'final') { boss.mode = 'storm'; boss.modeTime = 8; }
  G.bossAsteroid = boss;
}

// Live bodies (most bosses have one).
const alive = () => (G.bossAsteroid ? G.bossAsteroid.bodies.filter((b) => b.alive) : []);

// ===========================
// Damage
// ===========================
export function damageBoss(amount, target) {
  const boss = G.bossAsteroid;
  if (!boss || boss.isDestroyed) return;
  const b = target || alive()[0];
  if (!b) return;
  const dealt = Math.min(amount, b.hp);
  b.hp -= dealt;
  boss.currentHits = Math.min(boss.currentHits + dealt, boss.hitsRequired);
  b.flash = 6;
  if (b.hp <= 0.001) {
    b.alive = false;
    createExplosion(b.x, b.y, b.radius, 40);
    if (alive().length) {
      // One twin down: the other gets angry.
      bossExplosionSound.currentTime = 0;
      bossExplosionSound.play().catch(() => {});
      showLevelText('ONE DOWN!', 'The other twin is angry');
      const other = alive()[0];
      other.vx = (Math.random() < 0.5 ? -1 : 1) * 5.5;
      other.vy = 5;
    } else {
      bossDefeated();
    }
  }
}

function bossDefeated() {
  const boss = G.bossAsteroid;
  boss.isDestroyed = true;
  boss.bodies.forEach((b) => createExplosion(b.x, b.y, b.radius, 50));
  for (let i = 0; i < 30; i++) {
    createExplosion(Math.random() * canvas.width, Math.random() * canvas.height, Math.random() * 20 + 10, Math.random() * 15 + 10);
  }

  // Play the explosion sound effect and fade it out.
  bossExplosionSound.volume = 1;
  bossExplosionSound.currentTime = 0;
  bossExplosionSound.play().catch((err) => console.error('Error playing boss explosion sound:', err));
  const fadeStep = bossExplosionSound.volume / 30;
  const fadeOutInterval = setInterval(() => {
    if (bossExplosionSound.volume > 0) {
      bossExplosionSound.volume = Math.max(0, bossExplosionSound.volume - fadeStep);
    } else {
      clearInterval(fadeOutInterval);
      bossExplosionSound.pause();
      bossExplosionSound.currentTime = 0;
      bossExplosionSound.volume = 1;
    }
  }, 100);

  G.bossProjectiles = [];
  G.enemyShots = [];

  if (isFinalLevel(G.currentLevel)) {
    // The last boss: on to the victory screen.
    if (G.gameMusic) stopGameMusic();
    setTimeout(() => displayVictoryScreen(), 3000);
    return;
  }

  // Any other boss: a bonus life, then the next level.
  G.lives++;
  G.lifeImages.push(G.lifeImages[0] || true);
  showLevelText('BOSS DEFEATED!', '+1 LIFE');
  const next = G.currentLevel + 1;
  G.levelAdvancing = true;
  setTimeout(() => {
    G.bossAsteroid = null;
    if (!G.isGameOver) loadLevel(next);
    G.levelAdvancing = false;
  }, 4000);
}

// ===========================
// Drawing
// ===========================
function drawStormBody(b) {
  {
    const pulseRadius = b.radius + Math.sin(Date.now() / 200) * 10;

      // Flashing blue glow around the boss.
    const glowColor = Math.random() > 0.5 ? 'rgba(0, 0, 255, 0.3)' : 'rgba(173, 216, 230, 0.3)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, pulseRadius, 0, Math.PI * 2);
    ctx.fillStyle = glowColor;
    ctx.fill();
    ctx.closePath();

    // Draw boss body with a radial gradient (adds texture).
    const bodyGradient = ctx.createRadialGradient(
      b.x,
      b.y,
      b.radius * 0.1,
      b.x,
      b.y,
      b.radius
    );
    bodyGradient.addColorStop(0, 'blue');
    bodyGradient.addColorStop(0.5, 'darkblue');
    bodyGradient.addColorStop(1, 'black');
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.closePath();

    // Lightning pulses around the boss.
    for (let i = 0; i < 6; i++) { // Adjust number of pulses.
      const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5; // Randomize angles slightly.
      const endX = b.x + Math.cos(angle) * (b.radius + 30);
      const endY = b.y + Math.sin(angle) * (b.radius + 30);

      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = `rgba(0, 191, 255, ${Math.random() * 0.5 + 0.5})`;
      ctx.lineWidth = Math.random() * 2 + 1;
      ctx.stroke();
      ctx.closePath();
    }
  }
}

function sphere(b, inner, mid, outer) {
  const g = ctx.createRadialGradient(b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.1, b.x, b.y, b.radius);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawCometBody(b, boss) {
  // Tail streams away from the way it's moving (straight up when still).
  const speed = Math.hypot(b.vx, b.vy);
  const ux = speed > 0.5 ? -b.vx / speed : 0, uy = speed > 0.5 ? -b.vy / speed : -1;
  const len = b.radius * (boss.mode === 'dive' ? 6 : 3.5);
  const tail = ctx.createLinearGradient(b.x, b.y, b.x + ux * len, b.y + uy * len);
  tail.addColorStop(0, 'rgba(190, 235, 255, 0.8)');
  tail.addColorStop(1, 'rgba(60, 120, 255, 0)');
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = tail;
  ctx.lineWidth = b.radius * 1.7;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + ux * len, b.y + uy * len); ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius * 1.3 + Math.sin(Date.now() / 120) * 6, 0, Math.PI * 2);
  ctx.fillStyle = boss.mode === 'windup' ? 'rgba(255, 60, 60, 0.4)' : 'rgba(150, 210, 255, 0.3)';
  ctx.fill();
  sphere(b, '#ffffff', '#9fd8ff', '#2a5ca8');
  if (boss.mode === 'windup') {
    // Aim line: shows where it's about to dive.
    ctx.save();
    ctx.setLineDash([16, 14]);
    ctx.strokeStyle = 'rgba(255, 80, 80, 0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(boss.diveX, boss.diveY); ctx.stroke();
    ctx.restore();
  }
}

function drawTwinBody(b) {
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius + 12 + Math.sin(Date.now() / 180) * 6, 0, Math.PI * 2);
  ctx.fillStyle = b.hue === 'purple' ? 'rgba(170, 60, 255, 0.3)' : 'rgba(255, 110, 30, 0.3)';
  ctx.fill();
  if (b.hue === 'purple') sphere(b, '#e2b0ff', '#7a22c8', '#1a0030');
  else sphere(b, '#ffd090', '#d0461a', '#300a00');
}

function drawDarkStar(b, boss) {
  const enraged = boss.currentHits > boss.hitsRequired / 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius + 18 + Math.sin(Date.now() / 140) * 10, 0, Math.PI * 2);
  ctx.fillStyle = enraged ? 'rgba(255, 30, 60, 0.35)' : 'rgba(150, 40, 255, 0.3)';
  ctx.fill();
  sphere(b, enraged ? '#ff5050' : '#b04cff', '#3a0a40', '#000000');
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.5;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x + Math.cos(angle) * (b.radius + 40), b.y + Math.sin(angle) * (b.radius + 40));
    ctx.strokeStyle = `rgba(210, 120, 255, ${Math.random() * 0.5 + 0.5})`;
    ctx.lineWidth = Math.random() * 2 + 1;
    ctx.stroke();
  }
  if (boss.mode === 'windup') {
    ctx.save();
    ctx.setLineDash([16, 14]);
    ctx.strokeStyle = 'rgba(255, 80, 80, 0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(boss.diveX, boss.diveY); ctx.stroke();
    ctx.restore();
  }
}

export function drawBossAsteroid() {
  const boss = G.bossAsteroid;
  if (!boss || boss.isDestroyed) return;
  if (boss.kind === 'twin' && alive().length === 2) {
    // Energy tether between the twins.
    const [a, c] = boss.bodies;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y);
    ctx.strokeStyle = `rgba(255, 200, 255, ${0.25 + Math.random() * 0.3})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  alive().forEach((b) => {
    if (boss.kind === 'comet') drawCometBody(b, boss);
    else if (boss.kind === 'twin') drawTwinBody(b);
    else if (boss.kind === 'final') drawDarkStar(b, boss);
    else drawStormBody(b);
    if (b.flash > 0) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fill();
      b.flash--;
    }
  });
}

// ===========================
// Boss Projectiles Management
// ===========================
export function createLightningPath(startX, startY, endX, endY) {
  const segments = 8; // Number of segments in the lightning bolt.
  const path = [];
  const dx = (endX - startX) / segments;
  const dy = (endY - startY) / segments;

  let currentX = startX;
  let currentY = startY;

  for (let i = 0; i <= segments; i++) {
    const offsetX = Math.random() * 20 - 10; // Random horizontal offset.
    const offsetY = Math.random() * 20 - 10; // Random vertical offset.
    path.push({ x: currentX + offsetX, y: currentY + offsetY });
    currentX += dx;
    currentY += dy;
  }
  return path;
}


export function updateBossProjectiles(deltaTime) {
  G.bossProjectiles = G.bossProjectiles.filter((projectile, index) => {

    // Reduce lifespan.
    projectile.life -= deltaTime;
    if (projectile.life <= 0) {
        return false;
    }

    // Check collision with the rocket.
    const hit = projectile.path.some((point) => {
        const distance = Math.hypot(point.x - G.targetX, point.y - G.targetY);
        return distance < targetRadius;
    });

      if (hit && !projectile.hitRocket) { // Avoid multiple hits.
        freezeRocket(freezeDuration); // Freeze the rocket.
        projectile.hitRocket = true; // Mark projectile as having hit.
    }

    // Draw the lightning.
    drawBossLightning(projectile);

      return true; // Keep the projectile active until its life expires.
  });
}

// ===========================
// Lightning Mechanics
// ===========================
/**
 * Fire a lightning bolt from a boss body to the player (aimed a little off
 * to one side when spread is given).
 */
export function fireSingleLightning(from = alive()[0], spread = 0) {
  if (!from) return;
  const endX = G.targetX + spread;
  G.bossProjectiles.push({
    x: from.x,
    y: from.y,
    speed: 0, // Lightning is static, no movement.
    path: createLightningPath(from.x, from.y, endX, G.targetY),
    life: 50 // Set a lifespan for the lightning bolt.
  });
}

export function drawBossLightning(projectile) {
  if (!projectile.path || projectile.path.length === 0) {
    console.warn("Lightning path is empty; skipping draw.");
    return;
  }

  ctx.save();
  ctx.lineJoin = 'round';

  ctx.beginPath();
  projectile.path.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
  });

  // Blue glow (a wide faint stroke), then the bright bolt on top.
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0, 0, 255, 0.25)';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(173, 216, 230, 0.8)'; // Lightning color.
  ctx.stroke();
  ctx.restore();
}

// ===========================
// Movement
// ===========================
// The Storm's movement: a steady bounce around the top half of the screen.
function bounce(b, min, max, dt, vxKey = 'bossSpeedX', vyKey = 'bossSpeedY') {
  const src = vxKey === 'own' ? b : G;
  const kx = vxKey === 'own' ? 'vx' : vxKey, ky = vxKey === 'own' ? 'vy' : vyKey;
  src[kx] = Math.sign(src[kx] || 1) * Math.max(min, Math.min(max, Math.abs(src[kx])));
  src[ky] = Math.sign(src[ky] || 1) * Math.max(min, Math.min(max, Math.abs(src[ky])));
  b.x += src[kx] * dt;
  b.y += src[ky] * dt;
  if (b.x < b.radius) { b.x = b.radius; src[kx] = Math.abs(src[kx]); }
  else if (b.x > canvas.width - b.radius) { b.x = canvas.width - b.radius; src[kx] = -Math.abs(src[kx]); }
  const minY = TOP + b.radius + 20, maxY = Math.max(minY + 40, canvas.height * 0.5);
  if (b.y < minY) { b.y = minY; src[ky] = Math.abs(src[ky]); }
  else if (b.y > maxY) { b.y = maxY; src[ky] = -Math.abs(src[ky]); }
}

// Dive attack used by the Comet and Dark Star: wind up (aim line shows),
// charge at where the rocket was, then climb back up.
function diveStep(boss, b, dt, speed) {
  if (boss.mode === 'windup') {
    b.x += (Math.random() - 0.5) * 6; // Shudder.
    if (boss.modeTime <= 0) {
      boss.mode = 'dive';
      const d = Math.hypot(boss.diveX - b.x, boss.diveY - b.y) || 1;
      b.vx = (boss.diveX - b.x) / d * speed;
      b.vy = (boss.diveY - b.y) / d * speed;
    }
  } else if (boss.mode === 'dive') {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const past = (b.vy > 0 ? b.y >= boss.diveY : b.y <= boss.diveY);
    if (past || b.y > canvas.height - b.radius || b.x < b.radius || b.x > canvas.width - b.radius) {
      b.x = Math.max(b.radius, Math.min(canvas.width - b.radius, b.x));
      b.y = Math.min(canvas.height - b.radius, b.y);
      createExplosion(b.x, b.y, b.radius * 0.6, 15);
      boss.mode = 'return';
    }
  } else if (boss.mode === 'return') {
    const homeY = TOP + b.radius + 40;
    b.vx = 0; b.vy = -6;
    b.y += b.vy * dt;
    if (b.y <= homeY) { b.y = homeY; return true; }
  }
  return false;
}

function startWindup(boss, b, seconds = 0.9) {
  boss.mode = 'windup';
  boss.modeTime = seconds;
  boss.diveX = G.targetX;
  boss.diveY = G.targetY;
}

function updateStorm(boss, dt) {
  const b = alive()[0];
  bounce(b, 4, 5, dt);
  if (G.bossFireCooldown <= 0 && G.bossLightningReady) {
    fireSingleLightning(b);
    G.bossFireCooldown = Math.random() * 4 + 1; // Cooldown (1-5 seconds).
  } else {
    G.bossFireCooldown -= sec(dt);
  }
}

function updateComet(boss, dt) {
  const b = alive()[0];
  boss.modeTime -= sec(dt);
  if (boss.mode === 'patrol') {
    b.vx = G.bossSpeedX; b.vy = G.bossSpeedY;
    bounce(b, 3, 4, dt);
    // Sheds ice chunks on the way.
    b.fireIn -= sec(dt);
    if (b.fireIn <= 0 && G.bossLightningReady) {
      throwRock(b.x, b.y + b.radius, 0, 6);
      b.fireIn = 1.4 + Math.random();
    }
    if (boss.modeTime <= 0 && G.bossLightningReady) startWindup(boss, b);
  } else if (diveStep(boss, b, dt, 17)) {
    boss.mode = 'patrol';
    boss.modeTime = boss.currentHits > boss.hitsRequired / 2 ? 2 + Math.random() : 3 + Math.random() * 2;
  }
}

function updateTwins(boss, dt) {
  const bodies = alive();
  if (bodies.length === 2) {
    // Circling each other while the pair drifts around.
    const center = { x: boss.cx, y: boss.cy, radius: 240 };
    bounce(center, 2.5, 3.5, dt);
    boss.cx = center.x; boss.cy = center.y;
    boss.angle += 0.025 * dt;
    boss.bodies[0].x = boss.cx + Math.cos(boss.angle) * 160;
    boss.bodies[0].y = boss.cy + Math.sin(boss.angle) * 90;
    boss.bodies[1].x = boss.cx - Math.cos(boss.angle) * 160;
    boss.bodies[1].y = boss.cy - Math.sin(boss.angle) * 90;
  } else {
    bounce(bodies[0], 5, 6, dt, 'own');
  }
  const angry = bodies.length === 1;
  bodies.forEach((b) => {
    b.fireIn -= sec(dt);
    if (b.fireIn <= 0 && G.bossLightningReady) {
      if (b.hue === 'purple') fireEnemyShot(b.x, b.y, 0, angry ? 9 : 7, 'purple');
      else throwRock(b.x, b.y, 0, angry ? 9 : 7);
      if (angry) fireEnemyShot(b.x, b.y, 0.25, 8, 'purple');
      b.fireIn = angry ? 0.9 + Math.random() * 0.8 : 2 + Math.random() * 1.5;
    }
  });
}

function updateDarkStar(boss, dt) {
  const b = alive()[0];
  const enraged = boss.currentHits > boss.hitsRequired / 2;
  boss.modeTime -= sec(dt);
  if (boss.mode === 'storm') {
    bounce(b, enraged ? 5 : 4, enraged ? 6 : 5, dt);
    if (G.bossFireCooldown <= 0 && G.bossLightningReady) {
      fireSingleLightning(b);
      if (enraged) fireSingleLightning(b, (Math.random() < 0.5 ? -1 : 1) * 160);
      G.bossFireCooldown = Math.random() * 1.5 + (enraged ? 0.8 : 1.2);
    } else {
      G.bossFireCooldown -= sec(dt);
    }
    if (boss.modeTime <= 0 && G.bossLightningReady) { boss.dives = enraged ? 3 : 2; startWindup(boss, b, enraged ? 0.7 : 0.9); }
  } else if (boss.mode === 'volley') {
    b.fireIn -= sec(dt);
    b.x += Math.sin(Date.now() / 400) * 2 * dt;
    if (b.fireIn <= 0) {
      const n = enraged ? 5 : 3;
      for (let i = 0; i < n; i++) throwRock(b.x, b.y + b.radius * 0.5, (i - (n - 1) / 2) * 0.28, 7);
      fireEnemyShot(b.x, b.y, 0, 8, 'purple');
      b.fireIn = enraged ? 0.9 : 1.3;
      boss.volleys--;
    }
    if (boss.volleys <= 0) { boss.mode = 'storm'; boss.modeTime = enraged ? 6 : 8; }
  } else if (diveStep(boss, b, dt, enraged ? 19 : 16)) {
    if (--boss.dives > 0) startWindup(boss, b, enraged ? 0.6 : 0.8);
    else { boss.mode = 'volley'; boss.volleys = 3; b.fireIn = 0.5; }
  }
}

// ===========================
// Boss Update Function
// ===========================
export function updateBossAsteroid(deltaTime) {
  const boss = G.bossAsteroid;
  if (!boss || boss.isDestroyed) return;

  if (boss.kind === 'comet') updateComet(boss, deltaTime);
  else if (boss.kind === 'twin') updateTwins(boss, deltaTime);
  else if (boss.kind === 'final') updateDarkStar(boss, deltaTime);
  else updateStorm(boss, deltaTime);

  // Running into a boss hurts (half-second cooldown so it isn't instant death).
  if (boss.contactCooldown > 0) boss.contactCooldown -= sec(deltaTime);
  for (const b of alive()) {
    if (boss.contactCooldown <= 0 && Math.hypot(G.targetX - b.x, G.targetY - b.y) < b.radius + targetRadius) {
      boss.contactCooldown = 0.5;
      hurtRocket(30);
      if (G.isGameOver) return;
    }
  }

  // Lasers that reach a boss body.
  G.laserPositions = G.laserPositions.filter((laser) => {
    const hit = alive().find((b) => Math.hypot(b.x - laser.x, b.y - laser.y) < b.radius);
    if (!hit || boss.isDestroyed) return true;
    createExplosion(laser.x, laser.y, hit.radius / 3, 8);
    damageBoss(1, hit);
    return false; // Remove the laser.
  });
}
