// Game over and the victory celebration.
import { G } from './state.js';
import { playTitleMusic } from './audio.js';
import { canvas, ctx } from './canvas.js';
import { fireCooldown } from './config.js';
import { flashSound, gameOverSound, laserSound, rocketHitSound, victoryMusic } from './sounds.js';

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

  // Clear the canvas.
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw "Game Over" text.
  ctx.font = '140px "Nasalization", sans-serif';
  ctx.fillStyle = 'red';
  ctx.textAlign = 'center';
  ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);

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

export async function displayVictoryScreen() {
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

  // Create a video element.
  const videoElement = document.createElement("video");
  videoElement.style.display = "none"; // Hide the video element; it will be drawn to the canvas.
  videoElement.src = "assets/video/video.mp4"; // Replace with video source.
  videoElement.loop = true;
  videoElement.muted = true;

  // Wait for the video to load metadata.
  videoElement.addEventListener("loadedmetadata", () => {
    if (videoElement.duration > 45) {
      videoElement.currentTime = 45; // Start at 45 seconds.
    }
    videoElement.play();
  });

  videoElement.addEventListener("error", () => {
    console.error("Failed to load the video.");
  });

  // Append the video to the document.
  document.body.appendChild(videoElement);

  // Animate the video and text.
  let frameCount = 0;

  /**
   * Draw the victory screen with video background and animated text.
   */
  function drawVictoryScreen() {
    // Clear the canvas and draw the background video.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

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

    // Define maximum fade distance for lasers.
    const maxFadeDistance = Math.sqrt(canvas.width ** 2 + canvas.height ** 2);

    // Draw lasers fired during the victory screen.
    G.lasersOnVictoryScreen = G.lasersOnVictoryScreen.filter((laser) => {
      // Update laser position based on its angle.
      // Moves the laser in its designated direction by its speed.
      laser.x += Math.cos(laser.angle) * laser.speed;
      laser.y += Math.sin(laser.angle) * laser.speed;

      const vanishingPoint = { x: canvas.width / 2, y: canvas.height / 1.5 }; // Vanishing point.
      const distance = Math.hypot(laser.x - vanishingPoint.x, laser.y - vanishingPoint.y); // Modify the distance calculation to make lasers converge towards a specific vanishing point.

      // Calculate the fading factor based on distance.
      // Taper factor decreases linearly as the laser gets farther from the center.
      const taperFactor = Math.max(0, 1 - distance / (maxFadeDistance * 0.35)); // Reduce maxFadeDistance multiplier to fade sooner.  1 means fully visible, 0 means fully faded.

      // Remove lasers that are off-screen or fully faded.
      if (taperFactor <= 0) {
        return false; // Laser is too far or fully faded, so remove it.
      }

      // Laser width based on fading transparency.
      // StartWidth controls the initial thickness of the laser, which decreases with distance.
      const startWidth = 6 * taperFactor; // Laser width decreases as it travels farther.
      const endWidth = 0.5 * taperFactor; // End width ensures the laser is thinner near its end.

      // Alpha transparency (opacity) of the laser.
      // Ensures the laser fades gradually as it travels outward.
      const alpha = Math.max(0.1, taperFactor); // Minimum opacity of 0.1 to ensure it doesn't disappear too quickly.

      // Draw the laser with fading effect.
      ctx.strokeStyle = `rgba(50, 255, 50, ${alpha})`; // Bright green laser with transparency.
      ctx.lineWidth = startWidth * taperFactor + (1 - taperFactor) * endWidth; // Interpolates between startWidth and endWidth.
      ctx.beginPath();
      ctx.moveTo(laser.x, laser.y); // Start of the laser.
      ctx.lineTo(
        laser.x - Math.cos(laser.angle) * 20, // Calculate the end point of the laser (20px from its current position).
        laser.y - Math.sin(laser.angle) * 20
      );
      ctx.stroke();
      ctx.closePath();

      return true; // Keep the laser in the array (still visible or within the fading range).
    });

    // Draw the victory message.
    const baseHue = (frameCount * 2) % 360; // Animate the gradient hue.
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, `hsl(${baseHue}, 100%, 50%)`);
    gradient.addColorStop(0.5, `hsl(${(baseHue + 120) % 360}, 100%, 50%)`);
    gradient.addColorStop(1, `hsl(${(baseHue + 240) % 360}, 100%, 50%)`);

    ctx.font = '150px "Nasalization", sans-serif';
    ctx.fillStyle = gradient;
    ctx.textAlign = "center";
    ctx.fillText("CONGRATULATIONS!!", canvas.width / 2, canvas.height / 2 - 60);

    // Blinking text below the victory message.
    if (frameCount % 60 < 30) {
      ctx.font = '35px "Nasalization", sans-serif';
      ctx.fillStyle = "white";
      ctx.fillText("CELEBRATE WITH YOUR LASERS!", canvas.width / 2, canvas.height / 2 + 40);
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

  G.lasersOnVictoryScreen.push({
    x: canvas.width / 2, // Starting at center of screen.
    y: canvas.height / 2,
    angle: G.laserAngle || 0, // Direction based on user input.
    speed: 10, // Base speed.
    scale: 1 // Initial scale for the laser (1 = full size).
  });
  console.log("Lasers array updated:", G.lasersOnVictoryScreen);
}
