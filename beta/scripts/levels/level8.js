// Level 8: survive comets and armed satellites.
import { music } from './music.js?v=202612112059';

export default {
  goal: { survive: 60 },
  subtitle: 'Comet Alley',
  spawnRolls: 3,
  speed: 1.35,
  satelliteChance: 0.2,
  gunsatChance: 0.15,
  splitterChance: 0.2,
  cometEvery: 4, // Seconds between comets.
  backgroundAPI: { date: '2026-06-16' }, // NASA APOD image for this date.  Default.
  music: music.world3,
};
