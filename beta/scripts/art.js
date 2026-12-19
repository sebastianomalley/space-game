// STARHALT's original artwork (ships, hazards, power-ups), loaded once.
// If a picture fails to download (a bad connection), try once more.
function retry(img, src) { img.onerror = () => { img.onerror = null; setTimeout(() => { img.src = src + '?r=' + Date.now(); }, 800); }; }
const load = (path) => { const img = new Image(); const src = `assets/images/art/${path}.png`; retry(img, src); img.src = src; return img; };

// Six marks of the STARHALT: one per world, upgraded after each boss.
export const shipImages = [1, 2, 3, 4, 5, 6].map((n) => load(`ships/mk${n}`));
// Mark VII "Nightjar" (World 7): from the World Pack's own folder.
{ const img = new Image(), src = '/space-game/beta/artwork/w7/mk7.webp'; retry(img, src); img.src = src; shipImages.push(img); }
// Mark VIII "Kestrel" (World 8).
{ const img = new Image(), src = '/space-game/beta/artwork/w8/mk8.webp'; retry(img, src); img.src = src; shipImages.push(img); }
// Mark IX "Wraith" (World 9).
{ const img = new Image(), src = '/space-game/beta/artwork/w9/mk9.webp'; retry(img, src); img.src = src; shipImages.push(img); }
// Mark X "Auger" (World 10).
{ const img = new Image(), src = '/space-game/beta/artwork/w10/mk10.webp'; retry(img, src); img.src = src; shipImages.push(img); }
// Mark XI "Meridian" (World 11) and Mark XII "Chorus" (World 12).
for (const n of [11, 12]) { const img = new Image(), src = `/space-game/beta/artwork/w${n}/mk${n}.webp`; retry(img, src); img.src = src; shipImages.push(img); }

export const art = {
  rocks: [load('hazards/rock1'), load('hazards/rock2'), load('hazards/rock3')],
  molten: load('hazards/molten'),
  ice: load('hazards/ice'),
  satellite: load('hazards/satellite'),
  gunsat: load('hazards/gunsat'),
  junk: [load('hazards/solar_panel'), load('hazards/rocket_stage')],
  mine: load('hazards/mine'),
  drone: load('hazards/drone'),
  fragments: [load('hazards/fragment1'), load('hazards/fragment2'), load('hazards/fragment3')],
};

export const powerupImages = {
  shield: load('powerups/shield'),
  life: load('powerups/life'),
  rapid: load('powerups/rapid'),
  spread: load('powerups/spread'),
  nova: load('powerups/nova'),
};

// Newer painted pieces (beta/artwork/pieces). Until one has loaded, the
// game draws its own version instead.
const PIECES_V = 2;   // Raise when a painted piece is replaced, so phones fetch the new one.
const piece = (name) => { const img = new Image(); const src = `/space-game/beta/artwork/pieces/${name}.webp?v=${PIECES_V}`; retry(img, src); img.src = src; return img; };
export const pieceImages = {
  jet: piece('capsule-jet'),
  rockets: piece('capsule-rockets'),
  twin: piece('capsule-twin'),
  flame: piece('capsule-flame'),
  meteor: piece('capsule-meteor'),
  crystal: piece('crystal'),
  station: piece('station'),
  boulder: piece('split-boulder'),      // Asteroid Belt: the rock that splits in two.
  fragL: piece('split-fragment-l'),
  fragR: piece('split-fragment-r'),
  wedgeL: piece('ice-wedge-l'),         // Ice Rings: the wall pieces (spikes point left / right).
  wedgeR: piece('ice-wedge-r'),
};

// Boss bodies (painted; the game adds the moving effects on top).
const loadWebp = (path) => { const img = new Image(); const src = `assets/images/art/${path}.webp`; retry(img, src); img.src = src; return img; };
export const bossImages = {
  storm: loadWebp('bosses/storm'),
  comet: loadWebp('bosses/comet'),
  twins: [loadWebp('bosses/twin_a'), loadWebp('bosses/twin_b')],
  ring: loadWebp('bosses/ring'),
  queen: loadWebp('bosses/queen'),
  darkstar: loadWebp('bosses/darkstar'),
};

// Painted effects on black: drawn with additive blending, so the black
// disappears and only the glowing gas shows.
const loadJpg = (path) => { const img = new Image(); const src = `assets/images/art/${path}.jpg`; retry(img, src); img.src = src; return img; };
export const fxImages = {
  vortex: loadJpg('fx/vortex'),
  gas: loadJpg('fx/gas'),
  storm: loadJpg('fx/storm'),
  frost: loadJpg('fx/frost'),
};
export const ready = (img) => img && img.complete && img.naturalWidth > 0;
// Draw an effect image centered at (x, y), d wide, turned by rot, added as light.
export function drawFx(ctx, img, x, y, d, rot = 0, alpha = 1) {
  if (!ready(img)) return false;
  const h = d * img.naturalHeight / img.naturalWidth;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.drawImage(img, -d / 2, -h / 2, d, h);
  ctx.restore();
  return true;
}
