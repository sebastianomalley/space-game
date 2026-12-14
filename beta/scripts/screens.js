// Game over and the victory celebration.
import { showStory } from './story.js?v=202612140619';
import { MODE } from './mode.js?v=202612140619';
import { backToTitle as goTitle, endlessOver } from './runs.js?v=202612140619';
import { fadeMusic } from './sfx.js?v=202612140619';
import { APP_STORE_URL } from './edition.js?v=202612140619';
import { openPitch, showPitch } from './pitch.js?v=202612140619';
import { G } from './state.js?v=202612140619';
import { playTitleMusic } from './audio.js?v=202612140619';
import { canvas, ctx, fitFont } from './canvas.js?v=202612140619';
import { drawCover } from './effects.js?v=202612140619';
import { fireCooldown } from './config.js?v=202612140619';
import { shipImages } from './art.js?v=202612140619';
import { glowSprite, drawGlow } from './sprites.js?v=202612140619';
import { highScore, saveScore } from './progress.js?v=202612140619';
import { qualifies, startInitials, drawInitials, drawBoard } from './scoreboard.js?v=202612140619';
import { drawBankedShip } from './player.js?v=202612140619';
import { flashSound, gameOverSound, laserSound, rocketHitSound, victoryMusic } from './sounds.js?v=202612140619';

// ===========================
// Game Over Handling
// ===========================

/**
 * Trigger the game over sequence.
 */
// Back to the title after a game ends: a fresh page with any test-level
// link removed, so the next tap can't drop you into a level by surprise.
// (In LEVEL SELECT runs, the list opens again there.)
const backToTitle = () => goTitle(MODE.kind === 'single' ? `levels:${G.currentLevel}` : '');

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
  const px = Math.min(30, canvas.width / 24);
  const pad = (n) => String(n || 0).padStart(6, '0');

  // Play game over sound.
  gameOverSound.play().catch((err) => console.error('Error playing game over sound:', err));

  // The two lines under GAME OVER.
  //   Endless: how far you got and your best run (its own record, not the
  //   story's high scores). One level from LEVEL SELECT: that level.
  //   Story: the score and the best so far.
  let lines;
  if (MODE.kind === 'endless') {
    const r = endlessOver();
    lines = [[`WAVE ${r.reached} \u00b7 SCORE ${pad(G.score)}`, '#ffffff'],
      [r.better ? 'NEW BEST RUN!' : `BEST: WAVE ${r.best.wave} \u00b7 ${pad(r.best.score)}`, r.better ? '#ffe14d' : '#ff4848']];
  } else if (MODE.kind === 'single') {
    lines = [[`LEVEL ${G.currentLevel}`, '#ffffff']];
  } else {
    const best = saveScore();
    lines = [[`SCORE ${pad(G.score)}`, '#ffffff'],
      [best ? 'NEW HI-SCORE!' : `HI-SCORE ${pad(highScore())}`, best ? '#ffe14d' : '#ff4848']];
  }

  // Drawn now and once more after this frame finishes, so nothing from the
  // last frame of play (the scores bar, a level banner) is left on top.
  const paint = () => {
    if (G.initials || G.boardAt !== undefined) return;   // The initials screen draws itself.
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '140px "Starhalt Bold", sans-serif';
    fitFont("GAME OVER", canvas.width * 0.92);
    ctx.fillStyle = 'red';
    ctx.textAlign = 'center';
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);
    ctx.font = `${px}px "Arcade", monospace`;
    lines.forEach(([text, color], k) => {
      const y = canvas.height / 2 + 110 + k * px * 2.2;
      ctx.fillStyle = '#000'; ctx.fillText(text, canvas.width / 2 + 3, y + 3);
      ctx.fillStyle = color; ctx.fillText(text, canvas.width / 2, y);
    });
    ctx.restore();
  };
  paint();
  requestAnimationFrame(paint);
  setTimeout(paint, 300);

  if (MODE.kind !== 'story') { setTimeout(backToTitle, 6000); return; }

  // A top-5 score: enter initials, see the board, then back to the title.
  if (qualifies(G.score)) {
    setTimeout(() => {
      startInitials(G.score, (rank) => {
        G.boardRank = rank; G.boardAt = performance.now();
        setTimeout(() => backToTitle(), 6000);
      });
      const loop = () => {
        if (!G.initials && G.boardAt === undefined) return;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = '90px "Starhalt Bold", sans-serif'; fitFont('GAME OVER', canvas.width * 0.7);
        ctx.fillStyle = 'red'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height * 0.18);
        ctx.restore();
        if (G.initials) drawInitials();
        else drawBoard(canvas.width / 2, canvas.height * 0.32, Math.min(30, canvas.width / 24), G.boardRank);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }, 2500);
    return;
  }

  // Reload the game after a delay.
  setTimeout(() => {
    backToTitle();
  }, 10000); // Adjust delay to match the game over sound duration.
}

/**
 * Check if the game is over based on lives.
 */
export function checkGameOver() {
  if (G.lives <= 0) { // If no more lives left...
    gameOver(); // Call game over function.
  }
}

// The victory background video: the celebration part of the original clip,
// trimmed and compressed (8 MB instead of 32 MB) so it's ready on phones.
// Starts downloading when the boss level begins.
let victoryVideo = null;
export function preloadVictoryVideo() {
  if (!victoryVideo) {
    victoryVideo = document.createElement("video");
    victoryVideo.style.display = "none"; // Drawn onto the canvas instead.
    victoryVideo.src = "assets/video/victory.mp4";
    victoryVideo.loop = true;
    victoryVideo.muted = true;
    victoryVideo.playsInline = true; // iPhones only play video inline with this.
    victoryVideo.setAttribute("playsinline", "");
    victoryVideo.preload = "auto";
    victoryVideo.addEventListener("error", () => console.error("Failed to load the video."));
    document.body.appendChild(victoryVideo);
    victoryVideo.load();
  }
  return victoryVideo;
}

// The words build one at a time, so the win lands as a moment:
// CONGRATULATIONS, then EARTH IS SAFE, THANKS TO YOU, PILOT, then
// YOU'RE THE HERO and the final score. One simple hint sits at the bottom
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
// rainbow streak while fireworks go off, then settles. The final score counts
// up arcade-style, and a new high score slams in big, overshoots and settles.
// ---------------------------------------------------------------------------
const LAP_START = 10.2, LAP_TIME = 4.6;
const LAP_PATH = [[-0.15, 1.05], [0.15, 0.7], [0.3, 0.3], [0.62, 0.16], [0.86, 0.38], [0.72, 0.66], [0.42, 0.62], [0.36, 0.42], [0.5, 0.3], [0.5, 0.74]];
let lapTrail = [], lapSparks = [], lapNextBurst = 0, lapSlammed = false, lapTicks = 0;
function catmull(p, u) {
  const n = p.length - 1, f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), k = f - i;
  const P = (j) => p[Math.max(0, Math.min(n, j))];
  const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
  const q = (x0, x1, x2, x3) => 0.5 * (2 * x1 + (-x0 + x2) * k + (2 * x0 - 5 * x1 + 4 * x2 - x3) * k * k + (-x0 + 3 * x1 - 3 * x2 + x3) * k * k * k);
  return [q(a[0], b[0], c[0], d[0]), q(a[1], b[1], c[1], d[1])];
}
const SPARK_COLORS = ['255, 90, 90', '255, 210, 80', '90, 220, 255', '170, 120, 255', '120, 255, 150', '255, 255, 255'];
function lapBurst(W, H, x, y, n = 40) {
  // Bursts stay clear of the score in the middle of the screen.
  x = x ?? W * (0.1 + Math.random() * 0.8);
  y = y ?? (Math.random() < 0.5 ? H * (0.04 + Math.random() * 0.12) : H * (0.5 + Math.random() * 0.12));
  const color = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, v = 4 + Math.random() * 5;
    lapSparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color });
  }
}
function drawVictoryLap(lt, W, H) {
  const img = shipImages[5];
  // Fireworks throughout.
  if (lt >= lapNextBurst && lt < LAP_TIME + 6) { lapBurst(W, H); lapNextBurst = lt + 0.45 + Math.random() * 0.35; }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  lapSparks = lapSparks.filter((p) => {
    p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.012;
    if (p.life <= 0) return false;
    drawGlow(ctx, glowSprite(p.color, 0.9), p.x, p.y, 7 * p.life + 3, Math.min(0.9, p.life * 1.2));
    return true;
  });
  // The ship's position: along the lap, then hovering with a gentle bob.
  const u = Math.max(0, Math.min(1, lt / LAP_TIME));
  const e = u < 1 ? u * u * (3 - 2 * u) : 1;
  let [nx, ny] = catmull(LAP_PATH, e);
  if (u >= 1) ny += Math.sin(lt * 2) * 0.006;
  G.victoryReady = u >= 1;
  let x = nx * W, y = ny * H, tilt = 0;
  if (G.victoryReady) {
    // Now the player flies it: it glides toward the finger (or arrow keys).
    const vs = G.victoryShip || (G.victoryShip = { x, y, tx: x, ty: y, tilt: 0 });
    // It can roam the lower part of the screen, but not up into the score.
    vs.tx = Math.max(W * 0.08, Math.min(W * 0.92, vs.tx));
    vs.ty = Math.max(H * 0.56, Math.min(H * 0.88, vs.ty));
    const step = (vs.tx - vs.x) * 0.18;
    vs.x += step;
    vs.yy = (vs.yy ?? y) + (vs.ty - (vs.yy ?? y)) * 0.18;
    vs.tilt += (Math.max(-0.26, Math.min(0.26, step * 0.025)) - vs.tilt) * 0.2;
    x = vs.x; y = vs.yy + Math.sin(lt * 2) * H * 0.006; tilt = vs.tilt;
  }
  // Rainbow streak behind it.
  // 8 set colors, so each glow is only drawn once.
  if (lt >= 0) { lapTrail.push({ x, y, hue: Math.floor(((lt * 160) % 360) / 45) * 45 }); if (lapTrail.length > 70) lapTrail.shift(); }
  lapTrail.forEach((p, i) => {
    const k = i / lapTrail.length;
    drawGlow(ctx, glowSprite(`${hslRgb(p.hue)}`, 0.9), p.x, p.y + 40, 10 + k * 22, k * (u >= 1 ? Math.max(0, 1 - (lt - LAP_TIME) * 0.5) : 1));
  });
  ctx.restore();
  if (lt >= 0 && img.complete && img.naturalWidth) {
    const prev = catmull(LAP_PATH, Math.max(0, e - 0.01));
    const ang = u < 1 ? Math.atan2((ny - prev[1]) * H, (nx - prev[0]) * W) + Math.PI / 2 : 0;
    const h = Math.min(H * 0.16, 190), w = h * img.naturalWidth / img.naturalHeight;
    if (G.victoryShip) Object.assign(G.victoryShip, { y, h });
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    drawGlow(ctx, glowSprite('255, 170, 60', 0.9), 0, h * 0.45, 26 + Math.random() * 6, 0.9);
    drawBankedShip(img, 0, 0, w, h, tilt);   // Banks into turns: the outside wing lifts.
    ctx.restore();
  }

  // The score: counts up, then (if it's a new best) the slam.
  const st = lt - LAP_TIME;
  if (st < 0) return;
  const px = Math.min(28, W / 26);
  const pad = (n) => String(Math.max(0, Math.round(n || 0))).padStart(6, '0');
  const arcade = (text, yy, color, size) => {
    ctx.font = `${size}px "Arcade", monospace`;
    const d = Math.max(2, Math.round(size / 9));
    ctx.fillStyle = '#000'; ctx.fillText(text, W / 2 + d, yy + d);
    ctx.fillStyle = color; ctx.fillText(text, W / 2, yy);
  };
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.globalAlpha = Math.min(1, st / 0.4);
  arcade('FINAL SCORE', H * 0.24, '#ff4848', px);
  const count = Math.min(1, st / 1.6);
  arcade(pad((G.score || 0) * (1 - Math.pow(1 - count, 3))), H * 0.24 + px * 2.4, '#ffffff', Math.round(px * 1.7));
  if (count < 1 && Math.floor(st * 12) > lapTicks) { lapTicks = Math.floor(st * 12); }
  if (count >= 1) {
    const sl = st - 1.6;
    if (!G.initialsAsked && sl > 2.6 && qualifies(G.score)) {
      G.initialsAsked = true;
      startInitials(G.score, (rank) => { G.victoryBoard = rank; });
    }
    if (G.victoryBoard !== undefined) {
      ctx.textBaseline = 'middle';
      drawBoard(W / 2, H * 0.33, px * 0.9, G.victoryBoard);
    } else if (victoryNewBest) {
      if (!lapSlammed) {
        lapSlammed = true;
        lapBurst(W, H, W * 0.15, H * 0.42, 50); lapBurst(W, H, W * 0.85, H * 0.42, 50); lapBurst(W, H, W * 0.5, H * 0.56, 60);
        G.victoryFlash = 1;
      }
      // Slams in big, overshoots, settles, then keeps a gentle pulse.
      const k = Math.min(1, sl / 0.55);
      const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   // Ease-out with overshoot.
      const scale = (3.2 - 2.2 * back) * (1 + 0.04 * Math.sin(sl * 4));
      ctx.save();
      ctx.translate(W / 2, H * 0.42); ctx.scale(scale, scale);
      ctx.translate(-W / 2, -H * 0.42);
      ctx.globalAlpha = Math.min(1, sl / 0.15);
      ctx.shadowColor = 'rgba(255, 200, 60, 0.9)'; ctx.shadowBlur = 24;
      arcade('NEW HI-SCORE!', H * 0.42, Math.floor(sl * 4) % 2 ? '#ffe14d' : '#ffffff', Math.round(px * 1.5));
      ctx.restore();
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
function hslRgb(h) {
  const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return `${f(0)}, ${f(8)}, ${f(4)}`;
}

function drawVictoryText(t, frameCount) {
  const W = canvas.width, H = canvas.height;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // A soft dark band behind the words so they read over the video.
  const band = ctx.createLinearGradient(0, 0, 0, H * 0.8);
  band.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  band.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, H * 0.8);

  // CONGRATULATIONS!! punches in, then keeps shimmering through the colors.
  const pop = fadeIn(t, 0, 0.5);
  const scale = 1.6 - 0.6 * (1 - Math.pow(1 - pop, 3)) + 0.03 * Math.sin(t * 4);
  const hue = (frameCount * 2) % 360;
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, `hsl(${hue}, 100%, 60%)`);
  grad.addColorStop(0.5, `hsl(${(hue + 120) % 360}, 100%, 60%)`);
  grad.addColorStop(1, `hsl(${(hue + 240) % 360}, 100%, 60%)`);
  const words = 1 - fadeIn(t, LAP_START - 0.8, 0.8);   // Everything fades for the victory lap.
  if (words > 0.01) {
  ctx.globalAlpha = pop * words;
  ctx.font = '130px "Starhalt Bold", sans-serif';
  fitFont('CONGRATULATIONS!!', W * 0.9);
  ctx.translate(W / 2, H * 0.27); ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(255, 255, 255, 0.6)'; ctx.shadowBlur = 25;
  ctx.fillStyle = grad;
  ctx.fillText('CONGRATULATIONS!!', 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowBlur = 0;
  }

  // One message at a time under CONGRATULATIONS: each fades in, holds,
  // and makes way for the next. The last one stays, with the score.
  const MSG = [
    { text: 'EARTH IS SAFE', top: '#ffffff', bottom: '#8fd8ff', glow: '90, 200, 255' },
    { text: 'THANKS TO YOU, PILOT', top: '#ffffff', bottom: '#b9a4ff', glow: '170, 140, 255' },
    { text: "YOU'RE THE HERO!!", top: '#fff4b8', bottom: '#ffae1a', glow: '255, 170, 40' },
  ];
  const START = 1.5, EACH = 2.8;
  // All three lines share one size: the size the longest one fits at.
  ctx.font = '76px "Starhalt Bold", sans-serif';
  const longest = MSG.reduce((a, m) => (m.text.length > a.length ? m.text : a), '');
  fitFont(longest, W * 0.88);
  const msgSize = parseInt(ctx.font, 10);
  MSG.forEach((m, i) => {
    const at = START + i * EACH, last = i === MSG.length - 1;
    let a = fadeIn(t, at, 0.5);
    if (!last) a *= 1 - fadeIn(t, at + EACH - 0.5, 0.5);
    a *= words;
    if (a <= 0) return;
    drawShinyLine(m, W / 2, H * 0.46 - (1 - a) * 20, a, last ? 1 + 0.03 * Math.sin(t * 3) : 1, W, msgSize);
  });

  // The victory lap, then the score.
  ctx.globalAlpha = 1;
  if (t >= LAP_START - 0.2) drawVictoryLap(t - LAP_START, W, H);

  // One simple hint, gone once they start celebrating.
  if (!G.victoryFired) G.victoryHint = G.victoryReady ? Math.min(1, (G.victoryHint || 0) + 0.04) : 0;
  else G.victoryHint = Math.max(0, (G.victoryHint || 0) - 0.04);
  if (G.victoryHint > 0) {
    const hint = G.touchMode ? 'TAP TO CELEBRATE \u00b7 DRAG TO FLY' : 'SPACE TO CELEBRATE \u00b7 ARROWS TO FLY';
    ctx.globalAlpha = G.victoryHint * (0.6 + 0.4 * Math.sin(t * 3));
    ctx.shadowBlur = 8;
    ctx.shadowBlur = 0;
    ctx.font = `${Math.min(20, W / 34)}px "Arcade", monospace`;
    ctx.fillStyle = '#000'; ctx.fillText(hint, W / 2 + 2, H * 0.86 + 2);
    ctx.fillStyle = '#5fe8ff'; ctx.fillText(hint, W / 2, H * 0.86);
  }
  ctx.restore();
}

export async function displayVictoryScreen() {
  victoryNewBest = saveScore() || !!G.finalNewBest; // Keep the final score.
  victoryStart = performance.now();
  G.victoryFired = false;
  lapTrail = []; lapSparks = []; lapNextBurst = 0; lapSlammed = false; lapTicks = 0;
  G.initialsAsked = false; G.victoryBoard = undefined; G.initials = null;
  G.victoryShip = null; G.victoryReady = false; G.victoryHint = 0;
  if (G.victoryScreenActive) {
    console.log("Victory screen already active. Skipping duplicate call.");
    return;
  }
  console.log("Displaying victory screen...");
  G.victoryScreenActive = true;

  // Stop the game music.
  G.gameMusic.pause();
  G.gameMusic.currentTime = 0;

  // Play victory music.
  victoryMusic.play();

  // Cancel the game loop.
  if (G.gameAnimationFrameId !== null) {
    cancelAnimationFrame(G.gameAnimationFrameId);
    console.log("Game loop paused.");
  }

  // The background video, already loading since the boss level started.
  const videoElement = preloadVictoryVideo();
  if (videoElement.readyState >= 1) videoElement.play().catch(() => {});
  else videoElement.addEventListener("loadedmetadata", () => videoElement.play().catch(() => {}), { once: true });

  // Animate the video and text.
  let frameCount = 0;

  /**
   * Draw the victory screen with video background and animated text.
   */
  function drawVictoryScreen() {
    // Clear the canvas and draw the background video.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCover(videoElement); // Fill the screen without stretching.

    // Handle continuous input for laser angle and firing.
    if (G.victoryShip && G.keys[37]) G.victoryShip.tx -= canvas.width * 0.012; // Arrows fly the ship.
    if (G.victoryShip && G.keys[39]) G.victoryShip.tx += canvas.width * 0.012;
    if (G.victoryShip && G.keys[38]) G.victoryShip.ty -= canvas.height * 0.008;
    if (G.victoryShip && G.keys[40]) G.victoryShip.ty += canvas.height * 0.008;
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
      const width = canvas.width * 0.018 * near + 1.5;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(50, 255, 50, ${0.25 * near + 0.05})`; // Glow.
      ctx.lineWidth = width * 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = `rgba(200, 255, 200, ${0.6 * near + 0.4})`; // Bright core.
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
      return true;
    });

    drawVictoryText((performance.now() - victoryStart) / 1000, frameCount);
    drawInitials();
    // Request the next animation frame.
    frameCount++;
    requestAnimationFrame(drawVictoryScreen);
  }

  // Start drawing the victory screen.
  drawVictoryScreen();
  // Fade out music before resetting.
  // ===========================
  // Music Fade Out Function
  // ===========================
  let fadeInterval = null; // Store fade-out interval globally to manage overlapping.

  function fadeOutMusic(audio, duration, callback) {
    if (fadeInterval) clearInterval(fadeInterval); // Stop any ongoing fade-out.

    const step = 0.04; // Step size for volume reduction.
    const interval = duration / (audio.volume / step); // Time between steps.

    fadeInterval = setInterval(() => {
      if (audio.volume > 0) {
        audio.volume = Math.max(0, audio.volume - step); // Reduce volume.
      } else {
        clearInterval(fadeInterval); // Stop fade-out.
        fadeInterval = null; // Reset interval.
        if (callback) callback(); // Call optional callback.
      }
    }, interval);
  }

  // Schedule music fade out and cleanup.
  setTimeout(() => {
    fadeOutMusic(victoryMusic, 12000, () => {
      console.log("Music faded out.");
    });
    }, 55000); // Start fade out 55 seconds after victory screen starts.

  // Stop and reset the flash sound.
  flashSound.pause(); 
  flashSound.currentTime = 0;

  // Reset scene after victory screen (not while initials are being entered).
  const later = (fn, ms) => setTimeout(() => (G.initials ? later(fn, 3000) : fn()), ms);
  later(() => {
    console.log("Resetting scene...");
    G.victoryScreenActive = false; // Allow re-triggering if necessary.
  playTitleMusic(); // Start title music for the next screen.
    backToTitle(); // Reload the game.
  }, 65000); // Reset after 65 seconds.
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

  // Aim: the arrow keys (or a sideways drag) swing the shot left or right.
  G.laserAngle = Math.max(-1.4, Math.min(1.4, G.laserAngle || 0));
  const aim = Math.max(-1, Math.min(1, Math.sin(G.laserAngle || 0)));
  const vs = G.victoryShip;
  G.lasersOnVictoryScreen.push({
    x0: vs.x, // From the ship's nose...
    y0: vs.y - vs.h * 0.45,
    x1: vs.x + (canvas.width / 2 - vs.x) * 0.25 + aim * canvas.width * 0.1, // ...up toward the horizon.
    y1: canvas.height * 0.3,
    t: 0,
  });
  console.log("Lasers array updated:", G.lasersOnVictoryScreen);
}
