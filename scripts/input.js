// Keyboard controls.
import { G } from './state.js';
import { stopTitleMusic } from './audio.js';
import { gameLoop } from './gameLoop.js';
import { loadLevel } from './levels.js';
import { fireVictoryLaser } from './screens.js';
import { fireWeapon } from './weapons.js';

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
export function startGame() {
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
