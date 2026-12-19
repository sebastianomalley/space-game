// Power-ups: glowing capsules that drift down slowly so you can reach them.
// Shield (blocks up to three hits), Extra Life, Rapid Fire, Spread Shot, and Nova
// (clears the screen). They drop from destroyed satellites, drones and junk,
// now and then from rocks, and every so often on their own.

import { addSeal } from './w9.js?v=202612200800';
import { holdNextGate } from './w8.js?v=202612200800';
import { G } from './state.js?v=202612200800';
import { track } from './daily.js';
import { shieldTime, shieldHits, cellsFactor, magnetRange } from './economy.js';
import { canvas, ctx } from './canvas.js?v=202612200800';
import { powerupImages, pieceImages, ready } from './art.js?v=202612200800';
import { glowSprite, drawGlow } from './sprites.js?v=202612200800';
import { createExplosion } from './effects.js?v=202612200800';
import { showPickup } from './hud.js?v=202612200800';
import { addTips } from './w10.js?v=202612200800';
import { clearDust } from './w11.js?v=202612200800';
import { echoKey } from './w12.js?v=202612200800';
import { chime } from './sfx.js?v=202612200800';
import { flashSound } from './sounds.js?v=202612200800';
import { addScore } from './progress.js?v=202612200800';
import { shipSize } from './ship.js?v=202612200800';
import { BOOSTS, JET_MS, ROCKET_MS, TWIN_MS, FLAME_MS } from './boostData.js';
import { boostIcons, boostAllowed, collectBoost, newBoostHere, markSeen, resetBoosts } from './boosts.js';

export const POWERUPS = {
  shield: { rgb: '70, 160, 255', label: 'SHIELD', info: 'Up to 3 hits in 15 seconds', weight: 34 },
  rapid: { rgb: '255, 215, 40', label: 'RAPID FIRE', info: 'Shoots twice as fast for 8 seconds', weight: 22 },
  spread: { rgb: '190, 80, 255', label: 'SPREAD SHOT', info: 'A wide fan of lasers for 10 seconds', weight: 22 },
  nova: { rgb: '255, 245, 220', label: 'NOVA BLAST', info: 'Clears everything on screen', weight: 12 },
  life: { rgb: '60, 230, 90', label: 'EXTRA LIFE', info: '+1 life', weight: 8 },
  prism: { rgb: '170, 255, 230', label: 'PRISM', info: 'Hidden ships shown for 6 seconds', weight: 0 },   // World 7 only (w7.js drops it).
  key: { rgb: '255, 212, 113', label: 'CLEARANCE KEY', info: 'The next gate stays open', weight: 0 },   // World 8 only (w8.js drops it).
  seal: { rgb: '206, 172, 239', label: 'SEAL', info: 'Contains the next tank', weight: 0 },   // World 9 only (w9.js drops it).
  tip: { rgb: '255, 148, 87', label: 'CARBIDE TIP', info: '3 shots cut through armor', weight: 0 },   // World 10 only (w10.js drops it).
  filter: { rgb: '120, 205, 255', label: 'FILTER', info: 'Clears the dust for 6 seconds', weight: 0 },   // World 11 only (w11.js drops it).
  echo: { rgb: '131, 180, 255', label: 'ECHO KEY', info: 'Shows the next right turn', weight: 0 },   // World 12 only (w12.js drops it).
  ...BOOSTS,   // Jet Boost, Rockets, Twin, Flame Shot, Meteor Strike (see boosts.js).
};
// The capsule picture for any kind (the newer ones are drawn, not loaded).
let drawnIcons = null;
function icon(kind) {
  if (ready(pieceImages[kind])) return pieceImages[kind];   // Painted capsule.
  if (BOOSTS[kind]) return (drawnIcons ??= boostIcons())[kind];
  const img = powerupImages[kind];
  if (!img || !img.complete || !img.naturalWidth) return null;
  return LOOSE.includes(kind) ? encase(kind, img) : img;
}
const SIZE = 60; // Capsule size on screen, the same on every level (about 31 points on an iPhone).
// The World Pack pickups came as loose pictures. They wear the same metal
// capsule as the original ones: its rim, with their own colored glass inside.
const LOOSE = ['prism', 'key', 'seal', 'tip', 'filter', 'echo'], cased = {};
function encase(kind, img) {
  if (cased[kind]) return cased[kind];
  const rim = powerupImages.rapid; if (!ready(rim)) return img;
  const n = 256, r = n * 0.365, rgb = POWERUPS[kind].rgb, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
  g.drawImage(rim, 0, 0, n, n);
  g.save(); g.beginPath(); g.arc(n / 2, n / 2, r, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#05070f'; g.fillRect(0, 0, n, n);
  const glass = g.createRadialGradient(n / 2, n * 0.56, r * 0.1, n / 2, n / 2, r); glass.addColorStop(0, `rgba(${rgb}, 0.16)`); glass.addColorStop(0.7, `rgba(${rgb}, 0.34)`); glass.addColorStop(1, `rgba(${rgb}, 0.85)`); g.fillStyle = glass; g.fillRect(0, 0, n, n);
  // The picture, trimmed to what's visible and made as big as the glass allows.
  const t = document.createElement('canvas'); t.width = t.height = 128; const q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0, 128, 128);
  let x0 = 128, y0 = 128, x1 = 0, y1 = 0; const d = q.getImageData(0, 0, 128, 128).data; for (let i = 0; i < 16384; i++) if (d[i * 4 + 3] > 110) { const x = i % 128, y = i >> 7; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = img.naturalWidth / 128, w = (x1 - x0 + 1) * k, h = (y1 - y0 + 1) * k, z = r * 1.78 / Math.hypot(w, h) * (Math.abs(w - h) < w * 0.2 ? 1.12 : 1);
  g.shadowColor = `rgba(${rgb}, 1)`; g.shadowBlur = 12; g.drawImage(img, x0 * k, y0 * k, w, h, n / 2 - w * z / 2, n / 2 - h * z / 2, w * z, h * z); g.shadowBlur = 0;
  const shine = g.createLinearGradient(0, n * 0.15, 0, n * 0.46); shine.addColorStop(0, 'rgba(255, 255, 255, 0.5)'); shine.addColorStop(1, 'rgba(255, 255, 255, 0)'); g.fillStyle = shine; g.beginPath(); g.ellipse(n / 2, n * 0.26, r * 0.66, r * 0.3, 0, 0, Math.PI * 2); g.fill();
  g.restore(); return (cased[kind] = cv);
}
// A soft dark edge behind and a bright metal edge on the rim, so a capsule
// stands out from any background. Drawn once, shared by every capsule.
let backing = null, edge = null;
function rimArt() {
  if (backing) return;
  const n = 200, make = () => { const cv = document.createElement('canvas'); cv.width = cv.height = n; return cv; };
  backing = make(); let g = backing.getContext('2d'); const d = g.createRadialGradient(n / 2, n / 2, n * 0.3, n / 2, n / 2, n * 0.5); d.addColorStop(0, 'rgba(2, 4, 14, 0.9)'); d.addColorStop(0.45, 'rgba(2, 4, 14, 0.7)'); d.addColorStop(1, 'rgba(2, 4, 14, 0)'); g.fillStyle = d; g.fillRect(0, 0, n, n);
  edge = make(); g = edge.getContext('2d'); const m = g.createLinearGradient(0, 0, n, n); for (const [at, c] of [[0, '#ffffff'], [0.35, '#b9c8dc'], [0.55, '#5d6b80'], [0.75, '#dfe9f6'], [1, '#8796ac']]) m.addColorStop(at, c);
  g.strokeStyle = m; g.lineWidth = 7; g.beginPath(); g.arc(n / 2, n / 2, n * 0.465, 0, Math.PI * 2); g.stroke();
}
const RAPID_MS = 8000, SPREAD_MS = 10000, SHIELD_MS = 15000;

function pickKind() {
  let r = Math.random() * Object.values(POWERUPS).reduce((t, p) => t + p.weight, 0);
  const pool = Object.entries(POWERUPS).filter(([k]) => (!BOOSTS[k] || boostAllowed(k)) && !(k === 'spread' && G.mission?.world === 1));   // No Spread Shot near the crew.
  r = Math.random() * pool.reduce((t, [, p]) => t + p.weight, 0);
  for (const [k, p] of pool) { r -= p.weight; if (r <= 0) return k; }
  return 'shield';
}

export function dropPowerup(x, y, kind = pickKind()) {
  if (G.powerups.length >= 3) return; // Never a flood of them.
  if (kind === 'life' && G.lives >= 9) kind = 'shield';
  G.powerups.push({ kind, x: Math.max(40, Math.min(canvas.width - 40, x)), y, t: Math.random() * 6 });
}

// Chance of a drop when something is destroyed.
const DROP_CHANCE = { satellite: 0.3, gunsat: 0.4, drone: 0.4, junk: 0.25, mine: 0.15, splitter: 0.06, ice: 0.05, rock: 0.025 };
export function maybeDrop(obj) {
  if (Math.random() < (DROP_CHANCE[obj.kind || 'rock'] || 0)) dropPowerup(obj.x, obj.y);
}

// Every so often (per level), one drops on its own from the top.
export function timedDrops(dt, every) {
  if (!every) return;
  G.powerupTimer = (G.powerupTimer ?? every * 0.6) - dt / 60;
  if (G.powerupTimer <= 0) {
    // A world's new power-up comes first, until you've picked it up once.
    const fresh = newBoostHere();
    dropPowerup(80 + Math.random() * (canvas.width - 160), -40, fresh || undefined);
    G.powerupTimer = every * (0.8 + Math.random() * 0.4);
  }
}

export function updatePowerups(dt) {
  const now = performance.now();
  if (G.shield && now > (G.shieldUntil || 0)) G.shield = false; // Shield wears off.
  G.powerups = G.powerups.filter((p) => {
    p.t += dt / 60;
    p.y += 1.1 * dt; // Slow drift so you can get to it.
    // The black hole pulls power-ups in too, spiraling: grab them before it does.
    let scale = 1;
    if (G.well) {
      const gx = G.well.x - p.x, gy = G.well.y - p.y, gd = Math.hypot(gx, gy) || 1;
      if (gd < 520) {
        const k = Math.min(3, 160 / gd) * dt;
        p.vx = (p.vx || 0) + (gx / gd) * 0.08 * k - (gy / gd) * 0.02 * k;   // In, with a swirl.
        p.vy = (p.vy || 0) + (gy / gd) * 0.08 * k + (gx / gd) * 0.02 * k;
      }
      p.vx = (p.vx || 0) * 0.95; p.vy = (p.vy || 0) * 0.95;   // Drag, so it spirals in rather than slinging past.
      p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      scale = Math.max(0.25, Math.min(1, (gd - 20) / 120));
      if (gd < 42) {   // Swallowed.
        drawGlow(ctx, glowSprite(POWERUPS[p.kind].rgb, 0.9), G.well.x, G.well.y, 70, 0.9);
        return false;
      }
    }
    // Tractor Beam upgrade: capsules nearby drift toward the ship.
    const reach = magnetRange();
    if (reach && !G.well) { const mx = G.targetX - p.x, my = G.targetY - p.y, md = Math.hypot(mx, my) || 1; if (md < reach) { const k = Math.min(1, 6 / md) * 7 * dt; p.x += mx / md * k; p.y += my / md * k; } }
    const x = p.x + Math.sin(p.t * 1.6) * 10 * scale; // Gentle sway.
    const info = POWERUPS[p.kind];

    // Slow pulsing glow in the capsule's color, plus a spark circling it.
    const pulse = 0.5 + 0.5 * Math.sin(p.t * 3.2);
    rimArt(); const bz = SIZE * scale * 1.5; ctx.drawImage(backing, x - bz / 2, p.y - bz / 2, bz, bz);
    drawGlow(ctx, glowSprite(info.rgb, 0.75), x, p.y, SIZE * (0.95 + pulse * 0.2), 0.55 + pulse * 0.35);
    const a = p.t * 2.4;
    drawGlow(ctx, glowSprite('255, 255, 255', 0.9), x + Math.cos(a) * SIZE * 0.62, p.y + Math.sin(a) * SIZE * 0.62, 7, 0.9);
    const img = icon(p.kind);
    const z = SIZE * scale;
    if (img) { ctx.drawImage(img, x - z / 2, p.y - z / 2, z, z); ctx.globalAlpha = 0.85; ctx.drawImage(edge, x - z * 0.515, p.y - z * 0.515, z * 1.03, z * 1.03); ctx.globalAlpha = 1; }

    // Picked up?
    const { w, h } = shipSize();
    if (!G.isGameOver && Math.abs(x - G.targetX) < w * 0.5 + SIZE * 0.35 && Math.abs(p.y - G.targetY) < h * 0.5 + SIZE * 0.35) {
      collect(p.kind, x, p.y, now);
      return false;
    }
    return p.y < canvas.height + SIZE;
  });
}

function collect(kind, x, y, now) {
  const info = POWERUPS[kind];
  // Extra Life gets the 1-up jingle; the others their own short chime.
  if (kind === 'life') { flashSound.currentTime = 0; flashSound.play().catch(() => {}); } else chime(kind);
  createExplosion(x, y, 30, 12, 20);
  const text = info.info || '';
  const isNew = BOOSTS[kind] && markSeen(kind);
  showPickup(info.label, text, info.rgb, isNew);
  if (BOOSTS[kind]) collectBoost(kind);
  track('powerup');
  addScore(100, x, y);
  // (Shield Plating and Power Cells upgrades make these last longer.)
  if (kind === 'shield') { G.shield = true; G.shieldUntil = now + SHIELD_MS * shieldTime(); G.shieldMax = G.shieldHits = shieldHits(); }
  else if (kind === 'rapid') G.rapidUntil = Math.max(now, G.rapidUntil || 0) + RAPID_MS * cellsFactor();
  else if (kind === 'spread') G.spreadUntil = Math.max(now, G.spreadUntil || 0) + SPREAD_MS * cellsFactor();
  else if (kind === 'life') { G.lives++; G.lifeImages.push(G.lifeImages[0] || true); }
  else if (kind === 'nova') nova();
  else if (kind === 'key') holdNextGate();
  else if (kind === 'seal') addSeal();
  else if (kind === 'tip') addTips();
  else if (kind === 'filter') clearDust();
  else if (kind === 'echo') echoKey();
  else if (kind === 'prism') G.revealUntil = now + 6000 * cellsFactor();
}

// Nova: everything on screen explodes (and counts), enemy fire vanishes,
// and a boss takes a solid hit.
function nova() {
  G.novaFlash = 1;
  G.shake = Math.max(G.shake || 0, 14);
  G.asteroids.forEach((a) => {
    if (a.isDestroyed) return;
    a.isDestroyed = true;
    if (!G.goalKind || a.kind === G.goalKind) G.asteroidsDestroyed++;
    createExplosion(a.x, a.y, a.radius, 12, 12);
  });
  G.enemyShots = [];
  G.bossProjectiles = [];
  if (G.bossAsteroid && !G.bossAsteroid.isDestroyed && G.damageBoss) G.damageBoss(G.bossAsteroid.hitsRequired * 0.03);
}

// The shield takes the hit instead of you.
import {collision} from '/space-game/beta/plasma.js?v=202612200800';
export function shieldBlocks(obj) {
  if (!G.shield) return false;
  collision(G.targetX,G.targetY,obj,true,obj?.kind||'rock');
  // Right after a crack, anything else that lands in that same second is
  // absorbed too (so a burst of hits can't use up the whole shield at once).
  if (performance.now() < (G.shieldSafeUntil || 0)) return true;
  // The shield cracks on each hit, and breaks on the last one.
  if ((G.shieldHits || 1) > 1) {
    G.shieldHits--;
    G.safeUntil = G.shieldSafeUntil = performance.now() + 1000;
    chime('shieldBreak');
    G.shieldCrackFlash = 1;
    return true;
  }
  G.shield = false;
  G.shieldHits = 0;
  G.safeUntil = performance.now() + 1000;
  chime('shieldBreak');
  const { w, h } = shipSize();
  createExplosion(G.targetX, G.targetY, Math.max(w, h) * 0.6, 20, 40);
  G.shieldBreak = 1;
  return true;
}

// White flash for Nova, and the shield shattering ring.
export function drawPowerupEffects(dt) {
  if (G.novaFlash > 0) {
    ctx.save();
    ctx.globalAlpha = G.novaFlash * 0.8;
    ctx.fillStyle = '#fffbe8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    G.novaFlash -= dt / 30;
  }
  if (G.shieldBreak > 0) {
    const { w, h } = shipSize();
    const r = Math.max(w, h) * 0.62 * (1 + (1 - G.shieldBreak) * 0.8);
    ctx.save();
    ctx.strokeStyle = `rgba(150, 220, 255, ${G.shieldBreak})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(G.targetX, G.targetY, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    G.shieldBreak -= dt / 25;
  }
}

// Small icons (bottom left) for timed power-ups, with time left as a ring.
export function drawActivePowerups() {
  const now = performance.now();
  const list = [];
  if (G.shield) list.push(['shield', ((G.shieldUntil || now) - now) / SHIELD_MS]);
  if (now < (G.rapidUntil || 0)) list.push(['rapid', (G.rapidUntil - now) / RAPID_MS]);
  if (now < (G.spreadUntil || 0)) list.push(['spread', (G.spreadUntil - now) / SPREAD_MS]);
  for (const [k, key, ms] of [['jet', 'jetUntil', JET_MS], ['rockets', 'rocketsUntil', ROCKET_MS], ['twin', 'twinUntil', TWIN_MS], ['flame', 'flameUntil', FLAME_MS]])
    if (now < (G[key] || 0)) list.push([k, (G[key] - now) / ms]);
  const y = canvas.height - (G.bossAsteroid ? 210 : 70);
  list.forEach(([k, left], i) => {
    const x = 50 + i * 72;
    if(k==='shield'){
      ctx.save();
      for(let j=0;j<3;j++){
        ctx.fillStyle=j<G.shieldHits?'#76f6ff':'#203248';
        ctx.fillRect(x-28+j*20,y-47,16,9);
        ctx.strokeStyle='#64cbe8';ctx.lineWidth=1;ctx.strokeRect(x-28+j*20,y-47,16,9);
      }
      ctx.restore();
    }
    const img = icon(k);
    if (img) ctx.drawImage(img, x - 24, y - 24, 48, 48);
    ctx.strokeStyle = `rgb(${POWERUPS[k].rgb})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, left)); ctx.stroke();
  });
}

export function resetPowerups(full) {
  G.powerups = [];
  G.powerupTimer = undefined;
  G.shield=false; G.shieldHits=0; G.shieldUntil=0; G.shieldSafeUntil=0;
  G.shieldCrackFlash=0; G.shieldBreak=0;
  G.meteors = [];
  if (full) { G.rapidUntil = 0; G.spreadUntil = 0; resetBoosts(); }
}
