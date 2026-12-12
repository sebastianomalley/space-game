// Level 7: gas giants. Some satellites shoot back.
import { music } from './music.js?v=202612112011';

export default {
  goal: { destroy: 10 },
  subtitle: 'Gas Giants',
  spawnRolls: 3,
  speed: 1.3,
  satelliteChance: 0.2,
  gunsatChance: 0.12,
  splitterChance: 0.15,
  backgroundAPI: { date: '2026-11-22' }, // NASA APOD image for this date.  Default.
  music: music.world3,
};
