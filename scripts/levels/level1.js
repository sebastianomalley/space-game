// Level 1: clear 6 asteroids. Background: the Orion Nebula in visible and infrared light.
import { music } from './music.js?v=202612120710';

export default {
  goal: { destroy: 6 },
  spawnRolls: 2,
  backgroundAPI: { date: '2025-04-20' }, // NASA APOD image for this date.  Default.
  music: music.level1,
};
