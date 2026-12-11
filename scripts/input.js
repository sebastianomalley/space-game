// Keyboard controls.
import { G } from './state.js?v=202612111323';
import { levels } from './levels/index.js?v=202612111323';
import { resolveBackground, levelBackgroundDate } from './backgrounds.js?v=202612111323';
import { stopTitleMusic } from './audio.js?v=202612111323';
import { gameLoop } from './gameLoop.js?v=202612111323';
import { loadLevel } from './levels.js?v=202612111323';
import { fireVictoryLaser } from './screens.js?v=202612111323';
import { fireWeapon } from './weapons.js?v=202612111323';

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
// Waits until every level's background has downloaded, so play never starts
// on a blank sky (shows LOADING on the title screen meanwhile; gives up
// waiting after 12 seconds on a very slow connection).
export async function startGame() {
  if (G.starting) return;
  G.starting = true;
  G.loading = true;
  await Promise.race([
    Promise.all(levels.map((_, i) => resolveBackground(levelBackgroundDate(i)))),
    new Promise((resolve) => setTimeout(resolve, 12000)),
  ]);
  G.loading = false;

  stopTitleMusic();
  loadLevel(1);
  console.log("Starting Level 1...");
  G.gameStarted = true;

  if (G.starsAnimationFrameId !== null) {
    cancelAnimationFrame(G.starsAnimationFrameId);
    G.starsAnimationFrameId = null;
  }

  requestAnimationFrame(gameLoop);
}
