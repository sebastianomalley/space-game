// The rocket: movement, drawing, freezing, flashing and losing lives.
import { G } from './state.js?v=202612120710';
import { canvas, ctx } from './canvas.js?v=202612120710';
import { flashDuration, maxRocketHealth, moveStep, rocketScaleX, rocketScaleY, targetRadius } from './config.js?v=202612120710';
import { targetImage } from './images.js?v=202612120710';
import { isBossLevel } from './levels/index.js?v=202612120710';
import { fireVictoryLaser, gameOver } from './screens.js?v=202612120710';
import { sprite } from './sprites.js?v=202612120710';
import { hurtEffect } from './effects.js?v=202612120710';
import { flashSound, freezeSound } from './sounds.js?v=202612120710';


export function freezeRocket(duration = 1) {
  if (G.rocketFrozen) {
    console.log("Rocket is already frozen. Skipping additional freeze.");
    return;
  }

  G.rocketFrozen = true; // Freeze the rocket.
  G.rocketFreezeTimer = duration; // Set the freeze duration.

  // Play the freeze sound.
  freezeSound.currentTime = 0; // Reset the sound to the beginning.
  freezeSound.play().catch((err) => console.error('Error playing freeze sound:', err));

  // Trim the sound after 1 second.
  setTimeout(() => {
    freezeSound.pause();
    freezeSound.currentTime = 0; // Reset for future playback.
    console.log("Freeze sound stopped early.");
  }, 1000); // 1000 ms = 1 second.

  // Start the rocket glow effect.
  G.rocketHitFlashTime = 60; // 60 frames of glow, approximately 1 second at 60 FPS.

  // Reduce rocket health by 5%.
  const healthLoss = maxRocketHealth * 0.05; // 5% of max health.
  G.rocketHealth = Math.max(0, G.rocketHealth - healthLoss); // Ensure health doesn't go below 0.

  console.log(`Rocket frozen for ${duration} seconds. Health reduced by 5%. Current health: ${G.rocketHealth}`);

  // Check for game over.
  if (G.rocketHealth <= 0) {
    console.log("NASA health reached 0. Game Over triggered by lightning.");
    gameOver(); // Trigger game over if health is depleted.
  }

  // Add intense blue glow effect to the rocket.
  let flashTimer = duration * 60; // Convert duration to frames (assuming 60fps).
  // Inside freezeRocket(), after you back up originalDrawTarget…
  let originalDrawTarget = G.drawTarget;

  // Override drawTarget to add the blue-glow effect:
  G.drawTarget = function () {
    // 1) Recompute the rocket’s drawn size
    const scaledWidth  = targetRadius * 4 * rocketScaleX;
    const scaledHeight = targetRadius * 4 * rocketScaleY;

    ctx.save();
    try {
    // 2) Glow ring (pre-drawn; brightness steps down as it fades).
    if (G.rocketHitFlashTime > 0) {
      const glowIntensity = Math.min(255, 100 + Math.round(G.rocketHitFlashTime / 4) * 20);
      const R = Math.round(targetRadius * 2);
      const ring = sprite(`hitRing:${glowIntensity}:${R}`, R * 2 + 2, R * 2 + 2, (c, w) => {
        const g = c.createRadialGradient(w / 2, w / 2, targetRadius, w / 2, w / 2, R);
        g.addColorStop(0, `rgba(0, ${glowIntensity}, 255, 0.6)`);
        g.addColorStop(1, `rgba(0, ${glowIntensity}, 255, 0)`);
        c.fillStyle = g; c.beginPath(); c.arc(w / 2, w / 2, R, 0, Math.PI * 2); c.fill();
      });
      ctx.drawImage(ring, G.targetX - ring.width / 2, G.targetY - ring.height / 2);
      G.rocketHitFlashTime = Math.max(0, G.rocketHitFlashTime - 1);
    }

    // 3 + 4) The rocket with its blue glow. The blurred glow is drawn once
    // (blur is very slow on phones every frame) and then copied.
    const pad = 50;
    const glowing = sprite(`rocketGlow:${Math.round(scaledWidth)}x${Math.round(scaledHeight)}:${targetImage.complete}`, scaledWidth + pad * 2, scaledHeight + pad * 2, (c) => {
      c.shadowBlur = 40;
      c.shadowColor = 'rgb(0, 110, 255)';
      if (targetImage.complete) c.drawImage(targetImage, pad, pad, scaledWidth, scaledHeight);
    });
    ctx.drawImage(glowing, G.targetX - scaledWidth / 2 - pad, G.targetY - scaledHeight / 2 - pad);
    } finally {
      ctx.restore(); // Always, so a hiccup can't leave the drawing settings stuck.
    }
  };

  // Restore the original drawTarget after the freeze duration
  setTimeout(() => {
    G.drawTarget = originalDrawTarget;
    console.log("Rocket glow effect removed.");
  }, duration * 1000);

}

// ===========================
// Life Management Functions
// ===========================
export function loseLife(damage = 20) {
  hurtEffect(); // Red flare and shake so you feel the hit.
  if (!isBossLevel(G.currentLevel)) {
    // Regular levels: Life-based system.
    G.lives--; // Decrease lives.
    G.lifeImages.pop(); // Remove one life icon from the top.

    // Reset rocket position after losing a life.
    G.targetX = canvas.width / 2;
    G.targetY = canvas.height / 2;
    G.safeUntil = performance.now() + 1500; // A moment to get clear before the next hit counts.

    if (G.lives < 0) {
      gameOver(); // End the game if no lives left.
    } else {
      console.log("Playing rocketHitSound...");
      flashSound.currentTime = 0; // Reset sound to the beginning.
      flashSound.play().catch((err) => console.error("Error playing flashSound:", err)); // Play the sound explicitly.

      // Flash animation after a brief delay.
      setTimeout(() => {
        flashTarget(); // Call the flashing animation.
      }, 500); // 500ms delay before flashing.
    }
  } else {
    // Boss levels: Health-based system.
    G.rocketHealth -= damage; // Reduce health by the damage amount.
    if (G.rocketHealth < 0) G.rocketHealth = 0; // Ensure health does not drop below zero.

    console.log(`Rocket Health after damage: ${G.rocketHealth}`);

    if (G.rocketHealth <= 0) {
      gameOver(); // End the game if health reaches zero.
    } else {
      console.log("Playing damage sound...");
      flashSound.currentTime = 0; // Reset sound to the beginning.
      flashSound.play().catch((err) => console.error("Error playing flashSound:", err)); // Play the sound explicitly.

      // Flash animation after a brief delay.
      setTimeout(() => {
        flashTarget(); // Call the flashing animation.
      }, 500); // 500ms delay before flashing.
    }
  }
}

// ===========================
// Flashing Effect
// ===========================

export function flashTarget(isNewLife = false) {
  if (G.flashCount < 3) { // Flash 3 times.
    G.isFlashing = true;
    G.flashCount++;

    if (isNewLife) {
      console.log("Playing flash sound for a new life...");
      flashSound.currentTime = 0; // Reset the time to ensure it plays from the start.
      flashSound.play().catch((err) => console.error('Error playing flash sound:', err));
      flashSound.volume = 0.4; 
    }

    // Flash target by toggling visibility.
    let flashInterval = setInterval(() => {
      G.targetVisible = !G.targetVisible;
    }, flashDuration);

    // After the flashes are complete, reset everything.
    setTimeout(() => {
      clearInterval(flashInterval);
      G.isFlashing = false;
      G.targetVisible = true; // Reset visibility to true after flashing.

      // Reset flashCount if isNewLife is true, as this signifies the beginning of a new life.
      if (isNewLife) {
        G.flashCount = 0;
      }
    }, flashDuration * 6); // 6 intervals (3 flashes).
  }
}

export function updatePosition(deltaTime) {
  if (G.rocketFrozen) return;

  const uiBoundaryHeight = 150; // Height of the top UI elements (counters, extra lives, etc.).
  const nasaHealthBarHeight = 150; // Height of the NASA health bar at the bottom.

  if (G.victoryScreenActive) {
    // Adjust laser angle during the victory screen.
    if (G.keys[37] || G.keys[74]) { // Left Arrow or 'J'
      G.laserAngle -= Math.PI / 180; // Rotate lasers left.
    }
    if (G.keys[39] || G.keys[76]) { // Right Arrow or 'L'
      G.laserAngle += Math.PI / 180; // Rotate lasers right.
    }
    if (G.keys[32]) { // Spacebar for firing lasers.
      fireVictoryLaser();
    }
  } else {
      // Regular game movement logic.
      if (G.keys[37] || G.keys[74]) { // Left Arrow or 'J'
        G.targetX = Math.max(0, G.targetX - moveStep * deltaTime);
      }
      if (G.keys[39] || G.keys[76]) { // Right Arrow or 'L'
        G.targetX = Math.min(canvas.width, G.targetX + moveStep * deltaTime);
      }
      if (G.keys[38] || G.keys[73]) { // Up Arrow or 'I'
        G.targetY = Math.max(uiBoundaryHeight + targetRadius, G.targetY - moveStep * deltaTime); // Prevent flying behind top UI.
      }
      if (G.keys[40] || G.keys[75]) { // Down Arrow or 'K'
        if (isBossLevel(G.currentLevel)) {
          // Boss levels: Prevent flying behind the NASA health bar.
          G.targetY = Math.min(canvas.height - nasaHealthBarHeight - targetRadius, G.targetY + moveStep * deltaTime);
        } else {
          // Levels 1 & 2: Allow full bottom movement.
          G.targetY = Math.min(canvas.height - targetRadius, G.targetY + moveStep * deltaTime);
        }
      }
    }
}

// Where the rocket may fly. On boss levels it stays between the boss's
// health bar at the top and the NASA bar at the bottom (with room for the
// whole rocket, not just its center).
export function shipBounds() {
  const half = (targetRadius * 4 * rocketScaleY) / 2;
  if (isBossLevel(G.currentLevel)) {
    return { top: 120 + half + 10, bottom: canvas.height - 130 - half - 10 };
  }
  return { top: 150 + targetRadius, bottom: canvas.height - targetRadius };
}

// Keep the rocket inside those limits (used every frame).
export function keepShipInBounds() {
  const { top, bottom } = shipBounds();
  G.targetY = Math.min(bottom, Math.max(top, G.targetY));
  G.targetX = Math.min(canvas.width, Math.max(0, G.targetX));
}

// Draw target (rocket) with separate width and height scaling.
export function drawTargetNormal() {
  // Bail out if game over or rocket hidden
  if (G.gameOverFlag || !G.targetVisible) {
    return;
  }

  // Compute these here so they're always in scope
  const scaledWidth  = targetRadius * 4 * rocketScaleX;
  const scaledHeight = targetRadius * 4 * rocketScaleY;

  // Draw the rocket centered on (targetX, targetY)
  ctx.drawImage(
    targetImage,
    G.targetX - scaledWidth  / 2,
    G.targetY - scaledHeight / 2,
    scaledWidth,
    scaledHeight
  );
}
