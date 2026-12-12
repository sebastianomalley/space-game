// Level music. Levels name a track; two players ("decks") take turns playing
// them so one can fade out while the other fades in. iPhones only let audio
// play if that player was first started during a tap, so reusing the same two
// players (unlocked on the first tap) keeps every level's music working.
const track = (file) => `assets/sound_fx/${file}?v=3`;

export const music = {
  w1a: track('ost/world1a.mp3'),
  w1b: track('ost/world1b.mp3'),
  w2a: track('ost/world2a.mp3'),
  w2b: track('ost/world2b.mp3'),
  w3a: track('ost/world3a.mp3'),
  w3b: track('ost/world3b.mp3'),
  w4a: track('ost/world4a.mp3'),
  w4b: track('ost/world4b.mp3'),
  w5a: track('ost/world5a.mp3'),
  w5b: track('ost/world5b.mp3'),
  w6a: track('ost/world6a.mp3'),
  w6b: track('ost/world6b.mp3'),
  storm: track('ost/boss_storm.mp3'),
  comet: track('ost/boss_comet.mp3'),
  twins: track('ost/boss_twins.mp3'),
  ring: track('ost/boss_ring.mp3'),
  queen: track('ost/boss_queen.mp3'),
  final: track('ost/boss_darkstar.mp3'),
};

export const decks = [new Audio(music.w1a), new Audio(music.w1b)];
decks.forEach((d, i) => { d.loop = true; d.preload = 'auto'; d.track = i ? music.w1b : music.w1a; });
