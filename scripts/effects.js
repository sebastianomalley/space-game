// Explosions and the level background.
import { G } from './state.js?v=202612112051';
import { canvas, ctx } from './canvas.js?v=202612112051';
import { sprite, ballSprite, dotSprite, tailSprite, drawCentered, drawTail, canvasLost } from './sprites.js?v=202612112051';
import { backgroundImage } from './images.js?v=202612112051';

// ===========================
// Explosion Effects
// ===========================
// All explosion sparks share one list. During play the game loop draws them
// each frame; when the game loop has stopped (after the boss blows up) a
// small loop of its own keeps them animating. Before, every explosion ran its
// own loop that cleared the whole screen, which made things flicker and
// slowed phones down when many went off at once.
const particles = [];
let sparkLoopRunning = false;

const MAX_PARTICLES = 700; // Keeps big boss explosions from bogging phones down.
export function createExplosion(x, y, radius, duration, particleCount = 50) {
  // Too many sparks at once: drop the oldest.
  if (particles.length + particleCount > MAX_PARTICLES) particles.splice(0, particles.length + particleCount - MAX_PARTICLES);
  const particleLifetime = duration * 2; // How many frames particles stay on screen.

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: x,
      y: y,
      angle: Math.random() * 2 * Math.PI,
      speed: Math.random() * 3 + 2, // Random speed.
      radius: Math.random() * radius * 0.1, // Random particle size.
      life: particleLifetime,
      maxLife: particleLifetime,
    });
  }
  if (!sparkLoopRunning) {
    sparkLoopRunning = true;
    requestAnimationFrame(sparkLoop);
  }
}

// Five spark colors from red to yellow, drawn once.
const sparkSprites = () => [0, 64, 128, 192, 255].map((g) => dotSprite(`rgb(255, ${g}, 0)`, 8));

// Move and draw every spark one step.
export function updateParticles() {
  const SPARKS = sparkSprites(); // Looked up each frame so a wiped one gets redrawn.
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    if (particle.life > 0) {
      particle.x += Math.cos(particle.angle) * particle.speed;
      particle.y += Math.sin(particle.angle) * particle.speed;
      particle.life--;
      // Pre-drawn spark (one of five fire colors, flickering), fading out.
      const r = particle.radius;
      if (r >= 0.5) {
        const s = SPARKS[(Math.random() * SPARKS.length) | 0];
        ctx.globalAlpha = particle.life / particle.maxLife;
        ctx.drawImage(s, particle.x - r, particle.y - r, r * 2, r * 2);
      }
    } else {
      particles.splice(i, 1); // Remove expired particles.
    }
  }
  ctx.globalAlpha = 1;
}

function sparkLoop() {
  if (!particles.length) { sparkLoopRunning = false; return; }
  // Game loop stopped (boss destroyed): draw the scene behind the sparks here.
  if (performance.now() - G.lastLoopTime > 100 && !G.victoryScreenActive) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    G.drawTarget();
    updateParticles();
  }
  requestAnimationFrame(sparkLoop);
}

// Draw a photo so it fills the whole screen without stretching: scale it
// until both sides cover the canvas, then crop the overflow evenly.
export function drawCover(img) {
  const iw = img.naturalWidth || img.videoWidth, ih = img.naturalHeight || img.videoHeight;
  if (!iw || !ih) return;
  const scale = Math.max(canvas.width / iw, canvas.height / ih);
  const sw = canvas.width / scale, sh = canvas.height / scale;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
}

// Draw a photo whole, as large as fits, centered (space-black around it if
// its shape doesn't match the screen). Used for the title screen so the full
// Saturn photo shows on phones instead of a zoomed-in slice.
export function drawContain(img) {
  const iw = img.naturalWidth || img.videoWidth, ih = img.naturalHeight || img.videoHeight;
  if (!iw || !ih) return;
  const scale = Math.min(canvas.width / iw, canvas.height / ih);
  const w = iw * scale, h = ih * scale;
  ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
}

// Draw background.
// Scaling a big photo every frame is slow on phones, so it's scaled to the
// screen once (per photo and screen size) and each frame just copies it.
const bgCache = document.createElement('canvas');
const bgCtx = bgCache.getContext('2d', { alpha: false });
let bgKey = '';
bgCache.addEventListener('contextlost', () => { bgKey = ''; });
window.addEventListener('sprites-reset', () => { bgKey = ''; });
export function drawBackground() {
  if (!G.imagesLoaded.background) return;
  const img = backgroundImage;
  if (!img.complete || !img.naturalWidth) { drawCover(img); return; }
  const key = img.src + '|' + canvas.width + 'x' + canvas.height;
  if (canvasLost(bgCtx)) bgKey = ''; // Wiped by the phone to save memory: redraw it.
  if (key !== bgKey) {
    bgKey = key;
    bgCache.width = canvas.width;
    bgCache.height = canvas.height;
    const c = bgCtx;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = Math.max(canvas.width / iw, canvas.height / ih);
    const sw = canvas.width / scale, sh = canvas.height / scale;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bgCache, 0, 0);
}
