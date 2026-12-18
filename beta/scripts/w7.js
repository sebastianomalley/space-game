// World 7, The Outer Rim: its enemies, pickup and level rules.
//   Kite scouts: dark ships with a pale outline. They swerve down, bank into
//     their turns, trail mint exhaust, and every few seconds decloak (a
//     shimmer), flash their eye, fire, and dive at the ship.
//   Veils: wide black sails that ripple. They stop, show the lane they're
//     about to cross (a dark band with marching dashes, a second early), then
//     sweep across it leaving a wake.
//   Prism: a pickup that shows every hidden ship in full for 6 seconds.
//   Survey probe (Level 33): a probe sweeps a scan beam. Fill the scan by
//     staying in the beam (it drains when you slip out); each full scan
//     uncovers a hidden Veil, which must then be destroyed. Three in all.
//   Vapor vents (Level 34): puff twice at the screen edge, then a jet of
//     steam pushes the ship sideways along that row. They never hurt.
//   Forecast (Mark VII's ability): for 4 seconds, dotted lines show where
//     every enemy and shot is about to go.
// Fairness: nothing hidden ever loses its outline; every dive, sweep and
// push is shown at least half a second to a second early.
import { G } from './state.js?v=202612191500';
import { canvas, ctx as c } from './canvas.js?v=202612191500';
import { levelConfig } from './levels/index.js?v=202612191500';
import { chime } from './sfx.js?v=202612191500';
import { powerupImages, shipImages } from './art.js?v=202612191500';
import { saveArtifact } from './progress.js?v=202612191500';
import { showLevelText } from './hud.js?v=202612191500';
import { backToTitle } from './runs.js?v=202612191500';
import { fireEnemyShot, hurtRocket } from './asteroids.js?v=202612191500';

const tau = Math.PI * 2;
const MINT = '214, 255, 241', MINT_DEEP = '130, 230, 205';
const ALLY = '120, 255, 150';   // Friendly things (the survey probe) glow green, like the ship's own HUD, never mint.
const load = (name) => { const img = new Image(); img.src = `/space-game/beta/artwork/w7/${name}.webp`; return img; };
export const W7 = {
  kite: load('w7-kite'), veil: load('w7-veil'), vent: load('w7-vapor-vent'), cone: load('w7-scan-cone'),
  prism: load('w7-prism'), probe: load('w7-false-lens'),
};
powerupImages.prism = W7.prism;   // The Prism capsule (powerups.js).
const ok = (img) => img.complete && img.naturalWidth > 0;
const cfg = () => levelConfig(G.currentLevel);
export const revealed = () => performance.now() < (G.revealUntil || 0);
const forecast = () => performance.now() < (G.forecastUntil || 0);
const rand = (a, b) => a + Math.random() * (b - a);

// Lightning along a path: a jagged bolt inside a purple glow (like the Gas
// Giants' storm bolts), re-forked every few frames so it crackles.
const PURPLE = '190, 120, 255';
function lightning(pts, jag = 16, alpha = 1) {
  if (pts.length < 2) return;
  const flick = Math.floor(performance.now() / 70);
  const zig = [];
  pts.forEach((p, i) => {
    zig.push(p);
    const q = pts[i + 1]; if (!q) return;
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 22));
    for (let k = 1; k < n; k++) {
      const f = k / n, r = Math.sin((flick * 13.7 + i * 7.1 + k * 3.3)) * 43758.5;
      const off = ((r - Math.floor(r)) - 0.5) * jag;
      const nx = -(q[1] - p[1]), ny = q[0] - p[0], L = Math.hypot(nx, ny) || 1;
      zig.push([p[0] + (q[0] - p[0]) * f + nx / L * off, p[1] + (q[1] - p[1]) * f + ny / L * off]);
    }
  });
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
  for (const [w, col] of [[16, `rgba(${PURPLE}, ${0.22 * alpha})`], [6, `rgba(215, 175, 255, ${0.7 * alpha})`], [2, `rgba(255, 255, 255, ${0.95 * alpha})`]]) {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); zig.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  }
  c.restore();
}
function spark(x, y, r, alpha = 1) {
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${0.9 * alpha})`); g.addColorStop(0.35, `rgba(${PURPLE}, ${0.6 * alpha})`); g.addColorStop(1, `rgba(${PURPLE}, 0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, tau); c.fill(); c.restore();
}

// Small effects shared by everything here (exhaust, steam, shimmer, bursts).
let fx = [];
function puff(x, y, vx, vy, life, size, color, grow = 1) { if (fx.length < 260) fx.push({ x, y, vx, vy, life, age: 0, size, color, grow }); }
function drawFx(s) {
  c.save(); c.globalCompositeOperation = 'lighter';
  fx = fx.filter((p) => {
    p.age += s; if (p.age >= p.life) return false;
    p.x += p.vx * s * 60; p.y += p.vy * s * 60;
    const k = p.age / p.life, r = p.size * (1 + k * p.grow);
    c.globalAlpha = (1 - k) * (1 - k) * 0.8;
    const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(${p.color}, 0.9)`); g.addColorStop(1, `rgba(${p.color}, 0)`);
    c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, r, 0, tau); c.fill();
    return true;
  });
  c.restore();
}
// A ship destroyed: a mint shockwave and glass-like shards (called by weapons.js).
export function w7Burst(a) {
  const n = a.kind === 'veil' ? 26 : 16;
  for (let i = 0; i < n; i++) { const ang = rand(0, tau), sp = rand(2, 7); puff(a.x, a.y, Math.cos(ang) * sp, Math.sin(ang) * sp, rand(0.4, 0.9), rand(4, 10), i % 3 ? MINT : '255, 255, 255', 0.4); }
  rings.push({ x: a.x, y: a.y, age: 0, r: a.kind === 'veil' ? 150 : 90 });
}
let rings = [];
function drawRings(s) {
  rings = rings.filter((g) => {
    g.age += s; if (g.age > 0.5) return false;
    const k = g.age / 0.5;
    c.save(); c.globalAlpha = (1 - k) * 0.85; c.strokeStyle = `rgb(${MINT})`; c.lineWidth = 6 * (1 - k) + 1;
    c.beginPath(); c.arc(g.x, g.y, g.r * (0.2 + k), 0, tau); c.stroke(); c.restore();
    return true;
  });
}

// Outlines and dark bodies, made once per picture.
const cache = new Map();
function looks(img) {
  if (cache.has(img)) return cache.get(img);
  const w = img.naturalWidth, h = img.naturalHeight, pad = 10;
  const rim = document.createElement('canvas'); rim.width = w + pad * 2; rim.height = h + pad * 2;
  const r = rim.getContext('2d');
  for (let a = 0; a < 16; a++) r.drawImage(img, pad + Math.cos(a / 16 * tau) * 7, pad + Math.sin(a / 16 * tau) * 7);
  r.globalCompositeOperation = 'source-in'; r.fillStyle = `rgb(${MINT})`; r.fillRect(0, 0, rim.width, rim.height);
  r.globalCompositeOperation = 'destination-out'; r.drawImage(img, pad, pad);   // Only the rim remains.
  // The cloaked skin: dark cracked rock with molten lava glowing through a
  // network of cracks (orange-yellow at the center, fading to red), built
  // once per picture from a Voronoi pattern and kept inside the ship's shape.
  const src = document.createElement('canvas'); src.width = w; src.height = h;
  const sg = src.getContext('2d'); sg.drawImage(img, 0, 0);
  const alpha = sg.getImageData(0, 0, w, h).data;
  let seed = w * 7 + h;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const sites = Array.from({ length: 16 }, () => [w * (0.1 + rnd() * 0.8), h * (0.1 + rnd() * 0.8)]);
  const dark = document.createElement('canvas'); dark.width = w; dark.height = h;
  const cracks = document.createElement('canvas'); cracks.width = w; cracks.height = h;
  const D = dark.getContext('2d').createImageData(w, h), C = cracks.getContext('2d').createImageData(w, h);
  const crackW = w * 0.026, f = 6 / w;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4, a = alpha[o + 3];
    if (!a) continue;
    let d1 = 1e9, d2 = 1e9;
    for (const [sx, sy] of sites) { const d = Math.hypot(x - sx, y - sy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const edge = d2 - d1;                                   // 0 on a crack, larger inside a plate.
    const n = ((Math.sin(x * f * 2.1 + 1.3) * Math.cos(y * f * 1.7) + Math.sin((x * 0.6 + y) * f * 3.3)) * 0.5 + 1) * 0.5;   // Rock grain.
    const bevel = Math.min(1, edge / (crackW * 3));          // Plates darken toward their cracked edges.
    const rock = 6 + 20 * n * bevel;
    D.data[o] = rock + 4; D.data[o + 1] = rock; D.data[o + 2] = rock - 2; D.data[o + 3] = a;
    const glow = Math.max(0, 1 - edge / crackW);            // The lava in the crack.
    const halo = Math.max(0, 1 - edge / (crackW * 3.6)) * 0.6;
    const k = Math.max(glow, halo);
    if (k > 0) {
      const hot = glow * glow;                              // Hottest at the very center.
      C.data[o] = 255; C.data[o + 1] = Math.round(60 + 150 * hot + 30 * glow); C.data[o + 2] = Math.round(10 + 120 * hot * hot);
      C.data[o + 3] = Math.round(255 * k * (a / 255));
    }
  }
  dark.getContext('2d').putImageData(D, 0, 0); cracks.getContext('2d').putImageData(C, 0, 0);
  const out = { rim, dark, pad, cracks };
  cache.set(img, out);
  return out;
}

// A new Kite or Veil (called by spawnAsteroid for those kinds).
export function spawnW7(kind, x, speedUp) {
  if (kind === 'kite') {
    G.asteroids.push(base({ kind, w7: true, x, y: -60, radius: 30, speed: (1.5 + Math.random() * 0.7) * speedUp, maxHits: 5,
      size: 86, image: W7.kite, swayX: x, sway: 60 + Math.random() * 70, phase: Math.random() * tau, cover: 1.2 + Math.random() * 1.6, stage: 'glide' }));
  } else if (kind === 'veil') {
    G.asteroids.push(base(veilAt(canvas.width * (0.2 + Math.random() * 0.6), speedUp)));
  }
}
function veilAt(x, speedUp = 1) {
  return { kind: 'veil', w7: true, x, y: -60, radius: 42, speed: 2.8 * speedUp, maxHits: 6, size: 176, image: W7.veil,
    stage: 'drop', stopAt: canvas.height * (0.16 + Math.random() * 0.3), dir: Math.random() < 0.5 ? -1 : 1, trail: [] };
}
function base(o) {
  return { vx: 0, hits: 0, isDestroyed: false, hitFlashTime: 0, rotation: 0, rotationSpeed: 0, width: o.size, height: o.size, ...o };
}

// Charged lasers (Kites and found Veils): a short, bright beam with a wide
// red glow, straight down from where it was aimed. Hurts while it's lit.
let beams = [];
function beam(x, y) { beams.push({ x, y, t: 0, hit: false }); }
function drawBeams(s) {
  const H = canvas.height;
  beams = beams.filter((b) => {
    b.t += s; if (b.t > 0.32) return false;
    const k = b.t < 0.05 ? b.t / 0.05 : 1 - (b.t - 0.05) / 0.27, wobble = Math.sin(b.t * 90) * 1.5;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [w, col] of [[54, `rgba(255, 40, 70, ${0.16 * k})`], [26, `rgba(255, 70, 100, ${0.35 * k})`], [10, `rgba(255, 150, 170, ${0.8 * k})`], [3, `rgba(255, 255, 255, ${k})`]]) {
      c.strokeStyle = col; c.lineWidth = w + wobble; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x, H); c.stroke();
    }
    const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, 40); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,60,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, 40, 0, tau); c.fill(); c.restore();
    if (!b.hit && s > 0 && b.t < 0.25 && Math.abs(G.targetX - b.x) < 22 && G.targetY > b.y) { b.hit = true; hurtRocket(12); }
    return true;
  });
}

// Movement (from updateAsteroids).
export function updateW7Object(a, dt) {
  const s = dt / 60;
  a.t = (a.t || 0) + s;
  if (a.kind === 'kite') {
    if (a.stage === 'glide') {
      const nx = a.swayX + Math.sin(a.t * 1.4 + a.phase) * a.sway;
      a.bank = (nx - a.x) * 0.06; a.x = nx;
      a.cover -= s;
      if (a.cover <= 0 && a.y > 40) { a.stage = 'tell'; a.tell = 0.75; a.speed = 0; shimmer(a); }   // Decloak: flash the eye first.
    } else if (a.stage === 'tell') {
      a.tell -= s;
      if (a.tell <= 0) {
        if (cfg().kiteFire && a.y < canvas.height * 0.6) beam(a.x, a.y + 36);   // A charged laser, straight down.
        const dx = G.targetX - a.x; a.vx = Math.max(-7, Math.min(7, dx / 30)); a.speed = 6.5; a.stage = 'dive';
      }
    } else if (a.stage === 'dive') {
      a.bank = a.vx * 0.05;
    }
    // Exhaust behind it (it flies nose-down, so the trail goes up).
    if (s > 0 && Math.random() < 0.7) puff(a.x + rand(-6, 6), a.y - 34, rand(-0.2, 0.2), -rand(0.3, 1), rand(0.25, 0.5), rand(3, 6), MINT_DEEP, 0.6);
  } else if (a.kind === 'veil') {
    if (a.sentry) return sentryMove(a, s);
    if (a.stage === 'drop' && a.y >= a.stopAt) { a.stage = 'warn'; a.speed = 0; a.warn = 1.0; }
    else if (a.stage === 'warn') { a.warn -= s; if (a.warn <= 0) { a.stage = 'sweep'; a.vx = a.dir * 8.5; a.speed = 0.6; } }
    a.rotation = a.stage === 'sweep' ? a.dir * 0.14 : 0;
    if (a.stage === 'sweep') { a.trail.unshift({ x: a.x, y: a.y }); a.trail.length = Math.min(a.trail.length, 6); }
  }
}
function shimmer(a) { a.shimmer = 0.35; for (let i = 0; i < 10; i++) { const ang = rand(0, tau); puff(a.x + Math.cos(ang) * 30, a.y + Math.sin(ang) * 30, Math.cos(ang) * 1.5, Math.sin(ang) * 1.5, 0.35, 6, MINT, 0.5); } }

// Drawing: the outline always; the body dark unless it's showing.
export function drawW7Object(a) {
  const img = a.image;
  if (!ok(img)) return;
  const L = looks(img), w = a.size, h = a.size * img.naturalHeight / img.naturalWidth, now = performance.now() / 1000;
  if (a.kind === 'veil' && a.stage === 'warn') warnBand(a);
  // A sweeping Veil's wake: fading copies behind it.
  if (a.kind === 'veil' && a.trail?.length) {
    a.trail.forEach((p, i) => { c.save(); c.globalAlpha = 0.16 * (1 - i / 6); c.translate(p.x, p.y); c.rotate(a.rotation); c.drawImage(L.rim, -w / 2 - L.pad * w / img.naturalWidth, -h / 2 - L.pad * w / img.naturalWidth, L.rim.width * w / img.naturalWidth, L.rim.height * w / img.naturalWidth); c.restore(); });
  }
  const shown = revealed() || (a.kind === 'kite' && a.stage !== 'glide') || (a.kind === 'veil' && (a.stage !== 'drop' || a.sentry)) || a.hitFlashTime > 0;
  const sx = w / img.naturalWidth;
  c.save(); c.translate(a.x, a.y);
  c.rotate(a.kind === 'kite' ? Math.PI + (a.bank || 0) : a.rotation);
  // The rim pulses gently (brighter while a Kite is about to dive).
  c.globalAlpha = 0.75 + 0.2 * Math.sin(now * 4 + a.x * 0.01) + (a.stage === 'tell' ? 0.25 : 0);
  c.drawImage(L.rim, -w / 2 - L.pad * sx, -h / 2 - L.pad * sx, L.rim.width * sx, L.rim.height * sx);
  c.globalAlpha = 1;
  if (a.kind === 'veil') ripple(shown ? img : L.dark, w, h, now + a.x * 0.003);
  else c.drawImage(shown ? img : L.dark, -w / 2, -h / 2, w, h);
  // Cloaked: the neon glows through the cracks in the dark skin, pulsing.
  if (!shown) {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75 + 0.25 * Math.sin(now * 2.6 + a.x * 0.02);
    c.drawImage(L.cracks, -w / 2, -h / 2, w, h);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  // Decloak shimmer, and the hit flash.
  if (a.shimmer > 0) { a.shimmer -= 1 / 60; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a.shimmer * 2; c.drawImage(L.rim, -w / 2 - L.pad * sx, -h / 2 - L.pad * sx, L.rim.width * sx, L.rim.height * sx); }
  if (a.hitFlashTime > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a.hitFlashTime / 10) * 0.6; c.drawImage(img, -w / 2, -h / 2, w, h); }
  c.restore();
  // Aiming: a thin red line straight down shows where the beam will fire.
  if ((a.kind === 'kite' && a.stage === 'tell' && cfg().kiteFire) || a.aimFor > 0) {
    const k = a.kind === 'kite' ? 1 - a.tell / 0.75 : 1 - a.aimFor / 0.75, x = a.kind === 'kite' ? a.x : a.aimAt;
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255, 80, 90, ${0.25 + 0.5 * k})`; c.lineWidth = 1.5 + 2 * k;
    c.beginPath(); c.moveTo(x, a.y + 36); c.lineTo(x, canvas.height); c.stroke(); c.restore();
  }
  // A Kite's eye glows red just before it dives.
  if (a.kind === 'kite' && a.stage === 'tell') {
    const k = 1 - a.tell / 0.6;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(a.x, a.y + 8, 0, a.x, a.y + 8, 26 + 18 * k);
    g.addColorStop(0, `rgba(255, 90, 90, ${0.5 + 0.4 * k})`); g.addColorStop(1, 'rgba(255, 60, 60, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(a.x, a.y + 8, 26 + 18 * k, 0, tau); c.fill(); c.restore();
  }
}
// A Veil's sail ripples: drawn in vertical strips, each nudged up or down.
function ripple(img, w, h, t) {
  const n = 28, iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
  for (let i = 0; i < n; i++) {
    const u = i / n, dy = Math.sin(t * 5 + u * 7) * h * 0.06;
    c.drawImage(img, u * iw, 0, iw / n + 2, ih, -w / 2 + u * w, -h / 2 + dy, w / n + 1.5, h);
  }
}
// The lane a Veil is about to sweep: a dark band with dashes marching its way.
function warnBand(a) {
  const k = 1 - a.warn / 1.0, from = a.dir > 0 ? a.x : 0, to = a.dir > 0 ? canvas.width : a.x;
  c.save(); c.globalAlpha = 0.3 + 0.4 * k;
  const g = c.createLinearGradient(0, a.y - 36, 0, a.y + 36);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,4,10,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(from, a.y - 36, to - from, 72);
  c.restore();
  // A crackling bolt runs out along the lane from the Veil, reaching the edge as it's about to go.
  const reach = a.x + a.dir * Math.abs(to - from) * Math.min(1, k * 1.3);
  lightning([[a.x, a.y], [reach, a.y]], 22, 0.5 + 0.5 * k);
  spark(reach, a.y, 26, 0.6 + 0.4 * k);
}

// ---------------------------------------------------------------------------
// Level rules, run every frame of a World 7 level (from the game loop).
// ---------------------------------------------------------------------------
export function beginW7(level) {
  const l = levelConfig(level);
  G.w7 = l.w7 ? { kind: l.w7, t: 0, prismIn: l.prismEvery ? 5 : 0, ventIn: 2.2, vents: [], found: 0, phase: 'scan', fill: 0, probe: null, probeIn: 1.5, sentry: null } : null;
  G.goalKind = l.goalKind || null;
  G.revealUntil = 0; G.forecastUntil = 0;
  fx = []; rings = []; beams = [];
}
export function runW7(s) {
  const m = G.w7, l = cfg();
  drawFx(s); drawRings(s); drawBeams(s);
  if (forecast()) drawForecast();
  if (!m) return;
  m.t += s;
  const W = canvas.width, H = canvas.height;
  if (l.prismEvery && s > 0) {
    m.prismIn -= s;
    if (m.prismIn <= 0 && G.powerups.length < 3) { m.prismIn = l.prismEvery; G.powerups.push({ kind: 'prism', x: W * (0.2 + Math.random() * 0.6), y: -40, t: Math.random() * 6 }); }
  }
  if (m.kind === 'vents') vents(m, s, W, H);
  if (m.kind === 'scan') survey(m, s, W, H);
}

// Vapor vents: puff, puff, then a jet of steam that pushes.
function vents(m, s, W, H) {
  m.ventIn -= s;
  if (m.ventIn <= 0 && s > 0) {
    m.ventIn = cfg().ventEvery || 3.2;
    m.vents.push({ side: Math.random() < 0.5 ? -1 : 1, y: H * (0.3 + Math.random() * 0.45), age: 0 });
  }
  m.vents = m.vents.filter((v) => (v.age += s) < 2.5);
  for (const v of m.vents) {
    const x = v.side < 0 ? 0 : W, dir = -v.side;
    if (ok(W7.vent)) { c.save(); c.translate(x, v.y); c.rotate(dir > 0 ? -Math.PI / 2 : Math.PI / 2); c.drawImage(W7.vent, -44, -44, 88, 88); c.restore(); }
    if (s > 0) {
      for (const p of [0.25, 0.75]) if (v.age - s < p && v.age >= p) for (let i = 0; i < 8; i++) puff(x + dir * 20, v.y + rand(-12, 12), dir * rand(1, 3), rand(-0.6, 0.6), rand(0.5, 0.8), rand(8, 14), MINT, 2.2);
      const jet = v.age > 1.2 && v.age < 2.2;
      if (jet) {
        for (let i = 0; i < 5; i++) puff(x + dir * rand(10, 30), v.y + rand(-16, 16), dir * rand(9, 15), rand(-0.9, 0.9), rand(0.45, 0.8), rand(10, 18), i % 2 ? MINT : MINT_DEEP, 2.6);
        const k = Math.min(1, (v.age - 1.2) / 0.15) * Math.min(1, (2.2 - v.age) / 0.2);
        if (Math.abs(G.targetY - v.y) < 75) G.targetX += dir * 10 * k * (s * 60);   // A firm push (never damage).
      }
    }
  }
}

// Level 33: the survey probe.
function survey(m, s, W, H) {
  if (m.found >= 3) return;
  // A found shadow must be destroyed before the probe comes back.
  if (m.phase === 'hunt') {
    if (!G.asteroids.includes(m.sentry)) {   // Gone: destroyed.
      m.found++; m.phase = 'scan'; m.fill = 0; m.probe = null; m.probeIn = 1.4; chime('rapid');
      G.popups.push({ x: W / 2, y: H * 0.3, text: `SHADOW ${m.found} / 3`, t: 1.4, size: 32, color: `rgb(${MINT})`, glow: `rgb(${MINT_DEEP})` });
      if (m.found >= 3) {
        if (saveArtifact(7)) G.popups.push({ x: W / 2, y: H * 0.4, text: 'PARALLAX LENS FOUND', t: 2.6, size: 34, color: `rgb(${MINT})`, glow: `rgb(${MINT_DEEP})` });
        G.levelDone = true;
      }
    }
    return;
  }
  if (!m.probe) { m.probeIn -= s; if (m.probeIn <= 0) m.probe = { x: -60, t: 0, from: Math.random() < 0.5 ? -1 : 1 }; return; }
  const p = m.probe;
  p.t += s;
  // It flies in, then drifts slowly back and forth across the top.
  const enter = Math.min(1, p.t / 1.6), home = W * (0.5 + 0.32 * Math.sin(p.t * 0.42) * p.from);
  p.x = p.from < 0 ? -60 + (home + 60) * enter : W + 60 - (W + 60 - home) * enter;
  p.y = H * 0.12 + Math.sin(p.t * 1.8) * 8;
  const ang = Math.sin(p.t * 0.75) * 0.32, len = H * 0.66, half = 0.3;
  const dx = G.targetX - p.x, dy = G.targetY - p.y, inside = enter >= 1 && Math.hypot(dx, dy) < len && Math.abs(Math.atan2(dx, dy) - ang) < half;
  if (s > 0) m.fill = Math.max(0, Math.min(1, m.fill + (inside ? s / 3 : -s * 0.45)));
  // The beam: the cone picture, with bright bands sweeping down it.
  if (enter >= 1) {
    c.save(); c.translate(p.x, p.y); c.rotate(-ang);
    const bw = len * Math.tan(half) * 2.1;
    c.globalAlpha = inside ? 0.6 : 0.38;
    if (ok(W7.cone)) { c.filter = 'hue-rotate(-45deg) saturate(1.4)'; c.drawImage(W7.cone, -bw / 2, 0, bw, len); c.filter = 'none'; }   // A friendly green beam.
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const f = ((p.t * 0.6 + i / 3) % 1), y = f * len, hw = y * Math.tan(half);
      c.globalAlpha = (1 - f) * 0.35; c.fillStyle = `rgb(${ALLY})`;
      c.fillRect(-hw, y - 3, hw * 2, 6);
    }
    c.restore();
  }
  // The probe is ours: a green friendly glow and ring, blinking green and
  // white navigation lights, and a small badge of our own ship above it.
  // (Enemies here are dark with mint outlines; nothing friendly uses mint.)
  c.save(); c.translate(p.x, p.y);
  c.globalCompositeOperation = 'lighter';
  const pulse = 0.5 + 0.5 * Math.sin(p.t * 6);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 74); g.addColorStop(0, `rgba(${ALLY}, ${0.3 + 0.2 * pulse})`); g.addColorStop(1, `rgba(${ALLY}, 0)`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 74, 0, tau); c.fill();
  c.globalCompositeOperation = 'source-over';
  if (ok(W7.probe)) c.drawImage(W7.probe, -36, -36, 72, 72);
  c.strokeStyle = `rgb(${ALLY})`; c.lineWidth = 4; c.shadowColor = `rgb(${ALLY})`; c.shadowBlur = 12;
  c.beginPath(); c.arc(0, 0, 44, 0, tau); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 52, p.t * 2, p.t * 2 + 1.2); c.stroke(); c.beginPath(); c.arc(0, 0, 52, p.t * 2 + Math.PI, p.t * 2 + Math.PI + 1.2); c.stroke();
  c.shadowBlur = 0;
  const blink = Math.floor(p.t * 2.5) % 2;
  for (const [x, col] of [[-50, blink ? '#7dff96' : '#ffffff'], [50, blink ? '#ffffff' : '#7dff96']]) { c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.arc(x, 0, 4, 0, tau); c.fill(); }
  c.shadowBlur = 0;
  // Our badge: a tiny Mark I in a green chip, riding above the probe.
  const ship = shipImages[0];
  c.translate(0, -66);
  c.fillStyle = 'rgba(10, 40, 20, 0.85)'; c.strokeStyle = `rgb(${ALLY})`; c.lineWidth = 2;
  c.beginPath(); c.roundRect ? c.roundRect(-17, -15, 34, 30, 8) : c.rect(-17, -15, 34, 30); c.fill(); c.stroke();
  if (ship && ship.naturalWidth) c.drawImage(ship, -9, -12, 18, 24);
  c.restore();
  // The scan meter, around the ship.
  if (m.fill > 0) {
    c.save(); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = `rgb(${ALLY})`; c.shadowColor = `rgb(${ALLY})`; c.shadowBlur = 14;
    c.globalAlpha = inside ? 1 : 0.55;
    c.beginPath(); c.arc(G.targetX, G.targetY, 70, -Math.PI / 2, -Math.PI / 2 + tau * m.fill); c.stroke(); c.restore();
  }
  // A full scan uncovers a shadow: a Veil, out of cover, that has to go.
  if (m.fill >= 1) {
    const v = base({ ...veilAt(W * (0.25 + Math.random() * 0.5)), sentry: true, stage: 'sentry', y: H * 0.24, speed: 0, maxHits: 6, fireIn: 1.6 });
    G.asteroids.push(v); m.sentry = v; m.phase = 'hunt'; m.probe = null; shimmer(v); w7Burst({ x: v.x, y: v.y, kind: 'veil' });
    G.popups.push({ x: v.x, y: v.y - 90, text: 'FOUND ONE', t: 1.2, size: 30, color: `rgb(${MINT})`, glow: `rgb(${MINT_DEEP})` });
  }
}
// A found Veil hovers, drifting, and fires back.
function sentryMove(a, s) {
  a.x += Math.sin(a.t * 0.9) * 2.4 * s * 60;
  a.x = Math.max(80, Math.min(canvas.width - 80, a.x));
  a.y = canvas.height * 0.24 + Math.sin(a.t * 1.3) * 18;
  a.fireIn -= s;
  if (a.fireIn <= 0) { a.fireIn = 2.2; a.aimAt = a.x; a.aimFor = 0.75; }   // Aim, then fire a beam (shown first).
  if (a.aimFor > 0) { a.aimFor -= s; if (a.aimFor <= 0) beam(a.aimAt, a.y + 44); }
}

// Forecast (Mark VII): purple lightning traces where everything is about to go.
function drawForecast() {
  const left = ((G.forecastUntil || 0) - performance.now()) / 4000, alpha = Math.min(1, left * 3);
  for (const a of G.asteroids) {
    if (a.isDestroyed || a.y < -40) continue;
    const pts = [[a.x, a.y]];
    for (let i = 1; i <= 8; i++) {
      const t = i * 0.16;
      if (a.kind === 'kite' && a.stage === 'glide') pts.push([a.swayX + Math.sin((a.t + t) * 1.4 + a.phase) * a.sway, a.y + a.speed * t * 60]);
      else if (a.kind === 'veil' && a.stage === 'warn') pts.push([a.x + a.dir * 8.5 * Math.max(0, t - a.warn) * 60, a.y]);
      else pts.push([a.x + (a.vx || 0) * t * 60, a.y + (a.speed || 0) * t * 60]);
    }
    lightning(pts, 14, 0.55 * alpha);
    const [ex, ey] = pts[pts.length - 1]; spark(ex, ey, 14, alpha);
  }
  for (const sh of G.enemyShots) lightning([[sh.x, sh.y], [sh.x + sh.vx * 45, sh.y + sh.vy * 45]], 10, 0.6 * alpha);
}

// The top-right counter for World 7 levels (null: use the usual one).
export function w7Counter() {
  const l = cfg(), m = G.w7;
  if (!m) return null;
  if (m.kind === 'scan') return `Shadows: ${m.found}/3`;
  if (l.goalLabel) return `${l.goalLabel}: ${Math.min(G.asteroidsDestroyed, G.targetAsteroids)}/${G.targetAsteroids}`;
  return null;
}

// World 7's boss is built in the next step; until then the pack's test run
// ends after Level 34 with a note, then back to the title.
export const OCCULTER_READY = false;
export function packPreviewEnd() {
  G.levelAdvancing = true;
  showLevelText('WORLD 7 · LEVELS CLEAR', 'The Occulter arrives in the next update', 300);
  setTimeout(() => backToTitle(), 5000);
}
