// The newer power-ups' names, colors, how often they drop and the first
// world each appears in (no imports, so any file can read it safely).
export const JET_MS = 10000, ROCKET_MS = 8000, TWIN_MS = 12000, FLAME_MS = 10000;
export const BOOSTS = {
  jet: { rgb: '40, 230, 200', label: 'JET BOOST', info: 'Faster engines for 10 seconds', weight: 14, world: 1 },
  rockets: { rgb: '205, 220, 240', label: 'ROCKETS', info: 'Homing missiles for 8 seconds', weight: 14, world: 2 },
  twin: { rgb: '255, 110, 200', label: 'TWIN', info: 'A second ship fights beside you', weight: 10, world: 3 },
  flame: { rgb: '255, 70, 35', label: 'FLAME SHOT', info: 'Burning lasers for 10 seconds', weight: 12, world: 4 },
  meteor: { rgb: '255, 145, 40', label: 'METEOR STRIKE', info: 'A meteor shower smashes everything', weight: 8, world: 5 },
};
