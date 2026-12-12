// Level 1: clear 6 asteroids. Background: Webb's First Deep Field.
import { music } from './music.js?v=202612120657';

export default {
  goal: { destroy: 6 },
  spawnRolls: 2,
  backgroundAPI: { date: '2022-07-13' }, // NASA APOD image for this date.  Default.
  music: music.level1,
};
