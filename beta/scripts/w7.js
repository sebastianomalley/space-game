// World 7, The Outer Rim: its enemies, pickup and level rules.
//   Kite scouts: dark, swaying, with a pale outline; every few seconds they
//     break cover and show in full.
//   Veils: wide black sails. They drop in, show the lane they're about to
//     cross (a dark band, a second early), then sweep across it.
//   Prism: a pickup that shows every hidden ship in full for 6 seconds.
//   Scan cones (Level 33): hold position inside each sweeping cone for 2 s.
//   Vapor vents (Level 34): puff twice at the screen edge, then a jet
//     pushes the ship sideways along that row. They never hurt.
// Fairness: nothing hidden is ever without its outline, and every push or
// crossing is shown at least a second early.
import { G } from './state.js?v=202612190900';
import { canvas, ctx as c } from './canvas.js?v=202612190900';
import { levelConfig } from './levels/index.js?v=202612190900';
import { chime } from './sfx.js?v=202612190900';
import { powerupImages } from './art.js?v=202612190900';
import { saveArtifact } from './progress.js?v=202612190900';
import { showLevelText } from './hud.js?v=202612190900';
import { backToTitle } from './runs.js?v=202612190900';

const tau = Math.PI * 2;
const load = (name) => { const img = new Image(); img.src = `/space-game/beta/artwork/w7/${name}.webp`; return img; };
export const W7 = {
  kite: load('w7-kite'), veil: load('w7-veil'), vent: load('w7-vapor-vent'), cone: load('w7-scan-cone'),
  prism: load('w7-prism'), lens: load('w7-parallax-lens'),
};
powerupImages.prism = W7.prism;   // The Prism capsule (powerups.js).
const ok = (img) => img.complete && img.naturalWidth > 0;
const cfg = () => levelConfig(G.currentLevel);
export const isW7 = () => !!cfg().w7 || cfg().boss === 'occulter';
export const revealed = () => performance.now() < (G.revealUntil || 0);

// Outlines and dark bodies, made once per picture.
const cache = new Map();
function looks(img) {
  if (cache.has(img)) return cache.get(img);
  const w = img.naturalWidth, h = img.naturalHeight, pad = 10;
  const rim = document.createElement('canvas'); rim.width = w + pad * 2; rim.height = h + pad * 2;
  const r = rim.getContext('2d');
  for (let a = 0; a < 16; a++) r.drawImage(img, pad + Math.cos(a / 16 * tau) * 7, pad + Math.sin(a / 16 * tau) * 7);
  r.globalCompositeOperation = 'source-in'; r.fillStyle = '#d6fff1'; r.fillRect(0, 0, rim.width, rim.height);
  r.globalCompositeOperation = 'destination-out'; r.drawImage(img, pad, pad);   // Only the rim remains.
  const dark = document.createElement('canvas'); dark.width = w; dark.height = h;
  const d = dark.getContext('2d'); d.drawImage(img, 0, 0);
  d.globalCompositeOperation = 'source-atop'; d.fillStyle = 'rgba(2, 8, 14, 0.82)'; d.fillRect(0, 0, w, h);
  const out = { rim, dark, pad };
  cache.set(img, out);
  return out;
}

// A new Kite or Veil (called by spawnAsteroid for those kinds).
export function spawnW7(kind, x, speedUp) {
  if (kind === 'kite') {
    G.asteroids.push(base({ kind, w7: true, x, y: -60, radius: 30, speed: (1.3 + Math.random() * 0.6) * speedUp, maxHits: 3,
      size: 84, image: W7.kite, swayX: x, sway: 50 + Math.random() * 60, phase: Math.random() * tau, cover: 1.5 + Math.random() * 2 }));
  } else if (kind === 'veil') {
    const W = canvas.width;
    G.asteroids.push(base({ kind, w7: true, x: W * (0.2 + Math.random() * 0.6), y: -60, radius: 40, speed: 2.4 * speedUp, maxHits: 3,
      size: 170, image: W7.veil, stage: 'drop', stopAt: canvas.height * (0.18 + Math.random() * 0.28), dir: Math.random() < 0.5 ? -1 : 1 }));
  }
}
function base(o) {
  return { vx: 0, hits: 0, isDestroyed: false, hitFlashTime: 0, rotation: 0, rotationSpeed: 0, width: o.size, height: o.size, ...o };
}

// Movement for Kites and Veils (from updateAsteroids).
export function updateW7Object(a, dt) {
  const s = dt / 60;
  a.t = (a.t || 0) + s;
  if (a.kind === 'kite') {
    a.x = a.swayX + Math.sin(a.t * 1.3 + a.phase) * a.sway;
    a.cover -= s;
    if (a.cover < -0.8) a.cover = 2.2 + Math.random() * 1.8;   // In cover again after showing.
  } else if (a.kind === 'veil') {
    if (a.stage === 'drop' && a.y >= a.stopAt) { a.stage = 'warn'; a.speed = 0; a.warn = 1.1; }
    else if (a.stage === 'warn') { a.warn -= s; if (a.warn <= 0) { a.stage = 'sweep'; a.vx = a.dir * 6.5; a.speed = 0.5; } }
    a.rotation = a.stage === 'sweep' ? a.dir * 0.12 : 0;
  }
}

// Drawing: the outline always; the body dark unless it's breaking cover
// (Kites), sweeping (Veils), hit, or a Prism is lit.
export function drawW7Object(a) {
  const img = a.image;
  if (!ok(img)) return;
  const L = looks(img), w = a.size, h = a.size * img.naturalHeight / img.naturalWidth;
  // A Veil about to sweep: the dark band of its lane, shown first.
  if (a.kind === 'veil' && a.stage === 'warn') {
    const k = 1 - a.warn / 1.1;
    c.save(); c.globalAlpha = 0.25 + 0.35 * k;
    const g = c.createLinearGradient(0, a.y - 34, 0, a.y + 34);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,4,10,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    const from = a.dir > 0 ? a.x : 0, to = a.dir > 0 ? canvas.width : a.x;
    c.fillRect(from, a.y - 34, to - from, 68);
    c.strokeStyle = 'rgba(214,255,241,' + (0.35 + 0.4 * k) + ')'; c.lineWidth = 2; c.setLineDash([10, 10]);
    c.beginPath(); c.moveTo(from, a.y); c.lineTo(to, a.y); c.stroke();
    c.restore();
  }
  const shown = revealed() || (a.kind === 'kite' && a.cover < 0) || (a.kind === 'veil' && a.stage !== 'drop') || a.hitFlashTime > 0;
  c.save(); c.translate(a.x, a.y); c.rotate(a.kind === 'kite' ? Math.PI : a.rotation);
  const sx = w / img.naturalWidth;
  c.globalAlpha = 0.95;
  c.drawImage(L.rim, -w / 2 - L.pad * sx, -h / 2 - L.pad * sx, L.rim.width * sx, L.rim.height * sx);
  c.globalAlpha = 1;
  c.drawImage(shown ? img : L.dark, -w / 2, -h / 2, w, h);
  if (a.hitFlashTime > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a.hitFlashTime / 10) * 0.6; c.drawImage(img, -w / 2, -h / 2, w, h); }
  c.restore();
}

// ---------------------------------------------------------------------------
// Level rules, run every frame of a World 7 level (from the game loop).
// ---------------------------------------------------------------------------
export function beginW7(level) {
  const l = levelConfig(level);
  G.w7 = l.w7 ? { kind: l.w7, t: 0, prismIn: l.prismEvery ? 5 : 0, ventIn: 2.5, vents: [], scans: 0, cone: null, coneIn: 2 } : null;
  G.goalKind = l.goalKind || null;
  G.revealUntil = 0;
}
export function runW7(s) {
  const m = G.w7, l = cfg();
  if (!m) return;
  m.t += s;
  const W = canvas.width, H = canvas.height;
  // Prisms drift down now and then (Level 32).
  if (l.prismEvery && s > 0) {
    m.prismIn -= s;
    if (m.prismIn <= 0 && G.powerups.length < 3) { m.prismIn = l.prismEvery; G.powerups.push({ kind: 'prism', x: W * (0.2 + Math.random() * 0.6), y: -40, t: Math.random() * 6 }); }
  }
  if (m.kind === 'vents') vents(m, s, W, H);
  if (m.kind === 'scan') scan(m, s, W, H);
}

// Vapor vents: puff, puff, push.
function vents(m, s, W, H) {
  m.ventIn -= s;
  if (m.ventIn <= 0 && s > 0) {
    m.ventIn = cfg().ventEvery || 3.5;
    const side = Math.random() < 0.5 ? -1 : 1;
    m.vents.push({ side, y: H * (0.3 + Math.random() * 0.45), age: 0 });
  }
  for (const v of m.vents) v.age += s;
  m.vents = m.vents.filter((v) => v.age < 2.4);
  for (const v of m.vents) {
    const x = v.side < 0 ? 0 : W, dir = -v.side;   // Blows away from its edge.
    const jet = v.age > 1.2 && v.age < 2.1;
    // The vent itself, half off the edge.
    if (ok(W7.vent)) { c.save(); c.translate(x, v.y); c.rotate(dir > 0 ? -Math.PI / 2 : Math.PI / 2); c.drawImage(W7.vent, -40, -40, 80, 80); c.restore(); }
    // Two puffs first.
    for (const p of [0.25, 0.75]) {
      const k = (v.age - p) / 0.4;
      if (k > 0 && k < 1) { c.save(); c.globalAlpha = (1 - k) * 0.7; c.fillStyle = '#d6fff1'; c.beginPath(); c.arc(x + dir * (30 + 60 * k), v.y, 14 + 26 * k, 0, tau); c.fill(); c.restore(); }
    }
    if (jet) {
      const k = Math.min(1, (v.age - 1.2) / 0.15) * Math.min(1, (2.1 - v.age) / 0.2);
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(x, 0, x + dir * W * 0.85, 0);
      g.addColorStop(0, `rgba(214,255,241,${0.55 * k})`); g.addColorStop(1, 'rgba(130,230,205,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, v.y - 26); c.lineTo(x + dir * W * 0.85, v.y - 70); c.lineTo(x + dir * W * 0.85, v.y + 70); c.lineTo(x, v.y + 26); c.closePath(); c.fill();
      c.restore();
      if (Math.abs(G.targetY - v.y) < 70 && s > 0) G.targetX += dir * 9 * k * (s * 60);   // A firm sideways push (never damage).
    }
  }
}

// Scan cones: three, one at a time. Hold inside for 2 seconds in total.
function scan(m, s, W, H) {
  if (m.scans >= 3) return;
  if (!m.cone) {
    m.coneIn -= s;
    if (m.coneIn <= 0) m.cone = { x: W * (0.25 + Math.random() * 0.5), y: H * 0.1, held: 0, t: 0, swing: (Math.random() < 0.5 ? -1 : 1) };
    return;
  }
  const k = m.cone, len = H * 0.62, half = 0.4;
  k.t += s;
  const ang = Math.sin(k.t * 0.55) * 0.3 * k.swing;   // Sweeps side to side, slowly.
  // Is the ship inside?
  const dx = G.targetX - k.x, dy = G.targetY - k.y, a = Math.atan2(dx, dy) - ang, dist = Math.hypot(dx, dy);
  const inside = dist < len && Math.abs(a) < half;
  if (inside && s > 0) k.held += s;
  c.save(); c.translate(k.x, k.y); c.rotate(-ang);
  c.globalAlpha = inside ? 0.62 : 0.4;
  if (ok(W7.cone)) c.drawImage(W7.cone, -len * Math.tan(half) * 1.05, 0, len * Math.tan(half) * 2.1, len);
  c.restore();
  // Progress ring around the ship while scanning.
  if (k.held > 0) {
    c.save(); c.lineWidth = 6; c.strokeStyle = '#d6fff1'; c.shadowColor = '#82e6cd'; c.shadowBlur = 12;
    c.beginPath(); c.arc(G.targetX, G.targetY, 62, -Math.PI / 2, -Math.PI / 2 + tau * Math.min(1, k.held / 2)); c.stroke(); c.restore();
  }
  if (k.held >= 2) {
    m.scans++; m.cone = null; m.coneIn = 1.6; chime('rapid');
    G.popups.push({ x: G.targetX, y: G.targetY - 90, text: 'SCAN ' + m.scans + ' / 3', t: 1.4, size: 30, color: '#d6fff1', glow: '#82e6cd' });
    if (m.scans >= 3) {
      if (saveArtifact(7)) G.popups.push({ x: W / 2, y: H * 0.4, text: 'PARALLAX LENS FOUND', t: 2.4, size: 34, color: '#d6fff1', glow: '#82e6cd' });
      G.levelDone = true;
    }
  }
}
// The top-right counter for World 7 levels (null: use the usual one).
export function w7Counter() {
  const l = cfg(), m = G.w7;
  if (!m) return null;
  if (m.kind === 'scan') return `Scans: ${m.scans}/3`;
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
