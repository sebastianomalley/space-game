import {registerImpact,damageTrail,repairSweep} from './engineDamage.js'
import {engines,bubble,tippedShip} from '/space-game/beta/plasma.js?v=202612192359';
import { jetFactor, jetFlames, twinGap } from './boosts.js';
// The rocket: movement, drawing, freezing, flashing and losing lives.
import { G } from './state.js?v=202612192359';
import { canvas, ctx } from './canvas.js?v=202612192359';
import { flashDuration, maxRocketHealth, moveStep, rocketScaleX, rocketScaleY, targetRadius } from './config.js?v=202612192359';
import { targetImage } from './images.js?v=202612192359';
import { isBossLevel } from './levels/index.js?v=202612192359';
import {destroyShip} from './destruction.js';
import { fireVictoryLaser } from './screens.js?v=202612192359';
import { sprite } from './sprites.js?v=202612192359';
import { hurtEffect } from './effects.js?v=202612192359';
import { shipImage, shipMark, shipSize } from './ship.js?v=202612192359';
import { glowSprite, drawGlow } from './sprites.js?v=202612192359';
import { shieldBlocks } from './powerups.js?v=202612192359';
import { flashSound, freezeSound, rocketHitSound } from './sounds.js?v=202612192359';


export function freezeRocket(duration = 1, impact) {
  if (G.wreck || G.isGameOver || performance.now() < (G.safeUntil || 0)) return;
  if (shieldBlocks(impact)) return; // The shield takes the lightning.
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
    return destroyShip(true); // Trigger game over if health is depleted.
  }

  // Add intense blue glow effect to the rocket.
  let flashTimer = duration * 60; // Convert duration to frames (assuming 60fps).
  registerImpact(impact)
  // Inside freezeRocket(), after you back up originalDrawTarget…
  let originalDrawTarget = G.drawTarget;

  // Override drawTarget to add the blue-glow effect:
  G.drawTarget = function () {
    // 1) The ship's drawn size
    const { w: scaledWidth, h: scaledHeight } = shipSize();

    ctx.save();
    try {
    drawEngines(scaledWidth,scaledHeight)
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
  if (G.wreck || G.isGameOver || performance.now() < (G.safeUntil || 0)) return;
  if (shieldBlocks()) return; // The shield takes it.
  G.levelHitFree = false;
  hurtEffect(); // Red flare and shake so you feel the hit.
  if (!isBossLevel(G.currentLevel)) {
    // Regular levels: Life-based system.
    G.cleanStart=0;G.lives--; // Decrease lives.
    G.lifeImages.pop(); // Remove one life icon from the top.

    destroyShip(G.lives < 0);
  } else {
    // Boss levels: Health-based system.
    G.rocketHealth -= damage; // Reduce health by the damage amount.
    if (G.rocketHealth < 0) G.rocketHealth = 0; // Ensure health does not drop below zero.

    console.log(`Rocket Health after damage: ${G.rocketHealth}`);

    if (G.rocketHealth <= 0) {
      return destroyShip(true); // End the game if health reaches zero.
    } else {
      registerImpact()
      // Boss levels: a hit costs health, not a life (the short hit sound).
      rocketHitSound.currentTime = 0;
      rocketHitSound.play().catch(() => {});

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
        G.targetX = Math.max(0, G.targetX - moveStep * (G.slowFactor || 1) * jetFactor() * deltaTime);
      }
      if (G.keys[39] || G.keys[76]) { // Right Arrow or 'L'
        G.targetX = Math.min(canvas.width, G.targetX + moveStep * (G.slowFactor || 1) * jetFactor() * deltaTime);
      }
      if (G.keys[38] || G.keys[73]) { // Up Arrow or 'I'
        G.targetY = Math.max(uiBoundaryHeight + targetRadius, G.targetY - moveStep * (G.slowFactor || 1) * jetFactor() * deltaTime); // Prevent flying behind top UI.
      }
      if (G.keys[40] || G.keys[75]) { // Down Arrow or 'K'
        if (isBossLevel(G.currentLevel)) {
          // Boss levels: Prevent flying behind the NASA health bar.
          G.targetY = Math.min(canvas.height - nasaHealthBarHeight - targetRadius, G.targetY + moveStep * (G.slowFactor || 1) * jetFactor() * deltaTime);
        } else {
          // Levels 1 & 2: Allow full bottom movement.
          G.targetY = Math.min(canvas.height - targetRadius, G.targetY + moveStep * (G.slowFactor || 1) * jetFactor() * deltaTime);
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
    return { top: 168 + half + 10, bottom: canvas.height - 130 - half - 10 };   // (Below the boss's health bar.)
  }
  return { top: 150 + targetRadius, bottom: canvas.height - targetRadius };
}

// Keep the rocket inside those limits (used every frame).
export function keepShipInBounds() {
  const { top, bottom } = shipBounds();
  G.targetY = Math.min(bottom, Math.max(top, G.targetY));
  G.targetX = Math.min(canvas.width, Math.max(0, G.targetX));
  // With the Twin beside you, the pair stops when the twin reaches the wall.
  const tw = G.twin;
  if (tw && tw.fade > 0) {
    const out = 1 - Math.pow(1 - tw.fade, 3), reach = twinGap() * out, m = shipSize().w * 0.45;
    if (tw.side > 0) G.targetX = Math.min(G.targetX, canvas.width - m - reach);
    else G.targetX = Math.max(G.targetX, m + reach);
  }
}

// Draw target (rocket) with separate width and height scaling.
// Two flickering engine flames below the ship.
function drawEngines(w,h){engines(ctx,G.targetX,G.targetY,w,h,shipMark(),G.shipTilt||0,jetFlames(),damageTrail(ctx,w,h,shipMark()))}
export function drawShield() {
  if (!G.shield) return;
  // Blinks during its last 3 seconds so you know it's about to go.
  const left = (G.shieldUntil || 0) - performance.now();
  if (left < 3000 && Math.floor(performance.now() / 150) % 2 === 0) return;
  const { w, h } = shipSize();
  const r = Math.max(w, h) * 0.62;
  ctx.save();bubble(ctx,G.targetX,G.targetY,r);
  // Cracks: one for each hit the shield has taken.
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
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, half = iw / 2;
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
  // Over a horizon sky the ship flies tipped slightly forward, easing in and out.
  G.skyTilt = (G.skyTilt || 0) + ((G.skyTiltWant || 0) - (G.skyTilt || 0)) * 0.06;
  const tip = G.skyTilt > 0.01 ? G.skyTilt : 0;
  const dw = w * (1 + 0.22 * tip), dh = h * Math.cos(tip * 0.82);
  drawEngines(dw, dh);
  const ship = shipImage();
  if (ship.complete && ship.naturalWidth) drawBankedShip(tip ? tippedShip(ship, tip) : ship, G.targetX, G.targetY, dw, dh, G.shipTilt);
  else drawGlow(ctx, glowSprite('120, 220, 255', 0.9), G.targetX, G.targetY, 40); // Still loading: a bright marker.
  repairSweep(ctx,w,h);
  ctx.restore();
  drawShield();
}
