// Explosions and the level background.
import { G } from './state.js?v=202612111937';
import { canvas, ctx } from './canvas.js?v=202612111937';
import { backgroundImage } from './images.js?v=202612111937';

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

export function createExplosion(x, y, radius, duration) {
  const particleCount = 50; // Number of particles in the explosion.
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

// Move and draw every spark one step.
export function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    if (particle.life > 0) {
      particle.x += Math.cos(particle.angle) * particle.speed;
      particle.y += Math.sin(particle.angle) * particle.speed;
      particle.life--;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, ${Math.random() * 255}, 0, ${particle.life / particle.maxLife})`; // Fade out gradually.
      ctx.fill();
    } else {
      particles.splice(i, 1); // Remove expired particles.
    }
  }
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
let bgKey = '';
export function drawBackground() {
  if (!G.imagesLoaded.background) return;
  const img = backgroundImage;
  if (!img.complete || !img.naturalWidth) { drawCover(img); return; }
  const key = img.src + '|' + canvas.width + 'x' + canvas.height;
  if (key !== bgKey) {
    bgKey = key;
    bgCache.width = canvas.width;
    bgCache.height = canvas.height;
    const c = bgCache.getContext('2d', { alpha: false });
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = Math.max(canvas.width / iw, canvas.height / ih);
    const sw = canvas.width / scale, sh = canvas.height / scale;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bgCache, 0, 0);
}
