// DEFENDER's original artwork (ships, hazards, power-ups), loaded once.
const load = (path) => { const img = new Image(); img.src = `assets/images/art/${path}.png`; return img; };

// Six marks of the DEFENDER: one per world, upgraded after each boss.
export const shipImages = [1, 2, 3, 4, 5, 6].map((n) => load(`ships/mk${n}`));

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

// Boss bodies (painted; the game adds the moving effects on top).
const loadWebp = (path) => { const img = new Image(); img.src = `assets/images/art/${path}.webp`; return img; };
export const bossImages = {
  storm: loadWebp('bosses/storm'),
  comet: loadWebp('bosses/comet'),
  twins: [loadWebp('bosses/twin_a'), loadWebp('bosses/twin_b')],
  ring: loadWebp('bosses/ring'),
  queen: loadWebp('bosses/queen'),
  darkstar: loadWebp('bosses/darkstar'),
};
