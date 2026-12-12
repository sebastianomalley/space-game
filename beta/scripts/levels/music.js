// Level music. Levels name a track; two players ("decks") take turns playing
// them so one can fade out while the other fades in. iPhones only let audio
// play if that player was first started during a tap, so reusing the same two
// players (unlocked on the first tap) keeps every level's music working.
const track = (file) => `assets/sound_fx/${file}?v=4`;

export const music = {
  w1a: track('ost/world1a.mp3'),
  w1b: track('ost/world1b.mp3'),
  w1c: track('ost/world1c.mp3'),
  w1d: track('ost/world1d.mp3'),
  w2a: track('ost/world2a.mp3'),
  w2b: track('ost/world2b.mp3'),
  w2c: track('ost/world2c.mp3'),
  w2d: track('ost/world2d.mp3'),
  w3a: track('ost/world3a.mp3'),
  w3b: track('ost/world3b.mp3'),
  w3c: track('ost/world3c.mp3'),
  w3d: track('ost/world3d.mp3'),
  w4a: track('ost/world4a.mp3'),
  w4b: track('ost/world4b.mp3'),
  w4c: track('ost/world4c.mp3'),
  w4d: track('ost/world4d.mp3'),
  w5a: track('ost/world5a.mp3'),
  w5b: track('ost/world5b.mp3'),
  w5c: track('ost/world5c.mp3'),
  w5d: track('ost/world5d.mp3'),
  w6a: track('ost/world6a.mp3'),
  w6b: track('ost/world6b.mp3'),
  w6c: track('ost/world6c.mp3'),
  w6d: track('ost/world6d.mp3'),
  storm: track('ost/boss_storm.mp3'),
  comet: track('ost/boss_comet.mp3'),
  twins: track('ost/boss_twins.mp3'),
  ring: track('ost/boss_ring.mp3'),
  queen: track('ost/boss_queen.mp3'),
  final: track('ost/boss_darkstar.mp3'),
  win: track('ost/boss_win.mp3'),
};

export const decks = [new Audio(music.w1a), new Audio(music.w1b)];
decks.forEach((d, i) => { d.loop = true; d.preload = 'auto'; d.track = i ? music.w1b : music.w1a; });
