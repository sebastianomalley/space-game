// Level 9: the twin boss. Break both halves.
import { music } from './music.js?v=202612120710';

export default {
  boss: 'twin',
  bossName: 'The Twins',
  bossHits: 70,
  spawnRolls: 2,
  maxOnScreen: 30,
  speed: 1.2,
  gunsatChance: 0.05,
  gunFire: [3.5, 5],
  shotSpeed: 4.5,
  backgroundAPI: { date: '2022-10-20' }, // NASA APOD image for this date.  Default.
  music: music.boss,
  musicStart: 1,
};
