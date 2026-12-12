// Level 10: deep space. Everything at once.
import { music } from './music.js?v=202612112048';

export default {
  goal: { destroy: 15 },
  subtitle: 'Deep Space',
  spawnRolls: 4,
  speed: 1.5,
  satelliteChance: 0.2,
  gunsatChance: 0.15,
  splitterChance: 0.25,
  cometEvery: 6,
  backgroundAPI: { date: '2026-12-07' }, // NASA APOD image for this date.  Default.
  music: music.world4,
};
