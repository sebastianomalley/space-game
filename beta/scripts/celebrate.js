import {startRepair} from './engineDamage.js'
import { isFinalLevel } from './levels/index.js?v=202612180010';
// The boss-defeated moment: the screen clears, fireworks burst, and the win
// is announced before the ship upgrade appears.
import {launchSpiral} from '/space-game/beta/plasma.js?v=202612180010';
import { G } from './state.js?v=202612180010';
import { canvas, ctx } from './canvas.js?v=202612180010';
import { glowSprite, drawGlow } from './sprites.js?v=202612180010';
import { fireworkPop, fireworkWhistle } from './sfx.js?v=202612180010';

export const CELEBRATION_MS = 5200;
const COLORS = ['255, 90, 90', '255, 210, 80', '90, 220, 255', '170, 120, 255', '120, 255, 150', '255, 255, 255'];

export function startCelebration(bossName, bonus, final = false) {
  startRepair()
  launchSpiral(G.targetX,G.targetY,G.shipMark,isFinalLevel(G.currentLevel)?'final':'boss');
  // Stardust earned since the last boss (points turn into Stardust as you
  // clear levels), plus any daily goals finished along the way.
  let hint = 0; try { hint = +(localStorage.getItem('starhalt-dust-hint') || 0); localStorage.setItem('starhalt-dust-hint', hint + 1); } catch (e) { /* fine */ }
  G.celebration = { t0: performance.now(), name: (bossName || 'THE BOSS').toUpperCase(), bonus, final, sparks: [], nextBurst: 0,
    dust: G.runDust || 0, notes: (G.runNotes || []).slice(0, 2), hint: hint < 3 };
  G.runDust = 0; G.runNotes = [];
}

function burst(c) {
  const x = G.targetX, y = G.targetY;
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  // A pop and crackle with each burst, a little softer as the show goes on.
  c.pops = (c.pops || 0) + 1;
  fireworkPop(Math.max(0.6, 1 - c.pops * 0.04));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 + Math.random() * 0.1, v = 4 + Math.random() * 5;
    c.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color });
  }
}

const fade = (t, at, d = 0.4) => Math.max(0, Math.min(1, (t - at) / d));

export function drawCelebration(dt) {
  const c = G.celebration;
  if (!c) return;
  const t = (performance.now() - c.t0) / 1000;
  const W = canvas.width, H = canvas.height;
  const out = 1 - fade(t, CELEBRATION_MS / 1000 - 0.5, 0.5); // Fades away at the end.

  // Fireworks for the first few seconds.
  if (t < 3.8 && t >= c.nextBurst) {
    burst(c);
    // Bursts a little further apart than before, so each boom can ring out;
    // about every third one is announced by a whistle.
    const gap = 0.36 + Math.random() * 0.24;
    c.nextBurst = t + gap;
    if (t + gap < 3.8 && Math.random() < 0.35) fireworkWhistle(gap, Math.max(0.6, 1 - (c.pops || 0) * 0.04));
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  c.sparks = c.sparks.filter((p) => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.06 * dt; p.vx *= 0.985; p.vy *= 0.985;
    p.life -= 0.012 * dt;
    if (p.life <= 0) return false;
    drawGlow(ctx, glowSprite(p.color, 0.9), p.x, p.y, 9 * p.life + 4, Math.min(0.95, p.life * 1.3) * out);
    return true;
  });
  ctx.restore();

  // The words.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = fade(t, 0.2) * out;
  ctx.font = `${Math.min(40, W / 18)}px "Starhalt", sans-serif`;
  ctx.fillStyle = 'rgb(255, 220, 140)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'; ctx.shadowBlur = 10;
  ctx.fillText(c.name, W / 2, H * 0.22);

  const pop = fade(t, 0.5, 0.35);
  const scale = (1.6 - 0.6 * (1 - Math.pow(1 - pop, 3))) * (1 + 0.03 * Math.sin(t * 5));
  let size = Math.min(110, W / 7);
  ctx.font = `${size}px "Starhalt Bold", sans-serif`;
  while (ctx.measureText('DEFEATED!!').width * 1.05 > W * 0.92 && size > 30) { size -= 4; ctx.font = `${size}px "Starhalt Bold", sans-serif`; }
  const hue = (t * 120) % 360;
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, `hsl(${hue}, 100%, 62%)`); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, `hsl(${(hue + 140) % 360}, 100%, 62%)`);
  ctx.globalAlpha = pop * out;
  ctx.translate(W / 2, H * 0.31); ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(255, 200, 80, 0.9)'; ctx.shadowBlur = 30;
  ctx.fillStyle = g;
  ctx.fillText('DEFEATED!!', 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'; ctx.shadowBlur = 10;
  ctx.font = `${Math.min(36, W / 20)}px "Starhalt", sans-serif`;
  ctx.globalAlpha = fade(t, 1.4) * out;
  ctx.fillStyle = '#7CFC00';
  if (!c.final) ctx.fillText('+1 LIFE', W / 2, H * 0.40);
  ctx.globalAlpha = fade(t, 1.9) * out;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`BOSS BONUS +${(c.bonus || 0).toLocaleString('en-US')}`, W / 2, H * 0.40 + 50);
  let y = H * 0.40 + 108;
  if (c.dust > 0) {
    ctx.globalAlpha = fade(t, 2.4) * out;
    ctx.font = `${Math.min(40, W / 17)}px "Starhalt Bold", sans-serif`;
    ctx.shadowColor = 'rgba(255, 200, 90, 0.8)'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffe3a0';
    ctx.fillText(`+${c.dust.toLocaleString('en-US')} STARDUST`, W / 2, y);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'; ctx.shadowBlur = 10;
    if (c.hint) {   // The first few times: what Stardust is for.
      ctx.font = `600 ${Math.min(24, W / 30)}px system-ui, sans-serif`; ctx.fillStyle = '#d8e8ff';
      ctx.fillText('Spend it on ship upgrades in the Store', W / 2, y + 40);
      y += 40;
    }
    y += 52;
  }
  ctx.font = `${Math.min(24, W / 30)}px "Starhalt", sans-serif`; ctx.fillStyle = '#9fe9ff';
  c.notes.forEach((n, i) => { ctx.globalAlpha = fade(t, 2.8 + i * 0.3) * out; ctx.fillText(n, W / 2, y + i * 34); });
  ctx.restore();
}
