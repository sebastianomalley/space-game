// World 1: Near Earth. Four levels, then a boss.
import { music } from './music.js?v=202612140035';

export default {
  world: 1,
  name: 'NEAR EARTH',
  briefing: "Debris is raining down on Earth's orbit. Clear a path, and find out what is stirring the storm.",
  levels: [
  { // Level 1
    goal: { destroy: 8 }, spawnRolls: 2, junkChance: 0.05, powerupEvery: 25,
    backgroundAPI: { date: '2009-02-22' }, /* Orion Nebula: the Hubble view (NASA, ESA: free to use) */
    music: music.w1,
  },
  { // Level 2
    goal: { destroy: 10 }, spawnRolls: 2, satelliteChance: 0.12, junkChance: 0.08, powerupEvery: 25,
    backgroundAPI: { date: '2022-02-06' }, /* Blue Marble Earth */
    music: music.w1,
  },
  { // Level 3
    goal: { destroy: 12 }, spawnRolls: 3, satelliteChance: 0.16, junkChance: 0.08, powerupEvery: 22,
    backgroundAPI: { date: '2022-02-27' }, /* Earthrise */
    music: music.w1,
  },
  { // Level 4
    goal: { survive: 40 }, spawnRolls: 3, satelliteChance: 0.18, junkChance: 0.1, powerupEvery: 20,
    backgroundAPI: { date: '2024-09-13' }, /* Aurora and the Space Station */
    music: music.w1,
  },
  { // Level 5
    boss: 'lightning', bossName: 'The Storm', bossHits: 90, spawnRolls: 3, maxOnScreen: 30, satelliteChance: 0.18, powerupEvery: 18,
    backgroundAPI: { date: '2022-11-23' }, /* Earthset from Orion */
    music: music.storm,
  },
  ],
};
