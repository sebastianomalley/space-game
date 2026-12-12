// Game over and the victory celebration.
import { G } from './state.js?v=202612121033';
import { playTitleMusic } from './audio.js?v=202612121033';
import { canvas, ctx, fitFont } from './canvas.js?v=202612121033';
import { drawCover } from './effects.js?v=202612121033';
import { fireCooldown } from './config.js?v=202612121033';
import { highScore, saveScore } from './progress.js?v=202612121033';
import { flashSound, gameOverSound, laserSound, rocketHitSound, victoryMusic } from './sounds.js?v=202612121033';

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
  const px = Math.min(30, canvas.width / 24);
  const pad = (n) => String(n || 0).padStart(6, '0');
  const arcade = (text, y, color) => { ctx.fillStyle = '#000'; ctx.fillText(text, canvas.width / 2 + 3, y + 3); ctx.fillStyle = color; ctx.fillText(text, canvas.width / 2, y); };
  ctx.font = `${px}px "Arcade", monospace`;
  arcade(`SCORE ${pad(G.score)}`, canvas.height / 2 + 110, '#ffffff');
  arcade(best ? 'NEW HI-SCORE!' : `HI-SCORE ${pad(highScore())}`, canvas.height / 2 + 110 + px * 2.2, best ? '#ffe14d' : '#ff4848');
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

// The words build one at a time, so the win lands as a moment:
// CONGRATULATIONS, then EARTH IS SAFE, THANKS TO YOU, DEFENDER, then
// YOU'RE THE HERO and the final score. One simple hint sits at the bottom
// until the player fires their first celebration shot, then it fades away.
let victoryStart = 0, victoryNewBest = false;
const VICTORY_LINES = [
  { at: 1.6, text: 'EARTH IS SAFE', size: 64, color: '255, 255, 255', y: 0.40 },
  { at: 3.4, text: 'THANKS TO YOU, DEFENDER', size: 44, color: '200, 235, 255', y: 0.49 },
  { at: 5.4, text: "YOU'RE THE HERO!!", size: 80, color: '255, 205, 70', y: 0.60, glow: true },
];
function fadeIn(t, at, dur = 0.8) { return Math.max(0, Math.min(1, (t - at) / dur)); }
// Big display text with a shiny two-tone fill, a dark outline and a soft glow.
export function drawShinyLine(m, x, y, alpha, scale, W, size = 76) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px "Nasalization", sans-serif`;
  fitFont(m.text, W * 0.88);
  const h = parseInt(ctx.font, 10);
  ctx.translate(x, y); ctx.scale(scale, scale);
  const g = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  g.addColorStop(0, m.top); g.addColorStop(0.55, m.top); g.addColorStop(0.56, m.bottom); g.addColorStop(1, m.bottom);
  ctx.lineJoin = 'round';
  ctx.shadowColor = `rgba(${m.glow}, 0.85)`; ctx.shadowBlur = 28;
  ctx.strokeStyle = 'rgba(10, 10, 30, 0.9)'; ctx.lineWidth = Math.max(4, h * 0.1);
  ctx.strokeText(m.text, 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = g;
  ctx.fillText(m.text, 0, 0);
  ctx.restore();
}

function drawVictoryText(t, frameCount) {
  const W = canvas.width, H = canvas.height;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // A soft dark band behind the words so they read over the video.
  const band = ctx.createLinearGradient(0, 0, 0, H * 0.8);
  band.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  band.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, H * 0.8);

  // CONGRATULATIONS!! punches in, then keeps shimmering through the colors.
  const pop = fadeIn(t, 0, 0.5);
  const scale = 1.6 - 0.6 * (1 - Math.pow(1 - pop, 3)) + 0.03 * Math.sin(t * 4);
  const hue = (frameCount * 2) % 360;
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, `hsl(${hue}, 100%, 60%)`);
  grad.addColorStop(0.5, `hsl(${(hue + 120) % 360}, 100%, 60%)`);
  grad.addColorStop(1, `hsl(${(hue + 240) % 360}, 100%, 60%)`);
  ctx.globalAlpha = pop;
  ctx.font = '130px "Nasalization", sans-serif';
  fitFont('CONGRATULATIONS!!', W * 0.9);
  ctx.translate(W / 2, H * 0.27); ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(255, 255, 255, 0.6)'; ctx.shadowBlur = 25;
  ctx.fillStyle = grad;
  ctx.fillText('CONGRATULATIONS!!', 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // One message at a time under CONGRATULATIONS: each fades in, holds,
  // and makes way for the next. The last one stays, with the score.
  const MSG = [
    { text: 'EARTH IS SAFE', top: '#ffffff', bottom: '#8fd8ff', glow: '90, 200, 255' },
    { text: 'THANKS TO YOU, DEFENDER', top: '#ffffff', bottom: '#b9a4ff', glow: '170, 140, 255' },
    { text: "YOU'RE THE HERO!!", top: '#fff4b8', bottom: '#ffae1a', glow: '255, 170, 40' },
  ];
  const START = 1.5, EACH = 2.8;
  MSG.forEach((m, i) => {
    const at = START + i * EACH, last = i === MSG.length - 1;
    let a = fadeIn(t, at, 0.5);
    if (!last) a *= 1 - fadeIn(t, at + EACH - 0.5, 0.5);
    if (a <= 0) return;
    drawShinyLine(m, W / 2, H * 0.46 - (1 - a) * 20, a, last ? 1 + 0.03 * Math.sin(t * 3) : 1, W);
  });

  // The final score, arcade style, once the hero line is up.
  const s = fadeIn(t, START + (MSG.length - 1) * EACH + 1.2, 0.6);
  if (s) {
    ctx.globalAlpha = s;
    ctx.shadowBlur = 0;
    const px = Math.min(28, W / 26);
    const pad = (n) => String(n || 0).padStart(6, '0');
    const arcade = (text, y, color) => { ctx.fillStyle = '#000'; ctx.fillText(text, W / 2 + 3, y + 3); ctx.fillStyle = color; ctx.fillText(text, W / 2, y); };
    ctx.font = `${px}px "Arcade", monospace`;
    arcade('FINAL SCORE', H * 0.6, '#ff4848');
    ctx.font = `${Math.round(px * 1.5)}px "Arcade", monospace`;
    arcade(pad(G.score), H * 0.6 + px * 2.2, '#ffffff');
    if (victoryNewBest && Math.floor(t * 2) % 2 === 0) {
      ctx.font = `${px}px "Arcade", monospace`;
      arcade('NEW HI-SCORE!', H * 0.6 + px * 4.4, '#ffe14d');
    }
  }

  // One simple hint, gone once they start celebrating.
  if (!G.victoryFired) G.victoryHint = Math.min(1, fadeIn(t, 2.2));
  else G.victoryHint = Math.max(0, (G.victoryHint || 0) - 0.04);
  if (G.victoryHint > 0) {
    const hint = G.touchMode ? 'TAP TO CELEBRATE \u00b7 DRAG TO AIM' : 'SPACE TO CELEBRATE \u00b7 ARROWS TO AIM';
    ctx.globalAlpha = G.victoryHint * (0.6 + 0.4 * Math.sin(t * 3));
    ctx.shadowBlur = 8;
    ctx.shadowBlur = 0;
    ctx.font = `${Math.min(20, W / 34)}px "Arcade", monospace`;
    ctx.fillStyle = '#000'; ctx.fillText(hint, W / 2 + 2, H * 0.86 + 2);
    ctx.fillStyle = '#5fe8ff'; ctx.fillText(hint, W / 2, H * 0.86);
  }
  ctx.restore();
}

export async function displayVictoryScreen() {
  victoryNewBest = saveScore() || !!G.finalNewBest; // Keep the final score.
  victoryStart = performance.now();
  G.victoryFired = false;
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

    drawVictoryText((performance.now() - victoryStart) / 1000, frameCount);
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
  G.victoryFired = true; // Hides the hint.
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
