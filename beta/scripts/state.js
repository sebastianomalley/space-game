// Everything that changes while the game runs, in one shared object so every
// part of the game reads and updates the same values.
import { levels } from './levels/index.js?v=202612190200';
import { maxRocketHealth } from './config.js?v=202612190200';

export const G = {
  // Rocket.
  targetX: 0,                 // Set by resizeCanvas() at startup.
  targetY: 0,
  targetVisible: true,        // Track if target is visible.
  rocketHealth: maxRocketHealth,
  rocketFrozen: false,        // Indicates if the rocket is currently frozen.
  rocketFreezeTimer: 0,       // Timer to track freeze duration.
  rocketHitFlashTime: 0,      // Tracks the remaining time for the rocket's glow effect.
  drawTarget: null,           // Current rocket drawing function (swapped while frozen).
  flashCount: 0,              // Counter for how many times to flash.
  isFlashing: false,          // Flag to indicate if flashing is in progress.
  lives: 3,                   // Player starts with 3 lives.
  lifeImages: [],             // Array to track extra lives icons.

  // Input and lasers.
  keys: {},
  laserPositions: [],
  laserAngle: 0,              // Victory screen laser angle (0 is upward).
  lasersOnVictoryScreen: [],
  lastFireTime: 0,            // Timestamp of the last victory laser.

  // Asteroids.
  asteroids: [],
  asteroidsDestroyed: 0,
  maxAsteroidsOnScreen: 50,

  // Boss.
  bossAsteroid: null,
  bossProjectiles: [],
  bossHitCooldown: 0,         // Time remaining for cooldown in seconds.
  bossLightningReady: false,  // Indicates if the boss is ready to fire.
  bossFireCooldown: 0,        // Cooldown timer for firing lightning.
  bossSpeedX: 0,              // Randomized in main.js.
  bossSpeedY: 0,
  bossCollisionCooldown: 0,   // Cooldown timer for boss collisions.

  // Images.
  imagesLoaded: {
    background: false,
    target: false,
    asteroid1: false,
    asteroid2: false,
    asteroid3: false,
    asteroid4: false,
    satellite: false,
  },

  // Levels and game flow.
  currentLevel: 1,
  targetAsteroids: levels[0].goal.destroy,
  surviveLeft: 0,             // Seconds left on survive levels.
  enemyShots: [],             // Bolts fired by armed satellites and bosses.
  powerups: [],               // Capsules drifting down.
  popups: [],                 // Floating "+50" score text.
  storms: [],                 // Lightning sweeps (Gas Giants).
  clouds: [],                 // Energy clouds (Nebula).
  blasts: [],                 // Mine explosions.
  score: 0,
  shipMark: 1,                // Which STARHALT ship (Mark I to VI).
  slowFactor: 1,              // Below 1 inside a nebula cloud.
  storyActive: null,          // Story page on screen.
  showerTimer: 0,             // Seconds until the next meteor shower.
  cometTimer: 0,              // Seconds until the next comet.
  levelSubText: '',           // Second line under the level banner.
  soundReady: false,          // Phones: the first tap turned the sound on.
  gameStarted: false,
  starting: false,            // Start was pressed; waiting for backgrounds.
  loading: false,             // Show LOADING on the title screen.
  gameOverFlag: false,
  isGameOver: false,
  victoryScreenActive: false,
  gameMusic: null,            // Dynamically assigned in loadLevel.
  gameAnimationFrameId: null,
  starsAnimationFrameId: null,
  lastTime: 0,
  lastLoopStamp: -1,          // Frame time of the last game loop run.
  lastLoopTime: 0,            // When the game loop last ran (ms).
  levelText: '',
  levelTextDisplayTime: 0,    // Frames left to show the level banner.

  // Phones and tablets.
  touchMode: false,           // True on touch screens: drag to fly, lasers fire on their own.
  viewScale: 1,               // Canvas pixels per screen pixel (above 1 on narrow screens).

  // Title screen.
  blink: true,                // Toggles visibility of the "Press Space" text.
  isTitleMusicPlaying: false,
  stars: [],
  frameCount: 0,
};
