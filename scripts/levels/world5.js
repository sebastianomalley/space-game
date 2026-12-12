// World 5: The Nebula. Four levels, then a boss.
import { music } from './music.js?v=202612120850';

export default {
  world: 5,
  name: 'THE NEBULA',
  briefing: "Energy clouds will slow your engines. Mines and drones guard the way to the source. Stronger lasers online.",
  levels: [
  { // Level 21
    goal: { destroy: 18 }, spawnRolls: 3, speed: 1.25, mineChance: 0.06, cloudEvery: 10, powerupEvery: 17,
    backgroundAPI: { date: '2025-07-21' }, /* Cat's Paw Nebula from Webb */
    music: music.world5,
  },
  { // Level 22
    goal: { destroy: 20 }, spawnRolls: 3, speed: 1.3, mineChance: 0.06, droneChance: 0.05, cloudEvery: 9, powerupEvery: 16,
    backgroundAPI: { date: '2025-10-25' }, /* Rho Ophiuchi from Webb */
    music: music.world5,
  },
  { // Level 23
    goal: { survive: 50 }, spawnRolls: 3, speed: 1.3, mineChance: 0.07, droneChance: 0.07, cloudEvery: 8, gunsatChance: 0.06, gunFire: [3, 4.5], shotSpeed: 5, powerupEvery: 15,
    backgroundAPI: { date: '2025-04-09' }, /* Interstellar jet from Webb */
    music: music.world5,
  },
  { // Level 24
    goal: { destroy: 22 }, spawnRolls: 3, speed: 1.35, mineChance: 0.08, droneChance: 0.08, cloudEvery: 8, splitterChance: 0.15, powerupEvery: 15,
    backgroundAPI: { date: '2025-08-05' }, /* NGC 6072 from Webb */
    music: music.world5,
  },
  { // Level 25
    boss: 'queen', bossName: 'The Swarm Queen', bossHits: 100, spawnRolls: 2, maxOnScreen: 25, speed: 1.25, mineChance: 0.05, powerupEvery: 13,
    backgroundAPI: { date: '2025-07-16' }, /* Rosette Nebula */
    music: music.boss,
    musicStart: 1,
  },
  ],
};
