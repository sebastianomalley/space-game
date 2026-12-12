// Level 5: survive meteor showers.
import { music } from './music.js?v=202612120657';

export default {
  goal: { survive: 40 },
  subtitle: 'Meteor Showers',
  spawnRolls: 3,
  speed: 1.15,
  satelliteChance: 0.15,
  splitterChance: 0.2,
  showerEvery: 12, // Seconds between showers.
  backgroundAPI: { date: '2023-09-28' }, // NASA APOD image for this date.  Default.
  music: music.world2,
};
