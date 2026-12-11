// Level music. Levels in the same world share a track, so it keeps playing
// straight through from one level to the next.
const track = (file) => new Audio(`assets/sound_fx/${file}?v=2`);

export const music = {
  level1: track('level1_music.mp3'),
  level2: track('level2_music.mp3'),
  boss: track('level3_music.mp3'),
  world2: track('world2_music.mp3'),
  world3: track('world3_music.mp3'),
  world4: track('world4_music.mp3'),
  final: track('final_music.mp3'),
};
