// The title screen: drifting starfield, rainbow DEFENDER logo, blinking prompt.
import { G } from './state.js?v=202612121504';
import { canvas, ctx, fitFont } from './canvas.js?v=202612121504';
import { drawCover } from './effects.js?v=202612121504';
import { highScore, savedWorld } from './progress.js?v=202612121504';
import { glowSprite, drawGlow } from './sprites.js?v=202612121504';
import { drawBoard } from './scoreboard.js?v=202612121504';
import { titleBackgroundImage } from './images.js?v=202612121504';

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
    drawTitlePhoto();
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
  fitFont("DEFENDER", canvas.width * 0.74);   // Room at the edges, a touch narrower than Saturn.
  ctx.textAlign = 'center';

  // Draw text at center without scaling.
  ctx.save();
  ctx.translate(canvas.width / 2, promptY() - 60);

  // Glow: soft colored outlines layered behind the letters. (A canvas
  // shadow blur looked the same on computers but drew a visible box on
  // iPhones, and cost more to draw every frame.)
  ctx.lineJoin = 'round';
  const glow = `hsl(${(baseHue + 60) % 360}, 100%, 50%)`;
  ctx.strokeStyle = glow;
  [[30, 0.10], [22, 0.16], [14, 0.26]].forEach(([width, alpha]) => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.strokeText("DEFENDER", 0, 0);
  });
  ctx.globalAlpha = 1;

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
    outlinedText("LOADING\u2026", canvas.width / 2, promptY());
  } else if (Math.floor(performance.now() / 600) % 2 === 0) {
    // Blinks on and off, like an old arcade cabinet.
    ctx.font = `${Math.min(26, canvas.width / 26)}px "Arcade", monospace`;
    ctx.fillStyle = '#ffe14d';
    ctx.textAlign = 'center';
    if (G.touchMode && !G.soundReady) arcadeText("TAP FOR SOUND", canvas.width / 2, promptY(), '#ffe14d');
  }

  // Draw the black line at the bottom last to cover artist info.  Clean look. 
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  const barHeight = 100;
  ctx.fillStyle = 'black';
  ctx.fillRect(0, canvas.height - barHeight, canvas.width, barHeight);

  // Arcade-style score panel: HI-SCORE in red over a big zero-padded number,
  // then where "start" picks up.
  const world = savedWorld(), best = highScore();
  const pick = parseInt(new URLSearchParams(location.search).get('level'), 10);
  ctx.textAlign = 'center';
  const px = Math.min(22, canvas.width / 30);
  // Placed lower, with room above (the logo and photo) and below (the button).
  const btnTop = canvas.height - 100 - 30 - 60;
  let y = promptY() + Math.max(px * 4, (btnTop - promptY()) * 0.2);
  // The TOP 5 board (initials and scores).
  y += drawBoard(canvas.width / 2, y, px) + px * 1.4;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${Math.round(px * 0.8)}px "Arcade", monospace`;
  // The menu, Contra style: CONTINUE, then OR, then START NEW GAME, centered,
  // both in the same style. Tap (or click) either one. On a computer the
  // up/down keys pick one (shown in yellow) and Enter starts it.
  const items = [];
  if (pick > 0) items.push({ label: `TEST LEVEL ${pick}`, action: 'test' });
  else if (world > 1) items.push({ label: 'CONTINUE', action: 'continue' });
  items.push({ label: 'START NEW GAME', action: 'new' });
  G.menuItems = items;
  if (!(G.menuSel >= 0 && G.menuSel < items.length)) G.menuSel = 0;
  const ms = Math.round(px * 1.25), step = ms * 2.4;
  const rows = items.length === 2 ? [items[0], null, items[1]] : items;   // null = the "OR" line.
  const top = canvas.height - 100 - 40 - step * (rows.length - 1) - ms * 0.5;
  G.menuRects = [];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  rows.forEach((it, r) => {
    const yy = top + r * step;
    if (!it) {
      ctx.font = `${Math.round(ms * 0.6)}px "Arcade", monospace`;
      ctx.fillStyle = 'rgba(200, 205, 220, 0.6)'; ctx.fillText('OR', canvas.width / 2, yy);
      return;
    }
    const i = items.indexOf(it);
    ctx.font = `${ms}px "Arcade", monospace`;
    const w = ctx.measureText(it.label).width;
    const picked = !G.touchMode && i === G.menuSel;
    arcadeText(it.label, canvas.width / 2, yy, picked ? '#ffe14d' : '#ffffff');
    G.menuRects.push({ x: canvas.width / 2 - w / 2 - ms, y: yy - step * 0.45, w: w + ms * 2, h: step * 0.9, i });
  });
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
}

// Where the Saturn photo is drawn this frame (canvas pixels).
let photo = null;

// The title photo (Saturn at Night). Upright phones show nearly the whole
// photo, a touch larger than an exact fit, sitting a bit above center.
// Phones held sideways, and computers, fill the screen edge to edge.
function drawTitlePhoto() {
  const img = titleBackgroundImage;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (!iw || !ih) { photo = null; return; }
  const upright = G.touchMode && canvas.height > canvas.width;
  const scale = upright
    ? Math.min(canvas.width / iw, canvas.height / ih) * 0.95
    : Math.max(canvas.width / iw, canvas.height / ih);
  const w = iw * scale, h = ih * scale;
  const x = (canvas.width - w) / 2;
  const y = upright ? canvas.height * 0.36 - h / 2 : (canvas.height - h) / 2;
  // Fade the photo in when it first appears (no sudden pop).
  if (!G.titlePhotoShownAt) G.titlePhotoShownAt = performance.now();
  const fade = Math.min(1, (performance.now() - G.titlePhotoShownAt) / 500);
  ctx.globalAlpha = fade;
  ctx.drawImage(img, x, y, w, h);
  ctx.globalAlpha = 1;
  photo = { x, y, w, h };
  if (upright) {
    // Cover the small photo credit printed in the bottom corner (on wider
    // screens it's off the edge or under the black bar at the bottom).
    ctx.fillStyle = 'black';
    ctx.fillRect(x + w * 0.55, y + h * 0.94, w * 0.45, h * 0.06);
  }
}

// Height of the "Tap to defend" line. On phones it sits in the dark lower
// part of Saturn, with DEFENDER just above; on computers it stays where it
// always was.
function promptY() {
  if (G.touchMode && photo) {
    const upright = canvas.height > canvas.width;
    return photo.y + photo.h * (upright ? 0.68 : 0.64); // A bit higher when sideways.
  }
  return canvas.height / 2 - 40;
}

// White text with a thin dark edge so it reads over any photo.
// Pixel-font text with a hard black drop shadow, like an arcade screen.
function arcadeText(text, x, y, color) {
  const d = Math.max(2, Math.round(parseInt(ctx.font, 10) / 8));
  ctx.fillStyle = '#000';
  ctx.fillText(text, x + d, y + d);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function outlinedText(text, x, y) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = 'white';
  ctx.fillText(text, x, y);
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
