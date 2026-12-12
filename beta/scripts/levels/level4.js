// Level 4: the asteroid belt. Faster rocks, and some split apart.
import { music } from './music.js?v=202612120657';

export default {
  goal: { destroy: 10 },
  subtitle: 'Asteroid Belt',
  spawnRolls: 3,
  speed: 1.1,
  satelliteChance: 0.15,
  splitterChance: 0.15,
  backgroundAPI: { date: '2025-12-29' }, // NASA APOD image for this date.  Default.
  music: music.world2,
};
