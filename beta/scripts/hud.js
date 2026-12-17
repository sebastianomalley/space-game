import {levelBackgroundDate} from './backgrounds.js?v=202612140703'
import {atlas} from "/space-game/beta/atlas.js"
import {missionHUD} from './missions.js'
// On-screen info: health bars, lives, counters and the level banner.
import { G } from './state.js?v=202612140703';
import { canvas, ctx, fitFont } from './canvas.js?v=202612140703';
import { maxRocketHealth } from './config.js?v=202612140703';
import { targetImage } from './images.js?v=202612140703';
import { isBossLevel } from './levels/index.js?v=202612140703';
import { sprite, glowSprite, drawGlow } from './sprites.js?v=202612140703';
import { shipImage, shipSize } from './ship.js?v=202612140703';
import { rocketHitSound } from './sounds.js?v=202612140703';
import { MODE } from './mode.js?v=202612140703';
import { fmtScore } from './progress.js?v=202612140703';
import { rushClock } from './runs.js?v=202612140703';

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

  // "STARHALT" label below the bar (your ship's hull).
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, "#001f3f"); // Deep Space Blue.
  gradient.addColorStop(0.5, "#00aced"); // Light Astral Blue.
  gradient.addColorStop(1, "#FF4136"); // Mars Red.
  ctx.font = '60px "Starhalt Bold", sans-serif';
  ctx.fillStyle = gradient;
  ctx.textAlign = 'center';
  ctx.fillText('STARHALT', canvas.width / 2, textY);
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

  // Narrow (zoomed-in phone) screens: smaller icons on their own row, with
  // the counters on the row below, so nothing overlaps.
  const narrow = canvas.width < 1000;
  const iconHeight = narrow ? 44 : 64; // Size of the extra lives icons (the current ship).
  const iconWidth = iconHeight * (shipSize().w / shipSize().h);
  const margin = narrow ? 8 : 10; // Space between extra lives icons.
  const top = narrow ? 12 : 20;
  
  // Calculate the total width of all extra lives icons and spaces between them.
  const totalWidth = G.lives * iconWidth + (G.lives - 1) * margin;
  
  // Calculate the starting X position to center the extra lives.
  let startX = (canvas.width - totalWidth) / 2; 
  //console.log(`Drawing ${lifeImages.length} lives starting at X: ${startX}, Y: 20`);

  // Draw each extra life icon.
  G.lifeImages.forEach((_, index) => {
    ctx.drawImage(shipImage(), startX + (iconWidth + margin) * index, top, iconWidth, iconHeight);
  });
}

// ===========================
// Counters and Labels Rendering
// ===========================
/**
 * Draw counters for "Destroyed" and "Remaining" on the canvas.
 */
// Upright phones: "Destroyed: 0" on the left edge and "Remaining: 5" on the
// right edge, on a row below the lives, each shrunk to fit its half.
function paintCountersNarrow(c) {
  const surviving = G.surviveLeft > 0 || G.targetAsteroids === 0;
  const remaining = surviving ? Math.max(0, Math.ceil(G.surviveLeft)) : Math.max(0, G.targetAsteroids - G.asteroidsDestroyed);
  const left = `Destroyed: ${G.asteroidsDestroyed}`;
  const right = `${surviving ? 'Survive' : 'Remaining'}: ${remaining}`;
  const W = canvas.width, edge = 24, room = W / 2 - edge - 16;
  c.font = '52px "Starhalt", sans-serif';
  // Same size for both sides: fit the wider one (with room for 2-digit numbers).
  const widest = Math.max(c.measureText(left.replace(/\d+$/, '00')).width, c.measureText(right.replace(/\d+$/, '00')).width);
  if (widest > room) c.font = (52 * room / widest).toFixed(1) + 'px "Starhalt", sans-serif';
  const g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'cyan'); g.addColorStop(0.5, 'magenta'); g.addColorStop(1, 'yellow');
  c.fillStyle = g;
  const y = 118;
  c.textAlign = 'left'; c.fillText(left, edge, y);
  c.textAlign = 'right'; c.fillText(right, W - edge, y);
}

// Two counters across the top, in the same big gradient lettering on every
// level: what's going on at the left, where you stand at the right.
// (Missions use this too, so every level reads the same way.)
// The cyan-magenta-yellow sweep across just this text (for a centered counter).
function sweep(c, text, W) {
  const w = c.measureText(text).width, g = c.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0);
  g.addColorStop(0, 'cyan'); g.addColorStop(0.5, 'magenta'); g.addColorStop(1, 'yellow');
  return g;
}
export function drawCounterPair(left, right, flash = false) {
  const c = ctx, W = canvas.width;
  c.save();
  const g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'cyan'); g.addColorStop(0.5, 'magenta'); g.addColorStop(1, 'yellow');
  if (W < 1000) {
    // Each side as big as it fits (up to the regular levels' size), so a long
    // name on the left never shrinks your count on the right.
    const edge = 24, room = W / 2 - edge - 16;
    const fit = (text) => { c.font = '52px "Starhalt", sans-serif'; const w = c.measureText(text).width; if (w > room) c.font = (52 * room / w).toFixed(1) + 'px "Starhalt", sans-serif'; };
    c.fillStyle = g;
    // Only one counter (e.g. Survive): centered, above the score box.
    if (!left) { c.font = '52px "Starhalt", sans-serif'; c.textAlign = 'center'; c.fillStyle = flash ? '#ffffff' : sweep(c, right, W); c.fillText(right, W / 2, 118, W - edge * 2); c.restore(); return; }
    fit(left); c.textAlign = 'left'; c.fillText(left, edge, 118);
    fit(right); c.textAlign = 'right'; if (flash) c.fillStyle = '#ffffff'; c.fillText(right, W - edge, 118);
  } else {
    const y = canvas.height * 0.07, room = W * 0.46;
    const fit = (text) => { c.font = '80px "Starhalt Bold", sans-serif'; const w = c.measureText(text).width; if (w > room) c.font = (80 * room / w).toFixed(1) + 'px "Starhalt Bold", sans-serif'; };
    c.fillStyle = g; c.textAlign = 'center';
    if (!left) { c.font = '80px "Starhalt Bold", sans-serif'; c.fillStyle = flash ? '#ffffff' : sweep(c, right, W); c.fillText(right, W / 2, y); c.restore(); return; }
    fit(left); c.fillText(left, W / 2 - W * 0.25, y);
    if (flash) c.fillStyle = '#ffffff';
    fit(right); c.fillText(right, W / 2 + W * 0.25, y);
  }
  c.restore();
}

export function drawCounters() {
  if (isBossLevel(G.currentLevel)) return;
  if(G.mission)return missionHUD();
  // Survive levels (and Endless waves) only show the clock: the left is
  // empty, since what you destroy there doesn't decide anything.
  const surviving = G.surviveLeft > 0 || G.targetAsteroids === 0;
  if (surviving) { drawCounterPair('', 'Survive: ' + Math.max(0, Math.ceil(G.surviveLeft))); return; }
  paintCounters(ctx);
}

function paintCounters(ctx) {
  if (canvas.width < 1000) { paintCountersNarrow(ctx); return; }
  const marginPercentage = 5;  // Use 5% of the canvas width as margin.
  const marginLeft = canvas.width * (marginPercentage / 100);
  const marginRight = canvas.width - marginLeft;

  // Use a neon glow effect.
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, 'cyan');
  gradient.addColorStop(0.5, 'magenta');
  gradient.addColorStop(1, 'yellow');
  ctx.font = '60px "Starhalt Bold", sans-serif';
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

    ctx.font = '80px "Starhalt Bold", sans-serif';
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
    const scale = 1 + Math.sin((180 - G.levelTextDisplayTime) / 10) * 0.05; // Pulsing animation.
    ctx.save();
    ctx.translate(W / 2, canvas.height / 2 - 40);
    ctx.scale(scale, scale);
    const gradient = ctx.createLinearGradient(0, 0, W, 0);
    gradient.addColorStop(0, "orange");
    gradient.addColorStop(1, "yellow");
    gradient.addColorStop(.5, "red");
    ctx.font = '120px "Starhalt Bold", sans-serif';
    fitTo(ctx, G.levelText, W * 0.85);
    ctx.fillStyle = gradient;
    ctx.textAlign = 'center';
    ctx.fillText(G.levelText, 0, 0);
    ctx.strokeStyle = "black";
    ctx.lineWidth = 3;
    ctx.strokeText(G.levelText, 0, 0);
    // Second line: what to do on this level, or the boss's name.
    // Styled like the ending's labels: spaced capitals in pale cyan with a
    // soft glow, and a thin line with a gold diamond on each side.
    if (G.levelSubText) {
      const sub = G.levelSubText.toUpperCase();
      ctx.save();
      ctx.font = '40px "Starhalt Bold", sans-serif';
      ctx.letterSpacing = '4px';
      fitTo(ctx, sub, W * 0.7);
      const size = parseFloat(ctx.font), half = ctx.measureText(sub).width / 2, y = 84;
      ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = 'rgba(2, 6, 22, 0.85)';
      ctx.strokeText(sub, 0, y);
      ctx.shadowColor = '#3fd8ff'; ctx.shadowBlur = size * 0.5; ctx.fillStyle = '#dcfbff';
      ctx.fillText(sub, 0, y);
      ctx.shadowBlur = 0; ctx.letterSpacing = '0px';
      for (const side of [-1, 1]) {
        ctx.save(); ctx.scale(side, 1); ctx.translate(half + size * 0.7, y - size * 0.32);
        const line = ctx.createLinearGradient(0, 0, size * 2.6, 0);
        line.addColorStop(0, '#72e9ff'); line.addColorStop(1, '#72e9ff00');
        ctx.fillStyle = line; ctx.fillRect(size * 0.4, -1.5, size * 2.6, 3);
        ctx.rotate(Math.PI / 4); ctx.fillStyle = '#ffd66e'; ctx.fillRect(-size * 0.13, -size * 0.13, size * 0.26, size * 0.26);
        ctx.restore();
      }
      ctx.restore();
    }
    if (levelBackgroundDate(G.currentLevel-1)===G.currentLevel && !G.endless && G.currentLevel%5===1 && G.levelText==='Level '+G.currentLevel) {
      const data=atlas[(G.currentLevel-1)/5];
      if(data){
        const size=Math.min(34,W/24,canvas.height/22)
        ctx.font='600 '+size+'px sans-serif'
        const lines=['']
        for(const word of data.fact.split(' ')){
          const n=lines.length-1,s=(lines[n]+' '+word).trim()
          if(ctx.measureText(s).width>W*.81)lines.push(word)
          else lines[n]=s
        }
        ctx.fillStyle='#040917e6'
        ctx.fillRect(-W*.44,110,W*.88,lines.length*size*1.23+22)
        ctx.fillStyle='#ecf8ff'
        lines.forEach((line,i)=>ctx.fillText(line,0,120+size*(1+i*1.23)))
      }
    }
    ctx.restore();
    G.levelTextDisplayTime--;
  }
}

// Score: centered below the counters (top left during boss fights).
export function drawScore() {
  // An arcade-style score readout: a dark glass capsule with a cyan edge, a
  // small SCORE tag, and the six-digit number in the pixel font with a
  // cyan-to-violet gradient (matching the counters). It pops a little each
  // time points come in.
  const score = G.score || 0;
  if (score !== G.scoreShown) { if (score > (G.scoreShown || 0)) G.scorePop = 1; G.scoreShown = score; }
  G.scorePop = Math.max(0, (G.scorePop || 0) - 0.06);
  const num = fmtScore(score);   // (A minus sign if below zero.)
  const boss = isBossLevel(G.currentLevel);
  const px = 26, tag = 13;
  ctx.save();
  ctx.font = `${px}px "Arcade", monospace`;
  const nw = ctx.measureText(num).width;
  ctx.font = `${tag}px "Arcade", monospace`;
  const tw = ctx.measureText('SCORE').width;
  const pad = 18, gap = 14, w = tw + gap + nw + pad * 2, h = px + 22;
  const cx = canvas.width / 2;
  // Boss fights: just under the boss's health bar, clear of its name.
  const cy = G.mission ? 165 : boss ? 168 : (canvas.width < 1000 ? 160 : canvas.height * 0.07 + 48);
  const x = cx - w / 2, y = cy - h / 2;
  G.scoreRect = { x, y, w, h };   // (The pause button sits just right of it.)
  // Capsule.
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, h / 2) : ctx.rect(x, y, w, h);
  ctx.fillStyle = 'rgba(6, 10, 30, 0.6)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(111, 220, 255, 0.7)'; ctx.stroke();
  // Tag.
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = '#6fdcff';
  ctx.fillText('SCORE', x + pad, cy + 1);
  // Number, with a little pop on new points.
  const s = 1 + 0.18 * G.scorePop;
  ctx.translate(x + pad + tw + gap, cy + 2); ctx.scale(s, s);
  ctx.font = `${px}px "Arcade", monospace`;
  ctx.fillStyle = '#000'; ctx.fillText(num, 2, 2);
  const g = ctx.createLinearGradient(0, 0, nw, 0);
  g.addColorStop(0, '#6fdcff'); g.addColorStop(1, '#c77dff');
  ctx.fillStyle = g; ctx.fillText(num, 0, 0);
  ctx.restore();
  // Boss Rush: which boss, and the clock.
  if (MODE.kind === 'rush') {
    ctx.save(); ctx.font = `${tag + 3}px "Arcade", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const text = `BOSS ${Math.max(1, Math.round(G.currentLevel / 5))}/6  ${rushClock(MODE.rushTime)}`;
    ctx.fillStyle = '#000'; ctx.fillText(text, cx + 2, y + h + 18 + 2);
    ctx.fillStyle = '#ffd66e'; ctx.fillText(text, cx, y + h + 18);
    ctx.restore();
  }
}

// Ship upgrade: a golden burst around the ship.
export function drawUpgradeFlash(dt) {
  if (!(G.upgradeFlash > 0)) return;
  const t = G.upgradeFlash;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, glowSprite('255, 210, 90', 0.9), G.targetX, G.targetY, 90 + (1 - t) * 160, t);
  ctx.strokeStyle = `rgba(255, 240, 180, ${t})`;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(G.targetX, G.targetY, 60 + (1 - t) * 260, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  G.upgradeFlash -= dt / 90;
}
