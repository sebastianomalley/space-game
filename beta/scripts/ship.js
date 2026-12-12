// The player's ship: which Mark it is, how big it's drawn, and how it fires.
import { G } from './state.js?v=202612120807';
import { shipImages } from './art.js?v=202612120807';

export const MARK_NAMES = ['', 'MARK I', 'MARK II', 'MARK III', 'MARK IV', 'MARK V', 'MARK VI'];
export const MARK_PERKS = ['', 'Single cannon', 'Twin cannons', 'Triple spread shot', 'Triple spread, faster fire', 'Five-way spread', 'Five-way spread, fastest fire'];
// Damage each laser does to a boss: later Marks fire more lasers, each a
// bit weaker, so boss fights stay a fight (rocks still pop in the usual hits).
export const LASER_DAMAGE = [0, 1, 0.6, 0.45, 0.45, 0.3, 0.3];
// Laser color for each Mark.
export const LASER_COLORS = ['', '#7CFC00', '#ffd23f', '#3fd8ff', '#bff6ff', '#ff5cf0', '#ffcf4a'];

export const shipMark = () => Math.min(6, Math.max(1, G.shipMark || 1));
export const shipImage = () => shipImages[shipMark() - 1];

// Drawn size of the current ship (all about the same height; later Marks a bit bigger).
export function shipSize(mark = shipMark()) {
  const img = shipImages[mark - 1];
  const h = 128 + (mark - 1) * 4;
  const aspect = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0.8;
  return { w: h * aspect, h };
}

// Time between shots (ms): faster on later Marks and with Rapid Fire.
export function fireInterval() {
  const base = { 1: 150, 2: 150, 3: 150, 4: 125, 5: 125, 6: 110 }[shipMark()];
  return performance.now() < (G.rapidUntil || 0) ? base * 0.5 : base;
}

// The shots for one trigger pull: offsets across the ship and angles (radians).
export function shotPattern() {
  const m = shipMark();
  const { w } = shipSize();
  const deg = Math.PI / 180;
  let shots;
  if (m === 1) shots = [{ dx: 0, a: 0 }];
  else if (m === 2) shots = [{ dx: -w * 0.36, a: 0 }, { dx: w * 0.36, a: 0 }];
  else if (m <= 4) shots = [{ dx: 0, a: 0 }, { dx: -w * 0.28, a: -10 * deg }, { dx: w * 0.28, a: 10 * deg }];
  else shots = [{ dx: 0, a: 0 }, { dx: -w * 0.22, a: -9 * deg }, { dx: w * 0.22, a: 9 * deg }, { dx: -w * 0.36, a: -20 * deg }, { dx: w * 0.36, a: 20 * deg }];
  // Spread Shot power-up: two extra wide shots.
  if (performance.now() < (G.spreadUntil || 0)) {
    shots.push({ dx: -w * 0.3, a: -26 * deg }, { dx: w * 0.3, a: 26 * deg });
  }
  return shots;
}
