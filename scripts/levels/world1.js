// World 1: Near Earth. Four levels, then a boss.
import { music } from './music.js?v=202612120843';

export default {
  world: 1,
  name: 'NEAR EARTH',
  briefing: "Debris is raining down on Earth's orbit. Clear a path, and find out what is stirring the storm.",
  levels: [
  { // Level 1
    goal: { destroy: 6 }, spawnRolls: 2, junkChance: 0.05, powerupEvery: 25,
    backgroundAPI: { date: '2025-04-20' }, /* Orion Nebula, visible and infrared */
    music: music.level1,
  },
  { // Level 2
    goal: { destroy: 8 }, spawnRolls: 2, satelliteChance: 0.12, junkChance: 0.08, powerupEvery: 25,
    backgroundAPI: { date: '2022-11-17' }, /* Planet Earth from Orion */
    music: music.level2,
    musicStart: 5,
  },
  { // Level 3
    goal: { destroy: 10 }, spawnRolls: 3, satelliteChance: 0.16, junkChance: 0.08, powerupEvery: 22,
    backgroundAPI: { date: '2022-02-27' }, /* Earthrise */
    music: music.level1,
  },
  { // Level 4
    goal: { survive: 35 }, spawnRolls: 3, satelliteChance: 0.18, junkChance: 0.1, powerupEvery: 20,
    backgroundAPI: { date: '2024-09-13' }, /* Aurora and the Space Station */
    music: music.level2,
    musicStart: 5,
  },
  { // Level 5
    boss: 'lightning', bossName: 'The Storm', bossHits: 50, spawnRolls: 3, maxOnScreen: 30, satelliteChance: 0.18, powerupEvery: 18,
    backgroundAPI: { date: '2022-11-23' }, /* Earthset from Orion */
    music: music.boss,
    musicStart: 1,
  },
  ],
};
