// World 6: The Black Hole. Four levels, then a boss.
import { music } from './music.js?v=202612120944';

export default {
  world: 6,
  name: 'THE BLACK HOLE',
  briefing: "This is where it began. Its pull grows stronger the closer you get. Your ship is at full power. End it.",
  levels: [
  { // Level 26
    goal: { destroy: 20 }, spawnRolls: 3, speed: 1.35, gravity: true, droneChance: 0.05, splitterChance: 0.15, powerupEvery: 15,
    backgroundAPI: { date: '2024-11-13' }, /* NGC 1365 from Webb */
    music: music.w6,
  },
  { // Level 27
    goal: { destroy: 22 }, spawnRolls: 3, speed: 1.35, gravity: true, iceChance: 0.15, mineChance: 0.06, gunsatChance: 0.07, gunFire: [3, 4.5], shotSpeed: 5, powerupEvery: 15,
    backgroundAPI: { date: '2025-02-21' }, /* Hubble's Andromeda mosaic */
    music: music.w6,
  },
  { // Level 28
    goal: { survive: 55 }, spawnRolls: 3, speed: 1.4, gravity: true, droneChance: 0.07, stormEvery: 10, cometEvery: 8, powerupEvery: 14,
    backgroundAPI: { date: '2024-07-15' }, /* Tadpole Galaxy */
    music: music.w6,
  },
  { // Level 29
    goal: { destroy: 25 }, spawnRolls: 4, speed: 1.45, gravity: true, droneChance: 0.06, mineChance: 0.05, gunsatChance: 0.08, gunFire: [2.8, 4.2], shotSpeed: 5.5, splitterChance: 0.15, iceChance: 0.1, cometEvery: 9, powerupEvery: 13,
    backgroundAPI: { date: '2025-06-13' }, /* Rubin's galaxy */
    music: music.w6,
  },
  { // Level 30
    boss: 'final', bossName: 'Dark Star', bossHits: 130, gravity: true, spawnRolls: 2, maxOnScreen: 25, speed: 1.35, splitterChance: 0.15, gunsatChance: 0.06, gunFire: [3, 4.5], shotSpeed: 5, powerupEvery: 12,
    backgroundAPI: { date: '2025-02-07' }, /* Bullseye Galaxy */
    music: music.final, musicStart: 6.32,
  },
  ],
};
