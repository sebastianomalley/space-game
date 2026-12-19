import {charge} from './signatures.js'
import { track, addXP } from './daily.js';
import { bankDust } from './economy.js';
import {slotOpen} from '/space-game/beta/collection.js'
import {collision} from '/space-game/beta/plasma.js?v=202612200700';
// Bosses: the Storm (level 3), the Comet (6), the Twins (9) and Dark Star (12).
// Each boss has one or more bodies; the health bar shows them all together.
import { G } from './state.js?v=202612200700';
import { submitScore, unlock } from './gamecenter.js?v=202612200700';
import { showGalleryReward } from './galleryReward.js';
import { canvas, ctx } from './canvas.js?v=202612200700';
import { freezeDuration, targetRadius } from './config.js?v=202612200700';
import { createExplosion } from './effects.js?v=202612200700';
import { freezeRocket } from './player.js?v=202612200700';
import { displayVictoryScreen } from './screens.js?v=202612200700';
import { bossExplosionSound } from './sounds.js?v=202612200700';
import { fireEnemyShot, hurtRocket, throwRock } from './asteroids.js?v=202612200700';
import { levelConfig, isFinalLevel } from './levels/index.js?v=202612200700';
import { showLevelText, drawMeter, meterSize } from './hud.js?v=202612200700';
import { sprite, ballSprite, dotSprite, tailSprite, drawCentered, drawTail, glowSprite, drawGlow } from './sprites.js?v=202612200700';
import { fetchImage, levelBackgroundDate } from './backgrounds.js?v=202612200700';
import { backgroundImage } from './images.js?v=202612200700';
import { art, bossImages } from './art.js?v=202612200700';
import { spawnDroneAt } from './asteroids.js?v=202612200700';
import { addScore } from './progress.js?v=202612200700';
import { saveScore, saveWorldReached, awardMedal, gameBeaten, levelReached, saveGameBeaten, MEDAL_NAMES } from './progress.js?v=202612200700';
import { MODE } from './mode.js?v=202612200700';
import { finishSingle, rushBossDown } from './runs.js?v=202612200700';
import { briefing, showStory, upgradeSequence } from './story.js?v=202612200700';
import { MARK_NAMES, MARK_PERKS } from './ship.js?v=202612200700';
import { chime, fadeMusic } from './sfx.js?v=202612200700';
import { startCelebration, CELEBRATION_MS } from './celebrate.js?v=202612200700';
import { music } from './levels/music.js?v=202612200700';
import { startOcculter, updateOcculter, drawOcculter, occulterShot, occulterTouch, blockSpark } from './w7boss.js?v=202612200700';
import { startDockmaster, updateDockmaster, drawDockmaster, dockmasterShot, dockmasterTouch } from './w8boss.js?v=202612200700';
import { startBorer, updateBorer, drawBorer, borerShot, borerTouch } from './w10boss.js?v=202612200700';
import { startUndertaker, updateUndertaker, drawUndertaker, undertakerShot, undertakerTouch } from './w9boss.js?v=202612200700';
import { startWalker, updateWalker, drawWalker, walkerShot, walkerTouch } from './w11boss.js?v=202612200700';
import { startConductor, updateConductor, drawConductor, conductorShot, conductorTouch } from './w12boss.js?v=202612200700';
import { finishPack } from './runs.js?v=202612200700';
import { resetHazards } from './hazards.js?v=202612200700';
import { loadLevel, playSting, switchLevelMusic } from './levels.js?v=202612200700';

const TOP = 182; // Bosses stay below the health bar...
const sec = (dt) => dt / 60; // Frames (at 60fps) to seconds.

// ===========================
// Boss Health Bar Rendering
// ===========================
export function drawBossHealthBar() {
  if (!G.bossAsteroid) return; // Add this check to prevent errors if bossAsteroid is null.
  // Below the top row (score, goal): the boss's name, then its bar, in the
  // same capsule as your ship's bar at the bottom, in the boss's warm colors.
  const narrow = canvas.width < 1000;
  const m = meterSize(), y = (narrow ? 118 : 132) + (G.safeTop || 0);
  const left = 1 - G.bossAsteroid.currentHits / G.bossAsteroid.hitsRequired;
  drawMeter(canvas.width / 2, y, m.w, m.h, left, ['#ffd166', '#ff3b5c'], '255, 170, 90', left <= 0.2);
  ctx.save();
  const name = (G.bossAsteroid.name || 'Boss').toUpperCase();
  let px = narrow ? 30 : 40;
  ctx.font = `${px}px "Starhalt Bold", sans-serif`;
  ctx.letterSpacing = '3px';
  const tw = ctx.measureText(name).width;
  if (tw > m.w) { px = Math.floor(px * m.w / tw); ctx.font = `${px}px "Starhalt Bold", sans-serif`; }
  const w2 = Math.min(tw, m.w) / 2;
  const g = ctx.createLinearGradient(canvas.width / 2 - w2, 0, canvas.width / 2 + w2, 0);
  g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#ff6a3d');
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(255, 140, 60, 0.6)'; ctx.shadowBlur = 14;
  ctx.fillStyle = g; ctx.fillText(name, canvas.width / 2, y - (narrow ? 12 : 14));
  ctx.restore();
}

// ===========================
// Starting a boss
// ===========================
function body(x, y, radius, hp) {
  return { x, y, radius, hp, maxHp: hp, alive: true, vx: 0, vy: 0, fireIn: 2 + Math.random() * 2 };
}

export function spawnBossAsteroid() {
  G.damageBoss = damageBoss; // (Nova power-up reaches bosses through this.)
  const level = levelConfig(G.currentLevel);
  const kind = level.boss || 'lightning';
  const hits = level.bossHits || 50;
  const boss = {
    kind,
    name: level.bossName || 'Boss',
    hitsRequired: hits,
    currentHits: 0,
    isDestroyed: false,
    bodies: [],
    mode: 'patrol',
    modeTime: 0,
    dives: 0,
    angle: 0,
    cx: canvas.width / 2,
    cy: 300,
    contactCooldown: 2, // The rocket stays where it was, so no bumping it right away.
  };
  if (kind === 'twin') {
    boss.bodies = [body(canvas.width / 2 - 160, 300, 75, hits / 2), body(canvas.width / 2 + 160, 300, 75, hits / 2)];
    boss.bodies[1].hue = 'purple';
  } else {
    boss.bodies = [body(canvas.width / 2, 100, kind === 'final' ? 130 : kind === 'comet' ? 80 : 100, hits)];
  }
  if (kind === 'ring') {
    boss.bodies[0].radius = 85;
    boss.shards = Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * Math.PI * 2, hp: 3, alive: true }));
    boss.spin = 0; boss.flingIn = 5; boss.regrowIn = 1.5;
  }
  if (kind === 'queen') { boss.bodies[0].radius = 105; boss.spawnIn = 3; boss.fanIn = 2.5; }
  if (kind === 'comet') boss.modeTime = 3;
  if (kind === 'final') { boss.mode = 'storm'; boss.modeTime = 8; }
  if (kind === 'occulter') startOcculter(boss);
  if (kind === 'dockmaster') startDockmaster(boss);
  if (kind === 'undertaker') startUndertaker(boss);
  if (kind === 'borer') startBorer(boss);
  if (kind === 'walker') startWalker(boss);
  if (kind === 'conductor') startConductor(boss);
  G.bossAsteroid = boss;
}

// Live bodies (most bosses have one).
const alive = () => (G.bossAsteroid ? G.bossAsteroid.bodies.filter((b) => b.alive) : []);

// ===========================
// Damage
// ===========================
export function damageBoss(amount, target) {
  G.damageBoss = damageBoss; // (Nova power-up reaches bosses through this.)
  const boss = G.bossAsteroid;
  if (!boss || boss.isDestroyed || boss.shielded) return;   // (The Occulter's lens is covered: nothing gets through.)
  const b = target || alive()[0];
  if (!b) return;
  // Mark X's Rivet on the original bosses: the next hit plants it, and for 4 seconds hits count half again.
  if (G.currentLevel <= 30 && G.rivet === 'ready') { G.rivet = null; boss.rivet = performance.now() + 4000; chime('shield'); createExplosion(b.x, b.y, 50, 30, 18); }
  if (boss.rivet > performance.now() && G.currentLevel <= 30) amount *= 1.5;
  const dealt = Math.min(amount, b.hp);
  addScore(Math.round(dealt * 10));
  b.hp -= dealt;
  boss.currentHits = Math.min(boss.currentHits + dealt, boss.hitsRequired);
  b.flash = 10; // Hit effect: shake, hot glow and crackles (see drawBossAsteroid).
  if (b.hp <= 0.001) {
    b.alive = false;
    createExplosion(b.x, b.y, b.radius, 40);
    if (alive().length) {
      // One twin down: the other gets angry.
      bossExplosionSound.volume = 0.6;
      bossExplosionSound.currentTime = 0;
      bossExplosionSound.play().catch(() => {});
      showLevelText('ONE DOWN!', 'The other twin is angry');
      const other = alive()[0];
      other.vx = (Math.random() < 0.5 ? -1 : 1) * 5.5;
      other.vy = 5;
    } else {
      bossDefeated();
    }
  }
}

function bossDefeated() {
  const boss = G.bossAsteroid;
  unlock('boss' + (levelConfig(G.currentLevel).world || 1));   // Game Center achievement.
  if (MODE.hard && isFinalLevel(G.currentLevel)) unlock('hard');
  boss.isDestroyed = true;
  boss.bodies.forEach((b) => createExplosion(b.x, b.y, b.radius, 50));
  boss.bodies.forEach(b=>collision(b.x,b.y,b,false,'boss'));
  // The mastered tail decays naturally before the upgrade.
  bossExplosionSound.volume = 1;
  bossExplosionSound.currentTime = 0;
  bossExplosionSound.play().catch((err) => console.error('Error playing boss explosion sound:', err));
  G.bossProjectiles = [];
  G.enemyShots = [];

  const bonus = 1000 * (levelConfig(G.currentLevel).world || 1);
  addScore(bonus);
  bankDust();
  track('boss'); addXP(50);   // Daily missions and the Season Pass.

  // Clear the stage at once: everything left pops, and nothing new comes in.
  G.levelAdvancing = true;
  clearStage();

  // Boss Rush: straight on to the next boss (no medals or story here).
  if (MODE.kind === 'rush') { rushBossDown(bonus); return; }

  // The medal for this boss (by the health you have left).
  const got = awardMedal(G.currentLevel);
  const rewards=got.galleryUnlocked?[{kind:'gallery',level:G.currentLevel}]:[];

  // One level from LEVEL SELECT: the celebration, then the medal card.
  if (MODE.kind === 'single') {
    startCelebration(levelConfig(G.currentLevel).bossName, bonus, true);
    setTimeout(() => playSting(music.win), 900);
    if(rewards.length)setTimeout(()=>{
      G.celebration=null;
      showStory(rewards,()=>finishSingle(got.level));
    },CELEBRATION_MS);
    else finishSingle(G.currentLevel, CELEBRATION_MS);
    return;
  }

  // A World Pack's boss: the pack is complete.
  if (MODE.kind === 'pack') {
    saveScore();
    startCelebration(levelConfig(G.currentLevel).bossName, bonus, true);
    setTimeout(() => playSting(music.win), 900);
    setTimeout(() => { if (!G.isGameOver) { G.celebration = null; finishPack(G.currentLevel); } }, CELEBRATION_MS);
    return;
  }

  if (isFinalLevel(G.currentLevel)) {
    // Record the win before the cinematic so closing the app cannot lose it.
    const first = !gameBeaten();
    saveGameBeaten();
    G.finalNewBest = saveScore();
    startCelebration(levelConfig(G.currentLevel).bossName, bonus, true);
    setTimeout(() => playSting(music.win), 900);
    setTimeout(() => {
      G.celebration = null;
      G.asteroids = [];
      const highlights = [];
      if (first && gameBeaten()) highlights.push('HARD MODE UNLOCKED');
      if (levelReached() >= 30) highlights.push('REPLAY ALL 30 LEVELS');
      if (got.galleryUnlocked) highlights.push('SPACE GALLERY  ·  LEVELS 26–30');
      displayVictoryScreen({
        recap: !first, highlights,
        onContinue: got.galleryUnlocked ? done => showGalleryReward(30, done) : null
      });
    }, CELEBRATION_MS);
    return;
  }

  // Any other boss: a celebration (fireworks, a winning sting, +1 life),
  // then the ship upgrade, the next world's title and briefing, then the
  // next world's first level.
  G.lives++;
  G.lifeImages.push(G.lifeImages[0] || true);
  // (Medals are saved quietly; no note on screen.)
  const next = G.currentLevel + 1;
  saveWorldReached(levelConfig(next).world);
  startCelebration(levelConfig(G.currentLevel).bossName, bonus);
  setTimeout(() => playSting(music.win), 900);
  const later = (ms, fn) => setTimeout(() => { if (!G.isGameOver) fn(); }, ms);
  later(CELEBRATION_MS, () => {
    G.celebration = null;
    G.bossAsteroid = null;
    clearStage(false);
    // The new world's photo loads in behind the upgrade screen.
    fetchImage(levelBackgroundDate(next - 1), backgroundImage, 'background');
    // Return to campaign upgrades on reaching a world the player hasn't beaten.
    if(!MODE.hard&&!slotOpen(next))MODE.fixed=0
    G.shipMark = MODE.fixed || levelConfig(next).world;
    chime('life');
    switchLevelMusic(next);
    const departure=MODE.fixed ? [briefing(levelConfig(next).world),{kind:'warp',mark:G.shipMark}] : upgradeSequence(G.shipMark);
    showStory([...rewards,...departure], () => {
      const m = G.gameMusic;
      if (m && m.paused) m.play().catch(() => {});   // Inside the tap, so phones allow it.
      fadeMusic(m, 1, 300);
      loadLevel(next, true);
      G.levelAdvancing = false;
    });
  });
}

// Remove everything from the play area (with a little pop if asked).
function clearStage(pop = true) {
  if (pop) G.asteroids.forEach((a) => createExplosion(a.x, a.y, a.radius, 10, 8));
  G.asteroids = [];
  G.enemyShots = [];
  G.bossProjectiles = [];
  G.powerups = [];
  G.laserPositions = [];   // Shots in flight vanish too: firing stops here.
  resetHazards();
}

// ===========================
// Drawing
// ===========================
// Bodies and glows are pre-drawn once (sprites.js) and copied each frame;
// drawing gradients and soft glows every frame is what made phones lag.
function glowAt(color, x, y, r) {
  // Soft halo that fades out smoothly (reaches a bit past r).
  const m = color.match(/rgba?\(([^,]+),([^,]+),([^,)]+)(?:,([^)]+))?\)/);
  const rgb = m ? `${m[1].trim()}, ${m[2].trim()}, ${m[3].trim()}` : '255, 255, 255';
  const a = m && m[4] ? parseFloat(m[4]) : 1;
  drawGlow(ctx, glowSprite(rgb, Math.min(1, a * 2)), x, y, r * 1.35);
}

// Dive warning: a pulsing red target where it's about to strike, with a
// faint beam leading to it. (It doesn't freeze you; the dive itself hurts.)
function aimMarker(boss, b) {
  const dx = boss.diveX - b.x, dy = boss.diveY - b.y;
  const dist = Math.hypot(dx, dy);
  const beam = tailSprite('aimBeam', 400, 18, 'rgba(255, 70, 70, 0)', 'rgba(255, 70, 70, 0.5)');
  drawTail(ctx, beam, b.x, b.y, Math.atan2(dy, dx), Math.max(0, dist - 9));
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 90);
  drawGlow(ctx, glowSprite('255, 40, 40', 0.5), boss.diveX, boss.diveY, 70 + pulse * 20);
  const ret = sprite('reticle', 120, 120, (c) => {
    c.strokeStyle = 'rgba(255, 90, 90, 0.95)'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.arc(60, 60, 40, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.arc(60, 60, 18, 0, Math.PI * 2); c.stroke();
    c.beginPath();
    [[60, 4, 60, 22], [60, 98, 60, 116], [4, 60, 22, 60], [98, 60, 116, 60]].forEach(([a1, b1, a2, b2]) => { c.moveTo(a1, b1); c.lineTo(a2, b2); });
    c.stroke();
  });
  const size = 100 + pulse * 18;
  ctx.save();
  ctx.translate(boss.diveX, boss.diveY);
  ctx.rotate(Date.now() / 600);
  ctx.drawImage(ret, -size / 2, -size / 2, size, size);
  ctx.restore();
}


// The Storm is dark, and its sky is full of bright cloud: a soft pool of
// shadow behind it and a pale edge of light keep it easy to find. (The sky
// itself is untouched.)
function stormBackdrop(b) {
  const r = b.radius, shade = sprite('stormShade', 256, 256, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(1, 3, 14, 0.92)'); g.addColorStop(0.42, 'rgba(1, 3, 14, 0.78)'); g.addColorStop(1, 'rgba(1, 3, 14, 0)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  ctx.drawImage(shade, b.x - r * 1.95, b.y - r * 1.95, r * 3.9, r * 3.9);
  const rim = sprite('stormRim', 256, 256, (c, w) => {   // Light catching the edge of the cloud: soft on both sides.
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (const [s, a] of [[0.62, 0], [0.74, 0.5], [0.79, 0.62], [0.86, 0.24], [1, 0]]) g.addColorStop(s, `rgba(214, 226, 255, ${a})`);
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  const z = r * 1.3 * (1 + 0.02 * Math.sin(Date.now() / 180));
  ctx.drawImage(rim, b.x - z, b.y - z, z * 2, z * 2);
}
function drawStormBody(b) {
  stormBackdrop(b);
  // Flashing blue glow around the boss.
  const pulseRadius = b.radius + Math.sin(Date.now() / 200) * 10;
  glowAt(Math.random() > 0.5 ? 'rgba(0, 0, 255, 0.3)' : 'rgba(173, 216, 230, 0.3)', b.x, b.y, pulseRadius);

  // The painted storm cloud, slowly turning.
  if (artBody(b, bossImages.storm, 1.08, -Date.now() / 2600)) { stormBolts(b); return; }
  const r = Math.round(b.radius);
  const body = sprite('storm:' + r, r * 2 + 2, r * 2 + 2, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, r * 0.1, w / 2, w / 2, r);
    g.addColorStop(0, 'blue'); g.addColorStop(0.5, 'darkblue'); g.addColorStop(1, 'black');
    c.fillStyle = g; c.beginPath(); c.arc(w / 2, w / 2, r, 0, Math.PI * 2); c.fill();
  });
  drawCentered(ctx, body, b.x, b.y);
  stormBolts(b);
}
function stormBolts(b) {
  // Lightning pulses around the boss.
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x + Math.cos(angle) * (b.radius + 30), b.y + Math.sin(angle) * (b.radius + 30));
  }
  ctx.strokeStyle = `rgba(0, 191, 255, ${Math.random() * 0.5 + 0.5})`;
  ctx.lineWidth = Math.random() * 2 + 1;
  ctx.stroke();
}

// Draw a boss's painted body, sized to its hit circle, optionally turning.
// Returns false until the picture has loaded (the old drawn body shows).
function artBody(b, img, scale = 1, rot = 0) {
  if (!img || !img.complete || !img.naturalWidth) return false;
  const size = b.radius * 2 * scale;
  const w = img.naturalWidth >= img.naturalHeight ? size : size * img.naturalWidth / img.naturalHeight;
  const h = w * img.naturalHeight / img.naturalWidth;
  ctx.save();
  ctx.translate(b.x, b.y);
  if (rot) ctx.rotate(rot);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

function sphere(b, key, inner, mid, outer) {
  drawCentered(ctx, ballSprite(key, b.radius, inner, mid, outer, null), b.x, b.y);
}



function drawCometBody(b, boss) {
  // The tail streams away from the way it's moving; it swings around
  // smoothly instead of snapping (straight up when still).
  const speed = Math.hypot(b.vx, b.vy);
  const want = speed > 0.5 ? Math.atan2(-b.vy, -b.vx) : -Math.PI / 2;
  if (b.tailAngle === undefined) b.tailAngle = want;
  let diff = want - b.tailAngle;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  b.tailAngle += diff * 0.12;
  // The tail is all moving sparkles: glowing ice streaming back off the
  // head, big and bright near it, shrinking and fading further out.
  b.trail = b.trail || [];
  const diving = boss.mode === 'dive';
  for (let i = 0; i < (diving ? 6 : 4); i++) {
    const side = (Math.random() - 0.5) * b.radius * 1.3;
    const speed = (diving ? 3 : 2) + Math.random() * 3;
    b.trail.push({
      x: b.x + Math.cos(b.tailAngle) * b.radius * 0.6 - Math.sin(b.tailAngle) * side,
      y: b.y + Math.sin(b.tailAngle) * b.radius * 0.6 + Math.cos(b.tailAngle) * side,
      vx: Math.cos(b.tailAngle) * speed + (Math.random() - 0.5) * 0.8,
      vy: Math.sin(b.tailAngle) * speed + (Math.random() - 0.5) * 0.8,
      life: 55, max: 55, size: 8 + Math.random() * 16,
      hue: Math.random() < 0.25 ? '255, 255, 255' : Math.random() < 0.5 ? '160, 220, 255' : '110, 170, 255',
    });
  }
  if (b.trail.length > 320) b.trail.splice(0, b.trail.length - 320);
  b.trail = b.trail.filter((p) => {
    p.x += p.vx; p.y += p.vy; p.life--;
    const t = p.life / p.max;
    drawGlow(ctx, glowSprite(p.hue, 0.85), p.x, p.y, p.size * (0.35 + t * 0.75), t);
    return p.life > 0;
  });

  // Glowing coma around the icy head.
  const warn = boss.mode === 'windup';
  drawGlow(ctx, glowSprite(warn ? '255, 70, 70' : '150, 215, 255', 0.7), b.x, b.y, b.radius * (2.1 + Math.sin(Date.now() / 140) * 0.12));
  if (!artBody(b, bossImages.comet, 1.05, Date.now() / 5000)) sphere(b, 'comet', '#ffffff', '#9fd8ff', '#2a5ca8');
  if(boss.kind==='comet'){
    ctx.save();ctx.translate(b.x,b.y)
    const r=b.radius,t=performance.now()/1000
    ctx.rotate(Date.now()/5000)
    ctx.scale(r,r);ctx.lineJoin='round';ctx.lineCap='round'
    const light=warn?'#ff6638':'#52e1ff'
    for(let i=0;i<7;i++){
      ctx.rotate(2*Math.PI/7)
      ctx.beginPath();ctx.moveTo(.09,0);ctx.lineTo(.32,.08);ctx.lineTo(.46,-.07);ctx.lineTo(.59,.01);ctx.lineTo(.72+.1*Math.sin(i*17),-.13)
      ctx.lineWidth=.078;ctx.strokeStyle='#051329';ctx.stroke()
      ctx.lineWidth=.035;ctx.strokeStyle=light;ctx.stroke()
      ctx.lineWidth=.011;ctx.strokeStyle='white';ctx.stroke()
    }
    const core=ctx.createRadialGradient(0,0,.02,0,0,.38+.05*Math.sin(t*4))
    core.addColorStop(0,'#fff');core.addColorStop(.35,light);core.addColorStop(1,light+'00')
    ctx.fillStyle=core;ctx.fillRect(-.5,-.5,1,1)
    ctx.restore()
  }
  if (warn) aimMarker(boss, b);
}

// The Ring Guardian: an icy core circled by a spinning ring of ice shards
// that block your lasers. Shoot shards away to open gaps.
const RING_R = 140;
function shardPos(boss, s, b) {
  const a = s.a + boss.spin;
  return { x: b.x + Math.cos(a) * RING_R, y: b.y + Math.sin(a) * RING_R * 0.8 };
}
function drawRingGuardian(b, boss) {
  glowAt('rgba(255, 180, 70, 0.3)', b.x, b.y, b.radius * 1.5 + Math.sin(Date.now() / 200) * 8);
  if (!artBody(b, bossImages.ring, 1.05)) sphere(b, 'ringG', '#ffffff', '#9fe6ff', '#1d4f7a');
  boss.shards.forEach((s) => {
    if (!s.alive) return;
    const p = shardPos(boss, s, b);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(s.a * 3 + boss.spin * 2);
    if (art.ice.complete) ctx.drawImage(art.ice, -24, -24, 48, 48);
    ctx.restore();
  });
}

// The Swarm Queen: a giant drone that launches smaller drones and fans of bolts.
function drawSwarmQueen(b, boss) {
  const enraged = boss.currentHits > boss.hitsRequired / 2;
  glowAt(enraged ? 'rgba(255, 40, 120, 0.4)' : 'rgba(170, 60, 255, 0.4)', b.x, b.y, b.radius * 1.6 + Math.sin(Date.now() / 150) * 10);
  if (artBody(b, bossImages.queen, 1.3)) return;
  const img = art.drone;
  if (img.complete) {
    const w = b.radius * 2.6, h = w * img.naturalHeight / img.naturalWidth;
    ctx.drawImage(img, b.x - w / 2, b.y - h / 2, w, h);
  }
}

function drawTwinBody(b) {
  const purple = b.hue === 'purple';
  if (bossImages.twins[0].complete && bossImages.twins[0].naturalWidth) {
    glowAt(purple ? 'rgba(255, 60, 220, 0.3)' : 'rgba(40, 230, 220, 0.3)', b.x, b.y, b.radius + 12 + Math.sin(Date.now() / 180) * 6);
    artBody(b, bossImages.twins[purple ? 0 : 1], 1.12);
    return;
  }
  glowAt(purple ? 'rgba(170, 60, 255, 0.3)' : 'rgba(255, 110, 30, 0.3)', b.x, b.y, b.radius + 12 + Math.sin(Date.now() / 180) * 6);
  if (b.hue === 'purple') sphere(b, 'twinP', '#e2b0ff', '#7a22c8', '#1a0030');
  else sphere(b, 'twinO', '#ffd090', '#d0461a', '#300a00');
}

// Dark Star: a black, burning monstrosity. A ring of fire licks around a
// pitch-black core split by glowing molten cracks, with orange lightning
// crackling off it. Once it's badly hurt the fire turns white-hot red.
function darkStarCracks(boss, r) {
  if (!boss.cracks) {
    boss.cracks = Array.from({ length: 7 }, () => {
      let a = Math.random() * Math.PI * 2, d = r * (0.15 + Math.random() * 0.3);
      const pts = [[Math.cos(a) * d, Math.sin(a) * d]];
      for (let j = 0; j < 5; j++) { a += (Math.random() - 0.5) * 0.9; d = Math.min(r * 0.92, d + r * 0.14); pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
      return pts;
    });
  }
  return boss.cracks;
}
function drawDarkStar(b, boss) {
  const enraged = boss.currentHits > boss.hitsRequired / 2;
  const t = Date.now() / 1000;
  const r = b.radius;
  const fire = enraged ? ['255, 60, 30', '255, 230, 200'] : ['255, 120, 20', '255, 200, 60'];

  // Deep red haze behind it.
  drawGlow(ctx, glowSprite(enraged ? '200, 20, 10' : '150, 30, 0', 0.6), b.x, b.y, r * 2.3, 0.9);

  // Ring of fire: flame tongues circling and flickering around the edge.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + t * (enraged ? 0.9 : 0.5);
    const flick = 0.75 + 0.25 * Math.sin(t * 9 + i * 1.7) + Math.random() * 0.15;
    const d = r * (1.02 + 0.08 * Math.sin(t * 4 + i));
    drawGlow(ctx, glowSprite(fire[i % 2], 0.85), b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, r * 0.42 * flick, 0.8);
  }
  ctx.restore();

  // The painted lava rock, slowly turning, with its cracks pulsing hot.
  if (artBody(b, bossImages.darkstar, 1.04, Date.now() / 7000)) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, glowSprite(enraged ? '255, 60, 20' : '255, 120, 20', 0.5), b.x, b.y, r * 1.05, 0.12 + 0.12 * Math.sin(t * 5));
    ctx.restore();
  } else darkStarCore(b, boss, r, enraged, t);
  darkStarLightning(b, r, enraged);
  if (boss.mode === 'windup') aimMarker(boss, b);
}
function darkStarCore(b, boss, r, enraged, t) {
  // The pitch-black core, with only a thin ember rim where the fire meets it.
  const core = ctx.createRadialGradient(b.x - r * 0.25, b.y - r * 0.25, r * 0.1, b.x, b.y, r);
  core.addColorStop(0, '#0d0503');
  core.addColorStop(0.85, '#020000');
  core.addColorStop(1, '#3a0d00');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = enraged ? 'rgba(255, 70, 40, 0.9)' : 'rgba(255, 150, 40, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Molten cracks pulsing across the surface.
  const glowA = 0.55 + 0.45 * Math.sin(t * 5);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  darkStarCracks(boss, r).forEach((pts) => {
    for (const [w, c] of [[7, `rgba(255, 110, 20, ${0.35 * glowA})`], [2.5, `rgba(255, 210, 90, ${0.9 * glowA})`]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(b.x + px, b.y + py) : ctx.moveTo(b.x + px, b.y + py)));
      ctx.stroke();
    }
  });

  ctx.restore();
}
function darkStarLightning(b, r, enraged) {
  // Orange lightning crackling off the edge.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < (enraged ? 5 : 3); k++) {
    let a = Math.random() * Math.PI * 2, d = r * 0.95;
    ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d);
    for (let j = 0; j < 4; j++) { a += (Math.random() - 0.5) * 0.5; d += 14 + Math.random() * 16; ctx.lineTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); }
    ctx.strokeStyle = `rgba(255, ${enraged ? 120 : 190}, 60, ${0.5 + Math.random() * 0.5})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBossAsteroid() {
  const boss = G.bossAsteroid;
  if (!boss || boss.isDestroyed) return;
  if (boss.kind === 'occulter') { drawOcculter(boss); return; }
  if (boss.kind === 'dockmaster') { drawDockmaster(boss); return; }
  if (boss.kind === 'undertaker') { drawUndertaker(boss); return; }
  if (boss.kind === 'borer') { drawBorer(boss); return; }
  if (boss.kind === 'walker') { drawWalker(boss); return; }
  if (boss.kind === 'conductor') { drawConductor(boss); return; }
  if (boss.kind === 'twin' && alive().length === 2) {
    // Energy tether between the twins.
    const [a, c] = boss.bodies;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y);
    ctx.strokeStyle = `rgba(255, 200, 255, ${0.25 + Math.random() * 0.3})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  alive().forEach((b) => {
    // Just hit: the body shudders a few pixels.
    const hit = b.flash > 0;
    const ox = hit ? (Math.random() - 0.5) * 8 : 0, oy = hit ? (Math.random() - 0.5) * 8 : 0;
    b.x += ox; b.y += oy;
    if (boss.kind === 'ring') drawRingGuardian(b, boss);
    else if (boss.kind === 'queen') drawSwarmQueen(b, boss);
    else if (boss.kind === 'comet') drawCometBody(b, boss);
    else if (boss.kind === 'twin') drawTwinBody(b);
    else if (boss.kind === 'final') drawDarkStar(b, boss);
    else drawStormBody(b);
    if (hit) {
      // Hot orange flare with a white-hot core and crackling sparks on the surface.
      const t = b.flash / 10;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // The Dark Star stays black when hit: only its cracks and edge flare.
      const dark = boss.kind === 'final';
      drawGlow(ctx, glowSprite('255, 110, 20', 0.9), b.x, b.y, b.radius * 1.7, t * (dark ? 0.25 : 0.9));
      if (!dark) drawGlow(ctx, glowSprite('255, 235, 200', 0.8), b.x, b.y, b.radius * 0.95, t * 0.55);
      ctx.strokeStyle = `rgba(255, 190, 80, ${t})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        let a = Math.random() * Math.PI * 2, r = b.radius * 0.9;
        ctx.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
        for (let j = 0; j < 3; j++) {
          a += (Math.random() - 0.5) * 0.5; r += 10 + Math.random() * 14;
          ctx.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
        }
      }
      ctx.stroke();
      ctx.restore();
      b.flash--;
    }
    b.x -= ox; b.y -= oy;
  });
}

// ===========================
// Boss Projectiles Management
// ===========================
export function createLightningPath(startX, startY, endX, endY) {
  const segments = 8; // Number of segments in the lightning bolt.
  const path = [];
  const dx = (endX - startX) / segments;
  const dy = (endY - startY) / segments;

  let currentX = startX;
  let currentY = startY;

  for (let i = 0; i <= segments; i++) {
    const offsetX = Math.random() * 20 - 10; // Random horizontal offset.
    const offsetY = Math.random() * 20 - 10; // Random vertical offset.
    path.push({ x: currentX + offsetX, y: currentY + offsetY });
    currentX += dx;
    currentY += dy;
  }
  return path;
}


export function updateBossProjectiles(deltaTime) {
  G.bossProjectiles = G.bossProjectiles.filter((projectile, index) => {

    // Reduce lifespan.
    projectile.life -= deltaTime;
    if (projectile.life <= 0) {
        return false;
    }

    // Check collision with the rocket.
    const hit = projectile.path.find((point) => {
        const distance = Math.hypot(point.x - G.targetX, point.y - G.targetY);
        return distance < targetRadius;
    });

      if (hit && !projectile.hitRocket) { // Avoid multiple hits.
        freezeRocket(freezeDuration,hit); // Freeze the rocket.
        projectile.hitRocket = true; // Mark projectile as having hit.
    }

    // Draw the lightning.
    drawBossLightning(projectile);

      return true; // Keep the projectile active until its life expires.
  });
}

// ===========================
// Lightning Mechanics
// ===========================
/**
 * Fire a lightning bolt from a boss body to the player (aimed a little off
 * to one side when spread is given).
 */
export function fireSingleLightning(from = alive()[0], spread = 0) {
  if (!from) return;
  const endX = G.targetX + spread;
  G.bossProjectiles.push({
    x: from.x,
    y: from.y,
    speed: 0, // Lightning is static, no movement.
    path: createLightningPath(from.x, from.y, endX, G.targetY),
    life: 50 // Set a lifespan for the lightning bolt.
  });
}

export function drawBossLightning(projectile) {
  if (!projectile.path || projectile.path.length === 0) {
    console.warn("Lightning path is empty; skipping draw.");
    return;
  }

  ctx.save();
  ctx.lineJoin = 'round';

  ctx.beginPath();
  projectile.path.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
  });

  // Blue glow (a wide faint stroke), then the bright bolt on top.
  // Blue for the Storm; fiery orange for the Dark Star.
  const fiery = G.bossAsteroid && G.bossAsteroid.kind === 'final';
  ctx.lineWidth = 14;
  ctx.strokeStyle = fiery ? 'rgba(255, 90, 0, 0.3)' : 'rgba(0, 0, 255, 0.25)';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = fiery ? 'rgba(255, 220, 120, 0.9)' : 'rgba(173, 216, 230, 0.8)'; // Lightning color.
  ctx.stroke();
  ctx.restore();
}

// ===========================
// Movement
// ===========================
// The Storm's movement: a steady bounce around the top half of the screen.
function bounce(b, min, max, dt, vxKey = 'bossSpeedX', vyKey = 'bossSpeedY') {
  const src = vxKey === 'own' ? b : G;
  const kx = vxKey === 'own' ? 'vx' : vxKey, ky = vxKey === 'own' ? 'vy' : vyKey;
  src[kx] = Math.sign(src[kx] || 1) * Math.max(min, Math.min(max, Math.abs(src[kx])));
  src[ky] = Math.sign(src[ky] || 1) * Math.max(min, Math.min(max, Math.abs(src[ky])));
  b.x += src[kx] * dt;
  b.y += src[ky] * dt;
  if (b.x < b.radius) { b.x = b.radius; src[kx] = Math.abs(src[kx]); }
  else if (b.x > canvas.width - b.radius) { b.x = canvas.width - b.radius; src[kx] = -Math.abs(src[kx]); }
  const minY = TOP + b.radius + 20, maxY = Math.max(minY + 40, canvas.height * 0.5);
  if (b.y < minY) { b.y = minY; src[ky] = Math.abs(src[ky]); }
  else if (b.y > maxY) { b.y = maxY; src[ky] = -Math.abs(src[ky]); }
}

// Dive attack used by the Comet and Dark Star: wind up (aim line shows),
// charge at where the rocket was, then climb back up.
function diveStep(boss, b, dt, speed) {
  if (boss.mode === 'windup') {
    b.x += (Math.random() - 0.5) * 6; // Shudder.
    if (boss.modeTime <= 0) {
      boss.mode = 'dive';
      const d = Math.hypot(boss.diveX - b.x, boss.diveY - b.y) || 1;
      b.vx = (boss.diveX - b.x) / d * speed;
      b.vy = (boss.diveY - b.y) / d * speed;
    }
  } else if (boss.mode === 'dive') {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const past = (b.vy > 0 ? b.y >= boss.diveY : b.y <= boss.diveY);
    if (past || b.y > canvas.height - b.radius || b.x < b.radius || b.x > canvas.width - b.radius) {
      b.x = Math.max(b.radius, Math.min(canvas.width - b.radius, b.x));
      b.y = Math.min(canvas.height - b.radius, b.y);
      createExplosion(b.x, b.y, b.radius * 0.6, 15);
      boss.mode = 'return';
    }
  } else if (boss.mode === 'return') {
    const homeY = TOP + b.radius + 40;
    b.vx = 0; b.vy = -6;
    b.y += b.vy * dt;
    if (b.y <= homeY) { b.y = homeY; return true; }
  }
  return false;
}

function startWindup(boss, b, seconds = 0.9) {
  boss.mode = 'windup';
  boss.modeTime = seconds;
  boss.diveX = G.targetX;
  boss.diveY = G.targetY;
}

function updateStorm(boss, dt) {
  const b = alive()[0];
  bounce(b, 4, 5, dt);
  if (G.bossFireCooldown <= 0 && G.bossLightningReady) {
    fireSingleLightning(b);
    G.bossFireCooldown = Math.random() * 4 + 1; // Cooldown (1-5 seconds).
  } else {
    G.bossFireCooldown -= sec(dt);
  }
}

function updateComet(boss, dt) {
  const b = alive()[0];
  boss.modeTime -= sec(dt);
  if (boss.mode === 'patrol') {
    b.vx = G.bossSpeedX; b.vy = G.bossSpeedY;
    bounce(b, 3, 4, dt);
    // Sheds ice chunks on the way.
    b.fireIn -= sec(dt);
    if (b.fireIn <= 0 && G.bossLightningReady) {
      throwRock(b.x, b.y + b.radius, 0, 6);
      b.fireIn = 1.4 + Math.random();
    }
    if (boss.modeTime <= 0 && G.bossLightningReady) startWindup(boss, b);
  } else if (diveStep(boss, b, dt, 17)) {
    boss.mode = 'patrol';
    boss.modeTime = boss.currentHits > boss.hitsRequired / 2 ? 2 + Math.random() : 3 + Math.random() * 2;
  }
}

function updateTwins(boss, dt) {
  const bodies = alive();
  if (bodies.length === 2) {
    // Circling each other while the pair drifts around.
    const center = { x: boss.cx, y: boss.cy, radius: 240 };
    bounce(center, 2.5, 3.5, dt);
    boss.cx = center.x; boss.cy = center.y;
    boss.angle += 0.025 * dt;
    boss.bodies[0].x = boss.cx + Math.cos(boss.angle) * 160;
    boss.bodies[0].y = boss.cy + Math.sin(boss.angle) * 90;
    boss.bodies[1].x = boss.cx - Math.cos(boss.angle) * 160;
    boss.bodies[1].y = boss.cy - Math.sin(boss.angle) * 90;
  } else {
    bounce(bodies[0], 5, 6, dt, 'own');
  }
  const angry = bodies.length === 1;
  bodies.forEach((b) => {
    b.fireIn -= sec(dt);
    if (b.fireIn <= 0 && G.bossLightningReady) {
      if (b.hue === 'purple') fireEnemyShot(b.x, b.y, 0, angry ? 7 : 5.5, 'purple');
      else throwRock(b.x, b.y, 0, angry ? 7 : 5.5);
      if (angry && Math.random() < 0.4) fireEnemyShot(b.x, b.y, 0.25, 6.5, 'purple');
      b.fireIn = angry ? 1.6 + Math.random() * 1 : 2.8 + Math.random() * 1.4;
    }
  });
}

function updateDarkStar(boss, dt) {
  const b = alive()[0];
  const enraged = boss.currentHits > boss.hitsRequired / 2;
  const fury = boss.currentHits > boss.hitsRequired * 0.75;   // Last quarter: everything at once.
  boss.modeTime -= sec(dt);
  if (boss.mode === 'storm') {
    bounce(b, enraged ? 5 : 4, enraged ? 6 : 5, dt);
    if (G.bossFireCooldown <= 0 && G.bossLightningReady) {
      fireSingleLightning(b);
      if (enraged) fireSingleLightning(b, (Math.random() < 0.5 ? -1 : 1) * 160);
      if (fury) { fireSingleLightning(b, -260); fireSingleLightning(b, 260); }
      G.bossFireCooldown = Math.random() * (fury ? 0.8 : 1.5) + (fury ? 0.6 : enraged ? 0.8 : 1.2);
    } else {
      G.bossFireCooldown -= sec(dt);
    }
    if (boss.modeTime <= 0 && G.bossLightningReady) { boss.dives = fury ? 4 : enraged ? 3 : 2; startWindup(boss, b, fury ? 0.55 : enraged ? 0.7 : 0.9); }
  } else if (boss.mode === 'volley') {
    b.fireIn -= sec(dt);
    b.x += Math.sin(Date.now() / 400) * 2 * dt;
    if (b.fireIn <= 0) {
      const n = fury ? 7 : enraged ? 5 : 3;
      for (let i = 0; i < n; i++) throwRock(b.x, b.y + b.radius * 0.5, (i - (n - 1) / 2) * 0.24, fury ? 8 : 7);
      fireEnemyShot(b.x, b.y, 0, 8, 'purple');
      if (fury) { fireEnemyShot(b.x - 60, b.y, -1.5, 8, 'purple'); fireEnemyShot(b.x + 60, b.y, 1.5, 8, 'purple'); }
      b.fireIn = fury ? 0.7 : enraged ? 0.9 : 1.3;
      boss.volleys--;
    }
    if (boss.volleys <= 0) { boss.mode = 'storm'; boss.modeTime = fury ? 4.5 : enraged ? 6 : 8; }
  } else if (diveStep(boss, b, dt, fury ? 21 : enraged ? 19 : 16)) {
    if (--boss.dives > 0) startWindup(boss, b, fury ? 0.5 : enraged ? 0.6 : 0.8);
    else { boss.mode = 'volley'; boss.volleys = fury ? 4 : 3; b.fireIn = 0.5; }
  }
}

function updateRingGuardian(boss, dt) {
  const b = alive()[0];
  const enraged = boss.currentHits > boss.hitsRequired / 2;
  bounce(b, 2.5, 3.5, dt);
  boss.spin += (enraged ? 0.028 : 0.018) * dt;
  // Fling a few shards at you, then grow them back.
  boss.flingIn -= sec(dt);
  if (boss.flingIn <= 0 && G.bossLightningReady) {
    const ready = boss.shards.filter((s) => s.alive).sort((p, q) => shardPos(boss, q, b).y - shardPos(boss, p, b).y).slice(0, enraged ? 4 : 3);
    ready.forEach((s, i) => { const p = shardPos(boss, s, b); s.alive = false; throwRock(p.x, p.y, (i - 1) * 0.12, enraged ? 6.5 : 5.5, art.ice); });
    boss.flingIn = enraged ? 3.5 : 5;
  }
  boss.regrowIn -= sec(dt);
  if (boss.regrowIn <= 0) {
    const dead = boss.shards.find((s) => !s.alive);
    if (dead) { dead.alive = true; dead.hp = 3; }
    boss.regrowIn = 1.0;
  }
  // Shards hurt if you fly into them.
  for (const s of boss.shards) {
    if (!s.alive) continue;
    const p = shardPos(boss, s, b);
    if (boss.contactCooldown <= 0 && Math.hypot(G.targetX - p.x, G.targetY - p.y) < 24 + targetRadius) {
      boss.contactCooldown = 0.6; hurtRocket(12,p); break;
    }
  }
}

function updateSwarmQueen(boss, dt) {
  const b = alive()[0];
  const enraged = boss.currentHits > boss.hitsRequired / 2;
  bounce(b, enraged ? 3.5 : 2.5, enraged ? 4.5 : 3.5, dt);
  if (!G.bossLightningReady) return;
  boss.spawnIn -= sec(dt);
  if (boss.spawnIn <= 0) {
    const drones = G.asteroids.filter((a) => a.kind === 'drone' && !a.isDestroyed).length;
    if (drones < (enraged ? 6 : 4)) { spawnDroneAt(b.x - 70, b.y + 40); spawnDroneAt(b.x + 70, b.y + 40); }
    boss.spawnIn = enraged ? 4 : 6;
  }
  boss.fanIn -= sec(dt);
  if (boss.fanIn <= 0) {
    const n = enraged ? 5 : 3;
    for (let i = 0; i < n; i++) fireEnemyShot(b.x, b.y + b.radius * 0.6, (i - (n - 1) / 2) * 0.22, enraged ? 6 : 5, 'purple');
    boss.fanIn = enraged ? 2 : 2.8;
  }
}

// ===========================
// Boss Update Function
// ===========================
export function updateBossAsteroid(deltaTime) {
  const boss = G.bossAsteroid;
  if (!boss || boss.isDestroyed) return;

  if (boss.kind === 'ring') updateRingGuardian(boss, deltaTime);
  else if (boss.kind === 'queen') updateSwarmQueen(boss, deltaTime);
  else if (boss.kind === 'comet') updateComet(boss, deltaTime);
  else if (boss.kind === 'twin') updateTwins(boss, deltaTime);
  else if (boss.kind === 'final') updateDarkStar(boss, deltaTime);
  else if (boss.kind === 'occulter') updateOcculter(boss, deltaTime);
  else if (boss.kind === 'dockmaster') updateDockmaster(boss, deltaTime);
  else if (boss.kind === 'undertaker') updateUndertaker(boss, deltaTime);
  else if (boss.kind === 'borer') updateBorer(boss, deltaTime);
  else if (boss.kind === 'walker') updateWalker(boss, deltaTime);
  else if (boss.kind === 'conductor') updateConductor(boss, deltaTime);
  else updateStorm(boss, deltaTime);

  // Running into a boss hurts (half-second cooldown so it isn't instant death).
  if (boss.contactCooldown > 0) boss.contactCooldown -= sec(deltaTime);
  for (const b of alive()) {
    if (boss.contactCooldown <= 0 && (boss.kind === 'walker' ? walkerTouch(boss) : boss.kind === 'conductor' ? conductorTouch(boss) : boss.kind === 'borer' ? borerTouch(boss) : boss.kind === 'undertaker' ? undertakerTouch(boss) : boss.kind === 'dockmaster' ? dockmasterTouch(boss) : boss.kind === 'occulter' ? occulterTouch(boss, G.targetX, G.targetY, targetRadius * 0.5) : Math.hypot(G.targetX - b.x, G.targetY - b.y) < b.radius + targetRadius)) {
      boss.contactCooldown = 0.5;
      hurtRocket(30,b);
      if (G.isGameOver) return;
    }
  }

  // Lasers that reach a boss body.
  G.laserPositions = G.laserPositions.filter((laser) => {
    if (boss.kind === 'dockmaster' || boss.kind === 'undertaker' || boss.kind === 'borer' || boss.kind === 'walker' || boss.kind === 'conductor') {
      if (boss.isDestroyed) return true;
      return !(boss.kind === 'walker' ? walkerShot : boss.kind === 'conductor' ? conductorShot : boss.kind === 'borer' ? borerShot : boss.kind === 'undertaker' ? undertakerShot : dockmasterShot)(boss, laser, (n) => { charge(laser, true); boss.shielded = false; damageBoss(n); boss.shielded = true; });
    }
    if (boss.kind === 'occulter') {
      const where = boss.isDestroyed ? '' : occulterShot(boss, laser);
      if (!where) return true;
      if (where === 'lens') { createExplosion(laser.x, laser.y, 24, 8, 14); charge(laser, true); damageBoss(laser.dmg || 1); }
      else { blockSpark(laser); if (where === 'sail') damageBoss((laser.dmg || 1) * 0.2); }
      return false;
    }
    if (boss.shards) {
      const b0 = alive()[0];
      const s = b0 && boss.shards.find((sh) => sh.alive && (() => { const p = shardPos(boss, sh, b0); return Math.hypot(p.x - laser.x, p.y - laser.y) < 26; })());
      if (s) {
        const p = shardPos(boss, s, b0);
        createExplosion(p.x, p.y, 12, 8, 8);
        s.hp -= laser.dmg || 1;
        if (s.hp <= 0) { s.alive = false; addScore(20, p.x, p.y); }
        return false; // Blocked by the ice.
      }
    }
    const hit = alive().find((b) => Math.hypot(b.x - laser.x, b.y - laser.y) < b.radius);
    if (!hit || boss.isDestroyed) return true;
    createExplosion(laser.x, laser.y, hit.radius / 3, 8, 14); // Small burst per hit.
    charge(laser,true);damageBoss(laser.dmg || 1, hit);
    return false; // Remove the laser.
  });
}
