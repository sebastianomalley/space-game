// Pre-drawn pictures for anything with glows or gradients. Gradients, soft
// glows and big text are slow to draw on phones every frame, so each one is
// drawn once into a small hidden canvas and then copied (fast) every frame.
//
// iPhones can wipe hidden canvases to free memory (for example after you
// switch apps). A wiped sprite would draw as nothing, so every sprite is
// checked before use and simply redrawn if it was wiped.
const cache = new Map();
const MAX_SPRITES = 80;
const EMPTY = document.createElement('canvas'); // 1x1, draws nothing.
EMPTY.width = EMPTY.height = 1;
let built = 0, budgetFrom = 0; // At most a few new sprites per second.

export const canvasLost = (c2d) => !!(c2d && c2d.isContextLost && c2d.isContextLost());

// Get (or make once) a sprite: draw(ctx, w, h) paints it.
export function sprite(key, w, h, draw) {
  let entry = cache.get(key);
  const now = performance.now();
  if (now - budgetFrom > 1000) { budgetFrom = now; built = 0; }
  // Wiped by the phone to free memory: redraw it, but only if we haven't
  // just tried (a phone that's short on memory must not be asked over and over).
  if (entry && (entry.lost || canvasLost(entry.ctx)) && now - entry.made > 3000 && built < 8) {
    cache.delete(key);
    entry = null;
  }
  if (entry) return entry.c;
  if (built >= 8) return EMPTY; // Try again next second.
  built++;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const ctx = c.getContext('2d');
  if (!ctx) return EMPTY; // Phone refused: skip drawing it this time.
  entry = { c, ctx, lost: false, made: now };
  c.addEventListener('contextlost', () => { entry.lost = true; });
  try { draw(ctx, c.width, c.height); } catch (e) { return EMPTY; }
  cache.set(key, entry);
  // Keep memory small: forget the oldest sprites (they redraw if needed).
  while (cache.size > MAX_SPRITES) cache.delete(cache.keys().next().value);
  return c;
}

// Start fresh (all sprites redraw on next use).
export function resetSprites() { cache.clear(); }

// Coming back to the game after switching apps: redraw everything fresh.
const onReturn = () => { if (document.visibilityState === 'visible') resetSprites(); };
document.addEventListener('visibilitychange', onReturn);
window.addEventListener('pageshow', onReturn);

// A shaded ball (bosses), with its glow ring, centered in the sprite.
export function ballSprite(key, radius, inner, mid, outer, glow, glowExtra = 16) {
  const r = Math.round(radius);
  const size = (r + glowExtra + 12) * 2;
  return sprite(`ball:${key}:${r}`, size, size, (c, w) => {
    const m = w / 2;
    if (glow) {
      c.beginPath(); c.arc(m, m, r + glowExtra, 0, Math.PI * 2); c.fillStyle = glow; c.fill();
    }
    const g = c.createRadialGradient(m - r * 0.3, m - r * 0.3, r * 0.1, m, m, r);
    g.addColorStop(0, inner); g.addColorStop(0.55, mid); g.addColorStop(1, outer);
    c.fillStyle = g; c.beginPath(); c.arc(m, m, r, 0, Math.PI * 2); c.fill();
  });
}

// A soft round glow (filled circle, see-through), e.g. lights and shots.
export function dotSprite(color, radius) {
  const r = Math.max(1, Math.round(radius));
  return sprite(`dot:${color}:${r}`, r * 2 + 2, r * 2 + 2, (c, w) => {
    c.beginPath(); c.arc(w / 2, w / 2, r, 0, Math.PI * 2); c.fillStyle = color; c.fill();
  });
}

// A tail that fades from `head` to clear, pointing right (rotate to aim it).
export function tailSprite(key, length, width, head, tail) {
  return sprite(`tail:${key}:${Math.round(length)}:${Math.round(width)}`, length + width, width, (c, w, h) => {
    const g = c.createLinearGradient(h / 2, 0, w, 0);
    g.addColorStop(0, head); g.addColorStop(1, tail);
    c.strokeStyle = g; c.lineCap = 'round'; c.lineWidth = h * 0.98;
    c.beginPath(); c.moveTo(h / 2, h / 2); c.lineTo(w - h / 2, h / 2); c.stroke();
  });
}

// Draw a sprite centered on (x, y).
export function drawCentered(ctx, s, x, y) {
  ctx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2));
}

// Draw a tail sprite from (x, y) pointing at `angle`, stretched to `length`.
export function drawTail(ctx, s, x, y, angle, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(s, -s.height / 2, -s.height / 2, length + s.height, s.height);
  ctx.restore();
}

// A soft glow that fades smoothly to nothing at its edge (no hard rim).
// rgb is "255, 140, 0"; strength is the alpha at the center.
export function glowSprite(rgb, strength = 0.6) {
  return sprite(`glow:${rgb}:${strength}`, 128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, `rgba(${rgb}, ${strength})`);
    g.addColorStop(0.45, `rgba(${rgb}, ${strength * 0.55})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
}

// Draw a glow sprite centered on (x, y) with radius r and an extra alpha.
export function drawGlow(ctx, s, x, y, r, alpha = 1) {
  if (alpha <= 0 || r <= 0) return;
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * Math.min(1, alpha);
  ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = a;
}
