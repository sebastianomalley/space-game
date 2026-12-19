// World 7's boss, The Occulter: a huge dark sail with a glass lens at its hub.
// The lens is the weak spot (full damage); shots that only reach the sail do
// a fifth. The fight goes around four moves, faster once it's half beaten:
//   open:    it drifts over you with the lens clear, firing charged beams
//            (a red aiming line first, like the Kites).
//   eclipse: a dark moon slides over the lens. Nothing hurts it; it throws
//            fans of shots until the moon slides away.
//   hide:    it cloaks (cracked rock and lava) and false lenses drift about.
//            The true lens is the one inside the sail's pale outline. A Prism
//            shows it in full and fades the false ones.
//   sweep:   purple lightning marks a lane, then it charges across it.
// Fairness: the outline never goes away, and every beam and charge is shown
// before it can hurt. The false lenses never touch you or block shots.
import { packImage } from './packart.js?v=202612200700';
import { G } from './state.js?v=202612200700';
import { canvas, ctx as c } from './canvas.js?v=202612200700';
import { fireEnemyShot } from './asteroids.js?v=202612200700';
import { createExplosion } from './effects.js?v=202612200700';
import { chime } from './sfx.js?v=202612200700';
import { beam, lightning, looks, revealed, spark } from './w7.js?v=202612200700';

const load = (name) => packImage(7, `/space-game/beta/artwork/w7/${name}.webp`);
const ART = { sail: load('boss-7'), lens: load('w7-lens'), moon: load('w7-eclipse-mask'), boom: load('w7-boom') };
const ok = (img) => img.complete && img.naturalWidth > 0;
const tau = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const AIM = 0.75, LANE_WARN = 1.4;
const HUB = [255, 350];            // The lens socket, in the sail picture's own pixels (700 x 700).
const NEXT = { open: 'eclipse', eclipse: 'hide', hide: 'sweep', sweep: 'open' };
const size = () => Math.min(450, canvas.width * 0.6);
const homeY = () => Math.max(390 + (G.safeTop || 0), canvas.height * 0.25);

export function startOcculter(boss) {
  const b = boss.bodies[0];
  b.x = canvas.width / 2; b.y = -260; b.radius = size() * 0.16;   // The lens is what counts as "the boss".
  Object.assign(boss, { mode: 'enter', t: 0, seen: 1, moon: 0, shielded: true, tilt: 0, px: b.x, aimIn: 1.4, aims: [], fakes: [], fansLeft: 0, fanIn: 0, prismIn: 0, lane: null, contactCooldown: 2 });
  if (ok(ART.sail)) looks(ART.sail); else ART.sail.onload = () => looks(ART.sail);   // Made now, not mid-fight.
}
const enraged = (boss) => boss.currentHits > boss.hitsRequired / 2;

function enter(boss, mode) {
  const W = canvas.width, rage = enraged(boss);
  boss.mode = mode; boss.t = 0; boss.aims = [];
  boss.fakes.forEach((f) => { f.out = true; });
  if (mode === 'open') { boss.aimIn = 1.2; }
  if (mode === 'eclipse') { boss.fansLeft = rage ? 3 : 2; boss.fanIn = 1.2; chime('surge'); }
  if (mode === 'hide') {
    boss.aimIn = 1.8; boss.prismIn = 1.2;
    for (let i = 0, n = rage ? 3 : 2; i < n; i++) boss.fakes.push({ x: boss.bodies[0].x, y: boss.bodies[0].y, a: 0, ph: i / n * tau, n: i });
  }
  if (mode === 'sweep') boss.lane = { dir: boss.bodies[0].x < W / 2 ? 1 : -1, y: 0, warn: 0, go: false };
}

// Movement and attacks, every frame (dt in 60ths of a second).
export function updateOcculter(boss, dt) {
  const s = dt / 60, b = boss.bodies[0], W = canvas.width, H = canvas.height, rage = enraged(boss), pace = rage ? 1.3 : 1;
  boss.t += s; boss.clock = (boss.clock || 0) + s * pace;
  const reach = Math.max(40, W / 2 - size() * 0.36);
  const drift = (amp) => { b.x += clamp(W / 2 + Math.sin(boss.clock * 0.4) * reach * amp - b.x, -5 * dt * pace, 5 * dt * pace); b.y += clamp(homeY() + Math.sin(boss.clock * 1.1) * 22 - b.y, -7 * dt, 7 * dt); };

  if (boss.mode === 'enter') {
    b.y += (homeY() - b.y) * Math.min(1, 0.045 * dt);
    if (boss.t > 2.2) enter(boss, 'open');
  } else if (boss.mode === 'open') {
    drift(0.85);
    aimBeams(boss, s, rage ? [0, -0.36, 0.36] : [0], rage ? 1.7 : 2.3);
    if (boss.t > (rage ? 6 : 7.5)) enter(boss, 'eclipse');
  } else if (boss.mode === 'eclipse') {
    drift(0.5);
    boss.fanIn -= s;
    if (boss.fanIn <= 0 && boss.fansLeft > 0) {
      boss.fansLeft--; boss.fanIn = 1.25;
      const n = rage ? 3 : 2;   // Shots each side of the middle, with room to slip between them.
      for (let i = -n; i <= n; i++) fireEnemyShot(b.x, b.y + 30, i * 0.3, 5, '#ff5a78');
    }
    if (boss.t > (rage ? 5.2 : 4.4)) enter(boss, 'hide');
  } else if (boss.mode === 'hide') {
    drift(0.9);
    aimBeams(boss, s, [0], rage ? 1.8 : 2.6);
    boss.prismIn -= s;
    if (boss.prismIn <= 0) { boss.prismIn = 99; G.powerups.push({ kind: 'prism', x: W * (0.2 + Math.random() * 0.6), y: -40, t: 0 }); }
    if (boss.t > 8) enter(boss, 'sweep');
  } else if (boss.mode === 'sweep') sweep(boss, b, s, dt, W, H);

  // The cloak, the moon and the false lenses ease in and out.
  const hidden = boss.mode === 'hide' && !revealed();
  boss.seen += clamp((hidden ? 0 : 1) - boss.seen, -s * 1.6, s * 2.6);
  boss.moon += clamp((boss.mode === 'eclipse' && boss.t < (rage ? 4.6 : 3.8) ? 1 : 0) - boss.moon, -s * 1.8, s * 1.8);
  boss.shielded = boss.mode === 'enter' || boss.moon > 0.6;
  boss.fakes = boss.fakes.filter((f) => {
    f.a += clamp((f.out ? 0 : revealed() ? 0.25 : 1) - f.a, -s * 2.5, s * 1.5);
    const a = f.ph + boss.clock * 0.6, tx = W / 2 + Math.cos(a) * W * 0.36, ty = homeY() + 40 + Math.sin(a * 1.3) * 130;
    const k = Math.min(1, 0.05 * dt); f.x += (tx - f.x) * k; f.y += (ty - f.y) * k;
    return !(f.out && f.a <= 0.01);
  });
  // It leans into the way it's moving.
  boss.tilt += (clamp((b.x - boss.px) / Math.max(0.2, dt) * 0.045, -0.3, 0.3) - boss.tilt) * Math.min(1, 0.08 * dt);
  boss.px = b.x;
}

// Red line, then beam. Each aim stays where it was pointed.
function aimBeams(boss, s, offsets, every) {
  const b = boss.bodies[0];
  boss.aimIn -= s;
  if (boss.aimIn <= 0) { boss.aimIn = every; offsets.forEach((o) => boss.aims.push({ x: clamp(b.x + o * size(), 20, canvas.width - 20), y: b.y + 20, t: AIM })); }
  boss.aims = boss.aims.filter((a) => { a.t -= s; if (a.t > 0) return true; beam(a.x, a.y); return false; });
}

// The charge: off one side, the lane crackles at your height, then across.
function sweep(boss, b, s, dt, W, H) {
  const L = boss.lane, edge = L.dir > 0 ? -size() * 0.75 : W + size() * 0.75;
  if (!L.y) {                                            // Slip away to the side.
    b.x += Math.sign(edge - b.x) * Math.min(Math.abs(edge - b.x), 11 * dt);
    if (Math.abs(b.x - edge) < 1) { L.y = clamp(G.targetY, homeY(), H - 330); b.y = L.y; L.warn = LANE_WARN; chime('surge'); }
  } else if (L.warn > 0) L.warn -= s;                    // The warning.
  else {
    L.go = true; b.x += L.dir * (enraged(boss) ? 19 : 15) * dt;
    if (L.dir > 0 ? b.x > W + size() * 0.75 : b.x < -size() * 0.75) { b.x = W / 2; b.y = -240; enter(boss, 'open'); }
  }
}

// Touching the sail: a triangle a little smaller than the picture.
export function occulterTouch(boss, x, y, pad = 0) {
  const b = boss.bodies[0], k = size() / 700;
  let dx = x - b.x, dy = y - b.y;
  if (boss.lane && boss.mode === 'sweep' && boss.lane.y) return boss.lane.go && Math.abs(dy) < 92 + pad && Math.abs(dx) < size() * 0.5;   // (Only inside the lane it showed.)
  const ca = Math.cos(-boss.tilt), sa = Math.sin(-boss.tilt); [dx, dy] = [(dx * ca - dy * sa) / k, (dx * sa + dy * ca) / k];
  const top = -190, nose = 400; pad /= k;
  if (dy < top - pad || dy > nose + pad) return false;
  return Math.abs(dx) < 300 * (nose - dy) / (nose - top) + pad;
}
// A laser against the boss: 'lens' (full), 'sail' (a fifth), 'block' (the
// moon is over the lens), or '' (missed). Shots pass over the nose, so the
// lens can be reached from below.
export function occulterShot(boss, l) {
  const b = boss.bodies[0];
  if (b.y < -60 || (boss.mode === 'sweep' && boss.lane.y)) return '';
  if (Math.hypot(l.x - b.x, l.y - b.y) < b.radius) return boss.shielded ? 'block' : 'lens';
  if (l.y < b.y + 14 && occulterTouch(boss, l.x, l.y)) return boss.shielded ? 'block' : 'sail';
  return '';
}
export function blockSpark(l) { createExplosion(l.x, l.y, 6, 4, 8); }

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
export function drawOcculter(boss) {
  const b = boss.bodies[0], now = performance.now() / 1000;
  if (!ok(ART.sail)) return;
  const L = boss.mode === 'sweep' ? boss.lane : null;
  if (L && L.y && L.warn > 0) laneWarning(L);
  if (L && L.y && !L.go) return;                          // Off screen, waiting to charge.
  for (const f of boss.fakes) drawLens(f.x, f.y, size() * 0.31, f.a, now + f.n, true);

  const k = size() / 700, look = looks(ART.sail), hit = b.flash > 0 ? b.flash / 10 : 0;
  c.save(); c.translate(b.x, b.y);
  if (L && L.go) {                                        // Charging: nose first, flattened into its lane.
    for (let i = 3; i > 0; i--) { c.save(); c.globalAlpha = 0.13 * (4 - i); c.translate(-L.dir * i * 62, 0); c.scale(L.dir, 0.5); c.drawImage(look.rim, (-HUB[0] - look.pad) * k, (-HUB[1] - look.pad) * k, look.rim.width * k, look.rim.height * k); c.restore(); }
    c.scale(L.dir, 0.5);
  } else c.rotate(Math.PI / 2 + boss.tilt);
  const put = (img, pad = 0) => c.drawImage(img, (-HUB[0] - pad) * k, (-HUB[1] - pad) * k, (700 + pad * 2) * k, (700 + pad * 2) * k);
  // The boom trails from the back edge, swaying a little.
  if (ok(ART.boom)) { c.save(); c.translate(-95 * k, 0); c.rotate(Math.sin(now * 1.6) * 0.16 - boss.tilt * 0.7); c.globalAlpha = 0.35 + 0.65 * boss.seen; c.drawImage(ART.boom, -330 * k, -175 * k, 350 * k, 350 * k); c.restore(); }
  // The outline: always there, pulsing gently.
  c.globalAlpha = 0.8 + 0.2 * Math.sin(now * 4); put(look.rim, look.pad);
  if (boss.seen < 1) {                                    // The cloak: dark rock with lava in the cracks.
    c.globalAlpha = 1 - boss.seen; put(look.dark);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - boss.seen) * (0.7 + 0.3 * Math.sin(now * 2.6)); put(look.cracks);
    c.globalCompositeOperation = 'source-over';
  }
  if (boss.seen > 0) { c.globalAlpha = boss.seen; put(ART.sail); }
  if (hit) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = hit * 0.35; put(ART.sail); }
  c.restore();
  if (b.flash > 0) b.flash--;

  drawLens(b.x, b.y, size() * 0.31, 1, now, false, hit, enraged(boss));
  // The moon slides over the lens, then away.
  if (boss.moon > 0.01 && ok(ART.moon)) {
    const q = ease(boss.moon), d = size() * 0.4, out = boss.t > 2 ? 1 : -1;
    c.save(); c.globalAlpha = Math.min(1, boss.moon * 2.5);
    c.drawImage(ART.moon, b.x - d / 2 + out * (1 - q) * d * 0.9, b.y - d / 2, d, d);
    if (q > 0.9) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(214, 255, 241, ${0.45 + 0.25 * Math.sin(now * 6)})`; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, d * 0.4, 0, tau); c.stroke(); }
    c.restore();
  }
  for (const a of boss.aims) aimLine(a);
}
function drawLens(x, y, d, alpha, t, fake, hit = 0, rage = false) {
  if (!ok(ART.lens) || alpha <= 0.01) return;
  d *= 1; c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
  const r = d * (0.62 + 0.05 * Math.sin(t * 3)), g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  g.addColorStop(0, rage && !fake ? `rgba(255, 120, 130, ${0.6 * alpha})` : `rgba(130, 230, 205, ${0.5 * alpha})`); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, tau); c.fill();
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = alpha * (fake ? 0.8 : 1);
  c.rotate(Math.sin(t * 0.7) * 0.25); c.drawImage(ART.lens, -d / 2, -d / 2, d, d);
  if (hit) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = hit * 0.9; c.drawImage(ART.lens, -d / 2, -d / 2, d, d); }
  c.restore();
}
function aimLine(a) {
  const k = 1 - a.t / AIM;
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255, 80, 90, ${0.3 + 0.5 * k})`; c.lineWidth = 2 + 2.5 * k;
  c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x, canvas.height); c.stroke(); c.restore();
}
function laneWarning(L) {
  const W = canvas.width, k = 1 - L.warn / LANE_WARN, h = 110;
  c.save(); c.globalAlpha = 0.35 + 0.35 * k;
  const g = c.createLinearGradient(0, L.y - h, 0, L.y + h);
  g.addColorStop(0, 'rgba(90, 30, 150, 0)'); g.addColorStop(0.25, 'rgba(70, 20, 120, 0.55)'); g.addColorStop(0.75, 'rgba(70, 20, 120, 0.55)'); g.addColorStop(1, 'rgba(90, 30, 150, 0)');
  c.fillStyle = g; c.fillRect(0, L.y - h, W, h * 2); c.restore();
  const from = L.dir > 0 ? 0 : W, to = from + L.dir * W * Math.min(1, k * 1.5);
  for (const dy of [-h * 0.8, h * 0.8]) lightning([[from, L.y + dy], [to, L.y + dy]], 22, 0.45 + 0.5 * k);   // Both edges of the danger.
  spark(to, L.y, 34, 0.5 + 0.5 * k);
}
