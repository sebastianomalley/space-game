// The photo gallery, opened on top of the game (from the title menu's SPACE
// BACKGROUNDS, or the pause menu's CHANGE THIS LEVEL'S PHOTO). It's the same
// gallery page, shown full screen in a frame; it tells the game when the
// player closes it or sets a level's photo.
import { G } from './state.js?v=202612140609';
import { fullGame } from './edition.js?v=202612140609';
import { fetchImage, levelBackgroundDate } from './backgrounds.js?v=202612140609';
import { backgroundImage } from './images.js?v=202612140609';

// Where the gallery lives: next to the game (same site, so both share the
// saved level photos). Opened from anywhere else: the live gallery.
const GALLERY = location.pathname.includes('/space-game/')
  ? `${location.origin}/apod-viewer/`
  : 'https://sebastianomalley.github.io/apod-viewer/';

let frame = null, fromPause = false;

export function openGallery(level = 0, pauseMenu = false) {
  if (frame) return;
  fromPause = pauseMenu;
  G.galleryOpen = true;
  frame = document.createElement('iframe');
  frame.title = 'Photo gallery';
  // (full=1: every level can take a photo; otherwise the free levels only.)
  frame.src = `${GALLERY}?embed=1${level ? `&level=${level}` : ''}${fullGame() ? '&full=1' : ''}`;
  Object.assign(frame.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0',
    zIndex: '1000', background: '#000',
  });
  document.body.appendChild(frame);
}

export function closeGallery() {
  if (!frame) return;
  frame.remove();
  frame = null;
  G.galleryOpen = false;
  try { window.focus(); } catch (e) { /* fine */ }
}

window.addEventListener('message', (e) => {
  if (!frame || e.source !== frame.contentWindow) return;
  const msg = e.data || {};
  if (msg.type === 'starhalt:close') closeGallery();
  else if (msg.type === 'starhalt:photo') {
    // A new photo for the level being played: put it up right away, and
    // go back to the pause menu with it showing behind.
    if (G.gameStarted && msg.level === G.currentLevel) {
      fetchImage(levelBackgroundDate(G.currentLevel - 1), backgroundImage, 'background');
    }
    if (fromPause) closeGallery();
  }
});
