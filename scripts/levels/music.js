// Level music. Levels name a track; two players ("decks") take turns playing
// them so one can fade out while the other fades in. iPhones only let audio
// play if that player was first started during a tap, so reusing the same two
// players (unlocked on the first tap) keeps every level's music working.
const track = (file) => `assets/sound_fx/${file}?v=5`;

export const music = {
  w1: track('ost/world1.mp3'),
  w2: track('ost/world2.mp3'),
  w3: track('ost/world3.mp3'),
  w4: track('ost/world4.mp3'),
  w5: track('ost/world5.mp3'),
  w6: track('ost/world6.mp3'),
  storm: track('ost/boss_storm.mp3'),
  comet: track('ost/boss_comet.mp3'),
  twins: track('ost/boss_twins.mp3'),
  ring: track('ost/boss_ring.mp3'),
  queen: track('ost/boss_queen.mp3'),
  final: track('ost/boss_darkstar.mp3'),
  win: track('ost/boss_win.mp3'),
};

export const decks = [new Audio(music.w1), new Audio(music.storm)];
decks.forEach((d, i) => { d.loop = true; d.preload = 'auto'; d.track = i ? music.storm : music.w1; });
