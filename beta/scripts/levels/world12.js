// World 12: The Beacon Network (World Pack). Levels 56-60.
// Carry a signal: fly through the right shapes, in order. The rules live in
// ../w12.js, the boss in ../w12boss.js.
import { music } from './music.js?v=202612200800';

const relay = { spawnRolls: 1, speed: 1.15, powerupEvery: 18 };
export default {
  world: 12,
  name: 'THE BEACON NETWORK',
  pack: true,
  briefing: 'A chain of beacons carries every message home. Someone is trying to silence it.',
  levels: [
  { ...relay, w12: 'gates', goal: { links: 6 }, seq: [['circle', 'bar'], ['bar', 'circle'], ['circle', 'bar']], title: 'First Contact', sub: 'Fly through the shapes in order  ·  shoot the Jammers', scroll: 3, jamEvery: 2, skyId: 56, music: music.w12 },
  { ...relay, w12: 'mirrors', goal: { routes: 2 }, title: 'Cross Talk', sub: 'Shoot the mirrors to carry 2 beams home', keyEvery: 14, skyId: 57, music: music.w12 },
  { // Level 58: The Handoff (special mission)
    ...relay, w12: 'gates', goal: { links: 9 }, title: 'The Handoff', scroll: 3.1, jamEvery: 3, stations: true,
    seq: [['circle', 'triangle', 'bar'], ['triangle', 'bar', 'circle'], ['bar', 'circle', 'triangle']],
    brief: 'Three antenna sites around Earth take turns tracking distant spacecraft. Carry one message across our three stations without losing the link.',
    briefGoal: 'Fly through each shape in order  ·  3 stations', skyId: 58, music: music.w12,
  },
  { ...relay, w12: 'gates', goal: { links: 8 }, seq: [['triangle', 'circle', 'bar', 'circle'], ['bar', 'triangle', 'circle', 'triangle']], title: 'False Echo', sub: 'Follow four shapes  ·  shoot the hollow Mimics', scroll: 3.2, jamEvery: 3, mimics: true, skyId: 59, music: music.w12 },
  { spawnRolls: -1, boss: 'conductor', bossName: 'The Conductor', bossHits: 235, powerupEvery: 16, skyId: 60, music: music.b12 },
  ],
};
