// World 4: The Ice Rings. Four levels, then a boss.
import { music } from './music.js?v=202612200100';

export default {
  world: 4,
  name: 'THE ICE RINGS',
  briefing: "Saturn's rings are breaking apart. Ice armor fitted, firing faster. Find the gaps in the walls of ice.",
  levels: [
  { // Level 16
    goal: { destroy: 24 }, spawnRolls: 3, speed: 1.2, iceChance: 0.2, satelliteChance: 0.1, powerupEvery: 18,
    skyId: 16,
    music: music.w4,
  },
  { // Level 17
    goal: { destroy: 26 }, spawnRolls: 3, speed: 1.25, iceChance: 0.25, waveEvery: 12, powerupEvery: 18,
    skyId: 17,
    music: music.w4,
  },
  { // Level 18
    // Structure pilot: an ice tunnel with walls to cut (World 10's rules, see ../w10.js). They stand in for the old ice waves here.
    goal: { survive: 60 }, w10: 'cut', mix: true, skin: 'ice', scroll: 2.3, wide: 300, hint: 'Shoot the bright seam',
    spawnRolls: 2, speed: 1.25, iceChance: 0.25, gunsatChance: 0.07, gunFire: [3, 4.5], shotSpeed: 5, powerupEvery: 17,
    skyId: 18,
    music: music.w4,
  },
  { // Level 19
    goal: { destroy: 30 }, spawnRolls: 3, speed: 1.3, iceChance: 0.28, waveEvery: 9, gunsatChance: 0.08, gunFire: [2.8, 4.2], shotSpeed: 5.2, cometEvery: 9, powerupEvery: 16,
    skyId: 19,
    music: music.w4,
  },
  { // Level 20
    boss: 'ring', bossName: 'The Ring Guardian', bossHits: 200, spawnRolls: 2, maxOnScreen: 25, speed: 1.2, iceChance: 0.2, powerupEvery: 14,
    skyId: 20,
    music: music.ring,
  },
  ],
};
