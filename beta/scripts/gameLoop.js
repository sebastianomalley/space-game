import {journey} from './journey.js'
import { track, addXP } from './daily.js';
import { bankDust } from './economy.js';
import {updateBoosts,drawTwin} from './boosts.js'
import {runMission,drawLate} from './missions.js'
import {runW7} from './w7.js?v=202612200400'
import {runW10} from './w10.js?v=202612200400'
import {runW11} from './w11.js?v=202612200400'
import {runW12} from './w12.js?v=202612200400'
import {runConductorRow} from './w12boss.js?v=202612200400'
import {runW9} from './w9.js?v=202612200400'
import {runW8,clinging,braking} from './w8.js?v=202612200400'
import {signatureHUD,readyEcho} from './signatures.js'
import {drawLoss} from './destruction.js';
import {shieldRadius} from './ship.js?v=202612200400';
import {shimmer,bursts,trial,launchSpiral,drawSpiral} from '/space-game/beta/plasma.js?v=202612200400';
// The main loop that runs every frame during play.
import { levelOpen } from './edition.js?v=202612200400';
import { MODE } from './mode.js?v=202612200400';
import { nextWave, finishSingle } from './runs.js?v=202612200400';
import { awardMedal, MEDAL_NAMES } from './progress.js?v=202612200400';
import { endFreeGame, gameOver } from './screens.js?v=202612200400';
import { G } from './state.js?v=202612200400';
import { drawPauseButton, drawPauseMenu } from './pause.js?v=202612200400';
import { arcadeText } from './titleScreen.js?v=202612200400';
import { checkTargetCollision, spawnAsteroid, spawnComet, spawnShower, updateAsteroids, updateEnemyShots } from './asteroids.js?v=202612200400';
import { drawBossAsteroid, drawBossHealthBar, updateBossAsteroid, updateBossProjectiles } from './boss.js?v=202612200400';
import { canvas, ctx, fitFont, watchFrameRate } from './canvas.js?v=202612200400';
import { drawBackground, drawHurtEffects, updateParticles } from './effects.js?v=202612200400';
import { drawCounters, drawLevelOverlayText, drawPickupNote, drawLives, drawRocketHealthBar, showLevelText } from './hud.js?v=202612200400';
import { loadLevel } from './levels.js?v=202612200400';
import { levels, levelConfig, isBossLevel, levelAt } from './levels/index.js?v=202612200400';
import { keepShipInBounds, updatePosition } from './player.js?v=202612200400';
import { displayVictoryScreen } from './screens.js?v=202612200400';
import { drawTitleScreen } from './titleScreen.js?v=202612200400';
import { updateHazards } from './hazards.js?v=202612200400';
import { dropPowerup, drawActivePowerups, drawPowerupEffects, timedDrops, updatePowerups } from './powerups.js?v=202612200400';
import { addScore, drawPopups } from './progress.js?v=202612200400';
import { drawStory } from './story.js?v=202612200400';
import { spawnIceWave } from './asteroids.js?v=202612200400';
import { drawScore, drawUpgradeFlash } from './hud.js?v=202612200400';
import { drawCelebration } from './celebrate.js?v=202612200400';
import { checkLevelMusic } from './levels.js?v=202612200400';
import { audioState, musicLevel } from './sfx.js?v=202612200400';
import { updateLasers } from './weapons.js?v=202612200400';

// Level music stopped by the phone (not by the game): start it again on the
// next tap, or by itself every couple of seconds.
let musicCheckAt = 0;
function keepMusicPlaying(now) {
  const m = G.gameMusic;
  if (!m || !m.paused || G.paused || G.musicHold || G.isGameOver || !G.gameStarted || G.victoryScreenActive) return;
  if (now - musicCheckAt < 2000) return;
  musicCheckAt = now;
  m.play().catch(() => {});
}
// Every few seconds, also check the right track is playing at full volume.
let levelMusicCheckAt = 0;
function watchLevelMusic(now) {
  if (now - levelMusicCheckAt < 2000 || G.storyActive) return;
  levelMusicCheckAt = now;
  checkLevelMusic();
}
window.addEventListener('audio-wake', () => { musicCheckAt = 0; keepMusicPlaying(performance.now()); });

// Add ?fps to the address to see the frame rate in the corner (for testing).
const SHOW_FPS = new URLSearchParams(location.search).has('fps');
let fpsFrames = 0, fpsFrom = 0, fpsShown = 0, fpsWorst = 0, fpsLast = 0;
function drawFps(t) {
  if (fpsLast) fpsWorst = Math.max(fpsWorst, t - fpsLast);
  fpsLast = t;
  fpsFrames++;
  if (t - fpsFrom >= 1000) { fpsShown = Math.round(fpsFrames * 1000 / (t - fpsFrom)); fpsFrames = 0; fpsFrom = t; G.fpsWorstShown = Math.round(fpsWorst); fpsWorst = 0; }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(10, canvas.height - 70, 330, 60);
  ctx.fillStyle = fpsShown >= 55 ? '#7CFC00' : fpsShown >= 40 ? 'gold' : 'red';
  ctx.font = '36px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${fpsShown} fps  worst ${G.fpsWorstShown || 0}ms`, 20, canvas.height - 26);
}

// One frame of the game. If anything in a frame goes wrong, the game keeps
// running (the next frame still comes) instead of freezing on screen, and on
// the beta the error is shown small in the corner so it can be reported.
// A short note (a medal, Stardust earned, a find): shown in the middle of
// the screen, in the same style as the level's subtitle, where it can be
// read while you watch what's coming. No box, so nothing is covered.
function drawTip() {
  const t = G.tip;
  if (!t || G.paused || G.celebration || G.storyActive) return;
  const left = t.until - performance.now();
  if (left <= 0) { G.tip = null; return; }
  const now = performance.now();
  t.shownAt ??= now;
  const enter = Math.min(1, (now - t.shownAt) / 260), ease = 1 - (1 - enter) ** 3;
  const W = canvas.width, H = canvas.height;
  let size = Math.round(Math.min(30, W / 24));
  ctx.save();
  ctx.globalAlpha = Math.min(1, left / 500) * ease;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = t.text.toUpperCase();
  const font = () => { ctx.font = `${size}px "Starhalt Bold", sans-serif`; ctx.letterSpacing = Math.round(size * 0.12) + 'px'; };
  font();
  while (ctx.measureText(text).width > W * 0.78 && size > 14) { size -= 1; font(); }
  // Above the level title while it shows; otherwise a little higher than
  // the middle, clear of the ship.
  const y = Math.round(H * (G.levelTextDisplayTime > 0 ? 0.3 : 0.36) - (1 - ease) * 10);
  const half = ctx.measureText(text).width / 2;
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.22; ctx.strokeStyle = 'rgba(2, 6, 22, 0.85)';
  ctx.strokeText(text, W / 2, y);
  ctx.shadowColor = '#ffcf5a'; ctx.shadowBlur = size * 0.5; ctx.fillStyle = '#fff3cf';
  ctx.fillText(text, W / 2, y);
  ctx.shadowBlur = 0; ctx.letterSpacing = '0px';
  for (const side of [-1, 1]) {   // Gold diamonds with fading lines, like the subtitle.
    ctx.save(); ctx.translate(W / 2 + side * (half + size * 0.8), y);
    const line = ctx.createLinearGradient(0, 0, side * size * 2.2, 0);
    line.addColorStop(0, '#ffd66e'); line.addColorStop(1, '#ffd66e00');
    ctx.fillStyle = line; ctx.fillRect(side > 0 ? size * 0.35 : -size * 2.55, -1.5, size * 2.2, 3);
    ctx.rotate(Math.PI / 4); ctx.fillStyle = '#ffd66e'; ctx.fillRect(-size * 0.12, -size * 0.12, size * 0.24, size * 0.24);
    ctx.restore();
  }
  ctx.restore();
}

export function gameLoop(timestamp) {
  try {
    frame(timestamp);
  } catch (e) {
    G.lastError = (e && e.message ? e.message : String(e)) + (e && e.stack ? ' @ ' + String(e.stack).split('\n')[1] : '');
    try {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'; ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
      ctx.fillStyle = '#ff8080'; ctx.font = '20px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(G.lastError.slice(0, 120), 10, canvas.height - 14);
      ctx.restore();
    } catch (e2) { /* ignore */ }
    G.gameAnimationFrameId = requestAnimationFrame(gameLoop);
  }
}

function frame(timestamp) {
  // Game over: gameOver() has drawn its screen (with the score lines);
  // leave it as it is.
  if (G.isGameOver) {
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

  if (!G.paused) watchFrameRate(timestamp);
  if (MODE.kind === 'rush' && G.gameStarted && !G.paused && !G.celebration && !G.storyActive && G.lastTime) MODE.rushTime = (MODE.rushTime || 0) + Math.min(2.5 * 16.67, timestamp - G.lastTime) / 1000;   // Game time (capped like the game itself), so a slow phone isn't penalized.
  let deltaTime = (timestamp - G.lastTime) / 16.67; // Convert to approximate frames at 60fps.
  G.lastTime = timestamp;

  // Limit deltaTime to prevent large jumps.
  const maxTimeStep = 2.5;
  deltaTime = Math.min(deltaTime, maxTimeStep);
  if (G.paused) deltaTime = 0;   // Paused: everything holds still.

  if(G.wreck){
    drawLoss(deltaTime,gameOver);
    if(!G.isGameOver){
      if(G.paused)drawPauseMenu();
      G.gameAnimationFrameId=requestAnimationFrame(gameLoop);
    }
    return;
  }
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

  // Draw the background (drifting), then this world's hazards under everything.
  drawBackground();
  if(G.storyActive){drawStory();G.gameAnimationFrameId=requestAnimationFrame(gameLoop);return;}
  // Nothing new comes in between levels, during story pages, or for the
  // first moment of each level.
  const spawning = !G.paused && !G.levelAdvancing && !G.storyActive && !G.celebration && performance.now() >= (G.spawnHoldUntil || 0);
  const debrisTime=braking()&&!G.enemyShots.length?0:G.chill>0?deltaTime*.16:deltaTime;   // (Vector Brake holds falling scenery; enemy fire goes on below.)
  G.chill=Math.max(0,(G.chill||0)-deltaTime/60);
  updateHazards(debrisTime, levelConfig(G.currentLevel), spawning);
  if (clinging()) G.slowFactor = Math.min(G.slowFactor, 0.55);   // A Clamp bot is holding on (World 8).

  // Update the rocket's position if the game is not frozen and not over.
  if (!G.rocketFrozen && !G.isGameOver) {
    updatePosition(deltaTime); // Allow movement only when the rocket isn't frozen.
  }
  keepShipInBounds(); // e.g. a boss level starting with the rocket below the NASA bar.

  // Update and render game elements for the boss level.
  const settings = levelConfig(G.currentLevel);
  if (isBossLevel(G.currentLevel)) {
    if (G.bossAsteroid && !G.bossAsteroid.isDestroyed) {
      drawBossAsteroid();
      updateBossAsteroid(deltaTime);
      if (MODE.kind === 'pack' || G.shipMark > 6) { runW7(deltaTime / 60); runW8(deltaTime / 60); runW9(deltaTime / 60); runW10(deltaTime / 60); runW11(deltaTime / 60); runW12(deltaTime / 60); if (G.bossAsteroid?.kind === 'conductor') runConductorRow(G.bossAsteroid, deltaTime / 60); }   // World 7: beams, Forecast and sparks in the boss fight too.
      updateBossProjectiles(debrisTime);
      updateAsteroids(debrisTime);
      updateLasers(deltaTime);

      drawLives();
      drawBossHealthBar();
      drawRocketHealthBar();
    } else if (G.victoryScreenActive) {
      // Final boss down and the ending shown: the victory screen takes over.
      return;
    } else {
      // Boss beaten: keep flying while the next level gets ready.
      updateAsteroids(debrisTime);
      updateLasers(deltaTime);
      drawLives();
    }
  } else {
    // Regular levels: clear the asteroids, or last until the clock runs out.
    if(G.w12||G.shipMark===12)runW12(spawning?deltaTime/60:0)   // World 12: shape gates, Jammers and mirrors.
    if(G.w11||G.shipMark===11)runW11(spawning?deltaTime/60:0)   // World 11: domes, Skimmers and the convoy.
    if(G.w10)runW10(spawning?deltaTime/60:0)   // World 10: tunnels, seams and crushers.
    if(G.w9||G.shipMark===9)runW9(spawning?deltaTime/60:0)   // World 9: wrecks, tanks and harpoons.
    if(G.w8)runW8(spawning?deltaTime/60:0)   // World 8: girders, gates, bays and lanes.
    if(G.w7||MODE.kind==='pack'||G.shipMark===7)runW7(spawning?deltaTime/60:0)   // World 7: prisms, vents, the probe, Forecast.
    if(G.mission){runMission(spawning?deltaTime/60:0)}
    else if (G.surviveLeft > 0) {
      G.surviveLeft -= deltaTime / 60;
      if (G.surviveLeft <= 0) { G.surviveLeft = 0; G.levelDone = true; }
    } else if (G.targetAsteroids > 0 && G.asteroidsDestroyed >= G.targetAsteroids) {
      G.levelDone = true;
    }
    if (!G.wreck && G.levelDone && (G.currentLevel < levels.length || MODE.kind !== 'story')) {
      G.levelDone = false;
      launchSpiral(G.targetX,G.targetY,G.shipMark);
      // Level clear bonus (bigger if you weren't hit).
      addScore(G.levelHitFree ? 750 : 250, G.targetX, G.targetY - 80);
      bankDust();   // This level's points become Stardust.
      track('levels'); track('score', G.score); addXP(20);   // Daily missions and the Season Pass.
      if (MODE.kind === 'endless') nextWave();
      else if (MODE.kind === 'single') { awardMedal(G.currentLevel); finishSingle(G.currentLevel, 900); }
      else if (MODE.kind !== 'pack' && !levelOpen(G.currentLevel + 1)) { awardMedal(G.currentLevel); endFreeGame(); }   // The free version ends here.
      else {
        // The medal for this level (a note at the bottom if it's a new best).
        const got = awardMedal(G.currentLevel);
        // (Medals are saved quietly; no note on screen between levels.)
        G.levelUpSting = true;   // The level-up chime (skipped if the next board is a boss). (No progress strip between levels: it cluttered the screen.)
        loadLevel(G.currentLevel + 1);
      }
    }

    updateLasers(deltaTime);
    updateAsteroids(debrisTime);
    drawLate();
  }
  updateEnemyShots(debrisTime);
  if(!G.wreck) updatePowerups(deltaTime);
  if(!G.gameOverFlag && !G.wreck) checkTargetCollision();

  // Draw the rocket only if the game is not over.
  if (!G.isGameOver) {
    if(!G.storyActive&&G.mission?.world!==5) trial(G,dropPowerup,canvas.width);
    drawSpiral(ctx);
    updateBoosts(deltaTime);
    if(!G.wreck){
      drawTwin(deltaTime);
      G.drawTarget();
      if(G.respawnAt!=null) shimmer(ctx,G.targetX,G.targetY,128+(G.shipMark-1)*4,(performance.now()-G.respawnAt)/1000,G.shipMark);
    }
    drawUpgradeFlash(deltaTime);
    drawPowerupEffects(deltaTime);
    drawHurtEffects(); // Red flare and screen edges after a hit.
  }

  // Check collisions and draw lives only if the game is not over.
  if (!G.gameOverFlag) {
    drawLives();
  }

  // Spawn asteroids randomly. The extra loop copies each rolled this chance
  // too (2 on level 1, 3 on level 2, 4 on level 3), so roll that many times
  // to keep the same number of asteroids.
  if (spawning) {
    if(G.mission?.world!==5)timedDrops(deltaTime, settings.powerupEvery);
    if (settings.waveEvery) {
      G.waveTimer = (G.waveTimer ?? settings.waveEvery * 0.6) - deltaTime / 60;
      if (G.waveTimer <= 0) { spawnIceWave(); G.waveTimer = settings.waveEvery * (0.85 + Math.random() * 0.3); }
    }
    // A zoomed-in (narrower) screen gets fewer new asteroids, so it's just as crowded as before.
    const baseChance=(G.mission?.world===1?.015:G.mission?.world===2?.006:G.mission?.world===3?.008:G.mission?.world===5?.006:G.mission?.012:.02)*Math.min(1,canvas.width/1000)
    // Keep 60 Hz pacing on ProMotion displays as well.
    const spawnChance=1-Math.pow(1-baseChance,deltaTime);
    for (let roll = 0; roll < (settings.spawnRolls || 2); roll++) {
      if (Math.random() < spawnChance) {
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

  // Draw counters, score, power-up timers, floating points and level text.
  drawCounters();
  drawScore();
  drawActivePowerups();
  signatureHUD(deltaTime/60); readyEcho();
  // (Finds, medals and Stardust aren't announced during play.)
  drawPopups(deltaTime);
  drawLevelOverlayText();
  drawPickupNote();
  drawCelebration(deltaTime);
  bursts(ctx,G.targetX,G.targetY,shieldRadius(),G.shield);
  drawStory();
  if(MODE.kind==='story')journey();
  if (SHOW_FPS) drawFps(timestamp);
  drawTip();
  if(G.wreck) drawLoss(0,gameOver);
  drawPauseButton();
  drawPauseMenu();
  if (G.debugAudio !== undefined && G.gameMusic) {
    const m = G.gameMusic;
    const a = { ctx: audioState(), track: (m.track || '').split('/').pop().split('?')[0], paused: m.paused, t: Math.round(m.currentTime), level: Math.round(musicLevel(m) * 100) / 100 };
    ctx.save(); ctx.font = '22px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(10, canvas.height - 150, 520, 34); ctx.fillStyle = '#9ef';
    ctx.fillText(`audio ${a.ctx} · ${a.track} · ${a.paused ? 'PAUSED' : 'playing'} ${a.t}s · vol ${a.level}`, 18, canvas.height - 126);
    ctx.restore();
  }
  keepMusicPlaying(timestamp);
  watchLevelMusic(timestamp);

  G.gameAnimationFrameId = requestAnimationFrame(gameLoop);
}
