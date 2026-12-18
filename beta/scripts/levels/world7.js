// World 7: The Outer Rim (World Pack, Season 2). Levels 31-35.
// Find threats by what disappears behind them: dark Kite scouts and Veils
// keep a pale outline; a Prism shows them in full for a few seconds.
// The new pieces and rules live in ../w7.js.
import { music } from './music.js?v=202612191300';

export default {
  world: 7,
  name: 'THE OUTER RIM',
  pack: true,
  briefing: 'Beyond Neptune, the Kuiper Belt holds countless icy bodies. Something out here is moving between them.',
  levels: [
  { // Level 31: Last Light
    w7: 'kites', goal: { destroy: 12 }, goalKind: 'kite', goalLabel: 'Scouts', title: 'Last Light',
    spawnRolls: 3, speed: 1.25, kiteChance: 0.38, kiteFire: true, shotSpeed: 6, iceChance: 0.15, powerupEvery: 20,
    skyId: 31, music: music.w4,
  },
  { // Level 32: Blind Transit
    w7: 'veils', goal: { destroy: 8 }, goalKind: 'veil', goalLabel: 'Veils', title: 'Blind Transit',
    spawnRolls: 3, speed: 1.3, veilChance: 0.3, kiteChance: 0.18, kiteFire: true, shotSpeed: 6, iceChance: 0.12, powerupEvery: 22, prismEvery: 12,
    skyId: 32, music: music.w4,
  },
  { // Level 33: Cold Census (special mission)
    w7: 'scan', goal: { found: 3 }, title: 'Cold Census',
    brief: 'Our survey expects ice beyond Neptune, but three of those shadows are changing course. Stay in the probe\'s beam to scan, then destroy each shadow it uncovers.',
    spawnRolls: 2, speed: 1.2, kiteChance: 0.3, kiteFire: true, shotSpeed: 5.5, iceChance: 0.15, powerupEvery: 22,
    skyId: 33, music: music.w6,
  },
  { // Level 34: Sunless Run
    w7: 'vents', goal: { survive: 50 }, title: 'Sunless Run',
    spawnRolls: 3, speed: 1.35, veilChance: 0.18, kiteChance: 0.22, kiteFire: true, shotSpeed: 6, iceChance: 0.18, powerupEvery: 20, ventEvery: 2.6,
    skyId: 34, music: music.w6,
  },
  { // Level 35: The Occulter (boss)
    boss: 'occulter', bossName: 'The Occulter', bossHits: 220, spawnRolls: 1, maxOnScreen: 24, speed: 1.15, powerupEvery: 16,
    skyId: 35, music: music.final,
  },
  ],
};
