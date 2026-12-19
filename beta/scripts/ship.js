// The player's ship: which Mark it is, how big it's drawn, and how it fires.
import { G } from './state.js?v=202612200400';
import { rateFactor, skinFor } from './economy.js';
import { shipImages } from './art.js?v=202612200400';

export const MARK_NAMES = ['', 'MARK I', 'MARK II', 'MARK III', 'MARK IV', 'MARK V', 'MARK VI', 'MARK VII', 'MARK VIII', 'MARK IX', 'MARK X', 'MARK XI', 'MARK XII'];
export const MARK_PERKS = ['', 'Single cannon', 'Twin cannons', 'Triple shot', 'Triple shot, faster fire', 'Triple shot, stronger lasers', 'Full power: fastest and strongest', 'Nightjar: Forecast shows where everything is going', 'Kestrel: Vector Brake holds the scenery still', 'Wraith: Ghost Buoy draws enemy aim', 'Auger: Rivet strips armor', 'Meridian: Interceptor stops what comes close', 'Chorus: Loop plays your shots again'];
// Damage each laser does to a boss: later Marks fire more lasers, each a
// bit weaker, so boss fights stay a fight (rocks still pop in the usual hits).
export const LASER_DAMAGE = [0, 1, 0.6, 0.45, 0.45, 0.55, 0.6, 0.6, 0.55, 0.55, 0.55, 0.55, 0.55];
// Laser color for each Mark.
export const LASER_COLORS = ['', '#7CFC00', '#ffd23f', '#3fd8ff', '#bff6ff', '#ff5cf0', '#ffcf4a', '#82e6cd', '#ffd471', '#d7b0ff', '#ff9457', '#ff8a76', '#83b4ff'];

export const shipMark = () => Math.min(12, Math.max(1, G.shipMark || 1));   // (7 and up: the World Packs' ships.)
export const shipImage = () => skinFor(shipMark());   // With the chosen skin, if any.

// Drawn size of the current ship (all about the same height; later Marks a bit bigger).
export function shipSize(mark = shipMark()) {
  const img = shipImages[mark - 1];
  const h = Math.min(164, 128 + (mark - 1) * 4);
  const aspect = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0.8;
  return { w: h * aspect, h };
}

// Time between shots (ms): faster on later Marks and with Rapid Fire.
export function fireInterval() {
  const base = { 1: 150, 2: 150, 3: 150, 4: 130, 5: 125, 6: 115, 7: 135, 8: 120, 9: 120, 10: 120, 11: 120, 12: 115 }[shipMark()];
  return (performance.now() < (G.rapidUntil || 0) ? base * 0.5 : base) * rateFactor();   // Fire Rate upgrade.
}

// The shots for one trigger pull: offsets across the ship and angles (radians).
export function shotPattern() {
  const m = shipMark();
  const { w } = shipSize();
  const deg = Math.PI / 180;
  let shots;
  if (m === 1) shots = [{ dx: 0, a: 0 }];
  else if (m === 2) shots = [{ dx: -w * 0.36, a: 0 }, { dx: w * 0.36, a: 0 }];
  else if (m === 7) shots = [{ dx: -w * 0.16, a: -2 * deg }, { dx: w * 0.16, a: 2 * deg }];   // Nightjar: twin lightning bolts.
  else if (m === 10) shots = [{ dx: 0, a: 0 }, { dx: -w * 0.1, a: 0 }, { dx: w * 0.1, a: 0 }];   // Auger: tight together, for cutting seams.
  else if (m === 11) shots = [{ dx: 0, a: 0 }, { dx: -w * 0.24, a: -2 * deg }, { dx: w * 0.24, a: 2 * deg }];   // Meridian: nose and wing roots.
  else if (m === 12) shots = [{ dx: 0, a: 0 }, { dx: -w * 0.14, a: 0 }, { dx: w * 0.14, a: 0 }];   // Chorus: the two tines and the note between.
  else if (m === 9) shots = [{ dx: 0, a: 0 }, { dx: -w * 0.3, a: -2 * deg }, { dx: w * 0.22, a: 3 * deg }];   // Wraith: a little lopsided, like the ship.
  else if (m === 8) shots = [{ dx: 0, a: 0 }, { dx: -w * 0.2, a: 0 }, { dx: w * 0.2, a: 0 }];   // Kestrel: straight from its twin booms and nose.
  else shots = [{ dx: 0, a: 0 }, { dx: -w * 0.25, a: -5 * deg }, { dx: w * 0.25, a: 5 * deg }]; // A tight triple.
  // Spread Shot power-up (the only way to get the wide fan): two wide shots
  // on each side for a few seconds.
  if (performance.now() < (G.spreadUntil || 0)) {
    shots.push({ dx: -w * 0.3, a: -16 * deg, extra: true }, { dx: w * 0.3, a: 16 * deg, extra: true }, { dx: -w * 0.36, a: -28 * deg, extra: true }, { dx: w * 0.36, a: 28 * deg, extra: true });
  }
  return shots;
}

export function shieldRadius(){const {w,h}=shipSize();return Math.max(w,h)*.62}
