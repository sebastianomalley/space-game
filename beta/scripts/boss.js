// The level 3 boss: movement, lightning attacks, health bar.
import { G } from './state.js?v=202612111306';
import { stopGameMusic } from './audio.js?v=202612111306';
import { canvas, ctx } from './canvas.js?v=202612111306';
import { freezeDuration, targetRadius } from './config.js?v=202612111306';
import { createExplosion } from './effects.js?v=202612111306';
import { flashTarget, freezeRocket } from './player.js?v=202612111306';
import { displayVictoryScreen, gameOver } from './screens.js?v=202612111306';
import { bossExplosionSound, rocketHitSound } from './sounds.js?v=202612111306';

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
  ctx.fillText("Boss", canvas.width / 2, y - labelMargin);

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
// Boss Asteroid Management
// ===========================
/**
 * Spawn the boss asteroid with initial properties.
 */
export function spawnBossAsteroid() {
  G.bossAsteroid = {
    x: canvas.width / 2,
    y: 100, // Start near the top.
    radius: 100, // Large size.
    hitsRequired: 50, // Number of hits to destroy.
    currentHits: 0,
    isDestroyed: false,
    color: 'red', // Initial color.
    bossHitFlashTime: 0, // Tracks the duration of the flash effect.
  };
}

/**
 * Draw the boss asteroid with glow and lightning effects.
 */
export function drawBossAsteroid() {
  if (G.bossAsteroid && !G.bossAsteroid.isDestroyed) {
    const pulseRadius = G.bossAsteroid.radius + Math.sin(Date.now() / 200) * 10;

      // Flashing blue glow around the boss.
    const glowColor = Math.random() > 0.5 ? 'rgba(0, 0, 255, 0.3)' : 'rgba(173, 216, 230, 0.3)';
    ctx.beginPath();
    ctx.arc(G.bossAsteroid.x, G.bossAsteroid.y, pulseRadius, 0, Math.PI * 2);
    ctx.fillStyle = glowColor;
    ctx.fill();
    ctx.closePath();

    // Draw boss body with a radial gradient (adds texture).
    const bodyGradient = ctx.createRadialGradient(
      G.bossAsteroid.x,
      G.bossAsteroid.y,
      G.bossAsteroid.radius * 0.1,
      G.bossAsteroid.x,
      G.bossAsteroid.y,
      G.bossAsteroid.radius
    );
    bodyGradient.addColorStop(0, 'blue');
    bodyGradient.addColorStop(0.5, 'darkblue');
    bodyGradient.addColorStop(1, 'black');
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(G.bossAsteroid.x, G.bossAsteroid.y, G.bossAsteroid.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.closePath();

    // Lightning pulses around the boss.
    for (let i = 0; i < 6; i++) { // Adjust number of pulses.
      const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5; // Randomize angles slightly.
      const endX = G.bossAsteroid.x + Math.cos(angle) * (G.bossAsteroid.radius + 30);
      const endY = G.bossAsteroid.y + Math.sin(angle) * (G.bossAsteroid.radius + 30);

      ctx.beginPath();
      ctx.moveTo(G.bossAsteroid.x, G.bossAsteroid.y);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = `rgba(0, 191, 255, ${Math.random() * 0.5 + 0.5})`;
      ctx.lineWidth = Math.random() * 2 + 1;
      ctx.stroke();
      ctx.closePath();
    }
  }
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
    console.log(`Projectile ${index} before update: x=${projectile.x}, y=${projectile.y}, life=${projectile.life}`);

    // Reduce lifespan.
    projectile.life -= deltaTime;
    if (projectile.life <= 0) {
        console.log(`Projectile ${index} expired and removed`);
        return false;
    }

    // Check collision with the rocket.
    const hit = projectile.path.some((point) => {
        const distance = Math.hypot(point.x - G.targetX, point.y - G.targetY);
        return distance < targetRadius;
    });

      if (hit && !projectile.hitRocket) { // Avoid multiple hits.
        console.log(`Projectile ${index} hit the rocket!`);
        freezeRocket(freezeDuration); // Freeze the rocket.
        projectile.hitRocket = true; // Mark projectile as having hit.
    }

    // Draw the lightning.
    drawBossLightning(projectile);
    console.log(`Projectile ${index} lightning drawn successfully`);

      return true; // Keep the projectile active until its life expires.
  });
  console.log(`Remaining boss projectiles: ${G.bossProjectiles.length}`);
}

// ===========================
// Lightning Mechanics
// ===========================
/**
 * Fire a single lightning bolt from the boss to the player.
 */
export function fireSingleLightning() {
  const angleToPlayer = Math.atan2(G.targetY - G.bossAsteroid.y, G.targetX - G.bossAsteroid.x);

  G.bossProjectiles.push({
    x: G.bossAsteroid.x,
    y: G.bossAsteroid.y,
    angle: angleToPlayer,
    speed: 0, // Lightning is static, no movement.
    path: createLightningPath(G.bossAsteroid.x, G.bossAsteroid.y, G.targetX, G.targetY),
    life: 50 // Set a lifespan for the lightning bolt.
  });
  console.log("Fired lightning:", G.bossProjectiles[G.bossProjectiles.length - 1]);
}

export function drawBossLightning(projectile) {
  if (!projectile.path || projectile.path.length === 0) {
    console.warn("Lightning path is empty; skipping draw.");
    return;
  }

  console.log(`Drawing lightning from (${projectile.path[0].x}, ${projectile.path[0].y}) to (${projectile.path[projectile.path.length - 1].x}, ${projectile.path[projectile.path.length - 1].y})`);

  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(173, 216, 230, 0.8)'; // Lightning color.
  ctx.shadowBlur = 15;
  ctx.shadowColor = 'blue';

  ctx.beginPath();
  projectile.path.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
  });

  ctx.stroke();
  ctx.restore();
  console.log("Lightning drawn successfully.");
}

// ===========================
// Boss Asteroid Update Function
// ===========================



export function updateBossAsteroid(deltaTime) {
  if (G.bossAsteroid && !G.bossAsteroid.isDestroyed) {
    const progressBarY = 140; // Y-coordinate of the health bar + extra margin.
    const verticalLimit = canvas.height * 0.5; // Limit vertical movement to 50% of the screen.

    // Ensure minimum and maximum speed thresholds for movement.
    const minSpeed = 4;
    const maxSpeed = 5;

    G.bossSpeedX = Math.sign(G.bossSpeedX || 1) * Math.max(minSpeed, Math.min(maxSpeed, Math.abs(G.bossSpeedX)));
    G.bossSpeedY = Math.sign(G.bossSpeedY || 1) * Math.max(minSpeed, Math.min(maxSpeed, Math.abs(G.bossSpeedY)));

    // Update boss position with speed.
    G.bossAsteroid.x += G.bossSpeedX * deltaTime;
    G.bossAsteroid.y += G.bossSpeedY * deltaTime;

    // Reverse horizontal direction when hitting the canvas edges.
    if (G.bossAsteroid.x < G.bossAsteroid.radius) {
      G.bossAsteroid.x = G.bossAsteroid.radius;
      G.bossSpeedX = Math.abs(G.bossSpeedX); // Move right.
    } else if (G.bossAsteroid.x > canvas.width - G.bossAsteroid.radius) {
      G.bossAsteroid.x = canvas.width - G.bossAsteroid.radius;
      G.bossSpeedX = -Math.abs(G.bossSpeedX); // Move left.
    }

    // Reverse vertical direction when hitting the defined vertical range.
    if (G.bossAsteroid.y < progressBarY + G.bossAsteroid.radius + 20) {
      G.bossAsteroid.y = progressBarY + G.bossAsteroid.radius + 20;
      G.bossSpeedY = Math.abs(G.bossSpeedY); // Move down.
    } else if (G.bossAsteroid.y > verticalLimit) {
      G.bossAsteroid.y = verticalLimit;
      G.bossSpeedY = -Math.abs(G.bossSpeedY); // Move up.
    }

    // Fire a single lightning bolt at regular intervals.
    if (G.bossFireCooldown <= 0 && G.bossLightningReady) {
      fireSingleLightning();
      G.bossFireCooldown = Math.random() * 4 + 1; // Cooldown (1-5 seconds).
    } else {
      G.bossFireCooldown -= deltaTime / 60; // Reduce cooldown over time.
    }

    // Reduce collision cooldown timer.
    if (G.bossCollisionCooldown > 0) {
      G.bossCollisionCooldown -= deltaTime / 60;
    }

    // Check for collision with the player.
    const distanceToPlayer = Math.hypot(G.targetX - G.bossAsteroid.x, G.targetY - G.bossAsteroid.y);
    if (distanceToPlayer < G.bossAsteroid.radius + targetRadius && G.bossCollisionCooldown <= 0) {
      if (G.rocketHealth > 0) {
        // Decrease health and ensure it's not below zero.
        G.rocketHealth -= 30; // Adjust damage as needed.
        G.rocketHealth = Math.max(G.rocketHealth, 0); // Prevent health from going negative.

        // Play rocket hit sound.
        console.log("Playing rocketHitSound...");
        rocketHitSound.currentTime = 0; // Reset to start.
        rocketHitSound.play().catch((err) => console.error("Error playing rocketHitSound:", err));

        // Trigger flashing effect.
        flashTarget();

        console.log(`Rocket Health after boss hit: ${G.rocketHealth}`);

        // Set collision cooldown.
        G.bossCollisionCooldown = 0.5; // Half-second cooldown to prevent rapid health loss.
      }

      // Only trigger game over if health is completely depleted.
      if (G.rocketHealth <= 0) {
          console.log("Game Over triggered by boss collision!");
          gameOver(); // Trigger game over if health is depleted.
          return; // Stop further execution to avoid multiple triggers.
      }
    }

    // Handle collision with lasers.
    G.laserPositions = G.laserPositions.filter((laser) => {
      const distance = Math.hypot(G.bossAsteroid.x - laser.x, G.bossAsteroid.y - laser.y);
      if (distance < G.bossAsteroid.radius) {
        G.bossAsteroid.currentHits++;
        createExplosion(G.bossAsteroid.x, G.bossAsteroid.y, G.bossAsteroid.radius / 2, 10);

        // Check if the boss is defeated.
        if (G.bossAsteroid.currentHits >= G.bossAsteroid.hitsRequired) {
          G.bossAsteroid.isDestroyed = true;

          // Play the explosion sound effect and fade it out.
          bossExplosionSound.currentTime = 0;
          bossExplosionSound.play().catch((err) => console.error('Error playing boss explosion sound:', err));

          // Start fade-out after playing.
          const fadeDuration = 3000; // Fade out over 3 seconds.
          const fadeInterval = 100;  // Volume adjustment interval in ms.
          const fadeStep = bossExplosionSound.volume / (fadeDuration / fadeInterval); // Calculate step size.

          const fadeOutInterval = setInterval(() => {
              if (bossExplosionSound.volume > 0) {
                bossExplosionSound.volume = Math.max(0, bossExplosionSound.volume - fadeStep);
              } else {
                clearInterval(fadeOutInterval); // Stop fading once volume reaches 0.
                bossExplosionSound.pause();
                bossExplosionSound.currentTime = 0; // Reset to the beginning.
              }
          }, fadeInterval);

          // Stop the level music.
          if (G.gameMusic) {
            stopGameMusic();
          }

          // Trigger the explosion effect.
          createExplosion(G.bossAsteroid.x, G.bossAsteroid.y, G.bossAsteroid.radius, 50);
          console.log("Boss destroyed! Transitioning to victory screen...");
          // Show the victory screen after a delay.
          setTimeout(() => displayVictoryScreen(), 7000);
        }
        return false; // Remove the laser.
      }
      return true; // Keep the laser.
    });
  }
}
