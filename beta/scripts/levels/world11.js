// World 11: Mars Outpost (World Pack). Levels 51-55.
// Defend a city from low over the ground. The pieces and rules live in
// ../w11.js, the boss in ../w11boss.js.
import { music } from './music.js?v=202612200800';

const quiet = { spawnRolls: -1, powerupEvery: 18 };
export default {
  world: 11,
  name: 'MARS OUTPOST',
  pack: true,
  briefing: 'The first city on Mars is lit, warm and full of people. Something is marching on it.',
  levels: [
  { ...quiet, spawnRolls: 1, speed: 1.1, w11: 'skim', goal: { destroy: 12 }, goalKind: 'skim', title: 'Low Approach', sub: 'Stop 12 Skimmers  ·  wait for the shadows to meet', skyId: 51, music: music.w11 },
  { ...quiet, w11: 'front', goal: { survive: 45 }, title: 'Dust Front', sub: 'Keep 2 of 3 domes lit for 45 seconds', filterEvery: 13, skyId: 52, music: music.w11 },
  { // Level 53: Blue Hour (special mission)
    ...quiet, w11: 'convoy', goal: { arches: 3 }, title: 'Blue Hour', scroll: 3,
    brief: "Fine dust turns sunset blue on Mars. The convoy carries a crystal that can decode the signal. Guide it home through three blue arches.",
    briefGoal: 'Fly through 3 blue arches  ·  save your reserve cells', skyId: 53, music: music.w11,
  },
  { ...quiet, w11: 'city', goal: { waves: 2 }, title: 'Three Districts', sub: 'Defend the city through 2 waves', skyId: 54, music: music.w11 },
  { ...quiet, boss: 'walker', bossName: 'The Dust Walker', bossHits: 230, powerupEvery: 16, skyId: 55, music: music.b11 },
  ],
};
