// On-screen info: health bars, lives, counters and the level banner.
import { G } from './state.js?v=202612112048';
import { canvas, ctx, fitFont } from './canvas.js?v=202612112048';
import { maxRocketHealth } from './config.js?v=202612112048';
import { targetImage } from './images.js?v=202612112048';
import { isBossLevel } from './levels/index.js?v=202612112048';
import { sprite, canvasLost } from './sprites.js?v=202612112048';
import { rocketHitSound } from './sounds.js?v=202612112048';

// ===========================
// Rocket Health Bar Rendering
// ===========================
/**
 * Draw the rocket's health bar on the canvas.
 */
export function drawRocketHealthBar() {
  const barWidth = canvas.width * 0.5; // 50% of canvas width.
  const barHeight = 30; // Height of the health bar.
  const barY = canvas.height - barHeight - 100; // Move the bar up by increasing the offset.
  const textY = canvas.height - 40; // Keep the text near the bottom.

  // Calculate health percentage.
  const healthRatio = G.rocketHealth / maxRocketHealth;

  // Interpolate colors (green → yellow → red) based on health.
  const r = Math.min(255, Math.max(0, Math.floor(510 * (1 - healthRatio))));
  const g = Math.min(255, Math.max(0, Math.floor(510 * healthRatio)));
  const barColor = `rgb(${r}, ${g}, 0)`;

  // Draw the background (gray bar).
  ctx.fillStyle = 'gray';
  ctx.fillRect((canvas.width - barWidth) / 2, barY, barWidth, barHeight);

  // Draw the foreground (dynamic color bar based on health).
  ctx.fillStyle = barColor;
  ctx.fillRect((canvas.width - barWidth) / 2, barY, barWidth * healthRatio, barHeight);

  // Add a border for visibility.
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2;
  ctx.strokeRect((canvas.width - barWidth) / 2, barY, barWidth, barHeight);

  // "NASA" label below the bar (drawn once, then copied).
  const nasa = sprite(`nasaLabel:${canvas.width}:${document.fonts ? document.fonts.status : ''}`, canvas.width, 80, (c, w) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#001f3f"); // Deep Space Blue.
    g.addColorStop(0.5, "#00aced"); // Light Astral Blue.
    g.addColorStop(1, "#FF4136"); // Mars Red.
    c.font = '60px "Nasalization", sans-serif';
    c.fillStyle = g;
    c.textAlign = 'center';
    c.fillText('NASA', w / 2, 60);
  });
  ctx.drawImage(nasa, 0, textY - 60);
}

/**
 * Play the rocket hit sound effect.
 */
export function playRocketHitSound() {
  rocketHitSound.currentTime = 0; // Reset sound to the beginning.
  rocketHitSound.play().catch((err) => console.error('Error playing rocket hit sound:', err));
}

// ===========================
// Drawing Extra Lives
// ===========================
/**
 * Draw extra lives icons at the top of the screen.
 */
export function drawLives() {
  if (isBossLevel(G.currentLevel)) {
    // Do not draw extra lives on boss levels.
    return;
  }

  const iconWidth = 50; // Size of the extra lives icons.
  const iconHeight = 90; 
  const margin = 10; // Space between extra lives icons.
  
  // Calculate the total width of all extra lives icons and spaces between them.
  const totalWidth = G.lives * iconWidth + (G.lives - 1) * margin;
  
  // Calculate the starting X position to center the extra lives.
  let startX = (canvas.width - totalWidth) / 2; 
  //console.log(`Drawing ${lifeImages.length} lives starting at X: ${startX}, Y: 20`);

  // Draw each extra life icon.
  G.lifeImages.forEach((_, index) => {
    ctx.drawImage(targetImage, startX + (iconWidth + margin) * index, 20, iconWidth, iconHeight);
  });
}

// ===========================
// Counters and Labels Rendering
// ===========================
/**
 * Draw counters for "Destroyed" and "Remaining" on the canvas.
 */
// Text is slow to draw on phones, so the counters are drawn once into a hidden
// canvas and only redrawn when a number changes; each frame just copies it.
const countersCache = document.createElement('canvas');
const countersCtx = countersCache.getContext('2d');
let countersKey = '';
countersCache.addEventListener('contextlost', () => { countersKey = ''; });
window.addEventListener('sprites-reset', () => { countersKey = ''; });
export function drawCounters() {
  if (isBossLevel(G.currentLevel)) return;
  const surviving = G.surviveLeft > 0 || G.targetAsteroids === 0;
  const remaining = surviving ? Math.ceil(G.surviveLeft) : G.targetAsteroids - G.asteroidsDestroyed;
  const key = [canvas.width, canvas.height, G.asteroidsDestroyed, remaining, surviving, document.fonts ? document.fonts.status : ''].join('|');
  if (canvasLost(countersCtx)) countersKey = ''; // Wiped by the phone: redraw.
  if (key !== countersKey) {
    countersKey = key;
    countersCache.width = canvas.width;
    countersCache.height = Math.ceil(canvas.height * 0.07 + 60);
    countersCtx.clearRect(0, 0, countersCache.width, countersCache.height);
    paintCounters(countersCtx);
  }
  ctx.drawImage(countersCache, 0, 0);
}

function paintCounters(ctx) {
  const marginPercentage = 5;  // Use 5% of the canvas width as margin.
  const marginLeft = canvas.width * (marginPercentage / 100);
  const marginRight = canvas.width - marginLeft;

  // Use a neon glow effect.
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, 'cyan');
  gradient.addColorStop(0.5, 'magenta');
  gradient.addColorStop(1, 'yellow');
  ctx.font = '60px "Nasalization", sans-serif';
  ctx.fillStyle = gradient;

  if (isBossLevel(G.currentLevel)) {
    // Boss level logic, centered text...
  } else {
    // Regular level logic with adaptive positions.
    // Survive levels count down the seconds instead of asteroids left.
    const surviving = G.surviveLeft > 0 || G.targetAsteroids === 0;
    const remainingAsteroids = surviving ? Math.max(0, Math.ceil(G.surviveLeft)) : Math.max(0, G.targetAsteroids - G.asteroidsDestroyed);

    // For responsiveness, base positions on canvas width and height.
    const centerX = canvas.width / 2;
    const topSection = canvas.height * 0.07; // 7% from the top, adjust as needed.

    ctx.font = '80px "Nasalization", sans-serif'; // Ensure the font is loaded and consistent.  Double check on other systems for Nasalization.
    // Narrow screens: shrink so "Remaining: 00" still ends inside the right edge.
    const roomRight = canvas.width * 0.24 - 30;
    const needRight = ctx.measureText("Remaining: ").width / 2 + ctx.measureText("00").width;
    if (needRight > roomRight) ctx.font = ctx.font.replace(/^[\d.]+px/, (80 * roomRight / needRight).toFixed(1) + 'px');
    ctx.textAlign = 'center';

    // --- Destroyed Counter ---
    // "Destroyed: [number]" a bit left of center.
    const destroyedLabel = "Destroyed: ";
    const destroyedX = centerX - (canvas.width * 0.25); // Anchor position for the label.

    // Measure the label width.
    const labelMetrics = ctx.measureText(destroyedLabel);
    const labelWidth = labelMetrics.width;

    // Draw the label centered around destroyedX.
    ctx.fillText(destroyedLabel, destroyedX, topSection);

    // Place the number immediately after the label with spacing.
    const spacing = 30; // A small gap between label and number.
    const numberX = destroyedX + (labelWidth / 2) + spacing;
    ctx.fillText(G.asteroidsDestroyed.toString(), numberX, topSection);

    // --- Remaining Counter ---
    // Same for "Remaining:" on the right side.
    const remainingLabel = surviving ? "Survive: " : "Remaining: ";
    const remainingX = centerX + (canvas.width * 0.25);

    const remainingMetrics = ctx.measureText(remainingLabel);
    const remainingLabelWidth = remainingMetrics.width;

    ctx.fillText(remainingLabel, remainingX, topSection);

    // Place the remaining number after the remaining label.
    const remainingNumberX = remainingX + (remainingLabelWidth / 2) + spacing;
    ctx.fillText(remainingAsteroids.toString(), remainingNumberX, topSection);
  } 
}

  // Variable to track if the level text should be displayed and for how long.

// Function to trigger the display of level text.
export function showLevelText(text, sub = '', frames = 240) {
  G.levelText = text;
  G.levelSubText = sub;
  G.levelTextDisplayTime = frames; // Display for 3 seconds (assuming 60fps).
}

// Function to draw the level transition text (called within the game loop).
// Level banner: the text is drawn once into a hidden canvas, then each frame
// copies it with the gentle pulse (big text every frame is slow on phones).
function fitTo(c, text, maxWidth) {
  const w = c.measureText(text).width;
  if (w > maxWidth) c.font = c.font.replace(/(\d+(?:\.\d+)?)px/, (m, px) => (parseFloat(px) * maxWidth / w).toFixed(1) + 'px');
}
export function drawLevelOverlayText() {
  if (G.levelTextDisplayTime > 0) {
    const W = canvas.width;
    const banner = sprite(`banner:${G.levelText}|${G.levelSubText}|${W}|${document.fonts ? document.fonts.status : ''}`, W, 260, (c) => {
      c.translate(W / 2, 130);
      // Same colors as before: orange to red to yellow across the screen.
      const gradient = c.createLinearGradient(0, 0, W, 0);
      gradient.addColorStop(0, "orange");
      gradient.addColorStop(1, "yellow");
      gradient.addColorStop(.5, "red");
      c.font = '120px "Nasalization", sans-serif';
      fitTo(c, G.levelText, W * 0.85);
      c.fillStyle = gradient;
      c.textAlign = 'center';
      c.fillText(G.levelText, 0, 0);
      c.strokeStyle = "black";
      c.lineWidth = 3;
      c.strokeText(G.levelText, 0, 0);
      // Second line: what to do on this level, or the boss's name.
      if (G.levelSubText) {
        c.font = '56px "Nasalization", sans-serif';
        fitTo(c, G.levelSubText, W * 0.85);
        c.fillStyle = 'white';
        c.fillText(G.levelSubText, 0, 90);
        c.lineWidth = 2;
        c.strokeText(G.levelSubText, 0, 90);
      }
    });

    // Animate with a slight pulsing effect.
    const scale = 1 + Math.sin((180 - G.levelTextDisplayTime) / 10) * 0.05;
    ctx.save();
    ctx.translate(W / 2, canvas.height / 2 - 40);
    ctx.scale(scale, scale);
    ctx.drawImage(banner, -W / 2, -130);
    ctx.restore();

    // Reduce the display time.
    G.levelTextDisplayTime--;
  }
}
