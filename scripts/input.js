// Keyboard controls.
import { levels } from './levels/index.js?v=202612112030';
import { G } from './state.js?v=202612112030';
import { resolveBackground, levelBackgroundDate } from './backgrounds.js?v=202612112030';
import { stopTitleMusic } from './audio.js?v=202612112030';
import { gameLoop } from './gameLoop.js?v=202612112030';
import { loadLevel, switchLevelMusic } from './levels.js?v=202612112030';
import { fireVictoryLaser } from './screens.js?v=202612112030';
import { fireWeapon } from './weapons.js?v=202612112030';

// ===========================
// Event Handlers
// ===========================
export function handleKeyDown(e) {
  G.keys[e.keyCode] = true; // Track key state.

  console.log(`Key pressed: ${e.keyCode}`);

  if (G.victoryScreenActive) {
    console.log("Victory screen key handling triggered.");

    if (e.keyCode === 37) { // Left arrow key to adjust laser angle.
      G.laserAngle -= Math.PI / 18; // Decrease angle (10 degrees).
      console.log(`Laser angle adjusted left to ${G.laserAngle}`);
    } else if (e.keyCode === 39) { // Right arrow key to adjust laser angle.
      G.laserAngle += Math.PI / 18; // Increase angle (10 degrees).
      console.log(`Laser angle adjusted right to ${G.laserAngle}`);
    } else if (e.keyCode === 32) { // Spacebar to fire lasers on victory screen.
      e.preventDefault();
      console.log("Spacebar pressed to fire laser.");
      fireVictoryLaser();
    }
    return; // Do not process further if on the victory screen.
  }

  if (!G.gameStarted) {
    console.log("Not in game, handling title screen input.");
    if (e.keyCode === 32) { // Spacebar to start the game.
      e.preventDefault();
      startGame();
    }
    return;
  }

  if (G.gameOverFlag) {
    console.log("Game over, no input allowed.");
    return;
  }

  if (e.keyCode === 32) { // Spacebar to fire in-game weapon.
    fireWeapon();
  }
}

// Handle key up events (stop movement).
export function handleKeyUp(e) {
  G.keys[e.keyCode] = false;
}

// Leave the title screen and start level 1 (space bar, or a tap on phones).
// Waits for level 1's background so play never starts on a blank sky
// (LOADING shows meanwhile; gives up waiting after 8 seconds). Levels 2 and 3
// keep downloading in the background while you play level 1.
export async function startGame() {
  if (G.starting) return;
  G.starting = true;
  G.loading = true;
  // Testing shortcut: add ?level=6 to the address to start on level 6.
  const pick = parseInt(new URLSearchParams(location.search).get('level'), 10);
  const first = pick >= 1 && pick <= levels.length ? pick : 1;
  // Swap title music for level music right now, during the tap.
  stopTitleMusic();
  switchLevelMusic(first);
  await Promise.race([
    resolveBackground(levelBackgroundDate(first - 1)),
    new Promise((resolve) => setTimeout(resolve, 8000)),
  ]);
  G.loading = false;

  loadLevel(first);
  G.gameStarted = true;

  if (G.starsAnimationFrameId !== null) {
    cancelAnimationFrame(G.starsAnimationFrameId);
    G.starsAnimationFrameId = null;
  }

  requestAnimationFrame(gameLoop);
}
