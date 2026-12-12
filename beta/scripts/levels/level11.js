// Level 11: survive the storm.
import { music } from './music.js?v=202612112051';

export default {
  goal: { survive: 75 },
  subtitle: 'The Gauntlet',
  spawnRolls: 4,
  speed: 1.6,
  satelliteChance: 0.2,
  gunsatChance: 0.18,
  splitterChance: 0.3,
  cometEvery: 5,
  showerEvery: 12,
  backgroundAPI: { date: '2024-11-25' }, // NASA APOD image for this date.  Default.
  music: music.world4,
};
