// Level 1: clear 3 asteroids.
import { music } from './music.js?v=202612112030';

export default {
  goal: { destroy: 3 },
  spawnRolls: 2,
  backgroundAPI: { date: '2024-11-21' }, // NASA APOD image for this date.  Default.
  music: music.level1,
};
