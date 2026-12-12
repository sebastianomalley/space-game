// Level 9: the twin boss. Break both halves.
import { music } from './music.js?v=202612111937';

export default {
  boss: 'twin',
  bossName: 'The Twins',
  bossHits: 80,
  spawnRolls: 2,
  maxOnScreen: 30,
  speed: 1.3,
  gunsatChance: 0.1,
  backgroundAPI: { date: '2022-10-20' }, // NASA APOD image for this date.  Default.
  music: music.boss,
  musicStart: 1,
};
