// World 3: The Gas Giants. Four levels, then a boss.
import { music } from './music.js?v=202612121719';

export default {
  world: 3,
  name: 'THE GAS GIANTS',
  briefing: "Something out here is arming old satellites, and the storms throw lightning across your path. Triple cannons online.",
  levels: [
  { // Level 11
    goal: { destroy: 20 }, spawnRolls: 3, speed: 1.15, satelliteChance: 0.12, gunsatChance: 0.05, gunFire: [3.5, 5], shotSpeed: 4.5, powerupEvery: 20,
    backgroundAPI: { date: '2023-05-23' }, /* Jupiter's swirls from Juno */
    music: music.w3,
  },
  { // Level 12
    goal: { destroy: 22 }, spawnRolls: 3, speed: 1.2, satelliteChance: 0.12, gunsatChance: 0.07, gunFire: [3.2, 4.8], shotSpeed: 4.8, stormEvery: 12, powerupEvery: 20,
    backgroundAPI: { date: '2021-12-29' }, /* Giant storms on Jupiter */
    music: music.w3,
  },
  { // Level 13
    goal: { survive: 55 }, spawnRolls: 3, speed: 1.2, gunsatChance: 0.08, gunFire: [3, 4.5], shotSpeed: 5, stormEvery: 10, cometEvery: 8, powerupEvery: 18,
    backgroundAPI: { date: '2025-03-09' }, /* Cyclones at Jupiter's pole */
    music: music.w3,
  },
  { // Level 14
    goal: { destroy: 25 }, spawnRolls: 3, speed: 1.25, gunsatChance: 0.09, gunFire: [3, 4.5], shotSpeed: 5, stormEvery: 9, splitterChance: 0.15, powerupEvery: 18,
    backgroundAPI: { date: '2022-04-27' }, /* Moon shadow on Jupiter (Juno) */
    music: music.w3,
  },
  { // Level 15
    boss: 'twin', bossName: 'The Twins', bossHits: 170, spawnRolls: 2, maxOnScreen: 30, speed: 1.2, gunsatChance: 0.05, gunFire: [3.5, 5], shotSpeed: 4.5, powerupEvery: 15,
    backgroundAPI: { date: '2022-07-20' }, /* Jupiter in infrared from Webb */
    music: music.twins,
  },
  ],
};
