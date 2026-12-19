// World 9, The Graveyard: its wrecks, enemies and level rules.
//   Hulks and broken cruisers: solid, each half tumbling about its own center.
//   Striped tanks: the first hit (auto-fire never stops) starts a fixed 1.2 s
//     fuse and shows the blast's full size. Get clear, or behind something
//     solid. (Shots pass over them until they're well into view.) Blasts light other tanks' fuses, never an instant chain.
//   Seal: the next tank you hit is contained, no blast.
//   Scavengers: flash as they let go of a dead satellite, drift toward your
//     lane, then dive in a straight line.
//   Harpoons: mark a line, then haul a solid plate along it. Shoot the drone
//     and the plate just coasts.
// Ghost Buoy (Mark IX): for 5 seconds anything that aims, aims at the buoy.
import { packImage } from './packart.js?v=202612200700';
import { G } from './state.js?v=202612200700';
import { canvas, ctx as c } from './canvas.js?v=202612200700';
import { levelConfig } from './levels/index.js?v=202612200700';
import { chime } from './sfx.js?v=202612200700';
import { shipSize } from './ship.js?v=202612200700';
import { art, powerupImages } from './art.js?v=202612200700';
import { saveArtifact, saveFeat, addScore } from './progress.js?v=202612200700';
import { hurtRocket } from './asteroids.js?v=202612200700';
import { createExplosion } from './effects.js?v=202612200700';
import { crashInto, addPieces, castBeam, dotted, drawPiece, shotsHitPieces, solidHit } from './w8.js?v=202612200700';

const dir = '/space-game/beta/artwork/w9/', tau = Math.PI * 2;
const LILAC = '206, 172, 239', ORANGE = '255, 140, 50', RED = '255, 80, 80';
const load = (name) => packImage(9, `${dir}${name}.webp`);
export const W9 = Object.fromEntries(Object.entries({ ribL: 'w9-rib-l', ribR: 'w9-rib-r', bowL: 'w9-bow-l', bowR: 'w9-bow-r', plate: 'w9-bulkhead', scav: 'w9-scavenger', harpoon: 'w9-harpoon', tank: 'w9-striped-tank', seal: 'w9-seal',
  recorder: 'w9-recorder', tape: 'w9-flight-tape', ring: 'w9-scan-pulse', hook: 'w9-hook', cable: 'w9-cable', winch: 'w9-winch', shellL: 'w9-shell-l', shellR: 'w9-shell-r', wedge: 'w9-blast-wedge', boss: 'boss-9' }).map(([k, f]) => [k, load(f)]));
powerupImages.seal = W9.seal;
addPieces(dir, { ribL: 'w9-rib-l.png', ribR: 'w9-rib-r.png', bowL: 'w9-bow-l.png', bowR: 'w9-bow-r.png', plate: 'w9-bulkhead.png' }, W9);
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const cfg = () => levelConfig(G.currentLevel), hull = () => shipSize().w;
const safe = () => performance.now() < (G.safeUntil || 0);
export const pop9 = (x, y, text, size = 30, t = 1.5, rgb = LILAC) => G.popups.push({ x, y, text, t, size, color: `rgb(${rgb})`, glow: 'rgb(140, 90, 200)' });
// Where aimed attacks aim: the ship, or the Ghost Buoy while it's out.
export const decoy = () => (G.buoy && performance.now() < G.buoy.until ? G.buoy : null);
export const aimX = () => (decoy() || { x: G.targetX }).x;
export const aimY = () => (decoy() || { y: G.targetY }).y;
const pic = (img, x, y, size, rot = 0, a = 1) => { if (!img.naturalWidth) return; const h = size * img.naturalHeight / img.naturalWidth; c.save(); c.globalAlpha = a; c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(img, -size / 2, -h / 2, size, h); c.restore(); };
export const picture = pic;
export const glow9 = (x, y, r, rgb, a) => { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb}, ${a})`); g.addColorStop(1, `rgba(${rgb}, 0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, tau); c.fill(); c.restore(); };

// ---------------------------------------------------------------------------
// Tanks
// ---------------------------------------------------------------------------
const FUSE = 1.2, BLAST = 215;
function addTank(x, y, vx = 0) { G.w9.tanks.push({ x, y, vx, rot: rand(-0.4, 0.4), spin: rand(-0.3, 0.3), fuse: 0 }); }
function runTanks(m, s, scroll, solid) {
  const H = canvas.height;
  m.tanks = m.tanks.filter((t) => {
    t.x += t.vx * s * 60; t.y += scroll * (t.fuse ? 0.35 : 1); t.rot += t.spin * s;
    if (!t.fuse && s > 0) {
      const hit = t.y > canvas.height * 0.2 && G.laserPositions.find((l) => l.y > 0 && Math.hypot(l.x - t.x, l.y - t.y) < 42);
      if (hit) light(t);
    }
    if (!t.sealed && t.y > canvas.height * 0.2) G.laserPositions = G.laserPositions.filter((l) => { if (Math.hypot(l.x - t.x, l.y - t.y) > 42) return true; createExplosion(l.x, l.y, 5, 3, 7); return false; });
    if (t.fuse > 0) {
      t.fuse -= s; const k = 1 - Math.max(0, t.fuse) / FUSE;
      // The footprint, at its full size from the first moment, filling as the fuse burns.
      c.save(); c.globalAlpha = 0.9; c.strokeStyle = `rgba(${ORANGE}, 0.95)`; c.lineWidth = 5; c.setLineDash([22, 14]); c.lineDashOffset = -performance.now() / 25; c.beginPath(); c.arc(t.x, t.y, BLAST, 0, tau); c.stroke(); c.setLineDash([]);
      const g = c.createRadialGradient(t.x, t.y, 0, t.x, t.y, BLAST * Math.max(0.05, k)); g.addColorStop(0, `rgba(${RED}, 0)`); g.addColorStop(0.6, `rgba(${ORANGE}, 0.08)`); g.addColorStop(0.95, `rgba(${ORANGE}, 0.5)`); g.addColorStop(1, `rgba(${ORANGE}, 0)`); c.fillStyle = g; c.beginPath(); c.arc(t.x, t.y, BLAST * k, 0, tau); c.fill(); c.restore();
      if (t.fuse <= 0) { boom(t, m, solid); return false; }
    }
    const shake = t.fuse > 0 ? Math.sin(performance.now() / 14) * 4 : 0;
    glow9(t.x, t.y, 74, t.sealed ? '120, 255, 200' : ORANGE, t.fuse > 0 ? 0.6 : 0.22);
    pic(W9.tank, t.x + shake, t.y, 112, t.rot);
    if (t.sealed) { t.sealed -= s; pic(W9.seal, t.x, t.y, 130, 0, 0.9); if (t.sealed <= 0) { createExplosion(t.x, t.y, 30, 16, 12); return false; } }
    else if (s > 0 && !safe() && Math.hypot(G.targetX - t.x, (G.targetY - t.y) * 0.85) < 66) { hurtRocket(15); createExplosion(t.x, t.y, 40, 30, 16); return false; }
    return t.y < H + 120 && t.x > -160 && t.x < canvas.width + 160;
  });
}
function light(t) {
  if (t.sealed) return;
  if (G.w9.seals > 0) { G.w9.seals--; t.sealed = 0.9; chime('shield'); pop9(t.x, t.y - 90, 'CONTAINED', 26); return; }
  t.fuse = FUSE; chime('rapid');
}
function boom(t, m, solid) {
  m.ruptured = true; createExplosion(t.x, t.y, 120, 70, 26); createExplosion(t.x, t.y, 60, 40, 14); G.shake = Math.max(G.shake || 0, 14);
  m.flashes.push({ x: t.x, y: t.y, t: 0 });
  const d = Math.hypot(G.targetX - t.x, G.targetY - t.y);
  if (d < BLAST - 10 && !covered(t.x, t.y, solid)) hurtRocket(18);
  for (const o of m.tanks) if (o !== t && !o.fuse && Math.hypot(o.x - t.x, o.y - t.y) < BLAST + 30) light(o);   // Lit, with a full fuse of its own.
  for (const a of G.asteroids) if (!a.isDestroyed && Math.hypot(a.x - t.x, a.y - t.y) < BLAST) { a.isDestroyed = true; createExplosion(a.x, a.y, 30, 20, 14); addScore(60, a.x, a.y); if (a.kind === 'scav') G.asteroidsDestroyed++; }
}
// Is something solid between here and the ship?
export function covered(x, y, solid) {
  const d = Math.hypot(G.targetX - x, G.targetY - y), [ex, ey] = castBeam(x, y, Math.atan2(G.targetY - y, G.targetX - x), d, solid);
  return Math.hypot(ex - x, ey - y) < d - 25;
}

// ---------------------------------------------------------------------------
// Scavengers and Harpoons
// ---------------------------------------------------------------------------
const foe = (o) => ({ w9: true, vx: 0, speed: 0, hits: 0, isDestroyed: false, hitFlashTime: 0, rotation: 0, rotationSpeed: 0, width: o.size, height: o.size, t: 0, ...o });
export function addScav(x, y, host = null) { const a = foe({ kind: 'scav', x, y, radius: 36, size: 104, maxHits: 4, stage: 'hold', wait: 1.3, host }); G.asteroids.push(a); return a; }
export function updateW9Object(a, dt) {
  const s = dt / 60; a.t += s;
  if (a.kind === 'scav') {
    if (a.stage === 'hold') {
      if (a.host) { a.x = a.host.x + 34; a.y = a.host.y + 30; }
      if (a.y > 70) a.wait -= s;
      a.rotation = Math.PI * 0.35 + Math.sin(a.t * 3) * 0.1;
      if (a.wait <= 0) { a.stage = 'drift'; a.wait = 1; a.lane = aimX(); a.host = null; }
    } else if (a.stage === 'drift') {
      a.wait -= s; a.x += clamp(a.lane - a.x, -4.2, 4.2) * dt; a.y += 0.9 * dt; a.rotation = Math.PI / 2;
      if (a.wait <= 0) { a.stage = 'dive'; a.vx = 0; a.speed = 10; chime('rapid'); }
    }
  } else if (a.kind === 'harpoon') {
    const p = a.plate;
    a.rotation = a.side < 0 ? 0 : Math.PI;
    if (a.stage === 'enter') { a.x += (a.homeX - a.x) * Math.min(1, 0.08 * dt); a.wait -= s; a.y += clamp(clamp(aimY(), canvas.height * 0.3, canvas.height * 0.82) - a.y, -3.5, 3.5) * dt; if (a.wait <= 0) { a.stage = 'mark'; a.wait = 1.4; } }
    else if (a.stage === 'mark') { a.wait -= s; if (a.wait <= 0) { a.stage = 'pull'; a.plate = { key: 'plate', x: a.side < 0 ? canvas.width + 110 : -110, y: a.y, k: 0.2, rot: 0.001, vx: a.side * 5.4, vy: 0, spin: rand(-0.5, 0.5) }; G.w9.plates.push(a.plate); chime('surge'); } }
    else if (a.stage === 'pull' && p && Math.abs(p.x - a.x) < 130) { a.stage = 'leave'; }
    else if (a.stage === 'leave') { a.x += a.side * 5 * dt; if (a.x < -120 || a.x > canvas.width + 120) a.isDestroyed = true; }
  }
}
export function drawW9Object(a) {
  const img = W9[a.kind];
  if (a.kind === 'scav') {
    if (a.stage === 'hold') glow9(a.x, a.y, 70 + 30 * Math.max(0, 1 - a.wait), '255, 230, 160', Math.max(0.15, 0.9 - a.wait) * (0.6 + 0.4 * Math.sin(a.t * 26)));   // The flash before it lets go.
    if (a.stage === 'drift') dotted(a.x, a.y + 40, a.x, canvas.height, RED, 0.3 + 0.6 * (1 - a.wait));
  }
  if (a.kind === 'harpoon') {
    if (a.stage === 'mark') dotted(a.x, a.y, a.side < 0 ? canvas.width : 0, a.y, RED, 0.5 + 0.5 * (1 - a.wait / 1.4));
    if (a.stage === 'pull' && a.plate) cable(a.x, a.y, a.plate.x, a.plate.y);
  }
  glow9(a.x, a.y, a.size * 0.7, a.stage === 'dive' || a.stage === 'mark' || a.stage === 'pull' ? RED : LILAC, 0.35);
  pic(img, a.x, a.y, a.size, a.rotation);
  if (a.hitFlashTime > 0) { a.hitFlashTime--; c.save(); c.globalCompositeOperation = 'lighter'; pic(img, a.x, a.y, a.size, a.rotation, 0.6); c.restore(); }
}
export function cable(x1, y1, x2, y2, rgb = '190, 180, 200') {
  c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(20, 14, 30, 0.9)'; c.lineWidth = 13; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = `rgb(${rgb})`; c.lineWidth = 7; c.stroke(); c.strokeStyle = 'rgba(90, 70, 110, 0.9)'; c.lineWidth = 7; c.setLineDash([5, 11]); c.stroke(); c.restore();
}
// Plates on the move: solid until they leave the screen.
export function runPlates(m, s, scroll) {
  m.plates = m.plates.filter((p) => {
    p.px = p.x; p.py = p.y; p.x += p.vx * s * 60; p.y += scroll * 0.4 + (p.vy || 0) * s * 60; p.rot = (p.rot || 0.001) + p.spin * s;
    drawPiece(p); m.solid.push(p);
    return p.x > -260 && p.x < canvas.width + 260 && p.y < canvas.height + 200;
  });
}

// ---------------------------------------------------------------------------
// Level rules, every frame
// ---------------------------------------------------------------------------
export function beginW9(level) {
  const l = levelConfig(level);
  G.w9 = l.w9 || l.boss === 'undertaker' ? { kind: l.w9 || 'boss', t: 0, wrecks: [], tanks: [], plates: [], sats: [], flashes: [], solid: [], made: 0, passed: 0, seals: 0, sealIn: 5, tankIn: 4, scavIn: 2.5, harpIn: 3, ruptured: false, scans: 0, rec: null, exit: null, lives: G.lives } : null;
  G.buoy = null;
}
export const addSeal = () => { if (G.w9) G.w9.seals = 1; };
export function runW9(s) {
  drawBuoy();
  const m = G.w9; if (!m) return;
  const l = cfg(), scroll = (l.scroll || 2) * s * 60, W = canvas.width;
  m.t += s; m.solid = [];
  if (m.kind !== 'boss') {
    if (!l.mix) { c.fillStyle = 'rgba(4, 2, 12, 0.2)'; c.fillRect(0, 0, W, canvas.height); }
    if (m.kind === 'watch') runWatch(m, l, s, scroll);
    if (m.kind === 'split') runSplit(m, l, s, scroll);
    if (m.kind === 'signal') runSignal(m, l, s, scroll);
    if (m.kind === 'chain') runChain(m, l, s, scroll);
    if (l.sealEvery && s > 0) { m.sealIn -= s; if (m.sealIn <= 0 && G.powerups.length < 3) { m.sealIn = l.sealEvery; G.powerups.push({ kind: 'seal', x: rand(0.25, 0.75) * W, y: -40, t: 0 }); } }
    runPlates(m, s, scroll);
    runTanks(m, s, scroll, m.solid);
    shotsHitPieces(m.solid); if (l.mix) crashInto(m.solid);
    const hit = s > 0 && m.solid.find(solidHit);
    if (hit) { if (safe()) { if (G.safeUntil !== Infinity) G.safeUntil = Math.max(G.safeUntil, performance.now() + 350); } else { if (hit.wreck) hit.wreck.credit = false; hurtRocket(15); } }
    if (m.seals > 0) { pic(W9.seal, G.targetX, G.targetY + shipSize().h * 0.72, 44, m.t); }
    G.w8ShipX = G.targetX; G.w8ShipY = G.targetY;
  }
  m.flashes = m.flashes.filter((f) => { f.t += s || 0.016; const k = f.t / 0.5; if (k > 1) return false; glow9(f.x, f.y, BLAST * (0.5 + k * 0.6), '255, 220, 170', (1 - k) * 0.9); c.save(); c.strokeStyle = `rgba(255, 220, 180, ${1 - k})`; c.lineWidth = 10 * (1 - k) + 1; c.beginPath(); c.arc(f.x, f.y, BLAST * k, 0, tau); c.stroke(); c.restore(); return true; });
}
function moveWreck(w, s, scroll) {
  w.y += scroll; w.age = (w.age || 0) + s;
  w.parts.forEach((p) => { p.px = p.x ?? w.x; p.py = p.y ?? w.y; p.x = p.ox + (p.sway ? Math.sin(w.age * p.sway + p.ph) * p.amp : 0); p.y = w.y + (p.dy || 0); p.rot = (p.base || 0) + Math.sin(w.age * p.rate + p.ph) * p.tumble || 0.001; p.wreck = w; drawPiece(p); G.w9.solid.push(p); });
}
function pass(m, l, w, size) {
  if (w.passed || w.y < G.targetY + size) return false;
  w.passed = true;
  if (!w.credit || G.wreck) { if (!l.mix) pop9(canvas.width / 2, G.targetY - 130, 'ONE MORE', 26); return false; }
  m.passed++; chime('rapid'); addScore(150, G.targetX, G.targetY - 90); G.charge = Math.min(1, (G.charge || 0) + 0.2);
  return true;
}
// 41: single hulks drifting past, Scavengers on dead satellites, a few tanks.
function runWatch(m, l, s, scroll) {
  const W = canvas.width, H = canvas.height, last = m.wrecks[m.wrecks.length - 1];
  if (s > 0 && (l.mix || m.passed < l.goal.pass) && (!last || last.y > H * (l.mix ? 0.8 : 0.5)) && (!l.mix || m.t > 4)) {
    const side = m.made++ % 2 ? 1 : -1, big = Math.min(0.36, W / 2000);
    m.wrecks.push({ y: -230, credit: true, parts: [{ key: side < 0 ? (m.made % 3 ? 'bowL' : 'ribL') : (m.made % 3 ? 'bowR' : 'ribR'), ox: side < 0 ? W * 0.2 : W * 0.8, k: big, rate: 0.5, ph: rand(0, 6), tumble: 0.28, sway: 0.4, amp: 18 }] });
    if (m.made > 1 && !l.mix) addTank(side < 0 ? W * 0.74 : W * 0.26, -420);
  }
  m.wrecks = m.wrecks.filter((w) => { moveWreck(w, s, scroll); if (pass(m, l, w, 190) && !l.mix) pop9(W / 2, G.targetY - 130, `HULK ${Math.min(m.passed, l.goal.pass)} / ${l.goal.pass}`, 32); return w.y < H + 260; });
  satellites(m, s, scroll, !l.mix && G.asteroidsDestroyed < l.goal.kills);
  if (s > 0 && !l.mix && m.passed >= l.goal.pass && G.asteroidsDestroyed >= l.goal.kills) G.levelDone = true;
}
function satellites(m, s, scroll, more) {
  const W = canvas.width;
  if (more && s > 0) { m.scavIn -= s; if (m.scavIn <= 0) { m.scavIn = 4.2; const q = { x: rand(0.2, 0.8) * W, y: -70, rot: rand(-0.6, 0.6) }; m.sats.push(q); addScav(q.x, q.y, q); } }
  m.sats = m.sats.filter((q) => { q.y += scroll * 0.9; q.rot += 0.004 * s * 60; pic(art.satellite, q.x, q.y, 120, q.rot, 0.55); return q.y < canvas.height + 120; });
}
// 42: cruisers snapped in two. The gap between the halves moves.
function runSplit(m, l, s, scroll) {
  const W = canvas.width, H = canvas.height, last = m.wrecks[m.wrecks.length - 1];
  if (s > 0 && m.passed < l.goal.pass && (!last || last.y > H * 0.62)) {
    const n = m.made++, k = Math.min(0.4, W / 1800), half = hull() * 1.45 + 430 * k, at = W * [0.5, 0.36, 0.64][n % 3], ph = rand(0, 6), sway = 0.75, amp = Math.min(70, W * 0.09);
    m.wrecks.push({ y: -260, credit: true, parts: [{ key: 'bowL', ox: at - half, k, rate: 0.7, ph, tumble: 0.12, sway, amp }, { key: 'bowR', ox: at + half, k, rate: 0.6, ph: ph + 0.35, tumble: 0.12, sway, amp }] });
    addTank(at + rand(-0.5, 0.5) * hull(), -560); if (n) addTank(W * (n % 2 ? 0.78 : 0.22), -700);
  }
  m.wrecks = m.wrecks.filter((w) => { moveWreck(w, s, scroll); if (pass(m, l, w, 210)) pop9(W / 2, G.targetY - 130, `${m.passed} / ${l.goal.pass}`, 34); return w.y < H + 300; });
  if (s > 0 && m.passed >= l.goal.pass) G.levelDone = true;
}
// 43: scan three wrecks, catch the recorder, carry it out.
function runSignal(m, l, s, scroll) {
  const W = canvas.width, H = canvas.height, last = m.wrecks[m.wrecks.length - 1];
  if (s > 0 && m.scans < 3 && (!last || last.y > H * 0.66)) {
    const n = m.made++, k = Math.min(0.36, W / 2000), at = W * [0.36, 0.64, 0.5][n % 3], half = hull() * 1.3 + 260 * k, ph = rand(0, 6);
    m.wrecks.push({ y: -240, credit: true, at, parts: [{ key: 'ribL', ox: at - half, k, rate: 0.6, ph, tumble: 0.1 }, { key: 'ribR', ox: at + half, k, rate: 0.5, ph: ph + 1, tumble: 0.1 }] });
    if (n) addTank(at > W / 2 ? W * 0.16 : W * 0.84, -520);
  }
  m.wrecks = m.wrecks.filter((w) => {
    moveWreck(w, s, scroll);
    if (!w.scanned && !w.passed) { const u = (m.t * 0.7) % 1; pic(W9.ring, w.at, w.y, 120 + 90 * u, m.t * 0.6, 0.85 * (1 - u)); glow9(w.at, w.y, 90, LILAC, 0.3); }
    if (w.scanned) { w.pulse = (w.pulse || 0) + s; const u = w.pulse / 0.7; if (u < 1) pic(W9.ring, w.at, w.y, 120 + 420 * u, 0, 1 - u); }
    if (s > 0 && !w.passed && w.y > G.targetY) {
      w.passed = true;
      if (Math.abs(G.targetX - w.at) < hull() * 1.3 && w.credit && !G.wreck) {
        w.scanned = true; m.scans++; chime('surge'); addScore(250, G.targetX, G.targetY - 90); G.charge = Math.min(1, (G.charge || 0) + 0.25); pop9(W / 2, G.targetY - 150, m.scans < 3 ? `SCAN ${m.scans} / 3  ·  NOTHING` : 'SIGNAL FOUND!', 32, 1.8);
        if (m.scans === 3) m.rec = { x: w.at, y: -120, held: false };
      } else pop9(W / 2, G.targetY - 130, 'ANOTHER ONE IS COMING', 24);
    }
    return w.y < H + 280;
  });
  satellites(m, s, scroll, m.scans >= 1 && G.asteroids.length < 2);
  if (m.rec) {
    const r = m.rec, beat = 0.6 + 0.4 * Math.sin(m.t * 7);
    if (r.held && G.lives < m.lives) { r.held = false; r.x = clamp(G.targetX, 120, W - 120); r.y = -60; m.exit = null; pop9(W / 2, H * 0.36, 'YOU DROPPED IT! CATCH IT AGAIN', 26, 2); }
    if (!r.held) {
      r.y += scroll * 0.9; r.x += Math.sin(m.t * 1.3) * 1.2 * s * 60; if (r.y > H + 80) { r.y = -80; r.x = rand(0.25, 0.75) * W; }
      glow9(r.x, r.y, 120, ORANGE, 0.5 * beat); pic(W9.recorder, r.x, r.y, 96 + 8 * beat, Math.sin(m.t) * 0.3);
      if (s > 0 && !G.wreck && Math.hypot(r.x - G.targetX, r.y - G.targetY) < 92) { r.held = true; m.exitIn = 3.5; chime('life'); pop9(W / 2, H * 0.36, 'RECORDER ABOARD  ·  REACH THE EXIT', 26, 2); }
    } else {
      pic(W9.recorder, G.targetX, G.targetY + shipSize().h * 0.16, 44); glow9(G.targetX, G.targetY, 80, ORANGE, 0.2 * beat);
      m.exitIn -= s;
      if (m.exitIn <= 0 && !m.exit) { m.exit = { x: W / 2, y: -120 }; }
      if (m.exit) {
        const e = m.exit; e.y += scroll * 0.9; const half = hull() * 1.7;
        glow9(e.x, e.y, half * 1.5, '150, 255, 190', 0.35 * beat); c.save(); c.strokeStyle = `rgba(150, 255, 190, ${0.6 + 0.4 * beat})`; c.lineWidth = 8; c.beginPath(); c.ellipse(e.x, e.y, half, 46, 0, 0, tau); c.stroke(); c.restore();
        pop9.last !== e && (pop9.last = e, pop9(e.x, H * 0.3, 'EXIT AHEAD', 26));
        if (s > 0 && e.y > G.targetY) {
          if (Math.abs(G.targetX - e.x) < half && !G.wreck) {
            if (saveArtifact(9)) pop9(W / 2, H * 0.42, 'FLIGHT TAPE RECOVERED', 32, 2.6);
            if (!m.ruptured) { saveFeat('leaveNoTrace'); pop9(W / 2, H * 0.5, 'LEAVE NO TRACE: NOT ONE TANK LOST', 26, 2.6); }
            addScore(600, G.targetX, G.targetY - 90); m.rec = null; G.levelDone = true;
          } else { m.exit = null; m.exitIn = 1.5; }
        }
      }
    }
  }
  m.lives = G.lives;
}
// 44: Harpoons haul plates across your lane while tanks drift through.
function runChain(m, l, s, scroll) {
  const W = canvas.width;
  if (s <= 0) return;
  m.harpIn -= s; m.tankIn -= s;
  const busy = G.asteroids.filter((a) => a.kind === 'harpoon' && !a.isDestroyed).length;
  if (m.harpIn <= 0 && busy < 2) {
    m.harpIn = 4.6 - Math.min(1.4, m.t * 0.03); const side = m.made++ % 2 ? 1 : -1;
    G.asteroids.push(foe({ kind: 'harpoon', side, x: side < 0 ? -80 : W + 80, homeX: side < 0 ? 66 : W - 66, y: canvas.height * 0.4, radius: 42, size: 116, maxHits: 5, stage: 'enter', wait: 1.1 }));
  }
  if (m.tankIn <= 0) { m.tankIn = 3.4; addTank(rand(0.15, 0.85) * W, -100, rand(-0.5, 0.5)); }
}
// A cut line: the plate keeps drifting the way it was going, slower, and stays solid.
export function w9Down(a) { if (a.kind === 'harpoon' && a.plate) { a.plate.vx *= 0.45; a.plate.spin *= 2; pop9(a.x, a.y - 70, 'LINE CUT', 26); } }

function drawBuoy() {
  const b = decoy(); if (!b) return;
  const k = (b.until - performance.now()) / 5000, beat = 0.5 + 0.5 * Math.sin(performance.now() / 110);
  glow9(b.x, b.y, 110, LILAC, 0.35 + 0.3 * beat);
  c.save(); c.strokeStyle = `rgba(${LILAC}, 0.9)`; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, 58, -Math.PI / 2, -Math.PI / 2 + tau * k); c.stroke(); c.globalAlpha = 0.5; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, 58 + 40 * ((performance.now() / 700) % 1), 0, tau); c.stroke(); c.restore();
  if (b.img) { const z = shipSize(); c.save(); c.globalAlpha = 0.35 + 0.25 * beat; c.drawImage(b.img, b.x - z.w / 2, b.y - z.h / 2, z.w, z.h); c.restore(); }
}
export function w9Counter() {
  const m = G.w9, l = cfg(); if (!m || m.kind === 'boss' || m.kind === 'chain' || l.mix) return null;
  if (m.kind === 'watch') return [`Hulks: ${Math.min(m.passed, l.goal.pass)}/${l.goal.pass}`, `SCAVENGERS ${Math.min(G.asteroidsDestroyed, l.goal.kills)}/${l.goal.kills}`, false];
  if (m.kind === 'split') return [`Cruisers: ${m.passed}/${l.goal.pass}`, m.seals ? 'SEAL READY' : '', false];
  return m.rec ? [m.rec.held ? 'Exit' : 'Recorder', m.rec.held ? 'CARRY IT OUT' : 'CATCH IT', false] : [`Scans: ${m.scans}/3`, '', false];
}
