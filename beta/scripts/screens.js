// Game over and the victory celebration.
import { G } from './state.js?v=202612120807';
import { playTitleMusic } from './audio.js?v=202612120807';
import { canvas, ctx, fitFont } from './canvas.js?v=202612120807';
import { drawCover } from './effects.js?v=202612120807';
import { fireCooldown } from './config.js?v=202612120807';
import { highScore, saveScore } from './progress.js?v=202612120807';
import { flashSound, gameOverSound, laserSound, rocketHitSound, victoryMusic } from './sounds.js?v=202612120807';

// ===========================
// Game Over Handling
// ===========================

/**
 * Trigger the game over sequence.
 */
export function gameOver() {
  console.log("Game Over!");

  // Set the game over flag to true.
  G.isGameOver = true;
  G.gameOverFlag = true; // Ensure this is set.

  // Stop the game music and other sounds.
  G.gameMusic.pause();
  G.gameMusic.currentTime = 0;
  rocketHitSound.pause();
  rocketHitSound.currentTime = 0;

  // Stop the game loop.
  if (G.gameAnimationFrameId !== null) {
    cancelAnimationFrame(G.gameAnimationFrameId);
    G.gameAnimationFrameId = null;
  }

  // Clear all game objects.
  G.asteroids = [];
  G.laserPositions = [];
  G.bossAsteroid = null;
  G.bossProjectiles = [];
  G.enemyShots = [];

  // Clear the canvas.
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw "Game Over" text.
  ctx.font = '140px "Nasalization", sans-serif';
  fitFont("GAME OVER", canvas.width * 0.92);
  ctx.fillStyle = 'red';
  ctx.textAlign = 'center';
  ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);

  // Score, and the best so far.
  const best = saveScore();
  ctx.font = '44px "Nasalization", sans-serif';
  ctx.fillStyle = 'white';
  ctx.fillText(`SCORE ${(G.score || 0).toLocaleString()}`, canvas.width / 2, canvas.height / 2 + 110);
  ctx.font = '34px "Nasalization", sans-serif';
  ctx.fillStyle = best ? '#ffe14d' : 'rgba(255, 255, 255, 0.7)';
  ctx.fillText(best ? 'NEW HIGH SCORE!!' : `HIGH SCORE ${highScore().toLocaleString()}`, canvas.width / 2, canvas.height / 2 + 170);
  canvas.style.transform = '';

  // Play game over sound.
  gameOverSound.play().catch((err) => console.error('Error playing game over sound:', err));

  // Reload the game after a delay.
  setTimeout(() => {
    location.reload();
  }, 10000); // Adjust delay to match the game over sound duration.
}

/**
 * Check if the game is over based on lives.
 */
export function checkGameOver() {
  if (G.lives <= 0) { // If no more lives left...
    gameOver(); // Call game over function.
  }
}

// The victory background video: the celebration part of the original clip,
// trimmed and compressed (8 MB instead of 32 MB) so it's ready on phones.
// Starts downloading when the boss level begins.
let victoryVideo = null;
export function preloadVictoryVideo() {
  if (!victoryVideo) {
    victoryVideo = document.createElement("video");
    victoryVideo.style.display = "none"; // Drawn onto the canvas instead.
    victoryVideo.src = "assets/video/victory.mp4";
    victoryVideo.loop = true;
    victoryVideo.muted = true;
    victoryVideo.playsInline = true; // iPhones only play video inline with this.
    victoryVideo.setAttribute("playsinline", "");
    victoryVideo.preload = "auto";
    victoryVideo.addEventListener("error", () => console.error("Failed to load the video."));
    document.body.appendChild(victoryVideo);
    victoryVideo.load();
  }
  return victoryVideo;
}

export async function displayVictoryScreen() {
  saveScore(); // Keep the final score.
  if (G.victoryScreenActive) {
    console.log("Victory screen already active. Skipping duplicate call.");
    return;
  }
  console.log("Displaying victory screen...");
  G.victoryScreenActive = true;

  // Stop the game music.
  G.gameMusic.pause();
  G.gameMusic.currentTime = 0;

  // Play victory music.
  victoryMusic.play();

  // Cancel the game loop.
  if (G.gameAnimationFrameId !== null) {
    cancelAnimationFrame(G.gameAnimationFrameId);
    console.log("Game loop paused.");
  }

  // The background video, already loading since the boss level started.
  const videoElement = preloadVictoryVideo();
  if (videoElement.readyState >= 1) videoElement.play().catch(() => {});
  else videoElement.addEventListener("loadedmetadata", () => videoElement.play().catch(() => {}), { once: true });

  // Animate the video and text.
  let frameCount = 0;

  /**
   * Draw the victory screen with video background and animated text.
   */
  function drawVictoryScreen() {
    // Clear the canvas and draw the background video.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCover(videoElement); // Fill the screen without stretching.

    // Handle continuous input for laser angle and firing.
    if (G.keys[37]) { // Left arrow key.
      G.laserAngle -= Math.PI / 180; // Rotate lasers left by 1 degree per frame.
    }
    if (G.keys[39]) { // Right arrow key.
      G.laserAngle += Math.PI / 180; // Rotate lasers right by 1 degree per frame.
    }
    if (G.keys[32]) { // Spacebar key.
      fireVictoryLaser(); // Fire lasers while spacebar is held down.
    }

    // Celebration lasers: each shot leaves the bottom of the screen and
    // streaks off into the distance toward a point on the horizon, getting
    // thinner and fainter as it goes. Aim moves that point left and right.
    G.lasersOnVictoryScreen = G.lasersOnVictoryScreen.filter((laser) => {
      laser.t += 1 / 45; // About three quarters of a second to reach the horizon.
      if (laser.t >= 1) return false;
      const ease = (p) => 1 - (1 - p) * (1 - p); // Fast at first, slowing into the distance.
      const head = ease(laser.t);
      const tail = ease(Math.max(0, laser.t - 0.12));
      const at = (p) => ({ x: laser.x0 + (laser.x1 - laser.x0) * p, y: laser.y0 + (laser.y1 - laser.y0) * p });
      const a = at(tail), b = at(head);
      const near = 1 - head; // 1 up close, 0 at the horizon.
      const width = canvas.width * 0.018 * near + 1.5;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(50, 255, 50, ${0.25 * near + 0.05})`; // Glow.
      ctx.lineWidth = width * 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = `rgba(200, 255, 200, ${0.6 * near + 0.4})`; // Bright core.
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
      return true;
    });

    // Draw the victory message.
    const baseHue = (frameCount * 2) % 360; // Animate the gradient hue.
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, `hsl(${baseHue}, 100%, 50%)`);
    gradient.addColorStop(0.5, `hsl(${(baseHue + 120) % 360}, 100%, 50%)`);
    gradient.addColorStop(1, `hsl(${(baseHue + 240) % 360}, 100%, 50%)`);

    ctx.font = '150px "Nasalization", sans-serif';
    fitFont("CONGRATULATIONS!!", canvas.width * 0.94);
    ctx.fillStyle = gradient;
    ctx.textAlign = "center";
    ctx.fillText("CONGRATULATIONS!!", canvas.width / 2, canvas.height / 2 - 60);

    // Blinking text below the victory message.
    if (frameCount % 60 < 30) {
      ctx.font = '35px "Nasalization", sans-serif';
      fitFont("CELEBRATE WITH YOUR LASERS!", canvas.width * 0.92);
      ctx.fillStyle = "white";
      ctx.fillText("CELEBRATE WITH YOUR LASERS!", canvas.width / 2, canvas.height / 2 + 40);
    }
    // Phones: show how to aim, since there are no arrow keys.
    if (G.touchMode) {
      ctx.font = '30px "Nasalization", sans-serif';
      fitFont("TAP TO FIRE \u00b7 HOLD AND DRAG TO AIM", canvas.width * 0.9);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.fillText("TAP TO FIRE \u00b7 HOLD AND DRAG TO AIM", canvas.width / 2, canvas.height / 2 + 110);
    }
    // Request the next animation frame.
    frameCount++;
    requestAnimationFrame(drawVictoryScreen);
  }

  // Start drawing the victory screen.
  drawVictoryScreen();
  // Fade out music before resetting.
  // ===========================
  // Music Fade Out Function
  // ===========================
  let fadeInterval = null; // Store fade-out interval globally to manage overlapping.

  function fadeOutMusic(audio, duration, callback) {
    if (fadeInterval) clearInterval(fadeInterval); // Stop any ongoing fade-out.

    const step = 0.04; // Step size for volume reduction.
    const interval = duration / (audio.volume / step); // Time between steps.

    fadeInterval = setInterval(() => {
      if (audio.volume > 0) {
        audio.volume = Math.max(0, audio.volume - step); // Reduce volume.
      } else {
        clearInterval(fadeInterval); // Stop fade-out.
        fadeInterval = null; // Reset interval.
        if (callback) callback(); // Call optional callback.
      }
    }, interval);
  }

  // Schedule music fade out and cleanup.
  setTimeout(() => {
    fadeOutMusic(victoryMusic, 12000, () => {
      console.log("Music faded out.");
    });
    }, 55000); // Start fade out 55 seconds after victory screen starts.

  // Stop and reset the flash sound.
  flashSound.pause(); 
  flashSound.currentTime = 0;

  // Reset scene after victory screen.
  setTimeout(() => {
    console.log("Resetting scene...");
    G.victoryScreenActive = false; // Allow re-triggering if necessary.
  playTitleMusic(); // Start title music for the next screen.
    location.reload(); // Reload the game.
  }, 65000); // Reset after 65 seconds.
}


export function fireVictoryLaser() {
  if (!G.victoryScreenActive) {
    console.warn("Victory screen not active, cannot fire laser.");
    return; 
  }
  const now = Date.now(); // Current time in milliseconds.
  if (now - G.lastFireTime < fireCooldown) {
    return; // Too soon to fire another laser.
  }
  G.lastFireTime = now; // Update the last fire time.
  console.log("Victory laser fired!");

  laserSound.currentTime = 0;
  laserSound.play().catch((err) => console.error("Error playing laser sound:", err));

  // Aim: the arrow keys (or a sideways drag) swing the shot left or right.
  G.laserAngle = Math.max(-1.4, Math.min(1.4, G.laserAngle || 0));
  const aim = Math.max(-1, Math.min(1, Math.sin(G.laserAngle || 0)));
  G.lasersOnVictoryScreen.push({
    x0: canvas.width / 2 + (Math.random() - 0.5) * canvas.width * 0.04, // From just below the screen.
    y0: canvas.height * 1.02,
    x1: canvas.width / 2 + aim * canvas.width * 0.45, // To the horizon.
    y1: canvas.height * 0.42,
    t: 0,
  });
  console.log("Lasers array updated:", G.lasersOnVictoryScreen);
}
