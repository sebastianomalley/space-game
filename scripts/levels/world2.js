// World 2: The Asteroid Belt. Four levels, then a boss.
import { music } from './music.js?v=202612120830';

export default {
  world: 2,
  name: 'THE ASTEROID BELT',
  briefing: "The surge has shattered the belt. Your ship has been armored for the rocks ahead. Twin cannons online.",
  levels: [
  { // Level 6
    goal: { destroy: 10 }, spawnRolls: 3, speed: 1.05, splitterChance: 0.12, satelliteChance: 0.08, powerupEvery: 22,
    backgroundAPI: { date: '2025-04-25' }, /* Asteroid Donaldjohanson */
    music: music.world2,
  },
  { // Level 7
    goal: { destroy: 12 }, spawnRolls: 3, speed: 1.1, splitterChance: 0.18, satelliteChance: 0.1, powerupEvery: 22,
    backgroundAPI: { date: '2023-05-28' }, /* Ida and Dactyl */
    music: music.world2,
  },
  { // Level 8
    goal: { survive: 40 }, spawnRolls: 3, speed: 1.1, splitterChance: 0.18, showerEvery: 14, powerupEvery: 20,
    backgroundAPI: { date: '2025-10-19' }, /* Comet 67P */
    music: music.world2,
  },
  { // Level 9
    goal: { destroy: 14 }, spawnRolls: 3, speed: 1.15, splitterChance: 0.2, showerEvery: 16, cometEvery: 9, powerupEvery: 20,
    backgroundAPI: { date: '2024-03-26' }, /* Comet Pons-Brooks */
    music: music.world2,
  },
  { // Level 10
    boss: 'comet', bossName: 'The Comet', bossHits: 70, spawnRolls: 2, maxOnScreen: 30, speed: 1.1, splitterChance: 0.15, powerupEvery: 16,
    backgroundAPI: { date: '2022-09-29' }, /* DART impact */
    music: music.boss,
    musicStart: 1,
  },
  ],
};
