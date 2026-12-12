// Level 5: survive meteor showers.
import { music } from './music.js?v=202612111945';

export default {
  goal: { survive: 45 },
  subtitle: 'Meteor Showers',
  spawnRolls: 3,
  speed: 1.3,
  satelliteChance: 0.15,
  splitterChance: 0.25,
  showerEvery: 10, // Seconds between showers.
  backgroundAPI: { date: '2023-09-28' }, // NASA APOD image for this date.  Default.
  music: music.world2,
};
