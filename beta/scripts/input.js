// Keyboard controls.
import { levels } from './levels/index.js?v=202612121411';
import { G } from './state.js?v=202612121411';
import { resolveBackground, levelBackgroundDate } from './backgrounds.js?v=202612121411';
import { stopTitleMusic } from './audio.js?v=202612121411';
import { gameLoop } from './gameLoop.js?v=202612121411';
import { loadLevel, switchLevelMusic } from './levels.js?v=202612121411';
import { fireVictoryLaser } from './screens.js?v=202612121411';
import { savedWorld } from './progress.js?v=202612121411';
import { INTRO, briefing, showStory, advanceStory } from './story.js?v=202612121411';
import { firstLevelOfWorld } from './levels/index.js?v=202612121411';
import { showLevelBanner } from './levels.js?v=202612121411';
import { initialsKey } from './scoreboard.js?v=202612121411';
import { fireWeapon } from './weapons.js?v=202612121411';

// ===========================
// Event Handlers
// ===========================
export function handleKeyDown(e) {
  if (G.initials) { e.preventDefault(); initialsKey(e.keyCode); return; } // Entering initials.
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

  if (G.storyActive && (e.keyCode === 32 || e.keyCode === 13)) { e.preventDefault(); advanceStory(); return; }
  if (!G.gameStarted && e.keyCode === 78) { G.newGame = true; startGame(); return; } // N: new game.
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
  // Where to start: a new game at level 1, or continue at the start of the
  // furthest world reached. (Testing shortcut: ?level=6 starts on level 6.)
  const pick = parseInt(new URLSearchParams(location.search).get('level'), 10);
  const world = G.newGame ? 1 : savedWorld();
  if (G.newGame && pick) {
    const url = new URL(location.href); url.searchParams.delete('level');
    history.replaceState(null, '', url.toString());
  }
  // New Game always means level 1, even on a test link.
  const first = G.newGame ? 1 : pick >= 1 && pick <= levels.length ? pick : firstLevelOfWorld(world);
  G.shipMark = levels[first - 1].world;
  G.score = 0;
  if (!pick && world > 1) { G.lives = Math.min(5, 3 + world - 1); G.lifeImages = new Array(G.lives).fill(G.lifeImages[0]); }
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

  // Story first: the opening for a new game, the world briefing when continuing.
  if (!pick || G.newGame) {
    const pages = first === 1 ? [...INTRO, briefing(1)] : [briefing(world)];
    G.levelAdvancing = true;
    G.levelTextDisplayTime = 0;
    showStory(pages, () => {
      G.levelAdvancing = false;
      showLevelBanner(first);
    });
  }

  if (G.starsAnimationFrameId !== null) {
    cancelAnimationFrame(G.starsAnimationFrameId);
    G.starsAnimationFrameId = null;
  }

  requestAnimationFrame(gameLoop);
  if (!G.loopWatch) {
    G.loopWatch = setInterval(() => {
      if (!G.gameStarted || G.isGameOver || G.victoryScreenActive || document.hidden) return;
      if (performance.now() - (G.lastLoopTime || 0) > 700) {
        G.lastLoopStamp = null;
        requestAnimationFrame(gameLoop);
      }
    }, 500);
  }
}
