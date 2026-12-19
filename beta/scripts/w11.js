// World 11, Mars Outpost: its city, enemies and level rules.
//   Skimmers: come in above your range (nothing touches them) with two
//     shadows sliding together on the ground. When the shadows meet, they
//     dive and can be hit. One that gets past is replaced.
//   Burrowers: a dust wake runs toward a dome, then the Burrower surfaces and
//     crawls at it. Only a surfaced one can be hit.
//   Domes: take two hits, then go dark for good. Lose too many and the
//     objective starts over (it never costs a ship).
//   Service ring (Level 54): fly through it to repair a damaged dome, once.
//   Blue arches (Level 53): fly through each one; a miss costs a reserve cell.
//   Filter: clears the dust for six seconds.
//   Interceptor (Mark XI): for six seconds a drone stops the next three shots
//     or raiders that come close.
// Dust is always drawn behind enemies, shots and the ship.
import { packImage } from './packart.js?v=202612200800';
import { G } from './state.js?v=202612200800';
import { canvas, ctx as c } from './canvas.js?v=202612200800';
import { levelConfig } from './levels/index.js?v=202612200800';
import { chime } from './sfx.js?v=202612200800';
import { shipSize } from './ship.js?v=202612200800';
import { powerupImages, shipImages } from './art.js?v=202612200800';
import { saveArtifact, saveFeat, addScore } from './progress.js?v=202612200800';
import { fireEnemyShot } from './asteroids.js?v=202612200800';
import { createExplosion } from './effects.js?v=202612200800';
import { dotted } from './w8.js?v=202612200800';
import { aimX, glow9 as glow, picture } from './w9.js?v=202612200800';

const tau = Math.PI * 2;
const load = (name) => packImage(11, `/space-game/beta/artwork/w11/${name}.webp`);
export const CORAL = '255, 138, 118', BLUE = '120, 205, 255', RED = '255, 80, 70', DUST = '196, 96, 58';
export const W11 = Object.fromEntries(Object.entries({ skim: 'w11-skimmer', burrow: 'w11-burrower', dome: 'w11-dome', rover: 'w11-convoy', mortar: 'w11-mortar', wall: 'w11-dust-wall', filter: 'w11-filter',
  prism: 'w11-dusk-prism', mound: 'w11-burrow-mound', crater: 'w11-foot-crater', leg: 'w11-leg', tower: 'w11-tower', launcher: 'w11-launcher', arch: 'w11-arch', ring: 'w11-service-ring', boss: 'boss-11' }).map(([k, f]) => [k, load(f)]));
powerupImages.filter = W11.filter;
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const cfg = () => levelConfig(G.currentLevel), hull = () => shipSize().w;
export const pop11 = (x, y, text, size = 30, t = 1.6, rgb = CORAL) => G.popups.push({ x, y, text, t, size, color: `rgb(${rgb})`, glow: 'rgb(190, 60, 30)' });

// ---------------------------------------------------------------------------
// The city's domes
// ---------------------------------------------------------------------------
const HP = 2;
let dark = null;   // The dome with its lights out (made once).
function darkDome() {
  if (dark || !W11.dome.naturalWidth) return dark;
  dark = document.createElement('canvas'); dark.width = W11.dome.naturalWidth; dark.height = W11.dome.naturalHeight;
  const g = dark.getContext('2d'); g.drawImage(W11.dome, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8, 6, 10, 0.8)'; g.fillRect(0, 0, dark.width, dark.height);
  return dark;
}
export function layDomes(m, up = canvas.width > canvas.height * 0.6 ? 262 : 210) { m.domes = [0, 1, 2].map((i) => ({ i, x: canvas.width * (i * 2 + 1) / 6, y: canvas.height - up, hp: HP, shake: 0, fixed: false })); }
export const litDomes = (m) => m.domes.filter((d) => d.hp > 0);
const domeSize = () => Math.min(190, canvas.width * 0.25);
export function hitDome(m, d, n = 1) {
  if (d.hp <= 0) return;
  d.hp = Math.max(0, d.hp - n); d.shake = 0.5; createExplosion(d.x, d.y, 70, 40, 20); G.shake = Math.max(G.shake || 0, 10);
  pop11(d.x, d.y - 100, d.hp ? 'DOME HIT' : 'DOME DARK', 24, 1.4, RED); chime(d.hp ? 'shield' : 'surge');
}
export function drawDomes(m, s) {
  const z = domeSize();
  for (const d of m.domes) {
    d.shake = Math.max(0, d.shake - s); const x = d.x + (d.shake ? Math.sin(m.t * 70) * 6 * d.shake : 0);
    if (d.hp > 0) { glow(x, d.y, z * 0.62, d.hp < HP ? RED : BLUE, 0.28 + 0.08 * Math.sin(m.t * 2 + d.i)); picture(W11.dome, x, d.y, z, 0, 1); }
    else if (darkDome()) c.drawImage(dark, x - z / 2, d.y - z / 2, z, z);
    for (let i = 0; i < HP; i++) { c.fillStyle = i < d.hp ? `rgb(${d.hp < HP ? '255, 190, 90' : '130, 240, 190'})` : 'rgba(60, 40, 40, 0.8)'; c.beginPath(); c.roundRect(x - 26 + i * 28, d.y + z * 0.5, 24, 7, 3); c.fill(); }
  }
}
// A closing bracket over a dome something is heading for.
function bracket(d, k) {
  const r = domeSize() * (0.95 - 0.3 * k); c.save(); c.translate(d.x, d.y); c.strokeStyle = `rgba(${RED}, ${0.4 + 0.6 * k})`; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) { c.rotate(tau / 4); c.beginPath(); c.moveTo(r * 0.45, r * 0.7); c.lineTo(r * 0.7, r * 0.7); c.lineTo(r * 0.7, r * 0.45); c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------------------
// Skimmers and Burrowers (kept with the rest of the targets)
// ---------------------------------------------------------------------------
const foe = (o) => ({ w11: true, vx: 0, speed: 0, hits: 0, isDestroyed: false, hitFlashTime: 0, rotation: 0, rotationSpeed: 0, width: o.size, height: o.size, t: 0, ghost: true, ...o });
const HIGH = 1.9, DIG = 2.5;
function addSkim(dome = null) { const W = canvas.width, x = dome ? clamp(dome.x + rand(-0.2, 0.2) * W, 90, W - 90) : rand(0.16, 0.84) * W; G.asteroids.push(foe({ kind: 'skim', x, y: -70, x0: x, radius: 44, size: 132, maxHits: 4, stage: 'high', dome, ph: rand(0, 6) })); }
function addBurrow(dome) { const x = clamp(dome.x + rand(-0.28, 0.28) * canvas.width, 70, canvas.width - 70); G.asteroids.push(foe({ kind: 'burrow', x, y: -40, x0: x, radius: 42, size: 118, maxHits: 5, stage: 'dig', dome, trail: [] })); }
export function updateW11Object(a, dt) {
  const s = dt / 60, H = canvas.height, m = G.w11; a.t += s; if (!m) { a.isDestroyed = true; return; }
  if (a.dome && a.dome.hp <= 0) a.dome = litDomes(m)[0] || null;
  if (a.kind === 'skim') {
    if (a.stage === 'high') {
      const k = Math.min(1, a.t / HIGH); a.y = -70 + (H * 0.2 + 70) * ease(k); a.x = a.x0 + Math.sin(a.t * 2 + a.ph) * 34; a.rotation = Math.cos(a.t * 2 + a.ph) * 0.14;
      if (k >= 1) { a.stage = 'dive'; a.ghost = false; chime('rapid'); const tx = a.dome ? a.dome.x : aimX(), ty = a.dome ? a.dome.y : H * 0.86, v = 7.2 + Math.min(2, m.t / 30), L = Math.hypot(tx - a.x, ty - a.y); a.vx = clamp((tx - a.x) / L * v, -3.6, 3.6); a.speed = v; if (!a.dome) fireEnemyShot(a.x, a.y + 40, 0, 6, 'red'); }
    } else { a.rotation = -a.vx * 0.05; if (a.dome && a.y > a.dome.y - 60) { hitDome(m, a.dome); a.isDestroyed = true; m.gone = (m.gone || 0) + 1; } }
  } else {
    const tx = a.dome ? a.dome.x : a.x;
    if (a.stage === 'dig') {
      const k = Math.min(1, a.t / DIG); a.y = -40 + (H * 0.36 + 40) * k; a.x = a.x0 + Math.sin(k * 7) * 26; a.trail.push([a.x, a.y]); if (a.trail.length > 46) a.trail.shift();
      if (k >= 1) { a.stage = 'rise'; a.t = 0; createExplosion(a.x, a.y, 60, 34, 18); }
    } else if (a.stage === 'rise') { if (a.t > 0.45) { a.stage = 'crawl'; a.ghost = false; } }
    else { const v = 3.1 + Math.min(1.2, m.t / 40); a.y += v * dt; a.x += clamp(tx - a.x, -2.4, 2.4) * dt; a.rotation = Math.sin(a.t * 16) * 0.08; if (a.dome && a.y > a.dome.y - 70) { hitDome(m, a.dome); a.isDestroyed = true; m.gone = (m.gone || 0) + 1; } }
  }
}
// The Skimmer's own outline as a soft shadow on the ground.
let cast = null;
function castShadow(x, y, w, a) {
  const img = W11.skim; if (!cast) { if (!img.naturalWidth) return; cast = document.createElement('canvas'); cast.width = 200; cast.height = 200; const g = cast.getContext('2d'); g.shadowColor = 'rgba(10, 2, 6, 1)'; g.shadowBlur = 14; g.shadowOffsetX = 400; g.drawImage(img, 30 - 400, 30, 140, 140); }
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(Math.PI); c.drawImage(cast, -w, -w * 0.72, w * 2, w * 1.44); c.restore();
}
const shade = (x, y, w, a) => { c.save(); c.globalAlpha = a; c.fillStyle = '#12060a'; c.beginPath(); c.ellipse(x, y, w, w * 0.34, 0, 0, tau); c.fill(); c.restore(); };
export function drawW11Object(a) {
  if (a.kind === 'skim') {
    if (a.stage === 'high') {                                // Two shadows, closing. They meet as it dives.
      const k = Math.min(1, a.t / HIGH), gap = 150 * (1 - ease(k)), y = a.y + 210 - 60 * k;
      for (const q of [-1, 1]) { glow(a.x + q * gap, y, 84, k > 0.7 ? RED : CORAL, 0.14 + 0.26 * k); castShadow(a.x + q * gap, y, 86, 0.85); }
      picture(W11.skim, a.x, a.y, a.size * 1.12, Math.PI + a.rotation, 0.6);
      return;
    }
    glow(a.x, a.y, 92, RED, 0.5); picture(W11.skim, a.x, a.y, a.size, Math.PI + a.rotation);
  } else {
    if (a.trail && a.stage === 'dig') {                      // The wake: a furrow of dust, widest at its head.
      const z = 290 + 8 * Math.sin(a.t * 13), sway = Math.cos(Math.min(1, a.t / DIG) * 7) * 0.2;   // Something tunneling: its mound, dust trailing behind.
      glow(a.x, a.y, 92, RED, 0.35 + 0.2 * Math.sin(a.t * 12));
      c.save(); c.translate(a.x + Math.sin(a.t * 40) * 1.5, a.y); c.rotate(-sway); if (W11.mound.naturalWidth) c.drawImage(W11.mound, -z / 2, -z * 0.84, z, z); c.restore();
      return;
    }
    const up = a.stage === 'rise' ? Math.min(1, a.t / 0.45) : 1;
    glow(a.x, a.y, 84, RED, 0.42); picture(W11.burrow, a.x, a.y, a.size * (0.5 + 0.5 * up), a.rotation, 0.4 + 0.6 * up);
  }
  if (a.hitFlashTime > 0) { a.hitFlashTime--; c.save(); c.globalCompositeOperation = 'lighter'; picture(W11[a.kind], a.x, a.y, a.size, a.kind === 'skim' ? Math.PI + a.rotation : a.rotation, 0.6); c.restore(); }
}
const raiders = () => G.asteroids.filter((a) => a.w11 && !a.isDestroyed).length;

// ---------------------------------------------------------------------------
// Level rules, every frame
// ---------------------------------------------------------------------------
export function beginW11(level) {
  const l = levelConfig(level);
  G.w11 = l.w11 || l.boss === 'walker' ? { kind: l.w11 || 'boss', t: 0, domes: [], next: 1.2, clear: 0, filterIn: 6, arches: [], got: 0, cells: 3, rover: canvas.width / 2, wave: 1, queue: [], resting: 1.5, retry: 0, gone: 0 } : null;
  G.interceptUntil = 0; G.interceptLeft = 0;
  if (!G.w11) return;
  if (G.w11.kind === 'front' || G.w11.kind === 'city') layDomes(G.w11);
  if (G.w11.kind === 'boss') layDomes(G.w11, 330);
  if (G.w11.kind === 'city') fillWave(G.w11);
}
export const clearDust = () => { if (G.w11) G.w11.clear = 6; };
export function runW11(s) {
  drone(s);
  const m = G.w11; if (!m) return;
  const l = cfg(), W = canvas.width, H = canvas.height; m.t += s;
  if (m.kind === 'boss') return;
  haze(m, s, m.kind === 'front' ? 0.62 : 0.26);
  if (m.retry > 0) { m.retry -= s; drawDomes(m, s); if (m.retry <= 0) again(m, l); return; }
  ({ skim: runSkim, front: runFront, convoy: runConvoy, city: runCity })[m.kind](m, l, s, W, H);
  if (l.filterEvery && s > 0) { m.filterIn -= s; if (m.filterIn <= 0 && G.powerups.length < 3) { m.filterIn = l.filterEvery; G.powerups.push({ kind: 'filter', x: rand(0.2, 0.8) * W, y: -40, t: 0 }); } }
}
// Dust, always behind the action. A Filter thins it for a while.
function haze(m, s, strong) {
  m.clear = Math.max(0, m.clear - s); m.thick = (m.thick ?? strong) + ((m.clear > 0 ? strong * 0.12 : strong) - (m.thick ?? strong)) * Math.min(1, s * 3);
  const W = canvas.width, H = canvas.height; c.save();
  for (let i = 0; i < 7; i++) {
    const r = W * (0.42 + 0.12 * (i % 3)), x = ((i * 0.37 + m.t * (0.035 + 0.012 * (i % 4))) % 1.5 - 0.25) * W, y = H * (0.16 + 0.11 * i) + Math.sin(m.t * 0.6 + i * 2) * 26;
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${DUST}, ${0.34 * m.thick})`); g.addColorStop(1, `rgba(${DUST}, 0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.restore();
}
function runSkim(m, l, s) {
  if (s <= 0) return; m.next -= s;
  const want = Math.min(3, 1 + Math.floor(G.asteroidsDestroyed / 4));
  if (m.next <= 0 && raiders() < Math.min(want, l.goal.destroy - G.asteroidsDestroyed)) { addSkim(); m.next = 1.1; }
}
const aimed = () => { for (const a of G.asteroids) if (a.w11 && a.dome && !a.isDestroyed) bracket(a.dome, a.stage === 'dig' ? Math.min(1, a.t / DIG) * 0.6 : a.stage === 'high' ? Math.min(1, a.t / HIGH) * 0.6 : 1); };
// 52: hold two domes while Burrowers come out of the storm.
function runFront(m, l, s) {
  drawDomes(m, s); aimed(); if (s <= 0) return;
  m.next -= s; if (m.next <= 0 && raiders() < 4) { const lit = litDomes(m); addBurrow(lit[Math.floor(Math.random() * lit.length)]); m.next = Math.max(1.5, 2.9 - m.t * 0.03); }
  if (litDomes(m).length < 2) lost(m, 'TOO MANY DARK  ·  HOLD THE LINE AGAIN');
}
// The objective starts over: the raiders scatter, and the lights come back on.
function lost(m, text) { m.retry = 2; pop11(canvas.width / 2, canvas.height * 0.45, text, 28, 2.2, RED); for (const a of G.asteroids) if (a.w11) { a.isDestroyed = true; createExplosion(a.x, a.y, 40, 20, 14); } }
function again(m, l) { layDomes(m); m.next = 1; m.t = 0; if (m.kind === 'front') G.surviveLeft = l.goal.survive; if (m.kind === 'city') fillWave(m); }
// 53: three arches for the convoy, with Skimmers on the way.
function runConvoy(m, l, s, W, H) {
  const open = hull() * 0.95, z = open * 2 / 0.46, last = m.arches[m.arches.length - 1];
  if (s > 0 && m.got < l.goal.arches && (!last || last.y > H * 1.05) && m.t > 1.5) {
    const side = m.made = (m.made || 0) + 1; m.arches.push({ y: -z * 0.5, home: W * [0.28, 0.7, 0.4, 0.66, 0.3][side % 5], ph: rand(0, 6), done: false }); m.next = 1.2; m.raid = 2;
  }
  m.arches = m.arches.filter((a) => {
    a.y += l.scroll * s * 60; a.x = clamp(a.home + Math.sin(m.t * 0.9 + a.ph) * W * 0.09, open + 10, W - open - 10);
    // Walls of dust either side; the way through is lit blue.
    c.save(); const g = c.createLinearGradient(0, a.y - 70, 0, a.y + 70); g.addColorStop(0, `rgba(${DUST}, 0)`); g.addColorStop(0.5, `rgba(${DUST}, 0.85)`); g.addColorStop(1, `rgba(${DUST}, 0)`); c.fillStyle = g; c.fillRect(0, a.y - 70, a.x - open, 140); c.fillRect(a.x + open, a.y - 70, W, 140); c.restore();
    for (const q of [-1, 1]) for (let x = a.x + q * (open + z * 0.34); x > -90 && x < W + 90; x += q * 165) picture(W11.wall, x, a.y, 190, 0, 0.95);
    c.save(); c.globalCompositeOperation = 'lighter'; const b = c.createLinearGradient(0, a.y - 260, 0, a.y + 260); b.addColorStop(0, `rgba(${BLUE}, 0)`); b.addColorStop(0.5, `rgba(${BLUE}, ${a.done ? 0.1 : 0.34})`); b.addColorStop(1, `rgba(${BLUE}, 0)`); c.fillStyle = b; c.fillRect(a.x - open * 0.8, a.y - 260, open * 1.6, 520); c.restore();
    picture(W11.arch, a.x, a.y, z);
    if (!a.done && a.y > G.targetY) {
      a.done = true; m.route = a.x;
      if (Math.abs(G.targetX - a.x) < open && !G.wreck) {
        m.got++; addScore(250, G.targetX, G.targetY - 90); chime('surge'); G.charge = Math.min(1, (G.charge || 0) + 0.25); pop11(a.x, G.targetY - 150, `ARCH ${m.got} / ${l.goal.arches}`, 32, 1.6, BLUE);
        if (m.got >= l.goal.arches) {
          if (saveArtifact(11)) pop11(W / 2, H * 0.42, 'DUSK PRISM FOUND', 34, 2.6, BLUE);
          if (m.cells >= 3) { saveFeat('allLightsOn'); pop11(W / 2, H * 0.5, 'ALL LIGHTS ON: EVERY CELL SAVED', 27, 2.6); }
          G.levelDone = true;
        }
      } else { m.cells--; chime('shield'); pop11(W / 2, G.targetY - 150, m.cells > 0 ? `MISSED  ·  ${m.cells} ${m.cells === 1 ? 'CELL' : 'CELLS'} LEFT` : 'OUT OF POWER  ·  FROM THE TOP', 28, 2, RED); if (m.cells <= 0) { m.cells = 3; m.got = 0; } }
    }
    return a.y < H + z * 0.6;
  });
  // The convoy, following the light.
  const near = m.arches.find((a) => !a.done); m.rover += clamp((near && near.y > 0 ? near.x : m.route ?? W / 2) - m.rover, -2.6, 2.6) * s * 60;
  for (const i of [0, 1]) { const x = m.rover + Math.sin(m.t * 3 + i) * 4, y = H - 96 + i * 78; shade(x, y + 12, 34, 0.5); picture(W11.rover, x, y, 92, 0, 0.95); }
  if (s > 0 && m.raid > 0 && raiders() < 2) { m.next -= s; if (m.next <= 0) { addSkim(); m.raid--; m.next = 1.4; } }
}
// 54: two waves on three districts.
function fillWave(m) { m.queue = m.wave === 1 ? ['burrow', 'skim', 'burrow', 'skim', 'burrow', 'skim', 'burrow', 'skim'] : ['skim', 'burrow', 'skim', 'burrow', 'burrow', 'skim', 'burrow', 'skim', 'burrow', 'skim', 'burrow', 'burrow']; m.next = 1.4; m.said = false; }
function runCity(m, l, s, W, H) {
  drawDomes(m, s); aimed();
  if (!m.said) { m.said = true; pop11(W / 2, H * 0.4, `WAVE ${m.wave} OF ${l.goal.waves}`, 36, 1.8); }
  // A damaged district opens its service ring, once.
  for (const d of m.domes) if (d.hp > 0 && d.hp < HP && !d.fixed) {
    const y = H * 0.6, z = 170 + 8 * Math.sin(m.t * 5); glow(d.x, y, 110, '120, 255, 150', 0.35); picture(W11.ring, d.x, y, z, m.t * 0.6); dotted(d.x, y + 80, d.x, d.y - 70, '120, 255, 150', 0.6);
    if (s > 0 && !G.wreck && Math.hypot(G.targetX - d.x, G.targetY - y) < 78) { d.hp = HP; d.fixed = true; chime('life'); pop11(d.x, y - 100, 'DOME REPAIRED', 28, 1.6, '130, 255, 170'); }
  }
  if (s <= 0) return; m.next -= s;
  if (m.next <= 0 && m.queue.length && raiders() < (m.wave === 1 ? 2 : 3)) { const lit = litDomes(m), d = lit[Math.floor(Math.random() * lit.length)]; if (d) (m.queue.shift() === 'skim' ? addSkim : addBurrow)(d); m.next = m.wave === 1 ? 1.7 : 1.2; }
  if (!litDomes(m).length) { lost(m, 'THE CITY IS DARK  ·  WAVE ' + m.wave + ' AGAIN'); return; }
  if (!m.queue.length && !raiders()) { if (m.wave >= l.goal.waves) { G.levelDone = true; m.queue = ['wait']; m.next = 99; } else { m.wave++; fillWave(m); chime('life'); } }
}

// ---------------------------------------------------------------------------
// Interceptor (Mark XI): one drone, three catches.
// ---------------------------------------------------------------------------
function drone(s) {
  const now = performance.now(); if (!(G.interceptUntil > now) || !(G.interceptLeft > 0)) return;
  const a = now / 420, x = G.targetX + Math.cos(a) * 104, y = G.targetY + Math.sin(a) * 78 - 20;
  G.interceptCool = Math.max(0, (G.interceptCool || 0) - s);
  if (s > 0 && G.interceptCool <= 0) {
    const close = (q, r) => Math.hypot(q.x - G.targetX, q.y - G.targetY) < r;
    const shot = G.enemyShots.findIndex((q) => close(q, 190)), shell = G.bossAsteroid?.shell, ally = shell && shell.y > canvas.height * 0.5 ? shell : null;
    const raider = shot < 0 && !ally && G.asteroids.find((q) => !q.isDestroyed && !q.ghost && q.radius < 60 && close(q, 200));
    const hit = ally || (shot >= 0 ? G.enemyShots[shot] : raider);
    if (hit) {
      if (ally) ally.hits = 99; else if (shot >= 0) G.enemyShots.splice(shot, 1); else { raider.isDestroyed = true; if (!G.goalKind || raider.kind === G.goalKind) G.asteroidsDestroyed++; addScore(40, raider.x, raider.y); }
      createExplosion(hit.x, hit.y, 40, 24, 14); G.interceptLeft--; G.interceptCool = 0.28; G.interceptZap = { x: hit.x, y: hit.y, t: 0.2 }; chime('rapid');
    }
  }
  glow(x, y, 46, CORAL, 0.6); const img = shipImages[10]; if (img?.naturalWidth) c.drawImage(img, x - 19, y - 24, 38, 48);
  for (let i = 0; i < G.interceptLeft; i++) { c.fillStyle = `rgb(${CORAL})`; c.beginPath(); c.arc(G.targetX - 18 + i * 18, G.targetY + shipSize().h * 0.66, 5, 0, tau); c.fill(); }
  const z = G.interceptZap; if (z && z.t > 0) { z.t -= s || 0.016; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${CORAL}, ${z.t * 5})`; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); c.lineTo(z.x, z.y); c.stroke(); c.restore(); }
}
export function w11Counter() {
  const m = G.w11, l = cfg(); if (!m || m.kind === 'boss') return null;
  if (m.kind === 'skim') return [`Skimmers: ${Math.min(G.asteroidsDestroyed, l.goal.destroy)}/${l.goal.destroy}`, '', false];
  if (m.kind === 'front') return [`Survive: ${Math.max(0, Math.ceil(G.surviveLeft))}`, `DOMES ${litDomes(m).length}/3`, litDomes(m).length < 3];
  if (m.kind === 'convoy') return [`Arches: ${m.got}/${l.goal.arches}`, `CELLS ${m.cells}`, m.cells < 2];
  return [`Wave: ${m.wave}/${l.goal.waves}`, `DOMES ${litDomes(m).length}/3`, litDomes(m).length < 2];
}
