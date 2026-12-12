// Level 7: gas giants. Some satellites shoot back.
import { music } from './music.js?v=202612120657';

export default {
  goal: { destroy: 12 },
  subtitle: 'Gas Giants',
  spawnRolls: 3,
  speed: 1.2,
  satelliteChance: 0.15,
  gunsatChance: 0.06, // Armed satellites: rare at first,
  gunFire: [3.5, 5], // seconds between shots,
  shotSpeed: 4.5, // and slow bolts you can dodge.
  splitterChance: 0.15,
  backgroundAPI: { date: '2026-11-22' }, // NASA APOD image for this date.  Default.
  music: music.world3,
};
