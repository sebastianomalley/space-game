// Level 6: the comet boss. It dives at you.
import { music } from './music.js?v=202612120657';

export default {
  boss: 'comet',
  bossName: 'The Comet',
  bossHits: 60,
  spawnRolls: 2,
  maxOnScreen: 30,
  speed: 1.15,
  splitterChance: 0.2,
  backgroundAPI: { date: '2025-06-06' }, // NASA APOD image for this date.  Default.
  music: music.boss,
  musicStart: 1,
};
