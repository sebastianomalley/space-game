// Level 2: clear 5; satellites start appearing.
import { music } from './music.js?v=202612120657';

export default {
  goal: { destroy: 8 },
  spawnRolls: 3,
  maxOnScreen: 100,
  satelliteChance: 0.2,
  backgroundAPI: { date: '2024-12-09' }, // NASA APOD image for this date.  Default.
  music: music.level2,
  musicStart: 5, // Start 5 seconds in.
};
