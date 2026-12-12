// Level 3: the lightning boss.
import { music } from './music.js?v=202612112051';

export default {
  boss: 'lightning',
  bossName: 'The Storm',
  bossHits: 50,
  spawnRolls: 4,
  maxOnScreen: 30,
  satelliteChance: 0.25,
  backgroundAPI: { date: '2024-11-28' }, // NASA APOD image for this date.  Default.
  music: music.boss,
  musicStart: 1,
};
