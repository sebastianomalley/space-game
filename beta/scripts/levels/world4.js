// World 4: The Ice Rings. Four levels, then a boss.
import { music } from './music.js?v=202612120826';

export default {
  world: 4,
  name: 'THE ICE RINGS',
  briefing: "Saturn's rings are breaking apart. Ice armor fitted, firing faster. Find the gaps in the walls of ice.",
  levels: [
  { // Level 16
    goal: { destroy: 16 }, spawnRolls: 3, speed: 1.2, iceChance: 0.2, satelliteChance: 0.1, powerupEvery: 18,
    backgroundAPI: { date: '2024-06-23' }, /* Colors of Saturn from Cassini */
    music: music.world4,
  },
  { // Level 17
    goal: { destroy: 18 }, spawnRolls: 3, speed: 1.25, iceChance: 0.25, waveEvery: 12, powerupEvery: 18,
    backgroundAPI: { date: '2025-06-10' }, /* Enceladus in true color */
    music: music.world4,
  },
  { // Level 18
    goal: { survive: 45 }, spawnRolls: 3, speed: 1.25, iceChance: 0.25, waveEvery: 10, gunsatChance: 0.07, gunFire: [3, 4.5], shotSpeed: 5, powerupEvery: 17,
    backgroundAPI: { date: '2022-11-26' }, /* Saturn at night */
    music: music.world4,
  },
  { // Level 19
    goal: { destroy: 20 }, spawnRolls: 3, speed: 1.3, iceChance: 0.28, waveEvery: 9, gunsatChance: 0.08, gunFire: [2.8, 4.2], shotSpeed: 5.2, cometEvery: 9, powerupEvery: 16,
    backgroundAPI: { date: '2025-02-23' }, /* Saturn in infrared */
    music: music.world4,
  },
  { // Level 20
    boss: 'ring', bossName: 'The Ring Guardian', bossHits: 90, spawnRolls: 2, maxOnScreen: 25, speed: 1.2, iceChance: 0.2, powerupEvery: 14,
    backgroundAPI: { date: '2025-05-03' }, /* Titan over Saturn */
    music: music.boss,
    musicStart: 1,
  },
  ],
};
