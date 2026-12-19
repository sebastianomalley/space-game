import {levelBackgroundDate} from './backgrounds.js?v=202612200300'
import {atlas} from "/space-game/beta/atlas.js"
import {missionHUD} from './missions.js'
import {w7Counter} from './w7.js?v=202612200300'
import {w10Counter} from './w10.js?v=202612200300'
import {w11Counter} from './w11.js?v=202612200300'
import {w12Counter} from './w12.js?v=202612200300'
import {w9Counter} from './w9.js?v=202612200300'
import {w8Counter} from './w8.js?v=202612200300'
// On-screen info: health bars, lives, counters and the level banner.
import { G } from './state.js?v=202612200300';
import { canvas, ctx, fitFont } from './canvas.js?v=202612200300';
import { maxRocketHealth } from './config.js?v=202612200300';
import { targetImage } from './images.js?v=202612200300';
import { isBossLevel } from './levels/index.js?v=202612200300';
import { sprite, glowSprite, drawGlow } from './sprites.js?v=202612200300';
import { shipImage, shipSize } from './ship.js?v=202612200300';
import { rocketHitSound } from './sounds.js?v=202612200300';
import { MODE } from './mode.js?v=202612200300';
import { fmtScore } from './progress.js?v=202612200300';
import { endBriefing } from './levels.js?v=202612200300';
import { rushClock } from './runs.js?v=202612200300';

// ===========================
// Rocket Health Bar Rendering
// ===========================
/**
 * Draw the rocket's health bar on the canvas.
 */
export function drawRocketHealthBar() {
  // Your ship's bar, bottom center: the same capsule as the boss's bar, in
  // the score's cyan, with the ship's name under it. It turns amber, then
  // red, as the hull weakens, and pulses when nearly gone.
  const ratio = Math.max(0, Math.min(1, G.rocketHealth / maxRocketHealth));
  const narrow = canvas.width < 1000;
  const m = meterSize(), y = canvas.height - (narrow ? 118 : 132);
  const c = ratio > 0.5 ? ['#6fdcff', '#c77dff'] : ratio > 0.25 ? ['#ffd166', '#ff9f43'] : ['#ff7a59', '#ff3b5c'];
  drawMeter(canvas.width / 2, y, m.w, m.h, ratio, c, '111, 220, 255', ratio <= 0.25);
  ctx.save();
  ctx.font = `${narrow ? 34 : 46}px "Starhalt Bold", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const tw = ctx.measureText('STARHALT').width;
  const g = ctx.createLinearGradient(canvas.width / 2 - tw / 2, 0, canvas.width / 2 + tw / 2, 0);
  g.addColorStop(0, '#6fdcff'); g.addColorStop(1, '#c77dff');
  ctx.shadowColor = 'rgba(111, 220, 255, 0.55)'; ctx.shadowBlur = 14;
  ctx.fillStyle = g; ctx.fillText('STARHALT', canvas.width / 2, y + m.h + (narrow ? 10 : 12));
  ctx.restore();
}

// The two bars on a boss fight (the boss's and yours) share one look: a
// dark glass capsule with a thin glowing rim, like the score box, a
// gradient fill, and faint marks every tenth.
export function meterSize() {
  const narrow = canvas.width < 1000;
  return { w: narrow ? canvas.width * 0.56 : Math.min(canvas.width * 0.4, 760), h: narrow ? 16 : 20 };
}

export function drawMeter(cx, y, w, h, ratio, colors, rim, pulse = false) {
  const x = cx - w / 2, r = h / 2;
  ratio = Math.max(0, Math.min(1, ratio));
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x - 4, y - 4, w + 8, h + 8, r + 4);
  ctx.fillStyle = 'rgba(6, 10, 30, 0.6)'; ctx.fill();
  const a = pulse ? 0.55 + 0.45 * Math.sin(performance.now() / 120) : 0.7;
  ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${rim}, ${a})`; ctx.stroke();
  if (ratio > 0) {
    const fw = Math.max(h, w * ratio);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip();
    ctx.shadowColor = colors[1]; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.roundRect(x, y, fw, h, r); ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';   // (A glassy shine on top.)
    ctx.fillRect(x, y + 2, fw, Math.max(2, h * 0.28));
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(6, 10, 30, 0.55)';         // (Tenths.)
  for (let i = 1; i < 10; i++) ctx.fillRect(Math.round(x + w * i / 10) - 1, y + 3, 2, h - 6);
  ctx.restore();
}

/**
 * Play the rocket hit sound effect.
 */
export function playRocketHitSound() {
  rocketHitSound.currentTime = 0; // Reset sound to the beginning.
  rocketHitSound.play().catch((err) => console.error('Error playing rocket hit sound:', err));
}

// ===========================
// The top of the screen, arcade style
// ===========================
// Score at the top left, lives in the middle, the level's goal at the top
// right (with a small second line only when something can make you fail).
// Boss fights: the boss's name and health bar sit centered below that row.
const pad = () => (canvas.width < 1000 ? 16 : 28);
const rowY = () => (canvas.width < 1000 ? 46 : 56) + (G.safeTop || 0);   // Middle of the top row.

// Lives: between the score and the goal. If they don't all fit, one ship and "×7".
export function drawLives() {
  if (isBossLevel(G.currentLevel)) return;   // Boss fights use the health bar instead.
  const narrow = canvas.width < 1000;
  const h = narrow ? 34 : 54, w = h * (shipSize().w / shipSize().h), gap = narrow ? 5 : 10;
  const sr = G.scoreRect, space = narrow ? 16 : 30, from = sr ? sr.x + sr.w + space : canvas.width * 0.3;
  const to = (G.goalLeft || canvas.width * 0.7) - space, room = Math.max(0, to - from);
  const n = G.lives || 0, mid = (from + to) / 2, y = rowY() - h / 2, img = shipImage();
  if (n <= 0) return;
  if (n * w + (n - 1) * gap <= room) {
    const x0 = mid - (n * w + (n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) ctx.drawImage(img, x0 + i * (w + gap), y, w, h);
    return;
  }
  ctx.save();
  ctx.font = `${Math.round(h * 0.62)}px "Arcade", monospace`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const label = '×' + n, tw = ctx.measureText(label).width, x0 = mid - (w + 6 + tw) / 2;
  ctx.drawImage(img, x0, y, w, h);
  ctx.fillStyle = '#000'; ctx.fillText(label, x0 + w + 8, rowY() + 2);
  ctx.fillStyle = '#e8f6ff'; ctx.fillText(label, x0 + w + 6, rowY());
  ctx.restore();
}

// The cyan-magenta-yellow sweep across one piece of text.
function sweep(c, x0, x1) {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, 'cyan'); g.addColorStop(0.5, 'magenta'); g.addColorStop(1, 'yellow');
  return g;
}

// The goal, top right: big gradient lettering, sized to fit its space, and
// an optional small line under it (e.g. HULL 2/3 or TIME 12; red when low).
export function drawGoal(main, sub = '', flash = false, warn = false) {
  const c = ctx, W = canvas.width, narrow = W < 1000, right = W - pad();
  c.save();
  const big = narrow ? 36 : 64, face = narrow ? '"Starhalt"' : '"Starhalt Bold"', room = W * (narrow ? 0.4 : 0.34);
  c.font = `${big}px ${face}, sans-serif`;
  const w0 = c.measureText(main).width;
  if (w0 > room) c.font = `${(big * room / w0).toFixed(1)}px ${face}, sans-serif`;
  const w = Math.min(w0, room), y = sub ? rowY() - big * 0.14 : rowY();
  c.textAlign = 'right'; c.textBaseline = 'middle';
  c.fillStyle = flash ? '#ffffff' : sweep(c, right - w, right);
  c.fillText(main, right, y);
  G.goalLeft = right - w;
  if (sub) {
    c.font = `600 ${narrow ? 22 : 28}px system-ui, sans-serif`; c.letterSpacing = '2px';
    c.fillStyle = warn ? '#ff7070' : '#bfe9ff';
    c.fillText(sub, right, y + big * 0.72);
    G.goalLeft = Math.min(G.goalLeft, right - c.measureText(sub).width);
  }
  c.restore();
}

export function drawCounters() {
  G.goalLeft = canvas.width * 0.7;
  // Boss Rush: the clock and which boss, at the top right.
  if (isBossLevel(G.currentLevel)) {
    if (MODE.kind === 'rush') drawGoal(rushClock(MODE.rushTime), `BOSS ${Math.max(1, Math.round(G.currentLevel / 5))} OF 6`);
    return;
  }
  if (G.mission) return missionHUD();
  const w8 = w8Counter() || w9Counter() || w10Counter() || w11Counter() || w12Counter(); if (w8) { drawGoal(w8[0], w8[1], false, w8[2]); return; }
  const w7 = w7Counter(); if (w7) { drawGoal(w7); return; }
  const surviving = G.surviveLeft > 0 || G.targetAsteroids === 0;
  const wave = MODE.kind === 'endless' ? `WAVE ${MODE.wave}` : '';
  if (surviving) { drawGoal('Survive: ' + Math.max(0, Math.ceil(G.surviveLeft)), wave); return; }
  drawGoal(`Destroyed: ${Math.min(G.asteroidsDestroyed, G.targetAsteroids)}/${G.targetAsteroids}`, wave);
}

  // Variable to track if the level text should be displayed and for how long.

// Function to trigger the display of level text.
export function showLevelText(text, sub = '', frames = 240) {
  G.levelText = text;
  G.levelSubText = sub;
  G.levelTextDisplayTime = frames; // Display for 3 seconds (assuming 60fps).
}

// Power-ups: a small note under the top counters (below the bar in a boss
// fight), never the big level banner, so it can't cover the action.
export function showPickup(label, info, rgb, isNew) { G.pickupNote = { label: (isNew ? 'NEW  ·  ' : '') + label, info, rgb: rgb || '160, 240, 255', t: 0, life: isNew ? 2.6 : 1.5 }; }
export function drawPickupNote() {
  const p = G.pickupNote; if (!p) return;
  if (G.paused || G.celebration || G.storyActive || G.briefing) return;
  p.t += 1 / 60; if (p.t > p.life) { G.pickupNote = null; return; }
  const W = canvas.width, a = Math.min(1, p.t / 0.12, (p.life - p.t) / 0.3), y = (G.bossAsteroid ? 196 : 112) + (G.safeTop || 0) - (1 - Math.min(1, p.t / 0.16)) * 10;
  ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const f1 = '20px "Starhalt Bold", sans-serif', f2 = '600 16px sans-serif';
  ctx.font = f1; const w1 = ctx.measureText(p.label).width; ctx.font = f2; const w2 = p.info ? ctx.measureText(p.info).width + 16 : 0, w = w1 + w2, k = Math.min(1, W * 0.86 / (w + 36));
  ctx.translate(W / 2, y); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(5, 9, 24, 0.72)'; ctx.strokeStyle = `rgba(${p.rgb}, 0.75)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-w / 2 - 18, -20, w + 36, 40, 20); ctx.fill(); ctx.stroke();
  ctx.font = f1; ctx.fillStyle = `rgb(${p.rgb})`; ctx.fillText(p.label, -w / 2, 1); if (p.info) { ctx.font = f2; ctx.fillStyle = '#eef8ff'; ctx.fillText(p.info, -w / 2 + w1 + 16, 1); }
  ctx.restore();
}

// Function to draw the level transition text (called within the game loop).
// Level banner: the text is drawn once into a hidden canvas, then each frame
// copies it with the gentle pulse (big text every frame is slow on phones).
function fitTo(c, text, maxWidth) {
  const w = c.measureText(text).width;
  if (w > maxWidth) c.font = c.font.replace(/(\d+(?:\.\d+)?)px/, (m, px) => (parseFloat(px) * maxWidth / w).toFixed(1) + 'px');
}
export function drawLevelOverlayText() {
  if (G.paused) return;   // The pause menu stands alone (no briefing under it).
  if (G.levelTextDisplayTime > 0) {
    const W = G.w10?.half ? Math.min(canvas.width, G.w10.half * 2) : canvas.width;   // (Inside a tunnel, the words fit between its walls.)
    const scale = 1 + Math.sin((180 - G.levelTextDisplayTime) / 10) * 0.05; // Pulsing animation.
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2 - 40);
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
    // Each world's mission opens with a one-line briefing: a real space fact
    // and why it matters for what you're about to do.
    const mb=G.mission||G.packBrief
    if (mb && !G.endless && mb.brief && G.levelText===mb.mission) {
      const data={fact:mb.brief};
      if(data){
        const size=Math.min(34,W/24,canvas.height/22)
        ctx.font='600 '+size+'px sans-serif'
        const lines=['']
        for(const word of data.fact.split(' ')){
          const n=lines.length-1,s=(lines[n]+' '+word).trim()
          if(ctx.measureText(s).width>W*.81)lines.push(word)
          else lines[n]=s
        }
        // Light see-through shading that fades out at the sides, framed by
        // two thin glowing lines, so the background stays visible.
        const bh=lines.length*size*1.23+22,half=W*.46
        const band=ctx.createLinearGradient(-half,0,half,0)
        band.addColorStop(0,'rgba(4,9,23,0)');band.addColorStop(.2,'rgba(4,9,23,.38)')
        band.addColorStop(.8,'rgba(4,9,23,.38)');band.addColorStop(1,'rgba(4,9,23,0)')
        ctx.fillStyle=band;ctx.fillRect(-half,110,half*2,bh)
        const rule=ctx.createLinearGradient(-half,0,half,0)
        rule.addColorStop(0,'rgba(114,233,255,0)');rule.addColorStop(.5,'rgba(114,233,255,.7)');rule.addColorStop(1,'rgba(114,233,255,0)')
        ctx.fillStyle=rule;ctx.fillRect(-half,110,half*2,1.5);ctx.fillRect(-half,110+bh-1.5,half*2,1.5)
        ctx.shadowColor='rgba(0,0,0,.95)';ctx.shadowBlur=8;ctx.fillStyle='#ecf8ff'
        lines.forEach((line,i)=>ctx.fillText(line,0,120+size*(1+i*1.23)))
        ctx.shadowBlur=0
        if(G.briefing){
          // Nothing moves until you're ready.
          if(performance.now()>=G.spawnHoldUntil)endBriefing()
          // "TAP TO START" appears only after a few seconds, so a quick
          // habitual tap can't skip the briefing before it's been read.
          const since=performance.now()-(G.briefingReadyAt||0)
          ctx.globalAlpha=since<0?0:Math.min(1,since/400)*(.55+.45*Math.sin(performance.now()/260))
          ctx.font='600 '+Math.round(size*.8)+'px sans-serif';ctx.letterSpacing='3px';ctx.fillStyle='#bff3ff'
          ctx.fillText('TAP TO START',0,110+bh+size*1.6);ctx.letterSpacing='0px';ctx.globalAlpha=1
        }
      }
    }
    ctx.restore();
    G.levelTextDisplayTime--;
  }
}

// Score: top left (arcade style). An arcade readout: a dark glass capsule
// with a cyan edge, a small SCORE tag and six digits in the pixel font, with
// a little pop when points come in. Tapping it pauses the game.
export function drawScore() {
  const score = G.score || 0;
  // It pulses only for a big moment (a level bonus, a boss, a rescue streak),
  // not for every 10 points, so it doesn't keep pumping during play.
  if (score !== G.scoreShown) { if (G.scoreShown != null && score - G.scoreShown >= 200) G.scorePop = 1; G.scoreShown = score; }
  G.scorePop = Math.max(0, (G.scorePop || 0) - 0.06);
  const num = fmtScore(score);   // (A minus sign if below zero.)
  const px = canvas.width < 1000 ? 22 : 30, tag = Math.round(px * 0.5);
  ctx.save();
  ctx.font = `${px}px "Arcade", monospace`;
  const nw = ctx.measureText(num).width;
  ctx.font = `${tag}px "Arcade", monospace`;
  const tw = ctx.measureText('SCORE').width;
  const pd = canvas.width < 1000 ? 12 : 16, gap = canvas.width < 1000 ? 9 : 12, w = tw + gap + nw + pd * 2, h = px + 22;
  const x = pad(), cy = rowY(), y = cy - h / 2;
  G.scoreRect = { x, y, w, h };   // (Tapping the score box pauses.)
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, h / 2) : ctx.rect(x, y, w, h);
  ctx.fillStyle = 'rgba(6, 10, 30, 0.6)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(111, 220, 255, 0.7)'; ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = '#6fdcff';
  ctx.fillText('SCORE', x + pd, cy + 1);
  const s = 1 + 0.14 * G.scorePop;
  ctx.translate(x + pd + tw + gap, cy + 2); ctx.scale(s, s);
  ctx.font = `${px}px "Arcade", monospace`;
  ctx.fillStyle = '#000'; ctx.fillText(num, 2, 2);
  const g = ctx.createLinearGradient(0, 0, nw, 0);
  g.addColorStop(0, '#6fdcff'); g.addColorStop(1, '#c77dff');
  ctx.fillStyle = g; ctx.fillText(num, 0, 0);
  ctx.restore();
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
