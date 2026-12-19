// World 8: The Colony (World Pack). Levels 36-40.
// Fly through a working shipyard: solid ivory girders and amber moving gates
// mark the way. The pieces and rules live in ../w8.js, the boss in ../w8boss.js.
import { music } from './music.js?v=202612192200';

const quiet = { spawnRolls: -1, powerupEvery: 20 };   // No falling rocks: the shipyard itself is the challenge.
export default {
  world: 8,
  name: 'THE COLONY',
  pack: true,
  briefing: 'A city of a million lights, still being built. Its shipyard never stops moving.',
  levels: [
  { ...quiet, w8: 'spans', goal: { pass: 5 }, title: 'Dock Nine', sub: 'Thread 5 girder pairs', goalLabel: 'Girders', scroll: 2.5, skyId: 36, music: music.w2 },
  { ...quiet, w8: 'gates', goal: { pass: 6 }, title: 'Shift Change', sub: 'Pass 6 sliding gates  ·  watch the chevrons', goalLabel: 'Gates', scroll: 2.6, keyEvery: 15, skyId: 37, music: music.w2 },
  { // Level 38: Power District (special mission)
    ...quiet, w8: 'solar', goal: { wings: 3 }, title: 'Power District', scroll: 2.7,
    brief: 'Like the space station above Earth, this city runs on sunlight. Three solar wings are stuck. Reach their service bays before the batteries fail.',
    briefGoal: 'Enter 3 side bays  ·  shoot each latch', skyId: 38, music: music.w5,
  },
  { ...quiet, w8: 'rush', goal: { pass: 4 }, title: 'Rush Hour', sub: 'Cross 4 cargo lanes  ·  girders block the beams', goalLabel: 'Lanes', scroll: 2.2, skyId: 39, music: music.w5 },
  { ...quiet, boss: 'dockmaster', bossName: 'Dockmaster', bossHits: 214, powerupEvery: 17, skyId: 40, music: music.ring },
  ],
};
