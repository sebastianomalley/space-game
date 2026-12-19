// World 3: The Gas Giants. Four levels, then a boss.
import { music } from './music.js?v=202612192345';

export default {
  world: 3,
  name: 'THE GAS GIANTS',
  briefing: "Something out here is arming old satellites, and the storms throw lightning across your path. Triple cannons online.",
  levels: [
  { // Level 11
    goal: { destroy: 20 }, spawnRolls: 3, speed: 1.15, satelliteChance: 0.12, gunsatChance: 0.05, gunFire: [3.5, 5], shotSpeed: 4.5, powerupEvery: 20,
    skyId: 11,
    music: music.w3,
  },
  { // Level 12
    goal: { destroy: 22 }, spawnRolls: 3, speed: 1.2, satelliteChance: 0.12, gunsatChance: 0.07, gunFire: [3.2, 4.8], shotSpeed: 4.8, stormEvery: 12, powerupEvery: 20,
    skyId: 12,
    music: music.w3,
  },
  { // Level 13
    // Structure pilot: tumbling hulks (World 9's rules, see ../w9.js) that also stop enemy fire.
    goal: { survive: 55 }, w9: 'watch', mix: true, skin: 'giant', scroll: 2.1, hint: 'Hulks stop enemy fire',
    spawnRolls: 2, speed: 1.2, gunsatChance: 0.08, gunFire: [3, 4.5], shotSpeed: 5, stormEvery: 10, cometEvery: 8, powerupEvery: 18,
    skyId: 13,
    music: music.w3,
  },
  { // Level 14
    goal: { destroy: 25 }, spawnRolls: 3, speed: 1.25, gunsatChance: 0.09, gunFire: [3, 4.5], shotSpeed: 5, stormEvery: 9, splitterChance: 0.15, powerupEvery: 18,
    skyId: 14,
    music: music.w3,
  },
  { // Level 15
    boss: 'twin', bossName: 'The Twins', bossHits: 170, spawnRolls: 2, maxOnScreen: 30, speed: 1.2, gunsatChance: 0.05, gunFire: [3.5, 5], shotSpeed: 4.5, powerupEvery: 15,
    skyId: 15,
    music: music.twins,
  },
  ],
};
