// The title screen: drifting starfield, rainbow DEFENDER logo, blinking prompt.
import { G } from './state.js?v=202612111306';
import { canvas, ctx, fitFont } from './canvas.js?v=202612111306';
import { drawCover } from './effects.js?v=202612111306';
import { titleBackgroundImage } from './images.js?v=202612111306';

// Draw and update stars.
export function drawAndUpdateStars() {
  for (let star of G.stars) {
    // Twinkle effect.
    const twinkle = Math.sin(G.frameCount / 20 + star.x + star.y) * 0.3;
    const alpha = Math.min(1, Math.max(0, star.baseAlpha + twinkle));

    // Update position.
    star.x += star.vx;
    star.y += star.vy;

    // Wrap around edges.
    if (star.x < 0) star.x = canvas.width;
    if (star.x > canvas.width) star.x = 0;
    if (star.y < 0) star.y = canvas.height;
    if (star.y > canvas.height) star.y = 0;

    // Draw the star.
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Integrate this into the drawTitleScreen function.
export function drawTitleScreen() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw background image if loaded.
  if (G.imagesLoaded.titleBackground) {
    drawCover(titleBackgroundImage);
  }

  // Draw the stars first.
  drawAndUpdateStars();

  // Return to the original hue cycling logic for the gradient.
  const speedFactor = 1; // Controls how fast hues cycle.
  const baseHue = (G.frameCount * speedFactor) % 360;

  // Create the HSL-based gradient for a pinwheel rainbow effect.
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, `hsl(${baseHue}, 100%, 50%)`);
  gradient.addColorStop(0.5, `hsl(${(baseHue + 120) % 360}, 100%, 50%)`);
  gradient.addColorStop(1, `hsl(${(baseHue + 240) % 360}, 100%, 50%)`);

  ctx.font = '170px "Nasalization", sans-serif';
  fitFont("DEFENDER", canvas.width * 0.92);
  ctx.textAlign = 'center';

  // Set a stable glow, no pulsing.
  ctx.shadowColor = `hsl(${(baseHue + 60) % 360}, 100%, 50%)`; 
  ctx.shadowBlur = 20; // Fixed blur, no changing over time.

  // Draw text at center without scaling.
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2 - 100);

  ctx.fillStyle = gradient;
  ctx.fillText("DEFENDER", 0, 0);

  // Outline the text for better readability.
  ctx.strokeStyle = "black";
  ctx.lineWidth = 6;
  ctx.strokeText("DEFENDER", 0, 0);

  ctx.restore();

  // Blinking prompt text (unchanged).
  if (G.loading) {
    ctx.font = '30px "Nasalization", sans-serif';
    ctx.fillStyle = "white";
    ctx.shadowColor = "black";
    ctx.shadowBlur = 5;
    ctx.fillText("LOADING\u2026", canvas.width / 2, canvas.height / 2 - 40);
  } else if (G.blink) {
  ctx.font = '30px "Nasalization", sans-serif';
  ctx.fillStyle = "white";
  ctx.shadowColor = "black";
  ctx.shadowBlur = 5;
  ctx.fillText(G.touchMode ? "TAP TO DEFEND" : "PRESS SPACE TO DEFEND", canvas.width / 2, canvas.height / 2 - 40);
}

  // Draw the black line at the bottom last to cover artist info.  Clean look. 
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  const barHeight = 100;
  ctx.fillStyle = 'black';
  ctx.fillRect(0, canvas.height - barHeight, canvas.width, barHeight);
}

// Move the stars one step without drawing them.
function stepStars() {
  for (let star of G.stars) {
    star.x += star.vx;
    star.y += star.vy;
    if (star.x < 0) star.x = canvas.width;
    if (star.x > canvas.width) star.x = 0;
    if (star.y < 0) star.y = canvas.height;
    if (star.y > canvas.height) star.y = 0;
  }
}

// The title screen used to run two copies of this loop at once, drawing
// everything twice per frame. Now it draws once but still moves the stars
// and colors two steps per frame, so it looks the same at half the work.
export function animate() {
  if (!G.gameStarted) {
    stepStars();
    G.frameCount++;
    drawTitleScreen();
    G.frameCount++;
    requestAnimationFrame(animate);
  }
}
