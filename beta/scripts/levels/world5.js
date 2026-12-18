// World 5: The Nebula. Four levels, then a boss.
import { music } from './music.js?v=202612181100';

export default {
  world: 5,
  name: 'THE NEBULA',
  briefing: "Energy clouds will slow your engines. Mines and drones guard the way to the source. Stronger lasers online.",
  levels: [
  { // Level 21
    goal: { destroy: 28 }, spawnRolls: 3, speed: 1.25, mineChance: 0.06, cloudEvery: 10, powerupEvery: 17,
    skyId: 21,
    music: music.w5,
  },
  { // Level 22
    goal: { destroy: 30 }, spawnRolls: 3, speed: 1.3, splitterChance: 0.16, powerupEvery: 16,
    skyId: 22,
    music: music.w5,
  },
  { // Level 23
    goal: { survive: 65 }, spawnRolls: 3, speed: 1.3, mineChance: 0.07, droneChance: 0.07, cloudEvery: 8, gunsatChance: 0.06, gunFire: [3, 4.5], shotSpeed: 5, powerupEvery: 15,
    skyId: 23,
    music: music.w5,
  },
  { // Level 24
    goal: { destroy: 34 }, spawnRolls: 3, speed: 1.35, mineChance: 0.08, droneChance: 0.08, cloudEvery: 8, splitterChance: 0.15, powerupEvery: 15,
    skyId: 24,
    music: music.w5,
  },
  { // Level 25
    boss: 'queen', bossName: 'The Swarm Queen', bossHits: 240, spawnRolls: 2, maxOnScreen: 25, speed: 1.25, mineChance: 0.05, powerupEvery: 13,
    skyId: 25,
    music: music.queen,
  },
  ],
};
