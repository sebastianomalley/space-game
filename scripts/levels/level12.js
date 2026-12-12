// Level 12: the final boss. Lightning, dives and rock volleys.
import { music } from './music.js?v=202612120657';

export default {
  boss: 'final',
  bossName: 'Dark Star',
  bossHits: 110,
  spawnRolls: 2,
  maxOnScreen: 30,
  speed: 1.35,
  splitterChance: 0.2,
  gunsatChance: 0.08,
  gunFire: [3, 4.5],
  shotSpeed: 5,
  backgroundAPI: { date: '2025-07-16' }, // NASA APOD image for this date.  Default.
  music: music.final,
};
