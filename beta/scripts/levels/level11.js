// Level 11: survive the storm.
import { music } from './music.js?v=202612120710';

export default {
  goal: { survive: 60 },
  subtitle: 'The Gauntlet',
  spawnRolls: 4,
  speed: 1.45,
  satelliteChance: 0.2,
  gunsatChance: 0.13,
  gunFire: [2.4, 3.6],
  shotSpeed: 6,
  splitterChance: 0.25,
  cometEvery: 6,
  showerEvery: 14,
  backgroundAPI: { date: '2024-11-25' }, // NASA APOD image for this date.  Default.
  music: music.world4,
};
