// Starting each level: background, boss, music and the "Level N" banner.
import { fadeMusic } from './sfx.js?v=202612111747';
import { G } from './state.js?v=202612111747';
import { preloadVictoryVideo } from './screens.js?v=202612111747';
import { fetchImage, levelBackgroundDate } from './backgrounds.js?v=202612111747';
import { spawnBossAsteroid } from './boss.js?v=202612111747';
import { bossLightningDelay, maxRocketHealth } from './config.js?v=202612111747';
import { showLevelText } from './hud.js?v=202612111747';
import { backgroundImage } from './images.js?v=202612111747';
import { levels } from './levels/index.js?v=202612111747';

// ===========================
// Level Loading Function
// ===========================
export async function loadLevel(level) {
  G.currentLevel = level;
  G.targetAsteroids = levels[level - 1].asteroidsToDestroy; // Set target number of asteroids.
  G.asteroidsDestroyed = 0; // Reset asteroid destruction count.
  G.asteroids = []; // Clear existing asteroids.

  // Switch the music right away (before the background loads), with a quick
  // crossfade: the old track fades out as the new one fades in.
  switchLevelMusic(level);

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

  // ** Show Level Text. **
  showLevelText(`Level ${level}`);
}

// Crossfade from the current level's music to this level's.
function switchLevelMusic(level) {
  const next = levels[level - 1] && levels[level - 1].music;
  if (!next) {
    console.warn(`Music for level ${level} is missing or undefined.`);
    return;
  }
  const previous = G.gameMusic;
  if (previous && previous !== next) {
    fadeMusic(previous, 0, 500);
    setTimeout(() => {
      previous.pause();
      previous.currentTime = 0; // Reset to the beginning.
    }, 550);
  }

  G.gameMusic = next;
  if (level === 2) next.currentTime = 5; // Start at 5 seconds in.
  if (level === 3) {
    G.rocketHealth = maxRocketHealth;
    next.currentTime = 1; // Start at 1 second in.
  }
  next.loop = true;
  fadeMusic(next, 0, 0);
  next.play().catch((err) => console.error("Error playing game music:", err));
  fadeMusic(next, 1, 700);
}
