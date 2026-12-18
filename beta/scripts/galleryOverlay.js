// The photo gallery, opened on top of the game (from the title menu's SPACE
// BACKGROUNDS, or the pause menu's CHANGE THIS LEVEL'S PHOTO). It's the same
// gallery page, shown full screen in a frame; it tells the game when the
// player closes it or sets a level's photo.
import { G } from './state.js?v=202612171700';
import { fullGame } from './edition.js?v=202612171700';
import { fetchImage, levelBackgroundDate } from './backgrounds.js?v=202612171700';
import { backgroundImage } from './images.js?v=202612171700';

const GALLERY = '/space-game/beta/gallery/index.html';
let returnToReward = null
let frame = null, fromPause = false;

export function openGallery(level = 0, pauseMenu = false, onReturn = null) {
  if (frame) return;
  fromPause = pauseMenu;
  returnToReward=onReturn;
  G.galleryOpen = true;
  frame = document.createElement('iframe');
  frame.title = 'Space Gallery';
  // (full=1: every level can take a photo; otherwise the free levels only.)
  frame.src = `${GALLERY}?embed=1${onReturn?"&reward":""}${new URLSearchParams(location.search).has("campaign")?"&campaign":""}${level ? `&level=${level}` : ''}${fullGame() ? '&full=1' : ''}`;
  Object.assign(frame.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0',
    zIndex: '1000', background: '#000',
  });
  document.body.appendChild(frame);
  if(onReturn)frame.focus();
}

export function closeGallery() {
  if (!frame) return;
  frame.remove();
  frame = null;
  G.galleryOpen = false;
  try { window.focus(); } catch (e) { /* fine */ }
  const resume=returnToReward;returnToReward=null;resume?.()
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
