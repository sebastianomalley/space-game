// The rocket's laser: firing, flight and hitting asteroids or the boss.
import { G } from './state.js?v=202612112048';
import { canvas, ctx } from './canvas.js?v=202612112048';
import { laserSpeed, rocketScaleX, rocketScaleY, targetRadius } from './config.js?v=202612112048';
import { createExplosion } from './effects.js?v=202612112048';
import { damageBoss } from './boss.js?v=202612112048';
import { spawnShards } from './asteroids.js?v=202612112048';
import { destroySound, hitSound, laserSound } from './sounds.js?v=202612112048';

// ===========================
// Weapon Firing Mechanism
// ===========================
/**
 * Fire the player's weapon (laser).
 */
export function fireWeapon() {
  // Prevent firing if the game is over, the victory screen is active, or the title screen is being displayed.
  if (G.gameOverFlag || !G.gameStarted || G.isGameOver) {
    return;
  }

  // Play the laser firing sound.
  laserSound.currentTime = 0; // Reset to the start (allow rapid-fire sounds).
  laserSound.play().catch((err) => console.error('Error playing laser sound:', err));
  laserSound.volume = 0.5; // Set volume between 0.0 (mute) and 1.0 (max).

  // Recompute the rocket's drawn size to match drawTarget():
  const scaledWidth  = targetRadius * 4 * rocketScaleX;
  const scaledHeight = targetRadius * 4 * rocketScaleY;

  // Calculate laser's starting position at the top center of the rocket.
  const laserX = G.targetX;  
  const laserY = G.targetY - (scaledHeight / 2) + 10; // 10px offset above the top.

  G.laserPositions.push({
    x: laserX,
    y: laserY,
  });
}


// ===========================
// Laser Update and Drawing
// ===========================
// Update the positions and states of all lasers.
export function updateLasers(deltaTime) {
  G.laserPositions = G.laserPositions.filter((laser) => {
    laser.y -= laserSpeed * deltaTime;
    let hit = false;

    G.asteroids.forEach((asteroid) => {
      if (!asteroid.isDestroyed && checkLaserHit(laser, asteroid)) {
        hit = true;
      }
    });

    if (hit || laser.y <= 0) return false; // Remove laser if off-screen or hit.
    drawLaser(laser);
    return true;
  });
}

// Draw an individual laser on the canvas.
export function drawLaser(laser) {
  let laserColor = 'lime'; // Default color.

  ctx.beginPath();
  ctx.moveTo(laser.x, laser.y);
  ctx.lineTo(laser.x, laser.y - 15);
  ctx.strokeStyle = laserColor;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.closePath();
}

// Check laser hit (collision with asteroid).
export function checkLaserHit(laser, asteroid) {
  const hit = Math.hypot(asteroid.x - laser.x, asteroid.y - laser.y) < asteroid.radius;

  if (hit) {
    // Asteroid, satellite, comet or shard (bosses are handled in boss.js).
    asteroid.hits++;
    asteroid.hitFlashTime = 10; // Flash effect on hit.

    if (asteroid.hits >= (asteroid.maxHits || 5)) {
      asteroid.isDestroyed = true;
      G.asteroidsDestroyed++; // Increment destroyed count.
      if (asteroid.kind === 'splitter') spawnShards(asteroid); // Breaks into shards.

      // During a boss fight, every kill takes 1% off the boss.
      if (G.bossAsteroid && !G.bossAsteroid.isDestroyed) {
        damageBoss(G.bossAsteroid.hitsRequired * 0.01);
      }

      // Trigger a smaller explosion for asteroids/satellites.
      createExplosion(asteroid.x, asteroid.y, asteroid.radius, 15);

      // Play destroy sound.
      destroySound.currentTime = 0;
      destroySound.play().catch((err) => console.error("Error playing destroy sound:", err));
    }

    // Play hit sound.
    hitSound.currentTime = 0;
    hitSound.play().catch((err) => console.error("Error playing hit sound:", err));
  }

  return hit;
}
