// Dockmaster's jointed body, from ChatGPT's layered art (artwork/w8/rig/, the
// 700 x 700 layers trimmed to what's painted). A fixed bridge carries two
// arms: upper arm, forearm, wrist and two fingers, each turning about its own
// joint and carrying everything after it. This only draws: the attacks,
// timing, safe lanes and hit areas are all in w8boss.js.
import { packImage } from './packart.js?v=202612200800';
import { ctx as c } from './canvas.js?v=202612200800';

// at, size: where the trimmed picture sits in the 700 x 700 art; pivot: its
// joint there; limit: the furthest it may turn, in degrees either way.
export const RIG = {
  'bridge': { at: [55, 5], size: [590, 189], pivot: [350, 140], limit: 0 },
  'L-upper': { at: [11, 105], size: [188, 216], pivot: [100, 135], limit: 6 },
  'L-forearm': { at: [17, 256], size: [194, 267], pivot: [89, 282], limit: 8 },
  'L-wrist': { at: [17, 449], size: [186, 168], pivot: [83, 503], limit: 10 },
  'L-outer': { at: [55, 564], size: [54, 119], pivot: [90, 590], limit: 7 },
  'L-inner': { at: [142, 575], size: [45, 105], pivot: [155, 591], limit: 7 },
  'R-upper': { at: [501, 105], size: [187, 216], pivot: [600, 135], limit: 6 },
  'R-forearm': { at: [489, 256], size: [192, 267], pivot: [611, 282], limit: 8 },
  'R-wrist': { at: [497, 449], size: [184, 168], pivot: [617, 503], limit: 10 },
  'R-outer': { at: [591, 564], size: [54, 119], pivot: [610, 590], limit: 7 },
  'R-inner': { at: [512, 575], size: [46, 105], pivot: [545, 591], limit: 7 },};
const pics = Object.fromEntries(Object.keys(RIG).map((k) => [k, packImage(8, `/space-game/beta/artwork/w8/rig/${k}.webp`)]));
export const rigReady = () => Object.values(pics).every((i) => i.complete && i.naturalWidth);
const CHAIN = ['upper', 'forearm', 'wrist'], clamp = (v, m) => Math.max(-m, Math.min(m, v));
const paint = (k) => { const p = RIG[k]; c.drawImage(pics[k], p.at[0], p.at[1], p.size[0], p.size[1]); };
// A point in the art, as seen from inside a joint that has turned (undoes the turn).
const undo = ([x, y], k, deg) => { const p = RIG[k], a = -clamp(deg, p.limit) * Math.PI / 180, dx = x - p.pivot[0], dy = y - p.pivot[1]; return [p.pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), p.pivot[1] + dx * Math.sin(a) + dy * Math.cos(a)]; };
const turn = (k, deg) => { const p = RIG[k], [x, y] = p.pivot; c.translate(x, y); c.rotate(clamp(deg, p.limit) * Math.PI / 180); c.translate(-x, -y); };

// How an arm is held: degrees per joint, positive swings it outward (and
// opens the fingers), whichever side it's on.
export function armPose(boss, side, now) {
  const me = side === 'L' ? 0 : 1, t = boss.t, sway = Math.sin(now * 1.1 + me * 2.1), k = boss.jaws[me] || 0;
  const p = { upper: 0.7 * sway, forearm: 0.9 * Math.sin(now * 1.4 + me), wrist: 1.6 * Math.sin(now * 1.7 + me * 1.3), grip: 1.5 + 1.5 * sway };
  if (boss.phase === 1) {
    if (boss.stage === 'warn') { const w = Math.min(1, t / 1.1); p.upper = 3.2 * w; p.forearm = 2.6 * w; p.wrist = -5 * w; p.grip = 7 * w + (w === 1 ? Math.sin(now * 40) * 0.8 - 0.8 : 0); }   // Winds up, fingers wide.
    else if (boss.stage === 'slam') { p.upper = 3.2 - 4.4 * k; p.forearm = 2.6 - 4.2 * k; p.wrist = 0; p.grip = t < 0.3 ? 7 : -5 * k; }   // Throws, then snaps shut.
  } else if (boss.phase === 2) {
    if (boss.stage === 'lock' || boss.stage === 'burn') { p.upper = -1.2; p.forearm = -1.6; p.wrist = 4; p.grip = -4 + (boss.stage === 'burn' ? Math.sin(now * 50) : 0); }   // Braces for the weld.
    else if (boss.stage === 'open') { p.upper = 1.8 + 0.5 * sway; p.forearm = 2.2; p.wrist = -4; p.grip = 5; }                                                   // Sags open.
  } else if (boss.phase === 3) {
    const w = boss.stage === 'queue' ? Math.min(1, t / 1.2) : boss.stage === 'launch' || boss.stage === 'open' ? 1 : 0;
    p.upper += 2.6 * w; p.forearm += 2 * w; p.grip += 4 * w;                                                                                                     // Swings clear of the launch.
  }
  return p;
}

// x0, y0: the art's top left on screen; k: screen pixels per art pixel.
// reach(side): where a thrown claw's joint is headed (x, y in the art) and how
// far along it is (across, down: 0 to 1), or null while it's on the arm.
export function drawRig(boss, x0, y0, k, now, reach) {
  c.save(); c.translate(x0, y0); c.scale(k, k);
  paint('bridge');
  for (const side of ['L', 'R']) {
    const out = side === 'L' ? 1 : -1, lost = boss.broken === (side === 'L' ? 1 : 2), pose = lost ? { upper: 5 + Math.sin(now * 2.2), grip: 0 } : armPose(boss, side, now);
    c.save();
    for (const j of CHAIN) {
      if (lost && j === 'forearm') break;                     // The forearm has come off; the stump hangs.
      const id = `${side}-${j}`, far = j === 'wrist' ? reach(side) : null;
      if (far) {                                              // The claw is thrown down its lane on a telescoping boom.
        const [px, py] = RIG[id].pivot, [tx, ty] = undo(undo([far.x, far.y], `${side}-upper`, pose.upper * out), `${side}-forearm`, pose.forearm * out), ex = px + (tx - px) * far.across, ey = py + (ty - py) * far.down, dir = Math.atan2(ey - py, ex - px);
        for (const [w, col] of [[34, '#2b2a2c'], [26, '#8d8676'], [10, '#d9d0ba']]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.moveTo(px, py); c.lineTo(ex, ey); c.stroke(); }
        const len = Math.hypot(ex - px, ey - py);
        c.save(); c.translate(px, py); c.rotate(dir); c.fillStyle = '#f0a21c'; for (let d = 60; d < len - 30; d += 90) c.fillRect(d, -19, 14, 38); c.restore();   // Its amber collars.
        c.translate(ex - px, ey - py);
      }
      turn(id, (pose[j] || 0) * out);
      paint(id);
    }
    if (!lost) for (const [f, way] of [['outer', 1], ['inner', -1]]) { c.save(); turn(`${side}-${f}`, pose.grip * way * out); paint(`${side}-${f}`); c.restore(); }
    c.restore();
  }
  c.restore();
}
