import {shipSize as launchSize} from './ship.js?v=202612200700';
import { track } from './daily.js';
import { bankDust } from './economy.js';
// Game over and the victory celebration.
import { drawBackground } from './effects.js?v=202612200700';
import { levelConfig } from './levels/index.js?v=202612200700';
import { showStory } from './story.js?v=202612200700';
import { MODE, rushAt, rushName } from './mode.js?v=202612200700';
import { backToTitle as goTitle, endlessOver, rushClock } from './runs.js?v=202612200700';
import { fadeMusic, fireworkPop, fireworkWhistle } from './sfx.js?v=202612200700';
import { APP_STORE_URL } from './edition.js?v=202612200700';
import { openPitch, showPitch } from './pitch.js?v=202612200700';
import { G } from './state.js?v=202612200700';
import { stopTitleMusic } from './audio.js?v=202612200700';
import { canvas, ctx, fitFont } from './canvas.js?v=202612200700';
import {paintEarth,preloadRoute} from './homecoming.js?v=45';
import { fireCooldown } from './config.js?v=202612200700';
import { shipImages } from './art.js?v=202612200700';
import { glowSprite, drawGlow } from './sprites.js?v=202612200700';
import { highScore, saveScore, fmtScore } from './progress.js?v=202612200700';
import { qualifies, startInitials, drawInitials, drawBoard } from './scoreboard.js?v=202612200700';

import { flashSound, gameOverSound, laserSound, rocketHitSound, victoryMusic } from './sounds.js?v=202612200700';

// ===========================
// Game Over Handling
// ===========================

/**
 * Trigger the game over sequence.
 */
// Back to the title after a game ends: a fresh page with any test-level
// link removed, so the next tap can't drop you into a level by surprise.
// (In LEVEL SELECT runs, the list opens again there.)
const backToTitle = () => { if (!retried) goTitle(MODE.kind === 'single' ? `levels:${G.currentLevel}` : ''); };

// Game over: one big RETRY straight back into flight (the campaign picks up
// at the start of the world, like Continue), and a small MENU link.
let retried = false;
function retryButton() {
  const then = MODE.kind === 'single' ? `retry:single:${G.currentLevel}` : MODE.kind === 'endless' ? 'retry:endless' : MODE.kind === 'rush' ? (MODE.far ? 'farrush' : 'rush') : MODE.kind === 'pack' ? `pack:${MODE.pack || 7}:${G.currentLevel}` : 'retry:continue';
  const box = document.createElement('div');
  box.className = 'go-retry';
  box.innerHTML = `<style>.go-retry{position:fixed;left:0;right:0;top:min(71.6%,calc(100% - 130px - env(safe-area-inset-bottom)));display:flex;flex-direction:column;align-items:center;gap:8px;z-index:950;animation:go-in .5s ease-out}
    .go-retry button{font:clamp(20px,min(6.4vw,3.4vh),34px) "Starhalt Bold",sans-serif;letter-spacing:.14em;text-indent:.14em;color:#07122b;border:0;border-radius:999px;width:min(59vw,34vh);min-width:210px;height:max(52px,min(14.2vw,7.1vh));cursor:pointer;background:#8ff5ff;box-shadow:0 6px 26px rgba(0,8,24,.5);touch-action:manipulation}
    .go-retry button:active{background:#d4fbff}
    .go-retry a{font:clamp(13px,1.9vh,17px) "Starhalt Bold",sans-serif;letter-spacing:.16em;color:#a9d7ea;text-decoration:none;cursor:pointer;padding:12px 24px}
    @keyframes go-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}</style>
    <button type="button">RETRY</button><a role="button">MENU</a>`;
  const go = (t) => { retried = true; box.remove(); goTitle(t); };
  box.querySelector('button').onclick = () => go(then);
  box.querySelector('a').onclick = () => go(MODE.kind === 'single' ? `levels:${G.currentLevel}` : '');
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.appendChild(box);
}

// End of the free version, after its last free level: on the website, the
// full-game page (scripts/pitch.js); in the app, two short pages. Then (for a top
// score) initials and the board, then back to the title.
export function endFreeGame() {
  if (G.freeGameOver) return;
  G.freeGameOver = true;
  G.levelAdvancing = true;   // Nothing new comes in.
  G.targetAsteroids = 0; G.surviveLeft = 0;   // The level is done: don't count it again.
  G.levelTextDisplayTime = 0;                  // No level banner behind the pages.
  // What happens after the pages: the score, then back to the title.
  const after = () => {
    G.isGameOver = true; G.gameOverFlag = true;
    if (G.gameAnimationFrameId !== null) { cancelAnimationFrame(G.gameAnimationFrameId); G.gameAnimationFrameId = null; }
    if (G.gameMusic) fadeMusic(G.gameMusic, 0, 1500);
    saveScore();
    if (!qualifies(G.score)) { setTimeout(backToTitle, 800); return; }
    startInitials(G.score, (rank) => {
      G.boardRank = rank; G.boardAt = performance.now();
      setTimeout(() => backToTitle(), 6000);
    });
    const loop = () => {
      if (!G.initials && G.boardAt === undefined) return;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = '90px "Starhalt Bold", sans-serif'; fitFont('TO BE CONTINUED', canvas.width * 0.8);
      ctx.fillStyle = '#9ff0ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TO BE CONTINUED', canvas.width / 2, canvas.height * 0.18);
      ctx.restore();
      if (G.initials) drawInitials();
      else drawBoard(canvas.width / 2, canvas.height * 0.32, Math.min(30, canvas.width / 24), G.boardRank);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  // The website: the full-game page. (The App Store app: two short pages;
  // its own unlock screen comes later.)
  if (showPitch()) { openPitch({ ended: true, done: after }); return; }
  const pages = [
    { title: 'TO BE CONTINUED', text: "You've cleared the free levels. Four more worlds and 24 more levels are waiting, all the way to the Dark Star." },
    APP_STORE_URL
      ? { title: 'GET THE FULL GAME', text: 'STARHALT is on the App Store for iPhone, iPad and Mac. Tap to get it.' }
      : { title: 'COMING SOON', text: 'The full game is coming to the App Store for iPhone, iPad and Mac.' },
  ];
  showStory(pages, after);
}

// The Game Over screen (ChatGPT's design): the level's own sky, dimmed, with
// the title in the game's sunset colors, the score big, the best in gold.
const goUnit = () => Math.min(canvas.width, canvas.height * 0.56);   // (Wide screens keep the phone's proportions.)
let dimmed = null, dimmedFor = '';
function dimSky(extra = 0) {
  const W = canvas.width, H = canvas.height, key = W + 'x' + H;
  if (!dimmed || dimmedFor !== key) {                     // The sky is drawn once and kept.
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    try { drawBackground(); } catch (e) { /* no picture: plain black */ }
    ctx.restore();
    dimmed = document.createElement('canvas'); dimmed.width = W; dimmed.height = H; dimmedFor = key;
    const d = dimmed.getContext('2d'); d.drawImage(canvas, 0, 0);
    const g = d.createLinearGradient(0, 0, 0, H);
    for (const [s, a] of [[0, 0.42], [0.3, 0.42], [0.5, 0.6], [1, 0.7]]) g.addColorStop(s, `rgba(1, 4, 16, ${a})`);
    d.fillStyle = g; d.fillRect(0, 0, W, H);
  }
  ctx.drawImage(dimmed, 0, 0);
  if (extra) { ctx.fillStyle = `rgba(1, 4, 16, ${extra})`; ctx.fillRect(0, 0, W, H); }
}
// One centered line of lettering, sized to `size` but never wider than `max`.
function goText(text, y, size, fill, { max = canvas.width * 0.9, space = 0, shadow = 10 } = {}) {
  ctx.font = `${size}px "Starhalt Bold", sans-serif`; ctx.letterSpacing = space * size + 'px';
  const wide = ctx.measureText(text).width; if (wide > max) { size *= max / wide; ctx.font = `${size}px "Starhalt Bold", sans-serif`; ctx.letterSpacing = space * size + 'px'; }
  const w = ctx.measureText(text).width, cx = canvas.width / 2 + space * size / 2;   // (The last letter's space doesn't count.)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 4, 18, 0.85)'; ctx.shadowBlur = shadow; ctx.shadowOffsetY = size * 0.05;
  ctx.fillStyle = typeof fill === 'function' ? fill(w) : fill;
  ctx.fillText(text, cx, y); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.letterSpacing = '0px';
  return w;
}
const gameOverTitle = (y, width) => goText('GAME OVER', y, 400, (w) => {
  const g = ctx.createLinearGradient(canvas.width / 2 - w / 2, 0, canvas.width / 2 + w / 2, 0);
  for (const [s, col] of [[0, '#ffe68f'], [0.35, '#ffb255'], [0.65, '#ff7a5c'], [1, '#ff4d74']]) g.addColorStop(s, col);
  return g;
}, { max: width, shadow: 14 });
function drawGameOver(card) {
  const W = canvas.width, H = canvas.height, u = goUnit();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  dimSky();
  // Where you were, between two fading lines.
  const y = H * 0.284, w = goText(card.where.toUpperCase(), y, u * 0.031, '#a6ecff', { max: u * 0.62, space: 0.1 });
  for (const side of [-1, 1]) {
    const x = W / 2 + side * (w / 2 + u * 0.022), end = W / 2 + side * u * 0.42, g = ctx.createLinearGradient(x, 0, end, 0);
    g.addColorStop(0, '#72e9ff'); g.addColorStop(1, 'rgba(114, 233, 255, 0)');
    ctx.fillStyle = g; ctx.fillRect(Math.min(x, end), y - 1.5, Math.abs(end - x), 3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#a6f3ff'; const q = u * 0.011; ctx.fillRect(-q / 2, -q / 2, q, q); ctx.restore();
  }
  gameOverTitle(H * 0.346, u * 0.857);
  goText(card.label, H * 0.454, u * 0.032, '#a6ecff', { space: 0.24 });
  goText(card.big, H * 0.504, u * 0.1, '#f6fdff', { max: u * 0.8, space: 0.06 });
  if (card.small) {
    if (card.fresh) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, u * 0.36); g.addColorStop(0, 'rgba(255, 200, 90, 0.35)'); g.addColorStop(1, 'rgba(255, 200, 90, 0)'); ctx.translate(0, H * 0.568); ctx.scale(1, 0.22); ctx.fillStyle = g; ctx.fillRect(0, -u, W, u * 2); ctx.restore(); }
    goText(card.small, H * 0.568, u * (card.fresh ? 0.05 : 0.042), card.fresh ? '#fff0b8' : '#ffdf8a', { space: 0.05 });
  }
  ctx.restore();
}

export function gameOver() {
  console.log("Game Over!");

  // Set the game over flag to true.
  G.isGameOver = true;
  G.gameOverFlag = true; // Ensure this is set.

  // Stop the game music and other sounds.
  G.gameMusic.pause();
  G.gameMusic.currentTime = 0;
  rocketHitSound.pause();
  rocketHitSound.currentTime = 0;

  // Stop the game loop.
  if (G.gameAnimationFrameId !== null) {
    cancelAnimationFrame(G.gameAnimationFrameId);
    G.gameAnimationFrameId = null;
  }

  // Clear all game objects.
  G.asteroids = [];
  G.laserPositions = [];
  G.bossAsteroid = null;
  G.bossProjectiles = [];
  G.enemyShots = [];

  canvas.style.transform = '';
  const pad = (n) => fmtScore(n);

  // Play game over sound.
  gameOverSound.play().catch((err) => console.error('Error playing game over sound:', err));

  // What it says: where you were, the score, and your best.
  //   Endless: its own record, not the story's high scores. Boss Rush: the
  //   clock. One level from LEVEL SELECT: just that run's score.
  const l = levelConfig(G.currentLevel), two = (n) => String(n).padStart(2, '0');
  const card = { where: `${two(G.currentLevel)}   /   ${l.bossName || (G.mission && G.mission.mission) || l.title || l.worldName || ''}`, label: 'SCORE', big: pad(G.score), small: '', fresh: false };
  if (MODE.kind === 'endless') {
    const r = endlessOver();
    card.where = `WAVE ${r.reached}   /   ENDLESS`; card.fresh = !!r.better;
    card.small = r.better ? 'NEW BEST RUN' : `BEST  ${pad(r.best.score)}`;
  } else if (MODE.kind === 'rush') {
    card.where = `BOSS ${rushAt(G.currentLevel)}   /   ${rushName()}`; card.label = 'TIME'; card.big = rushClock(MODE.rushTime);
  } else if (MODE.kind !== 'single') {
    card.fresh = !!saveScore();
    card.small = card.fresh ? 'NEW HIGH SCORE' : `HIGH SCORE  ${pad(highScore())}`;
  }
  track('score', G.score);
  bankDust(false);   // (This level's points still become Stardust; the screen just doesn't list them.)
  // Drawn now and once more after this frame finishes, so nothing from the
  // last frame of play (the scores bar, a level banner) is left on top.
  const paint = () => {
    if (G.initials || G.boardAt !== undefined || retried) return;   // The initials screen draws itself.
    drawGameOver(card);
  };
  paint();
  requestAnimationFrame(paint);
  setTimeout(paint, 300);
  window.addEventListener('resize', () => setTimeout(paint, 60));   // Turning the phone redraws it.

  // A top-5 score goes to the initials first; otherwise RETRY is offered.
  const toBoard = MODE.kind === 'story' && qualifies(G.score);
  if (!toBoard) setTimeout(retryButton, 1200);
  if (MODE.kind !== 'story') { setTimeout(backToTitle, 12000); return; }

  // A top-5 score: enter initials, see the board, then back to the title.
  if (qualifies(G.score)) {
    setTimeout(() => {
      startInitials(G.score, (rank) => {
        G.boardRank = rank; G.boardAt = performance.now();
        setTimeout(retryButton, 900);   // After the board: RETRY too.
        setTimeout(() => backToTitle(), 12000);
      });
      const loop = () => {
        if (!G.initials && G.boardAt === undefined) return;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        dimSky(0.3);
        gameOverTitle(canvas.height * 0.18, goUnit() * 0.7);
        ctx.restore();
        if (G.initials) drawInitials();
        else drawBoard(canvas.width / 2, canvas.height * 0.32, Math.min(30, canvas.width / 24), G.boardRank);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }, 2500);
    return;
  }

  // Back to the title after a while if nothing is chosen.
  setTimeout(() => {
    backToTitle();
  }, 15000);
}

/**
 * Check if the game is over based on lives.
 */
export function checkGameOver() {
  if (G.lives <= 0) { // If no more lives left...
    gameOver(); // Call game over function.
  }
}

let victorySky,flight
export function preloadVictorySky(){
 preloadRoute();
 if(!victorySky){
  victorySky=new Image()
  victorySky.src='/space-game/assets/video/orbit.webp'
  flight=document.createElement('video')
  flight.loop=true
  flight.muted=true
  flight.defaultMuted=true
  flight.playsInline=true
  flight.setAttribute('playsinline','')
  flight.preload='auto'
  flight.setAttribute('aria-hidden','true')
  flight.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:-1'
  document.body.prepend(flight)
  for(const [ext,type] of [['mp4','video/mp4'],['webm','video/webm']]){
    const source=document.createElement('source')
    source.type=type
    source.src='/space-game/assets/video/orbit.'+ext
    flight.append(source)
  }
  if(flight.requestVideoFrameCallback){
    const track=(_,meta)=>{
      flight.decodedFrame=meta.presentedFrames;
      flight.requestVideoFrameCallback(track);
    };
    flight.requestVideoFrameCallback(track);
  }
  flight.load()
 }
 return victorySky
}

// The words build one at a time, so the win lands as a moment:
// CONGRATULATIONS, then EARTH IS SAFE, DARK STAR DEFEATED, then
// the victory lap and the final score. One simple hint sits at the bottom
// until the player fires their first celebration shot, then it fades away.
let victoryStart = 0, victoryNewBest = false;
function fadeIn(t, at, dur = 0.8) { return Math.max(0, Math.min(1, (t - at) / dur)); }
// Big display text with a shiny two-tone fill, a dark outline and a soft glow.
export function drawShinyLine(m, x, y, alpha, scale, W, size = 76) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px "Starhalt Bold", sans-serif`;
  fitFont(m.text, W * 0.88);
  const h = parseInt(ctx.font, 10);
  ctx.translate(x, y); ctx.scale(scale, scale);
  const g = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  g.addColorStop(0, m.top); g.addColorStop(0.55, m.top); g.addColorStop(0.56, m.bottom); g.addColorStop(1, m.bottom);
  ctx.lineJoin = 'round';
  ctx.shadowColor = `rgba(${m.glow}, 0.85)`; ctx.shadowBlur = 28;
  ctx.strokeStyle = 'rgba(10, 10, 30, 0.9)'; ctx.lineWidth = Math.max(4, h * 0.1);
  ctx.strokeText(m.text, 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = g;
  ctx.fillText(m.text, 0, 0);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The victory lap: the STARHALT sweeps a big loop around the screen trailing a
// blue-white streak while fireworks go off, then settles. The final score counts
// up arcade-style, and a new high score slams in big, overshoots and settles.
// ---------------------------------------------------------------------------
let finale = {};
const LAP_START = 0, SCORE_START = 16;
let lapSparks = [], lapNextBurst = 0, lapSlammed = false, lapTicks = 0;
function ease(t,a,b){
  const v=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return v*v*v*(10+v*(-15+6*v));
}
const SPARK_COLORS = ['255, 190, 80', '255, 223, 150', '90, 200, 255', '220, 243, 255'];
function lapBurst(W, H, x, y, n = 90) {
  // The finale: big double-ring bursts (an outer ring and a smaller inner one
  // in a second color), each with a deep boom.
  x = x ?? W * (0.1 + Math.random() * 0.8);
  y = y ?? (Math.random() < 0.5 ? H * (0.04 + Math.random() * 0.12) : H * (0.5 + Math.random() * 0.12));
  const color = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
  const inner = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, v = 7 + Math.random() * 6;
    lapSparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color, big: 1 });
  }
  for (let i = 0; i < n / 2; i++) {
    const a = (i / (n / 2)) * Math.PI * 2 + 0.1, v = 3 + Math.random() * 2.5;
    lapSparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: inner, big: 1 });
  }
  lapBooms++;
  fireworkPop(1, true);
}
let lapBooms = 0;
// Axial roll. Project the wing plane and give the central fuselage
// a rounded cross section so it retains depth when seen edge-on.
const bellies=new WeakMap();
function belly(img){
  if(bellies.has(img))return bellies.get(img);
  const layer=document.createElement('canvas');
  layer.width=img.naturalWidth;layer.height=img.naturalHeight;
  const g=layer.getContext('2d');
  g.drawImage(img,0,0);
  g.globalCompositeOperation='source-atop';
  g.fillStyle='#09152899';g.fillRect(0,0,layer.width,layer.height);
  g.scale(layer.width,layer.height);
  g.fillStyle='#8497af';g.fillRect(.487,.25,.026,.49);
  g.fillStyle='#ffcb76';
  for(const x of [.32,.66])g.fillRect(x,.54,.02,.17);
  bellies.set(img,layer);return layer;
}
function drawVictoryLap(lt, W, H) {
  const img = shipImages[(G.shipMark || 6)-1] || shipImages[5];
  // Fireworks throughout.
  if (lt >= 6.1 && lt >= lapNextBurst && lt < 15.6) {
    lapBurst(W, H);
    const gap = 0.5 + Math.random() * 0.4;
    lapNextBurst = lt + gap;
    if (Math.random() < 0.5) fireworkWhistle(gap, 1);   // Half are announced by a whistle.
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  lapSparks = lapSparks.filter((p) => {
    p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.982; p.vy *= 0.982; p.life -= p.big ? 0.008 : 0.012;
    if (p.life <= 0) return false;
    drawGlow(ctx, glowSprite(p.color, 0.9), p.x, p.y, (p.big ? 12 : 7) * p.life + 4, Math.min(0.95, p.life * 1.3));
    return true;
  });
  const nx=.5,ny=.735-.116*ease(lt,0,2.8)+.108*ease(lt,2.8,6.2);
  const bob=H*.005*Math.sin(lt*1.55)*ease(lt,3,6);
  G.victoryReady = lt + LAP_START >= SCORE_START;
  const pitch=ease(lt,.04,.88),from=finale.launch;
  let x = nx * W, y = ny * H, tilt = 0;
  if(from && pitch<1){
    x+=(from.x*W-x)*(1-pitch);
    y+=(from.y*H-y)*(1-pitch);
  }
  if (G.victoryReady) {
    // Now the player flies it: it glides toward the finger (or arrow keys).
    const vs = G.victoryShip || (G.victoryShip = { x, y, tx: x, ty: y, tilt: 0 });
    // It can roam the lower part of the screen, but not up into the score.
    vs.tx = Math.max(W * 0.08, Math.min(W * 0.92, vs.tx));
    vs.ty = Math.max(H * 0.56, Math.min(H * 0.88, vs.ty));
    const dt=Math.min(.07,Math.max(0,lt-(vs.time??lt)));
    vs.time=lt;
    const gain=1-Math.exp(-11*dt);
    const step=(vs.tx-vs.x)*gain;
    vs.x += step;
    vs.yy = (vs.yy ?? y) + (vs.ty - (vs.yy ?? y)) * gain;
    vs.tilt += (Math.max(-0.26, Math.min(0.26, (vs.tx-vs.x)*.005)) - vs.tilt) * gain;
    x = vs.x; y = vs.yy; tilt = vs.tilt;
  }
  y+=bob;
  ctx.restore();
  if(img.complete && img.naturalWidth){
    let h=Math.min(H*.16,W*.244,190)*(1-.21*ease(lt,0,2.5)+.26*ease(lt,2.5,6));
    if(from)h+=(from.h-h)*(1-pitch);
    if(G.victoryShip)Object.assign(G.victoryShip,{y,h:h*.78});
    ctx.save();ctx.translate(x,y);
    drawChase(img,h*img.naturalWidth/img.naturalHeight,h,pitch,tilt,lt);
    ctx.restore();
  }
  // The score: counts up, then (if it's a new best) the slam.
  const st = lt + LAP_START - SCORE_START;
  if (st < 0) return;
  const px = Math.min(28, W / 26);
  const pad = (n) => fmtScore(n);
  const arcade = (text, yy, color, size) => {
    ctx.font = `${size}px "Arcade", monospace`;
    const d = Math.max(2, Math.round(size / 9));
    ctx.fillStyle = '#000'; ctx.fillText(text, W / 2 + d, yy + d);
    ctx.fillStyle = color; ctx.fillText(text, W / 2, yy);
  };
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.globalAlpha = Math.min(1, st / 0.4);
  victoryLabel('FINAL SCORE',H*.106,1);
  const count=Math.min(1,st/1.6);
  victoryTitle(pad((G.score||0)*(1-Math.pow(1-count,3))),H*.21,Math.min(W*.13,H*.118),1,st-1.25,true);
  if (count < 1 && Math.floor(st * 12) > lapTicks) { lapTicks = Math.floor(st * 12); }
  if (count >= 1) {
    const sl = st - 1.6;
    if (!finale.replay && !G.initialsAsked && sl > 2.6 && qualifies(G.score)) {
      G.initialsAsked = true;
      startInitials(G.score, (rank) => { G.victoryBoard = rank; });
    }
    if (finale.replay) {
      victoryLabel('DARK STAR DEFEATED',H*.315,ease(sl,0,.45));
    } else if (G.victoryBoard !== undefined) {
      ctx.textBaseline = 'middle';
      drawBoard(W / 2, H * 0.33, px * 0.9, G.victoryBoard);
    } else if (victoryNewBest) {
      if (!lapSlammed) {
        lapSlammed = true;
        lapBurst(W, H, W * 0.15, H * 0.42, 50); lapBurst(W, H, W * 0.85, H * 0.42, 50); lapBurst(W, H, W * 0.5, H * 0.56, 60);
        G.victoryFlash = 1;
      }
      victoryTitle('NEW HI-SCORE!',H*.35,Math.min(W*.061,H*.064),ease(sl,0,.38),sl);
    } else {
      ctx.globalAlpha = Math.min(1, sl / 0.4);
      arcade(`HI-SCORE ${pad(highScore())}`, H * 0.42, '#ffe14d', px);
    }
  }
  ctx.restore();
  // A quick white flash on the slam.
  if (G.victoryFlash > 0) {
    ctx.save(); ctx.globalAlpha = G.victoryFlash * 0.35; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore();
    G.victoryFlash = Math.max(0, G.victoryFlash - 0.08);
  }
}
function victoryTitle(text,y,size,alpha,time,score=false){
  // Big chrome lettering: white at the top fading into color, a thick dark
  // outline and a colored glow so it reads over the bright Earth.
  const W=canvas.width;
  ctx.save();ctx.globalAlpha*=alpha;
  ctx.translate(W/2,y+size*.18*(1-alpha));
  ctx.font=size+'px "Starhalt Bold",sans-serif';
  ctx.letterSpacing=Math.round(size*.06)+'px';
  const scale=Math.min(1,W*.92/ctx.measureText(text).width);
  ctx.scale(scale,scale);
  const span=ctx.measureText(text).width/2;
  const g=ctx.createLinearGradient(0,-size*.42,0,size*.4);
  const colors=score?['#fffdf0','#ffe9a0','#ffc24f','#ff9a3a']:['#ffffff','#d9fbff','#79e2ff','#5d8dff'];
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  ctx.lineJoin='round';ctx.shadowColor=score?'#ff9a3acc':'#38c8ffcc';ctx.shadowBlur=size*.45;
  ctx.strokeStyle='#040823';ctx.lineWidth=size*.16;ctx.strokeText(text,0,size*.03);
  ctx.shadowBlur=0;ctx.fillStyle=g;ctx.fillText(text,0,0);
  ctx.lineWidth=Math.max(1,size*.025);ctx.strokeStyle='#ffffff80';ctx.strokeText(text,0,0);
  const x=span*(-1.3+2.6*ease(time,.3,2.4));
  const shine=ctx.createLinearGradient(x-span*.21,0,x+span*.21,-size*.6);
  shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#ffffffce');shine.addColorStop(1,'#ffffff00');
  ctx.fillStyle=shine;ctx.fillText(text,0,0);
  ctx.restore();
}
function victoryLabel(text,y,alpha){
  const W=canvas.width,H=canvas.height,sz=Math.min(W*.04,H*.036,34);
  ctx.save();ctx.globalAlpha*=alpha;ctx.font=sz+'px "Starhalt Bold",sans-serif';
  ctx.letterSpacing=sz*.15+'px';
  const half=ctx.measureText(text).width/2;
  ctx.translate(W/2,y);ctx.lineJoin='round';ctx.lineWidth=sz*.22;ctx.strokeStyle='#030820d9';ctx.strokeText(text,0,0);
  ctx.fillStyle='#dff9ff';ctx.shadowColor='#5fe3ff';ctx.shadowBlur=sz*.5;ctx.fillText(text,0,0);ctx.shadowBlur=0;
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);ctx.translate(half+sz*.8,0);
    const line=ctx.createLinearGradient(0,0,sz*3,0);
    line.addColorStop(0,'#72e9ff');line.addColorStop(1,'#72e9ff00');
    ctx.fillStyle=line;ctx.fillRect(0,-1,sz*3,2);
    ctx.rotate(Math.PI/4);ctx.fillStyle='#ffe8a1';ctx.fillRect(-sz*.14,-sz*.14,sz*.28,sz*.28);ctx.restore();
  }
  ctx.restore();
}
function victoryAccent(text,y,age,alpha,reward=false){
  if(age<=0||alpha<=0)return;
  const W=canvas.width,H=canvas.height;
  const size=Math.min(W*.053,H*.052,56);
  const entry=ease(age,0,.82);
  ctx.save();
  ctx.globalAlpha=alpha*entry;
  ctx.font=size+'px "Starhalt Bold",sans-serif';
  ctx.letterSpacing=(size*(.055+.185*(1-entry)))+'px';
  const span=ctx.measureText(text).width*.5;
  const scale=Math.min(1,W*.407/span);
  ctx.translate(W/2,H*y+size*.55*(1-entry));
  ctx.scale(scale,scale);
  const color=ctx.createLinearGradient(0,-size*.45,0,size*.43);
  const palette=reward?['#fffcdf','#ffe488','#ff984f']:['#efffff','#8dfaff','#609fff'];
  palette.forEach((c,i)=>color.addColorStop(i*.5,c));
  ctx.lineJoin='round';
  ctx.lineWidth=size*.105;ctx.strokeStyle='#070e28';
  ctx.shadowBlur=size*.35;ctx.shadowColor=reward?'#ff963690':'#42ccff90';
  ctx.strokeText(text,0,0);ctx.shadowBlur=0;
  ctx.fillStyle=color;ctx.fillText(text,0,0);
  const sweep=ease(age,.65,2.15),x=span*(sweep*2.6-1.3);
  const light=ctx.createLinearGradient(x-size*1.4,0,x+size*1.4,-size);
  light.addColorStop(0,'#ffffff00');light.addColorStop(.5,'#fff');light.addColorStop(1,'#ffffff00');
  ctx.fillStyle=light;ctx.fillText(text,0,0);
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);
    ctx.translate(span+size*(.6+.45*(1-entry)),0);
    ctx.fillStyle=palette[1];ctx.shadowColor=palette[1];ctx.shadowBlur=size*.17;
    const r=size*(.24+.08*Math.sin(age*3));
    ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(0,0,0,-r*1.45);
    ctx.quadraticCurveTo(0,0,r,0);ctx.quadraticCurveTo(0,0,0,r*1.45);
    ctx.quadraticCurveTo(0,0,-r,0);ctx.fill();ctx.restore();
  }
  ctx.restore();
}

function drawVictoryText(t) {
  const W=canvas.width,H=canvas.height;
  ctx.save();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.globalAlpha=1;
  const intro=fadeIn(t,6,.8)*(1-fadeIn(t,9.35,.65));
  const awards=fadeIn(t,10.15,.65)*(1-fadeIn(t,15.3,.7));
  // A soft dark band across the top behind the words, so they stand out.
  const words=Math.max(intro,awards,t>=SCORE_START?fadeIn(t,SCORE_START,.6):0);
  if(words>0){
    const shade=ctx.createLinearGradient(0,0,0,H*.48);
    shade.addColorStop(0,'rgba(1,4,18,'+(.72*words)+')');shade.addColorStop(.6,'rgba(1,4,18,'+(.38*words)+')');shade.addColorStop(1,'rgba(1,4,18,0)');
    ctx.fillStyle=shade;ctx.fillRect(0,0,W,H*.48);
  }
  if(t>=LAP_START)drawVictoryLap(t-LAP_START,W,H);
  if(intro>0){
    const size=Math.min(W*.047,H*.047);

    victoryTitle('CONGRATULATIONS',H*.12,Math.min(W*.085,H*.1),intro,t-6);
    victoryAccent('YOU SAVED EARTH',.208,t-6.55,intro);
  }
  if(awards>0){
    victoryLabel('CAMPAIGN COMPLETE',H*.088,awards);
    victoryTitle('WELCOME HOME',H*.185,Math.min(W*.095,H*.1),awards,t-10.15);
    if(finale.highlights?.includes('HARD MODE UNLOCKED'))
      victoryAccent('HARD MODE UNLOCKED',.292,t-11,awards,true);
  }

  // One simple hint, gone once they start celebrating.
  if (!G.victoryFired) G.victoryHint = G.victoryReady ? Math.min(1, (G.victoryHint || 0) + 0.04) : 0;
  else G.victoryHint = Math.max(0, (G.victoryHint || 0) - 0.04);
  if (G.victoryHint > 0) {
    const hint = G.touchMode ? 'TAP TO CELEBRATE \u00b7 DRAG TO FLY' : 'SPACE TO CELEBRATE \u00b7 ARROWS TO FLY';
    ctx.globalAlpha = G.victoryHint * (.89 + .11 * Math.sin(t * 3));
    ctx.shadowBlur = 0;
    ctx.font = `${Math.min(21,W*.035,H*.031)}px "Starhalt Bold",sans-serif`;fitFont(hint,W*.9);
    ctx.shadowBlur=6;ctx.shadowColor='#000';ctx.lineWidth=4;ctx.strokeStyle='#00102e';ctx.strokeText(hint,W/2,H*.86);
    ctx.fillStyle = '#eefaff'; ctx.fillText(hint, W / 2, H * 0.86);
  }
  ctx.restore();
}

export function displayVictoryScreen(options = {}) {
  if (G.victoryScreenActive) return;
  finale = {...options,launch:options.replay?null:{x:G.targetX/canvas.width,y:G.targetY/canvas.height,h:launchSize().h}};
  victoryNewBest = !options.replay && !!G.finalNewBest;
  victoryStart = performance.now() - (options.recap ? (SCORE_START+1.8) * 1000 : 0);
  G.victoryFired = false;
  lapSparks = []; lapNextBurst = 0; lapSlammed = false; lapTicks = 0;
  G.initialsAsked = false; G.victoryBoard = undefined; G.initials = null;
  G.victoryShip = null; G.victoryReady = false; G.victoryHint = 0;
  G.victoryScreenActive = true;
  G.gameMusic?.pause();
  stopTitleMusic();
  victoryMusic.currentTime = 0;
  victoryMusic.play().catch(()=>{});

  // Cancel the game loop.
  if (G.gameAnimationFrameId !== null) {
    cancelAnimationFrame(G.gameAnimationFrameId);
    console.log("Game loop paused.");
  }

  const finalSky=preloadVictorySky()
  const proceed = document.createElement('button');
  proceed.className = 'victory-next';
  proceed.hidden = true;
  proceed.textContent = options.onContinue ? 'View reward' : MODE.kind === 'single' ? 'Level Select' : 'Main menu';
  document.body.append(proceed);
  let closed = false;
  function playFlight(){
    if (!options.recap && !closed && !document.hidden && flight.paused) flight.play().catch(()=>{});
  }
  let hiddenAt = document.hidden ? performance.now() : 0;
  function resume(){
    if (document.hidden) {
      hiddenAt ||= performance.now();
      flight.pause();
      return;
    }
    if (hiddenAt) {
      victoryStart += performance.now() - hiddenAt;
      hiddenAt = 0;
    }
    playFlight();
    if (victoryMusic.paused && !victoryMusic.ended) victoryMusic.play().catch(()=>{});
  }
  document.addEventListener('visibilitychange',resume);
  canvas.addEventListener('pointerdown',resume);
  flight.currentTime = 0;
  playFlight();
  proceed.onclick = () => {
    if (closed || G.initials) return;
    closed = true;
    proceed.remove();
    flight.pause(); victoryMusic.pause();
    document.removeEventListener('visibilitychange',resume);
    canvas.removeEventListener('pointerdown',resume);
    const done = () => {
      if(options.preview) {
        const url = new URL(location.href);
        url.searchParams.delete('victory');
        location.replace(url);
      } else backToTitle();
    };
    if (options.onContinue) options.onContinue(done); else done();
  };
  G.bgSpeed=0.65
  let camera=0,lastCameraTime=0;
  function drawVictoryScreen() {
    if(closed)return;
    if(document.hidden){requestAnimationFrame(drawVictoryScreen);return;}
    ctx.clearRect(0,0,canvas.width,canvas.height)
    const real = (performance.now() - victoryStart) / 1000;
    // Ease back to normal speed as the warp flash clears.
    const elapsed=real<3?real*.5:real<4.2?1.5+(real-3)*(.5+(real-3)/4.8):real-1.8;
    // Follow actual ship position after input smoothing, independent of FPS.
    const target=G.victoryShip?Math.max(-1,Math.min(1,(G.victoryShip.x/canvas.width-.5)/.42)):0;
    const dt=Math.max(0,Math.min(.1,elapsed-lastCameraTime));
    camera+=(target-camera)*(1-Math.exp(-dt/.19));
    lastCameraTime=elapsed;
    paintEarth(ctx,elapsed,flight,finalSky,0,camera);

    const vs=G.victoryShip;
    if(vs && !G.initials){
      const dt=Math.min(.05,Math.max(0,elapsed-(vs.time??elapsed)));
      const dx=Number(!!G.keys[39])-Number(!!G.keys[37]);
      const dy=Number(!!G.keys[40])-Number(!!G.keys[38]);
      const step=dt/Math.max(1,Math.hypot(dx,dy));
      vs.tx+=dx*canvas.width*.34*step;
      vs.ty+=dy*canvas.height*.23*step;
    }
    if (G.keys[32]) { // Spacebar key.
      fireVictoryLaser(); // Fire lasers while spacebar is held down.
    }

    // Celebration lasers: each shot leaves the bottom of the screen and
    // streaks off into the distance toward a point on the horizon, getting
    // thinner and fainter as it goes. Aim moves that point left and right.
    G.lasersOnVictoryScreen = G.lasersOnVictoryScreen.filter((laser) => {
      laser.t += 1 / 45; // About three quarters of a second to reach the horizon.
      if (laser.t >= 1) return false;
      const ease = (p) => 1 - (1 - p) * (1 - p); // Fast at first, slowing into the distance.
      const head = ease(laser.t);
      const tail = ease(Math.max(0, laser.t - 0.12));
      const at = (p) => ({ x: laser.x0 + (laser.x1 - laser.x0) * p, y: laser.y0 + (laser.y1 - laser.y0) * p });
      const a = at(tail), b = at(head);
      const near = 1 - head; // 1 up close, 0 at the horizon.
      const width = Math.min(canvas.width * .008, 7) * near + 1;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(50, 255, 50, ${0.25 * near + 0.05})`; // Glow.
      ctx.lineWidth = width * 2.2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = `rgba(200, 255, 200, ${0.6 * near + 0.4})`; // Bright core.
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
      return true;
    });

    drawVictoryText(elapsed);
    proceed.hidden = !!G.initials || elapsed < SCORE_START + (options.replay ? 1.7 : 4.3);

    drawInitials();
    // Request the next animation frame.
    requestAnimationFrame(drawVictoryScreen);
  }

  // Start drawing the victory screen.
  drawVictoryScreen();
  flashSound.pause();
  flashSound.currentTime = 0;
  // Leave the final score available until the player chooses to continue.
  victoryMusic.loop = false;
}

export function fireVictoryLaser() {
  if (G.victoryReady) G.victoryFired = true; // Hides the hint.
  if (!G.victoryScreenActive) {
    console.warn("Victory screen not active, cannot fire laser.");
    return; 
  }
  if (!G.victoryReady || !G.victoryShip || G.initials) return;   // Only once the lap is done.
  const now = Date.now(); // Current time in milliseconds.
  if (now - G.lastFireTime < fireCooldown) {
    return; // Too soon to fire another laser.
  }
  G.lastFireTime = now; // Update the last fire time.
  console.log("Victory laser fired!");

  laserSound.currentTime = 0;
  laserSound.play().catch((err) => console.error("Error playing laser sound:", err));

  const vs=G.victoryShip;
  const x=vs.noseX??vs.x;
  G.lasersOnVictoryScreen.push({
    x0:x, x1:x, y0:vs.noseY??(vs.y-vs.h*.45),
    y1: canvas.height * 0.3,
    t: 0,
  });
  console.log("Lasers array updated:", G.lasersOnVictoryScreen);
}

// Project the deck from front to rear. The near end widens while
// the nose recedes. Use a fixed-size texture to avoid subpixel cracks.
const decks=new WeakMap();
let pitching;
function drawChase(img,w,h,p,bank,t){

  const pitch=Math.cos(p*.82),depth=.248*p;
  const height=Math.round(384*pitch);
  const width=w*(1+.22*p);
  const angle=-Math.PI*2*ease(t,1.48,3.38);
  const face=Math.cos(angle),edge=Math.sin(angle);
  const underside=face<0;
  const source=underside?belly(img):img;
  let deck=p===1?decks.get(source):pitching;
  if(!deck){
    deck=document.createElement('canvas');deck.width=deck.height=384;
    if(p===1)decks.set(source,deck);else pitching=deck;
  }
  const g=deck.getContext('2d');
  if(deck.last!==source||deck.phase!==p){
    g.clearRect(0,0,384,384);
    deck.phase=p;deck.last=source;
    for(let row=0;row<height;row+=p===1?1:3){
      const v=row/height,scale=(1-depth+2*depth*v)/(1+depth);
      const src=v*(1+depth)/(1-depth+2*depth*v);
      g.drawImage(source,0,src*img.naturalHeight,img.naturalWidth,img.naturalHeight/height*(p===1?1.4:3.3),
        192*(1-scale),row,384*scale,p===1?1:3);
    }
  }
  ctx.save();
  ctx.rotate(p*(.052*Math.sin(t*.96)+bank*.53));
  const dh=h*pitch;
  ctx.translate(0,-h*.034*p);
  if(G.victoryShip){
    const m=ctx.getTransform();
    G.victoryShip.noseX=m.e-m.c*dh*.49;
    G.victoryShip.noseY=m.f-m.d*dh*.49;
  }
  const index=shipImages.indexOf(img);
  const spread=[.13,.111,.093,.111,.108,.103][index]||.103;
  const rear=[.95,.95,.9,.9,.9,.86][index]||.9;
  const v=(rear-.5)*2;
  const y=dh*.5*(v-depth)/(1-depth*v);
  const x=width*spread*(1-depth)/(1-depth*v);
  const nozzle=sign=>ctx.translate(sign*x*face,y+sign*x*edge*.83);
  for(const sign of [-1,1]){
    ctx.save();nozzle(sign);
    const length=h*(.24+.34*p+.016*Math.sin(13*t));
    const plume=ctx.createLinearGradient(0,0,0,length);
    plume.addColorStop(0,'#ffffff');plume.addColorStop(.18,'#66eaff');plume.addColorStop(.6,'#269aff77');plume.addColorStop(1,'#1064ff00');
    ctx.globalAlpha=p;ctx.fillStyle=plume;ctx.beginPath();ctx.moveTo(-w*.048,0);ctx.lineTo(0,length);ctx.lineTo(w*.048,0);ctx.fill();
    ctx.globalAlpha=1;ctx.scale(.37,1);drawGlow(ctx,glowSprite('42,169,255',1),0,length*.27,length,.95);ctx.restore();
  }
  ctx.save();
  ctx.transform(face,.83*edge,0,1,0,0);
  ctx.drawImage(deck,0,0,384,height,-width/2,-dh/2,width,dh);
  ctx.restore();
  if(Math.abs(edge)>.001){
    ctx.save();ctx.globalAlpha=edge*edge;
    const r=w*.087,metal=ctx.createLinearGradient(-r,0,r,0);
    for(const [stop,color] of [[0,'#0b1423'],[.38,'#374459'],[.68,'#dfbb76'],[1,'#172033']])metal.addColorStop(stop,color);
    ctx.fillStyle=metal;ctx.beginPath();ctx.ellipse(0,0,r,dh*.48,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  for(const sign of [-1,1]){
    ctx.save();nozzle(sign);ctx.scale(1,.42+.38*p);
    ctx.globalAlpha=p;
    for(const [radius,color] of [[.063,'#172030'],[.052,'#9cbac3'],[.043,'#097bd1'],[.031,'#ecffff']]){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,w*radius,0,Math.PI*2);ctx.fill();
    }
    drawGlow(ctx,glowSprite('81,211,255',1),0,0,w*.21,.96);ctx.restore();
  }
  ctx.restore();
}
