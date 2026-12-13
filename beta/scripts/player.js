// The rocket: movement, drawing, freezing, flashing and losing lives.
import { G } from './state.js?v=202612130749';
import { canvas, ctx } from './canvas.js?v=202612130749';
import { flashDuration, maxRocketHealth, moveStep, rocketScaleX, rocketScaleY, targetRadius } from './config.js?v=202612130749';
import { targetImage } from './images.js?v=202612130749';
import { isBossLevel } from './levels/index.js?v=202612130749';
import { fireVictoryLaser, gameOver } from './screens.js?v=202612130749';
import { sprite } from './sprites.js?v=202612130749';
import { hurtEffect } from './effects.js?v=202612130749';
import { shipImage, shipMark, shipSize } from './ship.js?v=202612130749';
import { glowSprite, drawGlow } from './sprites.js?v=202612130749';
import { shieldBlocks } from './powerups.js?v=202612130749';
import { flashSound, freezeSound } from './sounds.js?v=202612130749';


export function freezeRocket(duration = 1) {
  if (shieldBlocks()) return; // The shield takes the lightning.
  G.levelHitFree = false;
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
    // 1) The ship's drawn size
    const { w: scaledWidth, h: scaledHeight } = shipSize();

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
    const ship = shipImage();
    const glowing = sprite(`rocketGlow:${shipMark()}:${Math.round(scaledWidth)}x${Math.round(scaledHeight)}:${ship.complete}`, scaledWidth + pad * 2, scaledHeight + pad * 2, (c) => {
      c.shadowBlur = 40;
      c.shadowColor = 'rgb(0, 110, 255)';
      if (ship.complete) c.drawImage(ship, pad, pad, scaledWidth, scaledHeight);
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
  if (shieldBlocks()) return; // The shield takes it.
  G.levelHitFree = false;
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
        G.targetX = Math.max(0, G.targetX - moveStep * (G.slowFactor || 1) * deltaTime);
      }
      if (G.keys[39] || G.keys[76]) { // Right Arrow or 'L'
        G.targetX = Math.min(canvas.width, G.targetX + moveStep * (G.slowFactor || 1) * deltaTime);
      }
      if (G.keys[38] || G.keys[73]) { // Up Arrow or 'I'
        G.targetY = Math.max(uiBoundaryHeight + targetRadius, G.targetY - moveStep * (G.slowFactor || 1) * deltaTime); // Prevent flying behind top UI.
      }
      if (G.keys[40] || G.keys[75]) { // Down Arrow or 'K'
        if (isBossLevel(G.currentLevel)) {
          // Boss levels: Prevent flying behind the NASA health bar.
          G.targetY = Math.min(canvas.height - nasaHealthBarHeight - targetRadius, G.targetY + moveStep * (G.slowFactor || 1) * deltaTime);
        } else {
          // Levels 1 & 2: Allow full bottom movement.
          G.targetY = Math.min(canvas.height - targetRadius, G.targetY + moveStep * (G.slowFactor || 1) * deltaTime);
        }
      }
    }
}

// Where the rocket may fly. On boss levels it stays between the boss's
// health bar at the top and the NASA bar at the bottom (with room for the
// whole rocket, not just its center).
export function shipBounds() {
  const half = shipSize().h / 2;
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
// Two flickering engine flames below the ship.
function drawEngines(w, h) {
  const flick = 0.75 + Math.random() * 0.25;
  const y = G.targetY + h * 0.47;
  const glow = glowSprite('255, 170, 60', 0.9);
  const core = glowSprite('200, 235, 255', 0.9);
  [-0.16, 0.16].forEach((k) => {
    const x = G.targetX + w * k;
    drawGlow(ctx, glow, x, y, 16 * flick);
    drawGlow(ctx, core, x, y - 2, 8 * flick);
  });
}

// Shield power-up: a shimmering bubble around the ship.
export function drawShield() {
  if (!G.shield) return;
  // Blinks during its last 3 seconds so you know it's about to go.
  const left = (G.shieldUntil || 0) - performance.now();
  if (left < 3000 && Math.floor(performance.now() / 150) % 2 === 0) return;
  const { w, h } = shipSize();
  const r = Math.max(w, h) * 0.62;
  const t = performance.now() / 1000;
  drawGlow(ctx, glowSprite('80, 180, 255', 0.35), G.targetX, G.targetY, r * 1.25, 0.8 + Math.sin(t * 3) * 0.2);
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(150, 220, 255, ${0.6 + Math.sin(t * 4) * 0.25})`;
  ctx.beginPath(); ctx.arc(G.targetX, G.targetY, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath(); ctx.arc(G.targetX, G.targetY, r, t * 2, t * 2 + 0.9); ctx.stroke();
  // Cracks: one for each hit a boss-board shield has taken.
  const cracks = (G.shieldMax || 1) - (G.shieldHits || 1);
  if (cracks > 0) {
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.95)';
    for (let c = 0; c < cracks; c++) {
      const a0 = [0.7, 2.9, 4.8][c];
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const a = a0 + (k % 2 ? 0.13 : -0.05) + k * 0.06;
        const rr = r * (1 - k * 0.13);
        const px = G.targetX + Math.cos(a) * rr, py = G.targetY + Math.sin(a) * rr;
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.stroke();
    }
  }
  // A quick bright pulse the moment it cracks.
  if (G.shieldCrackFlash > 0) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = `rgba(255, 255, 255, ${G.shieldCrackFlash})`;
    ctx.beginPath(); ctx.arc(G.targetX, G.targetY, r * (1 + (1 - G.shieldCrackFlash) * 0.25), 0, Math.PI * 2); ctx.stroke();
    G.shieldCrackFlash = Math.max(0, G.shieldCrackFlash - 0.05);
  }
  ctx.restore();
}

// Draw the ship banking into a turn, seen from above: moving right, the
// left wing lifts (stays full size, catches a little light) and the right
// wing dips away (foreshortens). Moving left, the opposite.
export function drawBankedShip(img, cx, cy, w, h, r) {
  const a = Math.min(1, Math.abs(r || 0) / 0.32);
  if (a < 0.02) { ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h); return; }
  const iw = img.naturalWidth, ih = img.naturalHeight, half = iw / 2;
  const up = 1 - 0.06 * a, down = 1 - 0.5 * a;      // Width of the raised and the dipped wing.
  const rightDips = r > 0;
  const lw = (w / 2) * (rightDips ? up : down), rw = (w / 2) * (rightDips ? down : up);
  ctx.drawImage(img, 0, 0, half, ih, cx - lw, cy - h / 2, lw, h);       // Left half.
  ctx.drawImage(img, half, 0, half, ih, cx, cy - h / 2, rw, h);         // Right half.
  // A soft sheen on the raised wing.
  const gx = rightDips ? cx - lw * 0.55 : cx + rw * 0.55;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, glowSprite('255, 255, 255', 0.25), gx, cy, w * 0.3, 0.35 * a);
  ctx.restore();
}

export function drawTargetNormal() {
  // Hidden behind every story screen; when the story ends it flies up into place.
  if (G.storyActive) return;
  const enter = Math.min(1, (performance.now() - (G.shipEnterAt || 0)) / 700);
  // Bail out if game over or rocket hidden
  if (G.gameOverFlag || !G.targetVisible) {
    return;
  }

  // Engine glow flickering under the ship, then the ship itself.
  const { w, h } = shipSize();
  // A slight bank into the turn when moving left or right.
  const dx = G.targetX - (G.prevShipX ?? G.targetX);
  G.prevShipX = G.targetX;
  const want = Math.max(-0.32, Math.min(0.32, dx * 0.04));
  G.shipTilt = (G.shipTilt || 0) + (want - (G.shipTilt || 0)) * 0.18;
  ctx.save();
  if (enter < 1) {   // Flying up into place after the story.
    const e = 1 - Math.pow(1 - enter, 3);
    ctx.globalAlpha *= e;
    ctx.translate(0, (1 - e) * canvas.height * 0.35);
  }
  drawEngines(w, h);
  const ship = shipImage();
  if (ship.complete && ship.naturalWidth) drawBankedShip(ship, G.targetX, G.targetY, w, h, G.shipTilt);
  else drawGlow(ctx, glowSprite('120, 220, 255', 0.9), G.targetX, G.targetY, 40); // Still loading: a bright marker.
  ctx.restore();
  drawShield();
}
