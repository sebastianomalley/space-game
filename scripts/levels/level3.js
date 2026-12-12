// Level 3: the lightning boss.
import { music } from './music.js?v=202612120657';

export default {
  boss: 'lightning',
  bossName: 'The Storm',
  bossHits: 50,
  spawnRolls: 3,
  maxOnScreen: 30,
  satelliteChance: 0.2,
  backgroundAPI: { date: '2024-11-28' }, // NASA APOD image for this date.  Default.
  music: music.boss,
  musicStart: 1,
};
