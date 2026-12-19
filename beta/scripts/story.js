import {showGalleryReward} from './galleryReward.js'
// The story: an opening, a short briefing before each world, and an ending.
// Shown as pages over the game (which pauses its spawning); tap or press
// space to move on. Pages wait for the player, except the short ship-upgrade
// moment, which plays by itself (a tap skips it).
//
// Each world has its own look: one font throughout so it all feels like one
// game, but its own colors and a background touch (frost for the ice, gas
// for the nebula, and so on).
import { G } from './state.js?v=202612200800';
import { canvas, ctx } from './canvas.js?v=202612200800';
import { worlds } from './levels/index.js?v=202612200800';
import { shipImages, fxImages, drawFx, ready } from './art.js?v=202612200800';
import {jump} from '/space-game/beta/plasma.js?v=202612200800';
import { shipSize, MARK_NAMES, MARK_PERKS } from './ship.js?v=202612200800';
import { glowSprite, drawGlow } from './sprites.js?v=202612200800';
import { arrival } from './sfx.js?v=202612200800';

// Colors per world: title gradient, accent (prompt and labels).
const THEMES = {
  1: { grad: ['#22e4ff', '#7CFC00'], accent: '120, 240, 200', fx: 'earth' },
  2: { grad: ['#ffe27a', '#c98a3a'], accent: '255, 210, 110', fx: 'dust' },
  3: { grad: ['#ffcf7a', '#ff7a3d'], accent: '255, 170, 90', fx: 'bands' },
  4: { grad: ['#ffffff', '#5fd8ff'], accent: '170, 235, 255', fx: 'frost' },
  5: { grad: ['#ff7af2', '#9b5cff'], accent: '230, 140, 255', fx: 'gas' },
  6: { grad: ['#ffb347', '#ff5a1f'], accent: '255, 150, 70', fx: 'hole' },
};

export const INTRO = [
  { title: 'YEAR 2091', text: 'Across the solar system, thousands of asteroids changed course at the same instant.' },
  { title: 'LAST SIGNAL', text: 'Before they went dark, every satellite picked up the same signal. No one knows its source.' },
];
export const ENDING = [
  { title: 'THE SURGE IS OVER', text: 'The black hole is quiet, and the debris drifts harmlessly by. Earth is safe.' },
  { title: 'THANK YOU, PILOT', text: 'Every rock, every satellite, every storm. You held the line.' },
];
export const briefing = (world) => {
  const w = worlds[world - 1];
  return { kind: 'world', world, title: w.name, text: w.briefing };
};
// The short moment after a boss: the new ship, big, with what it gained.
export const upgradePage = (mark) => ({ kind: 'upgrade', mark });

// Show pages one after another, then call done().
export function showStory(pages, done) {
  G.storyActive = { pages, i: 0, shownAt: performance.now(), done };
  onShow(pages[0]);
}
function onShow(page) {
  if(page?.kind==='gallery')showGalleryReward(page.level,()=>advanceStory(true))
  if (page && ['world','warp'].includes(page.kind)) arrival();
}

export function upgradeSequence(mark){
 return [upgradePage(mark),{kind:'warp',mark}];
}
export function advanceStory(rewardDone=false) {
  const s = G.storyActive;
  if (!s) return false;
  if(s.pages[s.i].kind==='gallery'&&!rewardDone)return true;
  if (!rewardDone&&performance.now() - s.shownAt < (s.pages[s.i].kind === 'world' ? 900 : 400)) return true; // Ignore a double tap.
  if(s.pages[s.i].kind==='warp')return true;
  s.i++;
  s.shownAt = performance.now();
  if (s.i >= s.pages.length) {
    G.storyActive = null;
    G.shipEnterAt = performance.now();   // The ship flies up into place.
    if (s.done) s.done();
  } else onShow(s.pages[s.i]);
  return true;
}

// Wrap text to fit a width.
function wrap(text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

// ---------- World touches, drawn behind the words ----------
function seeded(n, seed) {
  let x = seed;
  const r = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: n }, () => [r(), r(), r(), r()]);
}
const DUST = seeded(70, 7), WISPS = seeded(9, 3), FROST = seeded(14, 11), ICICLES = seeded(40, 5);

function drawWorldFx(fx, W, H, t, fade, ty) {
  ctx.save();
  if (fx === 'earth') {
    // A soft blue-green horizon glow under the title.
    drawGlow(ctx, glowSprite('60, 200, 255', 0.5), W / 2, ty, W * 0.6, 0.5 * fade);
  } else if (fx === 'dust') {
    // Gold dust and grit drifting across.
    DUST.forEach(([a, b, c, d]) => {
      const x = ((a * W + t * (40 + c * 90)) % (W + 40)) - 20;
      const y = (b * H + t * (15 + d * 25)) % H;
      ctx.fillStyle = `rgba(255, ${200 + c * 50}, ${120 + d * 60}, ${(0.25 + 0.5 * d) * fade})`;
      ctx.beginPath(); ctx.arc(x, y, 1 + c * 3.5, 0, Math.PI * 2); ctx.fill();
    });
  } else if (fx === 'bands') {
    // Slow, warm stripes like a gas giant's cloud bands.
    for (let i = 0; i < 7; i++) {
      const y = H * (0.12 + i * 0.12) + Math.sin(t * 0.4 + i) * 12;
      const g = ctx.createLinearGradient(0, y - 40, 0, y + 40);
      const c = i % 2 ? '255, 150, 60' : '200, 110, 50';
      g.addColorStop(0, `rgba(${c}, 0)`); g.addColorStop(0.5, `rgba(${c}, ${0.16 * fade})`); g.addColorStop(1, `rgba(${c}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, y - 40);
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y - 40 + Math.sin(x / 120 + t * 0.6 + i) * 10);
      ctx.lineTo(W, y + 40); ctx.lineTo(0, y + 40); ctx.fill();
    }
  } else if (fx === 'frost') {
    // Frost creeping in from all four corners (the painted frost, mirrored).
    const grow = Math.min(1, t / 1.5);
    const img = fxImages.frost;
    if (ready(img)) {
      const w = Math.min(W, H) * 0.62 * (0.6 + 0.4 * grow), h = w * img.naturalHeight / img.naturalWidth;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * grow;
      [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(([cx, cy, sx, sy]) => {
        ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, sy); ctx.drawImage(img, 0, 0, w, h); ctx.restore();
      });
    }
  } else if (fx === 'gas') {
    // Soft clouds of nebula gas drifting slowly.
    ctx.globalCompositeOperation = 'lighter';
    WISPS.forEach(([a, b, c, d], i) => {
      const x = a * W + Math.sin(t * 0.25 + i) * 60, y = b * H + Math.cos(t * 0.2 + i) * 40;
      drawGlow(ctx, glowSprite(i % 2 ? '200, 80, 255' : '255, 80, 200', 0.5), x, y, 120 + c * 220, 0.45 * fade);
    });
  } else if (fx === 'hole') {
    // The painted whirlpool turning slowly behind the words.
    const d = Math.min(W, H) * 1.05;
    if (!drawFx(ctx, fxImages.vortex, W / 2, ty, d, t * 0.35, 0.8 * fade)) {
      drawGlow(ctx, glowSprite('120, 40, 200', 0.6), W / 2, ty, Math.min(W, H) * 0.5, 0.7 * fade);
    }
  }
  ctx.restore();
}

// Icicles hanging from under a line of text.
function drawIcicles(x0, x1, y, fade, t) {
  const grow = Math.min(1, t / 1.2);
  ctx.save();
  ICICLES.forEach(([a, b]) => {
    const x = x0 + a * (x1 - x0), len = (8 + b * 34) * grow;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, `rgba(235, 250, 255, ${0.9 * fade})`); g.addColorStop(1, 'rgba(160, 225, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - 3 - b * 3, y); ctx.lineTo(x + 3 + b * 3, y); ctx.lineTo(x, y + len); ctx.fill();
  });
  ctx.restore();
}

// Title text, sized to fit. The black hole world bends its letters toward the
// middle, as if the pull reaches even the words.
function fitTitle(text, max, start) {
  let size = start;
  ctx.font = `${size}px "Starhalt Bold", sans-serif`;
  while (ctx.measureText(text).width > max && size > 22) { size -= 2; ctx.font = `${size}px "Starhalt Bold", sans-serif`; }
  return size;
}
function drawTitle(text, x, y, fill, bend, t) {
  if (!bend) { ctx.fillStyle = fill; ctx.fillText(text, x, y); return; }
  const total = ctx.measureText(text).width;
  let cx = x - total / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = fill;
  [...text].forEach((ch) => {
    const w = ctx.measureText(ch).width;
    const off = (cx + w / 2 - x) / (total / 2); // -1 at the left edge, 1 at the right.
    ctx.save();
    ctx.translate(cx + w / 2, y + off * off * 18 + Math.sin(t * 2 + off * 3) * 2);
    ctx.rotate(-off * 0.12);
    ctx.scale(1 - Math.abs(off) * 0.12, 1 - Math.abs(off) * 0.12);
    ctx.fillText(ch, -w / 2, 0);
    ctx.restore();
    cx += w;
  });
  ctx.textAlign = 'center';
}

function drawUpgrade(page, age, W, H) {
  const fade = Math.min(1, age / 0.4);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 10, ${0.94 * fade})`;   // Almost solid: nothing shows behind.
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * 0.42;
  // Slow light rays turning behind the ship.
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + age * 0.3;
    ctx.fillStyle = `rgba(255, 210, 110, ${0.07 * fade})`;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a - 0.08) * W, cy + Math.sin(a - 0.08) * W);
    ctx.lineTo(cx + Math.cos(a + 0.08) * W, cy + Math.sin(a + 0.08) * W);
    ctx.fill();
  }
  drawGlow(ctx, glowSprite('255, 200, 90', 0.8), cx, cy, 230, fade * (0.8 + 0.2 * Math.sin(age * 3)));
  ctx.globalCompositeOperation = 'source-over';
  // The new ship grows in.
  const img = shipImages[page.mark - 1];
  if (img && img.complete && img.naturalWidth) {
    const grow = 1 - Math.pow(1 - Math.min(1, age / 0.9), 3);
    const h = Math.min(H * 0.26, 300) * (0.5 + 0.5 * grow);
    const w = h * img.naturalWidth / img.naturalHeight;
    ctx.globalAlpha = fade;
    ctx.drawImage(img, cx - w / 2, cy - h / 2 + Math.sin(age * 2) * 6, w, h);
  }
  ctx.textAlign = 'center';
  const ta = Math.min(1, Math.max(0, (age - 0.5) / 0.5));
  ctx.globalAlpha = ta;
  fitTitle('SHIP UNLOCKED', W * 0.9, Math.min(72, W / 10));
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#ffe27a'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#ffb347');
  ctx.shadowColor = 'rgba(255, 170, 40, 0.8)'; ctx.shadowBlur = 20;
  ctx.fillStyle = g;
  ctx.fillText('SHIP UNLOCKED', W / 2, H * 0.66);
  ctx.shadowBlur = 0;
  fitTitle(`STARHALT ${MARK_NAMES[page.mark]}`, W * 0.85, Math.min(44, W / 16));
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`STARHALT ${MARK_NAMES[page.mark]}`, W / 2, H * 0.66 + 60);
  ctx.font = `${Math.min(32, W / 24)}px sans-serif`;
  ctx.fillStyle = 'rgba(255, 225, 160, 0.95)';
  ctx.fillText(MARK_PERKS[page.mark], W / 2, H * 0.66 + 108);
  ctx.fillStyle='#aeedff';
  // Each upgrade carries the clue from the world just cleared.
  const clue = ["The signal leads to the belt.","It came before the surge.","A beacon lies beneath the ice.","The beacons are shields.","We traced the surge to a black hole."][page.mark - 2];
  if (clue) {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = '#a5f4e1';
    ctx.font = Math.min(36, W / 22, H / 18) + 'px "Starhalt", sans-serif';
    ctx.fillText(clue, W / 2, H * .15, W * .88);
    ctx.restore();
  }
  const destination=briefing(page.mark);
  fitTitle(destination.title,W*.86,36);
  ctx.fillText(destination.title,W/2,H*.85);
  fitTitle('TAP TO CONTINUE',W*.82,35);
  ctx.fillStyle='#fff';ctx.fillText('TAP TO CONTINUE',W/2,H*.93);
  ctx.restore();
}

export function drawStory() {
  const s = G.storyActive;
  if (!s) return;
  const page = s.pages[s.i];
  const age = (performance.now() - s.shownAt) / 1000;
  const W = canvas.width, H = canvas.height;
  if(page.kind==='gallery')return;
  if (page.kind === 'upgrade') {
    drawUpgrade(page, age, W, H);
    return;
  }
  if(page.kind==='warp'){
    const t=Math.min(1,age/2.65);
    jump(ctx,W,H,shipImages[page.mark-1],page.mark,shipSize(page.mark).h,t);
    if(t>=1){
      G.storyActive=null;G.shipEnterAt=0;G.targetX=G.prevShipX=W/2;G.targetY=H*.55;G.shipTilt=0;
      s.done?.();
    }
    return;
  }
  // Every other page waits for the player to tap or press a key.
  const fade = Math.min(1, age / 0.5);
  const theme = page.kind === 'world' ? THEMES[page.world] : null;
  const ty = H * 0.4;

  ctx.save();
  // A lighter shade on world pages so the new world's photo shows through.
  ctx.fillStyle = `rgba(0, 0, 10, ${(theme ? 0.6 : 0.72) * fade})`;
  ctx.fillRect(0, 0, W, H);
  if (theme) drawWorldFx(theme.fx, W, H, age, fade, ty);
  ctx.globalAlpha = fade;
  ctx.textAlign = 'center';

  let titleY = ty;
  if (theme) {
    // "WORLD 4" in small letters, then the world's name, big.
    ctx.font = `${Math.min(30, W / 24)}px "Starhalt", sans-serif`;
    ctx.fillStyle = `rgba(${theme.accent}, 0.95)`;
    ctx.fillText(`ENTERING WORLD ${page.world}`, W / 2, ty - Math.min(80, W / 9));
  }
  const size = fitTitle(page.title, W * 0.9, Math.min(theme ? 84 : 72, W / 10));
  const g = ctx.createLinearGradient(W * 0.1, 0, W * 0.9, 0);
  if (theme) { g.addColorStop(0, theme.grad[0]); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, theme.grad[1]); }
  else { g.addColorStop(0, '#22e4ff'); g.addColorStop(0.5, '#ff3df2'); g.addColorStop(1, '#ffe14d'); }
  if (theme) { ctx.shadowColor = `rgba(${theme.accent}, 0.7)`; ctx.shadowBlur = 22; }
  drawTitle(page.title, W / 2, titleY, g, theme && theme.fx === 'hole', age);
  ctx.shadowBlur = 0;
  if (theme && theme.fx === 'frost') {
    const tw = ctx.measureText(page.title).width;
    drawIcicles(W / 2 - tw / 2 + 6, W / 2 + tw / 2 - 6, titleY + size * 0.08, fade, age);
  }

  // The text arrives like an incoming transmission: a framed panel in the
  // world's color, a small arcade-style header, and the words typing out
  // with a blinking cursor.
  const acc = theme ? theme.accent : '120, 220, 255';
  const fs = Math.min(32, W / 22);
  ctx.font = `${fs}px "Starhalt", sans-serif`;
  const lines = wrap(page.text, W * 0.76);
  const lh = fs * 1.55;
  const px = W * 0.07, pw = W * 0.86, py = ty + 48, ph = lines.length * lh + fs * 3.2;
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(4, 8, 24, 0.72)';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(px, py, pw, ph, 14) : ctx.rect(px, py, pw, ph); ctx.fill();
  ctx.strokeStyle = `rgba(${acc}, 0.55)`; ctx.lineWidth = 2;
  ctx.stroke();
  // Corner brackets.
  ctx.strokeStyle = `rgb(${acc})`; ctx.lineWidth = 4;
  const k = 22;
  [[px, py, 1, 1], [px + pw, py, -1, 1], [px, py + ph, 1, -1], [px + pw, py + ph, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    ctx.beginPath(); ctx.moveTo(cx, cy + sy * k); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * k, cy); ctx.stroke();
  });
  // Header.
  const hs = Math.min(15, W / 48);
  ctx.font = `${hs}px "Arcade", monospace`;
  ctx.fillStyle = `rgb(${acc})`;
  ctx.fillText(theme ? 'INCOMING TRANSMISSION' : 'STARHALT LOG', W / 2, py + hs * 2.2);
  // Body, typed out.
  ctx.font = `${fs}px "Starhalt", sans-serif`;
  ctx.fillStyle = '#eef6ff';
  ctx.shadowColor = `rgba(${acc}, 0.45)`; ctx.shadowBlur = 10;
  let left = Math.floor(age * 45);
  const top = py + hs * 2.2 + fs * 1.6;
  let cursorAt = null;
  lines.forEach((line, i) => {
    if (left <= 0) return;
    const part = line.slice(0, left);
    left -= line.length + 1;
    ctx.fillText(part, W / 2, top + i * lh);
    cursorAt = { x: W / 2 + ctx.measureText(part).width / 2 + 6, y: top + i * lh, done: part.length === line.length };
  });
  ctx.shadowBlur = 0;
  if (cursorAt && Math.floor(age * 3) % 2 === 0) {
    ctx.fillStyle = `rgb(${acc})`;
    ctx.fillRect(cursorAt.x, cursorAt.y - fs * 0.75, fs * 0.45, fs * 0.85);
  }

  // Prompt: arcade font in the world's color, blinking (it waits for you).
  if (age > 1.2 && Math.floor(age * 1.7) % 2 === 0) {
    ctx.globalAlpha = fade;
    ctx.font = `${Math.min(20, W / 34)}px "Arcade", monospace`;
    const p = G.touchMode ? 'TAP TO CONTINUE' : 'PRESS SPACE TO CONTINUE';
    const yy = Math.max(H * 0.8, py + ph + 70);
    ctx.fillStyle = '#000'; ctx.fillText(p, W / 2 + 2, yy + 2);
    ctx.fillStyle = `rgb(${acc})`; ctx.fillText(p, W / 2, yy);
  }
  ctx.restore();
}
