// Level 10: deep space. Everything at once.
import { music } from './music.js?v=202612120657';

export default {
  goal: { destroy: 15 },
  subtitle: 'Deep Space',
  spawnRolls: 3,
  speed: 1.35,
  satelliteChance: 0.2,
  gunsatChance: 0.11,
  gunFire: [2.6, 4],
  shotSpeed: 5.5,
  splitterChance: 0.2,
  cometEvery: 7,
  backgroundAPI: { date: '2026-12-07' }, // NASA APOD image for this date.  Default.
  music: music.world4,
};
