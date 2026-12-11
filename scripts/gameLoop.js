// The main loop that runs every frame during play.
import { G } from './state.js?v=202612111818';
import { checkTargetCollision, spawnAsteroid, spawnComet, spawnShower, updateAsteroids, updateEnemyShots } from './asteroids.js?v=202612111818';
import { drawBossAsteroid, drawBossHealthBar, updateBossAsteroid, updateBossProjectiles } from './boss.js?v=202612111818';
import { canvas, ctx, fitFont } from './canvas.js?v=202612111818';
import { drawBackground, updateParticles } from './effects.js?v=202612111818';
import { drawCounters, drawLevelOverlayText, drawLives, drawRocketHealthBar, showLevelText } from './hud.js?v=202612111818';
import { loadLevel } from './levels.js?v=202612111818';
import { levels, levelConfig, isBossLevel } from './levels/index.js?v=202612111818';
import { updatePosition } from './player.js?v=202612111818';
import { displayVictoryScreen } from './screens.js?v=202612111818';
import { drawTitleScreen } from './titleScreen.js?v=202612111818';
import { updateLasers } from './weapons.js?v=202612111818';

// Modify the game loop to include the level text overlay.
export function gameLoop(timestamp) {
  if (G.isGameOver) {
    // Clear the canvas and display the Game Over screen.
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw the "Game Over" text.
    ctx.font = '140px "Nasalization", sans-serif';
    fitFont("GAME OVER", canvas.width * 0.92);
    ctx.fillStyle = 'red';
    ctx.textAlign = 'center';
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);

    return; // Exit the loop and prevent further updates.
  }

  // Only one copy of this loop runs. Starting a level used to start an extra
  // copy each time; any duplicate stops here.
  if (timestamp === G.lastLoopStamp) return;
  G.lastLoopStamp = timestamp;
  G.lastLoopTime = performance.now();

  if (!G.lastTime) {
    G.lastTime = timestamp;
  }

  let deltaTime = (timestamp - G.lastTime) / 16.67; // Convert to approximate frames at 60fps.
  G.lastTime = timestamp;

  // Limit deltaTime to prevent large jumps.
  const maxTimeStep = 2.5;
  deltaTime = Math.min(deltaTime, maxTimeStep);

  // Handle rocket freeze logic.
  if (G.rocketFrozen) {
    G.rocketFreezeTimer -= deltaTime / 60; // Decrease the freeze timer.
    if (G.rocketFreezeTimer <= 0) {
      G.rocketFrozen = false; // Unfreeze the rocket when the timer expires.
    }
  }

  if (!G.gameStarted) {
    drawTitleScreen();
    return; // Exit the loop after rendering the title screen.
  }

  // Clear the canvas at the start of each frame.
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw the background.
  drawBackground();

  // Update the rocket's position if the game is not frozen and not over.
  if (!G.rocketFrozen && !G.isGameOver) {
    updatePosition(deltaTime); // Allow movement only when the rocket isn't frozen.
  }

  // Update and render game elements for the boss level.
  const settings = levelConfig(G.currentLevel);
  if (isBossLevel(G.currentLevel)) {
    if (G.bossAsteroid && !G.bossAsteroid.isDestroyed) {
      drawBossAsteroid();
      updateBossAsteroid(deltaTime);
      updateBossProjectiles(deltaTime);
      updateAsteroids(deltaTime);
      updateLasers(deltaTime);

      drawLives();
      drawBossHealthBar();
      drawRocketHealthBar();
    } else if (G.bossAsteroid && G.bossAsteroid.isDestroyed && G.currentLevel >= levels.length) {
      // Final boss down: the victory screen takes over.
      return;
    } else {
      // Boss beaten: keep flying while the next level gets ready.
      updateAsteroids(deltaTime);
      updateLasers(deltaTime);
      drawLives();
    }
  } else {
    // Regular levels: clear the asteroids, or last until the clock runs out.
    if (G.surviveLeft > 0) {
      G.surviveLeft -= deltaTime / 60;
      if (G.surviveLeft <= 0) { G.surviveLeft = 0; G.levelDone = true; }
    } else if (G.targetAsteroids > 0 && G.asteroidsDestroyed >= G.targetAsteroids) {
      G.levelDone = true;
    }
    if (G.levelDone && G.currentLevel < levels.length) {
      G.levelDone = false;
      loadLevel(G.currentLevel + 1);
    }

    updateLasers(deltaTime);
    updateAsteroids(deltaTime);
  }
  updateEnemyShots(deltaTime);

  // Draw the rocket only if the game is not over.
  if (!G.isGameOver) {
    G.drawTarget();
  }

  // Check collisions and draw lives only if the game is not over.
  if (!G.gameOverFlag) {
    checkTargetCollision();
    drawLives();
  }

  // Spawn asteroids randomly. The extra loop copies each rolled this chance
  // too (2 on level 1, 3 on level 2, 4 on level 3), so roll that many times
  // to keep the same number of asteroids.
  if (!G.levelAdvancing) {
    for (let roll = 0; roll < (settings.spawnRolls || 2); roll++) {
      if (Math.random() < 0.02) {
        spawnAsteroid();
      }
    }

    // Timed events: meteor showers and comets.
    if (settings.showerEvery) {
      G.showerTimer -= deltaTime / 60;
      if (G.showerTimer <= 0) {
        spawnShower();
        showLevelText('METEOR SHOWER!', '', 90);
        G.showerTimer = settings.showerEvery;
      }
    }
    if (settings.cometEvery) {
      G.cometTimer -= deltaTime / 60;
      if (G.cometTimer <= 0) {
        spawnComet();
        G.cometTimer = settings.cometEvery * (0.7 + Math.random() * 0.6);
      }
    }
  }

  // Explosion sparks.
  updateParticles();

  // Draw counters and level overlay text.
  drawCounters();
  drawLevelOverlayText();

  G.gameAnimationFrameId = requestAnimationFrame(gameLoop);
}
