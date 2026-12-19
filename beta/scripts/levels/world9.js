// World 9: The Graveyard (World Pack). Levels 41-45.
// Wrecks that tumble, tanks that blow, machines that still hunt. The pieces
// and rules live in ../w9.js, the boss in ../w9boss.js.
import { music } from './music.js?v=202612192345';

const quiet = { spawnRolls: -1, powerupEvery: 20 };
export default {
  world: 9,
  name: 'THE GRAVEYARD',
  pack: true,
  briefing: 'A whole fleet died here. Not everything in it stopped moving.',
  levels: [
  { ...quiet, w9: 'watch', goal: { pass: 4, kills: 5 }, goalKind: 'scav', title: 'Silent Watch', sub: 'Pass 4 hulks  ·  destroy 5 Scavengers', scroll: 2.1, skyId: 41, music: music.w6 },
  { ...quiet, w9: 'split', goal: { pass: 3 }, title: 'Split Hull', sub: 'Fly through 3 broken cruisers', scroll: 2.2, sealEvery: 11, skyId: 42, music: music.w6 },
  { // Level 43: Last Transmission (special mission)
    ...quiet, w9: 'signal', goal: { scans: 3 }, title: 'Last Transmission', scroll: 2.5,
    brief: 'Dead satellites and spent rockets still circle Earth. One of these tumbling wrecks has a working recorder. Bring its last transmission home.',
    briefGoal: 'Scan 3 wrecks  ·  carry the recorder out', skyId: 43, music: music.w5,
  },
  { ...quiet, w9: 'chain', goal: { survive: 40 }, title: 'Chain Reaction', sub: 'Survive 40 seconds  ·  cut the Harpoon lines', scroll: 2, sealEvery: 16, skyId: 44, music: music.w6 },
  { ...quiet, boss: 'undertaker', bossName: 'The Undertaker', bossHits: 225, powerupEvery: 17, skyId: 45, music: music.storm },
  ],
};
