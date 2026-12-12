// Level music. Levels name a track; two players ("decks") take turns playing
// them so one can fade out while the other fades in. iPhones only let audio
// play if that player was first started during a tap, so reusing the same two
// players (unlocked on the first tap) keeps every level's music working.
const track = (file) => `assets/sound_fx/${file}?v=2`;

export const music = {
  level1: track('level1_music.mp3'),
  level2: track('level2_music.mp3'),
  boss: track('level3_music.mp3'),
  world2: track('world2_music.mp3'),
  world3: track('world3_music.mp3'),
  world4: track('world4_music.mp3'),
  world5: track('world5_music.mp3'),
  world6: track('world6_music.mp3'),
  final: track('final_music.mp3'),
};

export const decks = [new Audio(music.level1), new Audio(music.level2)];
decks.forEach((d, i) => { d.loop = true; d.preload = 'auto'; d.track = i ? music.level2 : music.level1; });
