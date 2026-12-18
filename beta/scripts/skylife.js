// Living skies: small moving effects painted over a few backgrounds so
// "action" pictures (a fireball, a comet) don't look frozen, plus which skies
// look ahead at a horizon (the ship tips slightly forward over those).
//
// Positions are fractions of the picture (0-1 across, 0-1 down), so the
// effects stay glued to the painting as it slides and sways.
//   fire: x, y = the ball's center; r = its radius (fraction of the width);
//         tail = the direction the tail streams (embers flow that way).
const LIFE = {
  'alt/27': { fire: [{ x: 0.225, y: 0.36, r: 0.19, tail: [1, -0.14] }] },   // Star Eater.
};
// Skies that look ahead at a horizon: the ship flies tipped forward a little.
const HORIZON = new Set(['alt/1', 'alt/2', 'alt/3', 'alt/4']);
export const TILT = 0.6;   // How far it tips (the warp goes to 1).

const keyOf = (img) => { const m = /(alt\/\d+|artwork\/\d+|packs\/[\w-]+\/\d+)\.webp/.exec(img && (img.currentSrc || img.src) || ''); return m ? m[1] : ''; };
export const skyTiltFor = (img) => (HORIZON.has(keyOf(img)) ? TILT : 0);

const embers = new Map();   // Per picture: the embers in flight.
const rand = (a, b) => a + Math.random() * (b - a);

export function skyLife(c, img, x, y, w, h, dt) {
  const life = LIFE[keyOf(img)];
  if (!life) return;
  const t = performance.now() / 1000, s = Math.min(0.1, dt / 1000);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [i, f] of (life.fire || []).entries()) {
    const cx = x + f.x * w, cy = y + f.y * h, R = f.r * w;
    const len = Math.hypot(f.tail[0], f.tail[1]), tx = f.tail[0] / len, ty = f.tail[1] / len;
    // The core breathes and flickers.
    const flick = 0.5 + 0.3 * Math.sin(t * 7.3 + i) + 0.2 * Math.sin(t * 13.1);
    let g = c.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.35);
    g.addColorStop(0, `rgba(255, 236, 170, ${0.16 + 0.12 * flick})`);
    g.addColorStop(0.55, `rgba(255, 140, 40, ${0.1 + 0.08 * flick})`);
    g.addColorStop(1, 'rgba(255, 80, 20, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.35, 0, Math.PI * 2); c.fill();
    // Flames licking around the rim.
    for (let k = 0; k < 9; k++) {
      const a = k * 0.698 + Math.sin(t * 1.7 + k) * 0.25, lick = Math.max(0, Math.sin(t * (5 + k % 3) + k * 2.1));
      const rx = cx + Math.cos(a) * R * (1.02 + 0.08 * lick), ry = cy + Math.sin(a) * R * (1.02 + 0.08 * lick);
      g = c.createRadialGradient(rx, ry, 0, rx, ry, R * 0.22);
      g.addColorStop(0, `rgba(255, 200, 110, ${0.3 * lick})`); g.addColorStop(1, 'rgba(255, 90, 20, 0)');
      c.fillStyle = g; c.beginPath(); c.arc(rx, ry, R * 0.22, 0, Math.PI * 2); c.fill();
    }
    // Embers streaming off along the tail.
    const key = img.src + i;
    const list = embers.get(key) || []; embers.set(key, list);
    if (s > 0) {
      let n = s * 95;
      while (n > 0 && list.length < 170) {
        if (Math.random() < n) {
          const a = Math.atan2(ty, tx) + rand(-1.6, 1.6);   // Leave from the side facing the tail.
          list.push({ u: f.x + Math.cos(a) * f.r * rand(0.6, 1.0), v: f.y + Math.sin(a) * f.r * rand(0.6, 1.0) * (w / h),
            sp: rand(0.25, 0.7), drift: rand(-0.22, 0.22), age: 0, life: rand(1.2, 2.6), size: rand(2.2, 5.5) });
        }
        n -= 1;
      }
    }
    for (let k = list.length - 1; k >= 0; k--) {
      const e = list[k];
      e.age += s;
      if (e.age > e.life) { list.splice(k, 1); continue; }
      // Move along the tail (in picture fractions), wandering a little.
      e.u += (tx * e.sp - ty * e.drift) * f.r * s * 2.2;
      e.v += (ty * e.sp + tx * e.drift) * f.r * s * 2.2 * (w / h);
      const k1 = e.age / e.life, px = x + e.u * w, py = y + e.v * h;
      const hot = 1 - k1;
      // Warm orange, never white: embers must not look like enemy shots.
      c.fillStyle = `rgba(255, ${Math.round(110 + 80 * hot)}, ${Math.round(30 + 40 * hot)}, ${0.5 * Math.sin(Math.PI * Math.min(1, k1 * 1.6 + 0.05))})`;
      c.beginPath(); c.arc(px, py, e.size * (0.6 + 0.6 * hot), 0, Math.PI * 2); c.fill();
      // A short glowing streak behind each ember, so it reads as moving.
      c.strokeStyle = c.fillStyle; c.lineWidth = e.size * 0.7 * (0.5 + 0.5 * hot);
      c.beginPath(); c.moveTo(px, py); c.lineTo(px - tx * e.size * 5, py - ty * e.size * 5); c.stroke();
    }
  }
  c.restore();
}
