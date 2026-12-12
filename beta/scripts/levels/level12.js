// Level 12: the final boss. Lightning, dives and rock volleys.
import { music } from './music.js?v=202612112011';

export default {
  boss: 'final',
  bossName: 'Dark Star',
  bossHits: 120,
  spawnRolls: 2,
  maxOnScreen: 30,
  speed: 1.4,
  splitterChance: 0.2,
  gunsatChance: 0.1,
  backgroundAPI: { date: '2025-07-16' }, // NASA APOD image for this date.  Default.
  music: music.final,
};
