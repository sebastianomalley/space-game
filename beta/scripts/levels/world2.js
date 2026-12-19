// World 2: The Asteroid Belt. Four levels, then a boss.
import { music } from './music.js?v=202612200800';

export default {
  world: 2,
  name: 'THE ASTEROID BELT',
  briefing: "Signal 013 is coming from the shattered belt. Follow it through the debris. Armor and twin cannons online.",
  levels: [
  { // Level 6
    goal: { destroy: 14 }, spawnRolls: 3, speed: 1.05, splitterChance: 0.12, satelliteChance: 0.08, powerupEvery: 22,
    skyId: 6,
    music: music.w2,
  },
  { // Level 7
    goal: { destroy: 16 }, spawnRolls: 3, speed: 1.1, splitterChance: 0.18, satelliteChance: 0.1, powerupEvery: 22,
    skyId: 7,
    music: music.w2,
  },
  { // Level 8
    // Structure pilot: moving rock gates (World 8's rules, see ../w8.js) among the falling rocks.
    goal: { survive: 50 }, w8: 'gates', mix: true, skin: 'belt', scroll: 2.2, hint: 'Thread the rock gates',
    spawnRolls: 2, speed: 1.1, splitterChance: 0.18, showerEvery: 14, powerupEvery: 20,
    skyId: 8,
    music: music.w2,
  },
  { // Level 9
    goal: { destroy: 20 }, spawnRolls: 3, speed: 1.15, splitterChance: 0.2, showerEvery: 16, cometEvery: 9, powerupEvery: 20,
    skyId: 9,
    music: music.w2,
  },
  { // Level 10
    boss: 'comet', bossName: 'The Comet', bossHits: 140, spawnRolls: 2, maxOnScreen: 30, speed: 1.1, splitterChance: 0.15, powerupEvery: 16,
    skyId: 10,
    music: music.comet,
  },
  ],
};
