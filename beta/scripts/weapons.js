import {charge,release,activate} from './signatures.js'
import { track } from './daily.js';
import { powerFactor, laserStyle } from './economy.js';
// The rocket's laser: firing, flight and hitting asteroids or the boss.
import { G } from './state.js?v=202612200200';
import { canvas, ctx } from './canvas.js?v=202612200200';
import { laserSpeed, rocketScaleX, rocketScaleY, targetRadius } from './config.js?v=202612200200';
import { createExplosion } from './effects.js?v=202612200200';
import { damageBoss } from './boss.js?v=202612200200';
import { spawnShards } from './asteroids.js?v=202612200200';
import { LASER_COLORS, LASER_DAMAGE, fireInterval, shipMark, shipSize, shotPattern } from './ship.js?v=202612200200';
import { POINTS, addScore } from './progress.js?v=202612200200';
import { maybeDrop } from './powerups.js?v=202612200200';
import { explodeMine } from './hazards.js?v=202612200200';
import { destroySound, hitSound, laserSound } from './sounds.js?v=202612200200';
import { recordShots } from './w12.js?v=202612200200';
import { rivetHit } from './w10.js?v=202612200200';
import { w9Down } from './w9.js?v=202612200200';
import { w7Burst } from './w7.js?v=202612200200';
import { boostVolley, stampNewShots, steerRocket, drawRocket, rocketBlast, drawFlameShot } from './boosts.js';

// ===========================
// Weapon Firing Mechanism
// ===========================
/**
 * Fire the player's weapon (laser).
 */
export function useAbility(x,y){
 if(G.mission?.world===5||briefingUp())return false
 return activate(()=>release(laserSpeed,LASER_DAMAGE[shipMark()],checkLaserHit),x,y)
}
const briefingUp = () => { const b = G.mission || G.packBrief; return G.briefing || !!(b && b.brief && G.levelTextDisplayTime > 0 && G.levelText === b.mission); };
export function fireWeapon() {
  if(G.mission?.world===5)return
  // Prevent firing if the game is over, the victory screen is active, or the title screen is being displayed.
  if (G.wreck || G.gameOverFlag || !G.gameStarted || G.isGameOver) {
    return;
  }
  // Hold fire while a mission briefing is up, until its words have faded.
  if (briefingUp()) return;
  // Hold fire through the boss celebration and the between-world screens.
  if (G.celebration || G.storyActive || (G.levelAdvancing && !G.bossAsteroid)) return;
  if (G.bossAsteroid && G.bossAsteroid.isDestroyed) return;

  // Holding the space bar repeats fast: keep to the ship's fire rate.
  const now = performance.now();
  if (now - (G.lastShotAt || 0) < fireInterval() * 0.9) return;
  G.lastShotAt = now;

  // Play the laser firing sound.
  laserSound.currentTime = 0; // Reset to the start (allow rapid-fire sounds).
  laserSound.play().catch((err) => console.error('Error playing laser sound:', err));
  laserSound.volume = 0.5; // Set volume between 0.0 (mute) and 1.0 (max).

  // One shot per cannon: the pattern depends on the ship's Mark (and any
  // Spread Shot power-up). Angled shots fan out to the sides.
  const { h } = shipSize();
  const color = laserStyle() || LASER_COLORS[shipMark()];

  const before = G.laserPositions.length;
  shotPattern().forEach((shot) => {
    const { dx, a } = shot;
    G.laserPositions.push({
      x: G.targetX + dx,
      y: G.targetY - h / 2 + (dx ? h * 0.25 : 6),
      vx: Math.sin(a) * laserSpeed,
      vy: -Math.cos(a) * laserSpeed,
      color,
      dmg: LASER_DAMAGE[shipMark()] * (shot.extra ? 0.4 : 1) * powerFactor(),   // The spread's extra shots hit bosses softer.
      power: powerFactor(),   // Laser Power upgrade.
      electric: shipMark() === 7,   // Mark VII Nightjar fires lightning bolts.
    });
  });
  if (G.loop) recordShots(G.laserPositions.slice(before));   // Mark XII is listening.
  // Twin, Flame Shot and Rockets add to the volley (see boosts.js).
  stampNewShots(); boostVolley();
}


// ===========================
// Laser Update and Drawing
// ===========================
// Update the positions and states of all lasers.
export function updateLasers(deltaTime) {
  G.laserPositions = G.laserPositions.filter((laser) => {
    if(laser.rocket)steerRocket(laser,deltaTime)
    else if(laser.target&&!laser.target.isDestroyed&&laser.target.alive!==false){
      const dx=laser.target.x-laser.x,dy=laser.target.y-laser.y
      const v=Math.min(laserSpeed,Math.hypot(dx,dy)/Math.max(.01,deltaTime))
      const angle=Math.atan2(dy,dx);laser.vx=v*Math.cos(angle);laser.vy=v*Math.sin(angle)
    }
    laser.px = laser.x; laser.py = laser.y;   // Where it was (hits are checked along the whole step).
    laser.x += (laser.vx || 0) * deltaTime;
    laser.y += (laser.vy === undefined ? -laserSpeed : laser.vy) * deltaTime;
    let hit = false;

    G.asteroids.forEach((asteroid) => {
      if (hit || asteroid.isDestroyed || laser.hitSet?.has(asteroid)) return;
      if (checkLaserHit(laser, asteroid)) {
        if (G.rivet === 'ready') rivetHit(asteroid);   // Auger: the charge is planted here.
        // Flame Shot goes on through, leaving the target burning.
        if (laser.flame) { laser.hitSet.add(asteroid); asteroid.burn = 2; return; }
        if (laser.rocket) rocketBlast(laser);
        if (laser.electric) chainArc(laser, asteroid);   // Nightjar: an arc jumps to the next enemy.
        hit = true;
      }
    });
    if (laser.rocket && laser.age > 4) return false;

    if (hit || laser.y <= 0 || laser.y>canvas.height+30 || laser.x < -20 || laser.x > canvas.width + 20) return false; // Remove laser if off-screen or hit.
    if (laser.rocket) drawRocket(laser); else if (laser.flame) drawFlameShot(laser); else if (laser.electric) drawBolt(laser); else drawLaser(laser);
    return true;
  });
  drawArcs(deltaTime);
}

// Mark VII's lightning: each shot is a short jagged bolt of purple lightning,
// re-forked every few frames so it crackles as it flies; when one hits, a
// small arc jumps to the nearest other enemy and zaps it too.
function zig(x1, y1, x2, y2, jag, seed) {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 12)), pts = [[x1, y1]];
  const nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1;
  for (let k = 1; k < n; k++) { const r = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453, off = ((r - Math.floor(r)) - 0.5) * jag; pts.push([x1 + (x2 - x1) * k / n + nx / L * off, y1 + (y2 - y1) * k / n + ny / L * off]); }
  pts.push([x2, y2]);
  return pts;
}
function strokeBolt(pts, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [w, col] of [[12, `rgba(190, 120, 255, ${0.28 * a})`], [5, `rgba(215, 175, 255, ${0.8 * a})`], [1.8, `rgba(255, 255, 255, ${a})`]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
  ctx.restore();
}
function drawBolt(laser) {
  const vx = laser.vx || 0, vy = laser.vy === undefined ? -laserSpeed : laser.vy, sp = Math.hypot(vx, vy) || 1, len = laser.special ? 70 : 44;
  const seed = Math.floor(performance.now() / 55) + (laser.x | 0);
  strokeBolt(zig(laser.x, laser.y, laser.x - vx / sp * len, laser.y - vy / sp * len, 14, seed));
}
let arcs = [];
function chainArc(laser, from) {
  let best = null, bd = 170;
  for (const a of G.asteroids) { if (a === from || a.isDestroyed) continue; const d = Math.hypot(a.x - from.x, a.y - from.y); if (d < bd) { bd = d; best = a; } }
  if (!best) return;
  arcs.push({ x1: from.x, y1: from.y, x2: best.x, y2: best.y, t: 0.18 });
  checkLaserHit({ x: best.x, y: best.y, power: 1, dmg: 0, special: false }, best);   // One extra hit (counts and scores as usual).
}
function drawArcs(dt) {
  arcs = arcs.filter((r) => { r.t -= dt / 60; if (r.t <= 0) return false; strokeBolt(zig(r.x1, r.y1, r.x2, r.y2, 26, Math.floor(performance.now() / 40)), Math.min(1, r.t / 0.12)); return true; });
}

// Draw an individual laser on the canvas: a glowing bolt (a bright white
// core inside a colored glow, tapering to a fading tail), pre-drawn once per
// color and added as light, pointing the way it flies.
const bolts = new Map();
function boltSprite(color) {
  if (bolts.has(color)) return bolts.get(color);
  const W = 24, H = 76, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // The glow: wide and soft, brightest at the head, fading down the tail.
  const glow = g.createLinearGradient(0, 0, 0, H);
  glow.addColorStop(0, color); glow.addColorStop(0.35, color); glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = 0.55; g.fillStyle = glow; g.filter = 'blur(3px)';
  g.beginPath(); g.ellipse(W / 2, H * 0.42, W * 0.3, H * 0.4, 0, 0, Math.PI * 2); g.fill();
  g.filter = 'none'; g.globalAlpha = 1;
  // The core: thin and white-hot near the head.
  const core = g.createLinearGradient(0, 0, 0, H);
  core.addColorStop(0, '#ffffff'); core.addColorStop(0.45, color); core.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = core; g.beginPath(); g.ellipse(W / 2, H * 0.4, 2.6, H * 0.36, 0, 0, Math.PI * 2); g.fill();
  bolts.set(color, cv);
  return cv;
}
export function drawLaser(laser) {
  const vx = laser.vx || 0, vy = laser.vy === undefined ? -laserSpeed : laser.vy;
  const sp = boltSprite(laser.color || '#7CFC00'), k = laser.special ? 1.9 : 1;
  ctx.save();
  ctx.translate(laser.x, laser.y);
  ctx.rotate(Math.atan2(vy, vx) + Math.PI / 2);   // The head leads.
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(sp, -sp.width * k / 2, -sp.height * 0.08 * k, sp.width * k, sp.height * k);
  ctx.restore();
}

// Check laser hit (collision with asteroid).
export function checkLaserHit(laser, asteroid) {
  if (asteroid.ghost) return false;   // Out of reach (World 11).
  // Checked along the laser's whole path this frame, so small, fast pieces
  // (shards from a split rock or an ice chunk) can't slip between frames.
  // Small pieces also get a slightly bigger target than they look.
  const r = asteroid.kind === 'shard' ? Math.max(asteroid.radius, 20) : asteroid.radius;
  let d;
  if (laser.px === undefined) d = Math.hypot(asteroid.x - laser.x, asteroid.y - laser.y);
  else {
    const sx = laser.x - laser.px, sy = laser.y - laser.py, L = sx * sx + sy * sy || 1;
    const u = Math.max(0, Math.min(1, ((asteroid.x - laser.px) * sx + (asteroid.y - laser.py) * sy) / L));
    d = Math.hypot(asteroid.x - (laser.px + sx * u), asteroid.y - (laser.py + sy * u));
  }
  const hit = d < r;

  if (hit) {
    // Asteroid, satellite, comet or shard (bosses are handled in boss.js).
    asteroid.hits+=laser.power||1;
    asteroid.hitFlashTime = 10; // Flash effect on hit.

    if (asteroid.hits >= (asteroid.maxHits || 5)) {
      charge(laser);asteroid.isDestroyed = true;
      track('kill');   // Daily missions.
      if (!G.goalKind || asteroid.kind === G.goalKind) G.asteroidsDestroyed++; // Count it (World 7 counts only its target ships).
      addScore(POINTS[asteroid.kind || 'rock'] || 10, asteroid.x, asteroid.y);
      maybeDrop(asteroid); // Sometimes leaves a power-up behind.
      if (asteroid.kind === 'mine') explodeMine(asteroid); // Takes out everything nearby.
      if (asteroid.w9) w9Down(asteroid);
      if (asteroid.w7) w7Burst(asteroid);   // World 7's ships: a mint shockwave.
      if (asteroid.kind === 'splitter' || (asteroid.kind === 'ice' && !asteroid.wave)) spawnShards(asteroid); // Breaks into shards.

      // During a boss fight, every kill takes 1% off the boss.
      if (G.bossAsteroid && !G.bossAsteroid.isDestroyed) {
        damageBoss(G.bossAsteroid.hitsRequired * 0.01);
      }

      // Trigger a smaller explosion for asteroids/satellites.
      createExplosion(asteroid.x, asteroid.y, asteroid.radius, 15);

      // Play destroy sound.
      destroySound.currentTime = 0;
      if(!G.mission && !G.bossAsteroid && G.targetAsteroids>0 && G.asteroidsDestroyed>=G.targetAsteroids)return true;
      destroySound.play().catch((err) => console.error("Error playing destroy sound:", err));return true;
    }

    // Play hit sound.
    if (laser.quiet) return hit;   // Burning and blasts: no extra click.
    hitSound.currentTime = 0;
    hitSound.play().catch((err) => console.error("Error playing hit sound:", err));
  }

  return hit;
}
