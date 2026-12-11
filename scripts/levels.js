// Starting each level: background, boss, music and the "Level N" banner.
import { G } from './state.js?v=202612111323';
import { preloadVictoryVideo } from './screens.js?v=202612111323';
import { stopGameMusic } from './audio.js?v=202612111323';
import { fetchImage, levelBackgroundDate } from './backgrounds.js?v=202612111323';
import { spawnBossAsteroid } from './boss.js?v=202612111323';
import { bossLightningDelay, maxRocketHealth } from './config.js?v=202612111323';
import { showLevelText } from './hud.js?v=202612111323';
import { backgroundImage } from './images.js?v=202612111323';
import { levels } from './levels/index.js?v=202612111323';

// ===========================
// Level Loading Function
// ===========================
export async function loadLevel(level) {
  G.currentLevel = level;
  G.targetAsteroids = levels[level - 1].asteroidsToDestroy; // Set target number of asteroids.
  G.asteroidsDestroyed = 0; // Reset asteroid destruction count.
  G.asteroids = []; // Clear existing asteroids.

  // Set the background for the level.
  const levelSettings = levels[level - 1];
  if (levelSettings.backgroundAPI) {
    // Ensure the latest background is applied.
    // Usually already downloaded during the title screen, so this is instant.
    await fetchImage(levelBackgroundDate(level - 1), backgroundImage, 'background');
  }

  // Boss level logic.
  if (level === levels.length) {
    spawnBossAsteroid();
    preloadVictoryVideo(); // Get the celebration video ready.
  
    // Ensure bossLightningReady is false, initially.
    G.bossLightningReady = false;
  
    // Introduce a delay before allowing the boss to fire.
    setTimeout(() => {
      G.bossLightningReady = true; // Boss can fire after the delay.
      console.log("Boss is ready to fire lightning!");
    }, bossLightningDelay); // 5 seconds delay.
  } else {
    G.bossAsteroid = null;
  }

  // Change music for new level.
  if (G.gameMusic) {
    stopGameMusic();
  }

  // Debugging: Log level data.
  console.log("Loading level:", level);
  console.log("Level Data:", levels[level - 1]);

  // Safely assign new music for the current level.
  if (levels[level - 1] && levels[level - 1].music) {
    G.gameMusic = levels[level - 1].music;

    console.log("Game music initialized:", G.gameMusic);

    // Adjust playback settings for levels 2 and 3.
    if (level === 2) {
      G.gameMusic.currentTime = 5; // Start at 5 seconds in.
    }
    if (level === 3) {
      G.rocketHealth = maxRocketHealth;
      G.gameMusic.currentTime = 1; // Start at 1 second in.
    }

    G.gameMusic.loop = true;

    // Attempt to play music with error handling.
    G.gameMusic.play().then(() => {
      console.log("Game music is playing.");
    }).catch((err) => {
      console.error("Error playing game music:", err);
    });
  } else {
    console.warn(`Music for level ${level} is missing or undefined.`);
  }
  // ** Show Level Text. **
  showLevelText(`Level ${level}`);
}
