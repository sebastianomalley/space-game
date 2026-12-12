// Level 8: survive comets and armed satellites.
import { music } from './music.js?v=202612120710';

export default {
  goal: { survive: 50 },
  subtitle: 'Comet Alley',
  spawnRolls: 3,
  speed: 1.25,
  satelliteChance: 0.15,
  gunsatChance: 0.09,
  gunFire: [3, 4.5],
  shotSpeed: 5,
  splitterChance: 0.15,
  cometEvery: 6, // Seconds between comets.
  backgroundAPI: { date: '2026-06-16' }, // NASA APOD image for this date.  Default.
  music: music.world3,
};
