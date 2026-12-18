// Game settings that never change while playing.
import { levels } from './levels/index.js?v=202612191300';

export const targetRadius = 20;
export const moveStep = 3; // Movement speed of rocket.  Lower is slower.
export const laserSpeed = 5;

export const BOSS_HIT_COOLDOWN_DURATION = 0.5; // 0.5 seconds cooldown.
export const bossLightningDelay = 5000; // 5 seconds delay before firing starts.
export const freezeDuration = 1.0; // Duration of the freeze in seconds.
export const maxRocketHealth = 100; // Maximum health.

export const numStars = 100;
export const flashDuration = 300; // Duration of each flash in ms.
export const fireCooldown = 200; // Minimum time between victory lasers in milliseconds.

// Rocket drawing scale.
export const rocketScaleX = 0.8; // Adjust as needed (e.g., 0.6 for skinnier width).
export const rocketScaleY = 1.5; // Adjust as needed (e.g., 1.5 for longer height).

export { levels };
