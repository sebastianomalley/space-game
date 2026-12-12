// Level 4: the asteroid belt. Faster rocks, and some split apart.
import { music } from './music.js?v=202612112051';

export default {
  goal: { destroy: 8 },
  subtitle: 'Asteroid Belt',
  spawnRolls: 3,
  speed: 1.25,
  satelliteChance: 0.15,
  splitterChance: 0.2,
  backgroundAPI: { date: '2025-12-29' }, // NASA APOD image for this date.  Default.
  music: music.world2,
};
