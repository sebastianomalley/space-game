// World 10: Mining Frontier (World Pack). Levels 46-50.
// Cut your own way through: bright seams open the rock, machines close it.
// The pieces and rules live in ../w10.js, the boss in ../w10boss.js.
import { music } from './music.js?v=202612200800';

const quiet = { spawnRolls: -1, powerupEvery: 20 };
export default {
  world: 10,
  name: 'MINING FRONTIER',
  pack: true,
  briefing: 'A refinery chained to a pile of rubble. The way out is whatever you can cut.',
  levels: [
  { ...quiet, w10: 'cut', goal: { seams: 5 }, title: 'First Cut', sub: 'Break 5 bright seams', scroll: 2.3, skyId: 46, music: music.w10 },
  { ...quiet, w10: 'run', goal: { pass: 4 }, title: 'Conveyor Run', sub: 'Pass 4 crushers  ·  stop the Drill mites', scroll: 2.3, tipEvery: 14, skyId: 47, music: music.w10 },
  { // Level 48: Loose Ground (special mission)
    ...quiet, w10: 'cores', goal: { cores: 3 }, title: 'Loose Ground', scroll: 2.3,
    brief: "Like Bennu, this asteroid is loose rubble. Three survey cores picked up a pulse inside the rock. Free them without collapsing the mine.",
    briefGoal: 'Cut each seam  ·  grab the core  ·  spare the braces', skyId: 48, music: music.w10,
  },
  { ...quiet, w10: 'forks', goal: { pass: 3 }, title: 'Blast Shift', sub: '3 forks  ·  cut the shortcut or dodge the carts', scroll: 2.3, wide: 290, skyId: 49, music: music.w10 },
  { ...quiet, boss: 'borer', bossName: 'The Borer', bossHits: 225, powerupEvery: 17, skyId: 50, music: music.b10 },
  ],
};
