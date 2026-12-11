// Starting each level: background, boss, music and the "Level N" banner.
import { fadeMusic } from './sfx.js?v=202612111818';
import { canvas } from './canvas.js?v=202612111818';
import { G } from './state.js?v=202612111818';
import { preloadVictoryVideo } from './screens.js?v=202612111818';
import { fetchImage, levelBackgroundDate, resolveBackground } from './backgrounds.js?v=202612111818';
import { spawnBossAsteroid } from './boss.js?v=202612111818';
import { bossLightningDelay, maxRocketHealth } from './config.js?v=202612111818';
import { showLevelText } from './hud.js?v=202612111818';
import { backgroundImage } from './images.js?v=202612111818';
import { levels, levelConfig, isFinalLevel } from './levels/index.js?v=202612111818';

// ===========================
// Level Loading Function
// ===========================
export async function loadLevel(level) {
  const settings = levelConfig(level);
  G.currentLevel = level;
  G.targetAsteroids = settings.goal ? (settings.goal.destroy || 0) : 1; // Boss levels: the boss.
  G.surviveLeft = settings.goal && settings.goal.survive ? settings.goal.survive : 0;
  G.asteroidsDestroyed = 0; // Reset asteroid destruction count.
  G.asteroids = []; // Clear existing asteroids.
  G.enemyShots = [];
  G.bossProjectiles = [];
  G.showerTimer = settings.showerEvery || 0;
  G.cometTimer = settings.cometEvery || 0;
  G.maxAsteroidsOnScreen = settings.maxOnScreen || 50;

  // Switch the music right away (before the background loads), with a quick
  // crossfade: the old track fades out as the new one fades in.
  switchLevelMusic(level);

  // The banner: level number, then the goal or the boss's name.
  const goal = settings.boss ? `BOSS: ${settings.bossName}`
    : settings.goal.survive ? `Survive ${settings.goal.survive} seconds`
    : `Destroy ${settings.goal.destroy}`;
  showLevelText(`Level ${level}`, settings.subtitle ? `${settings.subtitle}: ${goal}` : goal);

  // Set the background for the level.
  if (settings.backgroundAPI) {
    // Usually already downloaded (the next level's is fetched while you play).
    await fetchImage(levelBackgroundDate(level - 1), backgroundImage, 'background');
  }
  // Start downloading the next level's background now.
  if (levels[level]) resolveBackground(levelBackgroundDate(level));

  // Boss level logic.
  if (settings.boss) {
    G.rocketHealth = maxRocketHealth; // Full health for every boss.
    // Start the rocket low, clear of where the boss roams.
    G.targetX = canvas.width / 2;
    G.targetY = canvas.height * 0.78;
    spawnBossAsteroid();
    if (isFinalLevel(level)) preloadVictoryVideo(); // Get the celebration video ready.

    // Ensure bossLightningReady is false, initially.
    G.bossLightningReady = false;
    G.bossFireCooldown = 0;

    // Introduce a delay before allowing the boss to attack.
    setTimeout(() => {
      G.bossLightningReady = true;
    }, bossLightningDelay); // 5 seconds delay.
  } else {
    G.bossAsteroid = null;
  }
}

// Crossfade from the current level's music to this level's. Levels that
// share a track keep it playing without a break.
function switchLevelMusic(level) {
  const settings = levelConfig(level);
  const next = settings.music;
  if (!next) {
    console.warn(`Music for level ${level} is missing or undefined.`);
    return;
  }
  const previous = G.gameMusic;
  if (previous === next && !next.paused) return;
  if (previous && previous !== next) {
    fadeMusic(previous, 0, 500);
    setTimeout(() => {
      previous.pause();
      previous.currentTime = 0; // Reset to the beginning.
    }, 550);
  }

  G.gameMusic = next;
  next.currentTime = settings.musicStart || 0;
  next.loop = true;
  fadeMusic(next, 0, 0);
  next.play().catch((err) => console.error("Error playing game music:", err));
  fadeMusic(next, 1, 700);
}
