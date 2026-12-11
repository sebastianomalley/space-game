// Touch controls for phones and tablets.
// Drag anywhere on the screen and the rocket follows your finger's movement
// (so your finger never covers it), while the laser fires on its own.
// On the victory screen, tap to fire a laser toward where you tapped; hold to
// keep firing and drag to sweep it left and right.
import { G } from './state.js?v=202612111818';
import { canvas } from './canvas.js?v=202612111818';
import { targetRadius } from './config.js?v=202612111818';
import { levels, isBossLevel } from './levels/index.js?v=202612111818';
import { unlockTitleMusic } from './audio.js?v=202612111818';
import { startGame } from './input.js?v=202612111818';
import { fireWeapon } from './weapons.js?v=202612111818';
import { fireVictoryLaser } from './screens.js?v=202612111818';
import * as sounds from './sounds.js?v=202612111818';

const AUTO_FIRE_MS = 150; // Time between automatic shots.

export function setupTouch() {
  if (!window.matchMedia('(hover: none) and (pointer: coarse)').matches) return;
  G.touchMode = true;

  let dragging = false, lastX = 0, lastY = 0, primed = false;
  let victoryHold = null;

  // Victory screen: aim at the finger's left/right position.
  const aimAt = (clientX) => {
    const x = clientX * G.viewScale;
    const aim = Math.max(-0.985, Math.min(0.985, (x - canvas.width / 2) / (canvas.width * 0.45)));
    G.laserAngle = Math.asin(aim);
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    if (!primed) {
      primed = true; unlockTitleMusic(); primeSounds();
      // On the title screen, the first tap just turns the sound on (so the
      // title music gets to play); the next tap starts the game.
      if (!G.gameStarted && !G.victoryScreenActive) { G.soundReady = true; return; }
    }
    if (G.victoryScreenActive) {
      aimAt(e.clientX);
      G.lastFireTime = 0; // A tap always fires right away.
      fireVictoryLaser();
      clearInterval(victoryHold);
      victoryHold = setInterval(fireVictoryLaser, 200); // Holding keeps firing.
      return;
    }
    if (!G.gameStarted && !G.starting && !G.victoryScreenActive) startGame();
  }, { passive: false });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    e.preventDefault();
    const dx = (e.clientX - lastX) * G.viewScale;
    const dy = (e.clientY - lastY) * G.viewScale;
    lastX = e.clientX; lastY = e.clientY;

    if (G.victoryScreenActive) {
      aimAt(e.clientX);
      return;
    }
    if (!G.gameStarted || G.gameOverFlag || G.rocketFrozen) return;

    // Same limits as the arrow keys: stay below the top display, and above
    // the NASA health bar on the boss level.
    const uiBoundaryHeight = 150;
    const nasaHealthBarHeight = 150;
    const bottom = isBossLevel(G.currentLevel)
      ? canvas.height - nasaHealthBarHeight - targetRadius
      : canvas.height - targetRadius;
    G.targetX = Math.min(canvas.width, Math.max(0, G.targetX + dx));
    G.targetY = Math.min(bottom, Math.max(uiBoundaryHeight + targetRadius, G.targetY + dy));
  }, { passive: false });

  const end = () => { dragging = false; clearInterval(victoryHold); victoryHold = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  // Constant fire while playing.
  setInterval(() => {
    if (document.hidden) return;
    if (G.victoryScreenActive) return; // Victory lasers fire on tap instead.
    if (G.gameStarted && !G.gameOverFlag && !G.isGameOver) fireWeapon();
  }, AUTO_FIRE_MS);
}

// iPhones only let a page play a sound that was first started by a tap.
// On the first tap, start every sound silently and stop it right away so the
// game can play them later.
function primeSounds() {
  const all = [...new Set([...Object.values(sounds), ...levels.map((l) => l.music)])];
  all.forEach((a) => {
    if (!(a instanceof HTMLMediaElement) || a === sounds.titleMusic) return;
    a.muted = true;
    const p = a.play();
    const done = () => {
      a.muted = false;
      if (a !== G.gameMusic) { a.pause(); a.currentTime = 0; } // Don't stop music that just started.
    };
    if (p && p.then) p.then(done, () => { a.muted = false; }); else done();
  });
}
