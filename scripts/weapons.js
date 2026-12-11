// The rocket's laser: firing, flight and hitting asteroids or the boss.
import { G } from './state.js?v=202612111323';
import { stopGameMusic } from './audio.js?v=202612111323';
import { canvas, ctx } from './canvas.js?v=202612111323';
import { BOSS_HIT_COOLDOWN_DURATION, laserSpeed, rocketScaleX, rocketScaleY, targetRadius } from './config.js?v=202612111323';
import { createExplosion } from './effects.js?v=202612111323';
import { displayVictoryScreen } from './screens.js?v=202612111323';
import { bossExplosionSound, destroySound, hitSound, laserSound } from './sounds.js?v=202612111323';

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
    // Check if the hit asteroid is the boss.
    if (G.bossAsteroid && !G.bossAsteroid.isDestroyed && asteroid === G.bossAsteroid) {
      if (G.bossHitCooldown <= 0) { // Check if cooldown has expired.
        G.bossHitCooldown = BOSS_HIT_COOLDOWN_DURATION; // Reset cooldown.
        // Handle boss asteroid hit.
        G.bossAsteroid.hitsRequired--;
        G.bossAsteroid.bossHitFlashTime = 10; // Flash for 10 frames.
            
        // Trigger hit feedback.
        createExplosion(G.bossAsteroid.x, G.bossAsteroid.y, G.bossAsteroid.radius, 10); // Smaller explosion on hit.
        G.bossAsteroid.radius *= 0.98; // Slight shrink on hit.

        // Play hit sound.
        hitSound.currentTime = 0;
        hitSound.play().catch((err) => console.error("Error playing hit sound:", err));

        // Check if the boss is defeated.
        if (G.bossAsteroid.hitsRequired <= 0) {
          G.bossAsteroid.isDestroyed = true;

          // Trigger a large explosion for the boss.
          createExplosion(G.bossAsteroid.x, G.bossAsteroid.y, G.bossAsteroid.radius, 50);
          bossExplosionSound.currentTime = 0;
          bossExplosionSound.play().catch((err) => console.error("Error playing destroy sound:", err));

          // Trigger scattered explosions across the screen.
          for (let i = 0; i < 30; i++) {
            const randomX = Math.random() * canvas.width;
            const randomY = Math.random() * canvas.height;
            createExplosion(randomX, randomY, Math.random() * 20 + 10, Math.random() * 15 + 10);
          }

          // Stop the level music.
          if (G.gameMusic) {
            stopGameMusic();
          }

          // Wait before transitioning to the victory screen.
          setTimeout(() => {
            displayVictoryScreen();
          }, 3000); // Adjust the delay as needed to see the explosion.
        }
      }
    } else {
      // Handle regular asteroid or satellite hit.
      asteroid.hits++;
      asteroid.hitFlashTime = 10; // Flash effect on hit.
    
      if (asteroid.hits >= 5) {
        asteroid.isDestroyed = true;
        G.asteroidsDestroyed++; // Increment destroyed count.
        
        // On level 3, reduce boss health by 1% if an asteroid or satellite is destroyed.
        if (G.currentLevel === 3 && G.bossAsteroid && !G.bossAsteroid.isDestroyed) {
          const bossHealthReduction = G.bossAsteroid.hitsRequired * 0.01; // 1% of total health.
          G.bossAsteroid.currentHits = Math.min(
            G.bossAsteroid.currentHits + bossHealthReduction,
            G.bossAsteroid.hitsRequired
          );
          console.log(
            `Boss health reduced by 1% due to asteroid/satellite destruction. Current health: ${G.bossAsteroid.hitsRequired - G.bossAsteroid.currentHits}`
          );
          // Immediately check if the boss is defeated.
          if (G.bossAsteroid.currentHits >= G.bossAsteroid.hitsRequired) {
            G.bossAsteroid.currentHits = G.bossAsteroid.hitsRequired; // Ensure health doesn't go over the max.
            G.bossAsteroid.isDestroyed = true;

            console.log("Boss defeated by asteroid hit!");

            // Trigger boss explosion and scattered explosions.
            createExplosion(G.bossAsteroid.x, G.bossAsteroid.y, G.bossAsteroid.radius, 50);
            bossExplosionSound.currentTime = 0;
            bossExplosionSound.play().catch((err) => console.error("Error playing destroy sound:", err));
            // Stop the level music.
            if (G.gameMusic) {
              stopGameMusic();
            }
            setTimeout(() => {
                displayVictoryScreen();
            }, 3000); // Delay before displaying the victory screen.
          }
        }

        // Trigger a smaller explosion for asteroids/satellites.
        createExplosion(asteroid.x, asteroid.y, asteroid.radius, 15);

        // Play destroy sound.
        destroySound.currentTime = 0;
        destroySound.play().catch((err) => console.error("Error playing destroy sound:", err));
      }

      // Play hit sound for regular asteroid/satellite hits.
      hitSound.currentTime = 0;
      hitSound.play().catch((err) => console.error("Error playing hit sound:", err));
    }
  }  

  return hit;
}
