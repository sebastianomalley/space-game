// Sound effects and music.
import { G } from './state.js?v=202612121258';
import { titleMusic } from './sounds.js?v=202612121258';
import { fadeMusic, softStart } from './sfx.js?v=202612121258';

// ===========================
// Music Control Functions
// ===========================
// Stop the game music.
export function stopGameMusic() {
  G.gameMusic.pause();
  G.gameMusic.currentTime = 0; // Reset to the beginning.
}

// Function to start the title screen music.

export function playTitleMusic() {
  titleMusic.volume = 0.4; // Reset volume to normal level.
  softStart(titleMusic, 1, 4000);   // A soft fade in.
}

// Stop the title screen music.
export function stopTitleMusic() {
  clearInterval(titleMusic._softTimer);
  titleMusic.pause();
  titleMusic.currentTime = 0; // Reset to the beginning.
}

// once the user presses any key or clicks, we can play titleMusic
export function unlockTitleMusic() {
  if (!G.isTitleMusicPlaying) {
    softStart(titleMusic, 1, 4000);  // Starts silent and fades in (now allowed, since it's user-initiated).
    G.isTitleMusicPlaying = true;
  }
  // remove listeners so we only do this once
  document.removeEventListener('keydown', unlockTitleMusic);
  document.removeEventListener('click',   unlockTitleMusic);
}
