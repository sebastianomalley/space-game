// The story: an opening, a short briefing before each world, and an ending.
// Shown as pages over the game (which pauses its spawning); tap or press
// space to move on. Pages wait for the player, except the short ship-upgrade
// moment, which plays by itself (a tap skips it).
//
// Each world has its own look: one font throughout so it all feels like one
// game, but its own colors and a background touch (frost for the ice, gas
// for the nebula, and so on).
import { G } from './state.js?v=202612120837';
import { canvas, ctx } from './canvas.js?v=202612120837';
import { worlds } from './levels/index.js?v=202612120837';
import { shipImages } from './art.js?v=202612120837';
import { MARK_NAMES, MARK_PERKS } from './ship.js?v=202612120837';
import { glowSprite, drawGlow } from './sprites.js?v=202612120837';
import { arrival } from './sfx.js?v=202612120837';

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
  { title: 'YEAR 2091', text: 'A surge of gravity from a distant black hole has torn the solar system loose.' },
  { title: 'EARTH IN DANGER', text: 'Asteroids, dead satellites and worse are falling toward home. One ship stands in the way.' },
];
export const ENDING = [
  { title: 'THE SURGE IS OVER', text: 'The black hole is quiet, and the debris drifts harmlessly by. Earth is safe.' },
  { title: 'THANK YOU, DEFENDER', text: 'Every rock, every satellite, every storm. You held the line.' },
];
export const briefing = (world) => {
  const w = worlds[world - 1];
  return { kind: 'world', world, title: w.name, text: w.briefing };
};
// The short moment after a boss: the new ship, big, with what it gained.
export const upgradePage = (mark) => ({ kind: 'upgrade', mark, auto: 3.6 });

// Show pages one after another, then call done().
export function showStory(pages, done) {
  G.storyActive = { pages, i: 0, shownAt: performance.now(), done };
  onShow(pages[0]);
}
function onShow(page) {
  if (page && page.kind === 'world') arrival();
}

export function advanceStory() {
  const s = G.storyActive;
  if (!s) return false;
  if (performance.now() - s.shownAt < (s.pages[s.i].kind === 'world' ? 900 : 400)) return true; // Ignore a double tap.
  s.i++;
  s.shownAt = performance.now();
  if (s.i >= s.pages.length) {
    G.storyActive = null;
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
    // Frost creeping in from all four corners.
    const grow = Math.min(1, t / 1.5);
    [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(([cx, cy, sx, sy]) => {
      const reach = Math.min(W, H) * 0.42 * grow;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
      g.addColorStop(0, `rgba(220, 245, 255, ${0.45 * fade})`); g.addColorStop(1, 'rgba(220, 245, 255, 0)');
      ctx.fillStyle = g; ctx.fillRect(cx - reach, cy - reach, reach * 2, reach * 2);
      ctx.strokeStyle = `rgba(235, 250, 255, ${0.6 * fade})`;
      ctx.lineWidth = 1.5;
      FROST.forEach(([a, b, c]) => {
        const ang = (a * 0.5 + 0.02) * Math.PI;
        const len = reach * (0.4 + 0.6 * b);
        const ex = cx + sx * Math.cos(ang) * len, ey = cy + sy * Math.sin(ang) * len;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey);
        for (let k = 1; k <= 3; k++) { // Little feathery side branches.
          const px = cx + (ex - cx) * k / 4, py = cy + (ey - cy) * k / 4;
          const bl = len * 0.12 * (1 - k / 5);
          [-0.6, 0.6].forEach((o) => {
            const ba = Math.atan2(ey - cy, ex - cx) + o;
            ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(ba) * bl, py + Math.sin(ba) * bl);
          });
        }
        ctx.stroke();
      });
    });
  } else if (fx === 'gas') {
    // Soft clouds of nebula gas drifting slowly.
    ctx.globalCompositeOperation = 'lighter';
    WISPS.forEach(([a, b, c, d], i) => {
      const x = a * W + Math.sin(t * 0.25 + i) * 60, y = b * H + Math.cos(t * 0.2 + i) * 40;
      drawGlow(ctx, glowSprite(i % 2 ? '200, 80, 255' : '255, 80, 200', 0.5), x, y, 120 + c * 220, 0.45 * fade);
    });
  } else if (fx === 'hole') {
    // A slow whirlpool turning behind the words.
    const cx = W / 2, cy = ty;
    drawGlow(ctx, glowSprite('120, 40, 200', 0.6), cx, cy, Math.min(W, H) * 0.5, 0.7 * fade);
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      for (let r = Math.min(W, H) * 0.45; r > 20; r -= 6) {
        const ang = -t * 0.6 + k * Math.PI / 3 + (Math.min(W, H) * 0.45 - r) * 0.012;
        const px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r * 0.6;
        if (r === Math.min(W, H) * 0.45) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = k % 2 ? `rgba(255, 140, 60, ${0.22 * fade})` : `rgba(170, 90, 255, ${0.25 * fade})`;
      ctx.lineWidth = 3;
      ctx.stroke();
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
  ctx.font = `${size}px "Nasalization", sans-serif`;
  while (ctx.measureText(text).width > max && size > 22) { size -= 2; ctx.font = `${size}px "Nasalization", sans-serif`; }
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
  ctx.fillStyle = `rgba(0, 0, 10, ${0.8 * fade})`;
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
  fitTitle('SHIP UPGRADED', W * 0.9, Math.min(72, W / 10));
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#ffe27a'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#ffb347');
  ctx.shadowColor = 'rgba(255, 170, 40, 0.8)'; ctx.shadowBlur = 20;
  ctx.fillStyle = g;
  ctx.fillText('SHIP UPGRADED', W / 2, H * 0.66);
  ctx.shadowBlur = 0;
  fitTitle(`DEFENDER ${MARK_NAMES[page.mark]}`, W * 0.85, Math.min(44, W / 16));
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`DEFENDER ${MARK_NAMES[page.mark]}`, W / 2, H * 0.66 + 60);
  ctx.font = `${Math.min(32, W / 24)}px sans-serif`;
  ctx.fillStyle = 'rgba(255, 225, 160, 0.95)';
  ctx.fillText(MARK_PERKS[page.mark], W / 2, H * 0.66 + 108);
  ctx.restore();
}

export function drawStory() {
  const s = G.storyActive;
  if (!s) return;
  const page = s.pages[s.i];
  const age = (performance.now() - s.shownAt) / 1000;
  const W = canvas.width, H = canvas.height;
  if (page.kind === 'upgrade') {
    drawUpgrade(page, age, W, H);
    if (age > page.auto) advanceStory(); // Plays by itself.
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
    ctx.font = `${Math.min(30, W / 24)}px "Nasalization", sans-serif`;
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

  // The text, typed out letter by letter, in a soft off-white.
  ctx.font = `${Math.min(40, W / 20)}px sans-serif`;
  ctx.fillStyle = '#f1f4f8';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'; ctx.shadowBlur = 8;
  const shown = page.text.slice(0, Math.floor(age * 45));
  wrap(shown, W * 0.82).forEach((line, i) => ctx.fillText(line, W / 2, ty + 90 + i * 52));
  ctx.shadowBlur = 0;

  // Prompt, in the world's color, gently pulsing (it waits for you).
  if (age > 1.2) {
    ctx.globalAlpha = fade * (0.55 + 0.45 * Math.sin(age * 3));
    ctx.font = `${Math.min(30, W / 26)}px "Nasalization", sans-serif`;
    ctx.fillStyle = theme ? `rgb(${theme.accent})` : 'rgba(255, 255, 255, 0.85)';
    ctx.fillText(G.touchMode ? 'TAP TO CONTINUE' : 'PRESS SPACE TO CONTINUE', W / 2, H * 0.8);
  }
  ctx.restore();
}
