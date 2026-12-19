// Explosions and the level background.
import { G } from './state.js?v=202612200800';
import { canvas, ctx } from './canvas.js?v=202612200800';
import { sprite, ballSprite, dotSprite, tailSprite, drawCentered, drawTail, glowSprite, drawGlow } from './sprites.js?v=202612200800';
import { backgroundImage } from './images.js?v=202612200800';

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
  // (Not on the Game Over screen: that would wipe it.)
  if (performance.now() - G.lastLoopTime > 100 && !G.victoryScreenActive && !G.isGameOver) {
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
// Moving background: the photo is drawn a little larger than the screen and
// drifts slowly (mostly up and down, a little sideways), with a faint layer of
// star dust streaming past faster for depth. Boss fights slow it to a crawl.
let bgPhase = 0, bgLast = 0;
import {sky} from './sky.js';
import { motionSky, drawMotion, behindSubject } from './skymotion.js?v=202612200800';
import { nearReady, drawNear } from './nearEarth.js?v=202612200800';
import { skyLife, skyTiltFor } from './skylife.js?v=202612200800';
const dust = [];
import {atmosphere} from './weather.js'
let weatherTime=0
let bgImageNow = null, bgLevelNow = 0, bgClock = 0;
export function drawBackground() {
  const now = performance.now();
  const dt = bgLast ? Math.min(100, now - bgLast) : 16;
  bgLast = now;
  const speed = G.bgSpeed === undefined ? 1 : G.bgSpeed;
  bgPhase += (dt / 1000) * speed;

  let visibility=()=>1, near=0;
  const img = G.bgImg || backgroundImage;
  if ((G.bgImg || G.imagesLoaded.background) && img.naturalWidth) {
    const W = canvas.width, H = canvas.height;
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight) * 1.15;
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    const ex = w - W, ey = h - H;
    // The picture only ever slides down the screen (you're flying forward,
    // never backward), at a slow, steady pace: each level starts at the
    // bottom of its picture and takes about 5 minutes to reach the top,
    // longer than any level lasts, so it never visibly stops. Level 29
    // starts near the top, so its fiery black hole stays in view.
    if (img !== bgImageNow || G.currentLevel !== bgLevelNow) { bgImageNow = img; bgLevelNow = G.currentLevel; bgClock = 0; }
    bgClock += (dt / 1000) * speed;
    // Start with at most the top 13% of the picture above the screen (where
    // a phone already is), so on an iPad's wider screen the painting's
    // subject (in its top third) shows from the start instead of later.
    const from = G.currentLevel === 29 ? 0.15 : Math.min(1, (0.13 * h) / Math.max(1, ey));
    const glide = Math.min(1, bgClock / 300);
    const x = -ex / 2 + Math.sin(bgPhase * 2 * Math.PI / 130) * ex * 0.3;
    const y = -ey * from * (1 - glide);
    near = nearReady(img);                 // World 1: its own art package, framed, shaded and starred by itself.
    if (near < 1) {
    const moving = motionSky(img);         // A moving sky: its empty background, with the subject gliding over it.
    ctx.drawImage(moving || img, x, y, w, h);
    if (moving) drawMotion(ctx, W, H, G.paused ? 0 : dt);
    if(!G.paused)weatherTime+=dt/1000
    if (!moving) atmosphere(ctx,img,x,y,w,h,weatherTime)
    if (!moving) skyLife(ctx,img,x,y,w,h,G.paused?0:dt)   // Moving fire on "action" skies.
    G.skyTiltWant=skyTiltFor(img)          // Horizon skies: the ship tips forward a little.
    const stars = sky(moving || img,x,y,w,h);
    visibility = moving ? (px, py) => (behindSubject(px, py) ? 0 : stars(px, py)) : stars;
    ctx.save()
    const shade=ctx.createLinearGradient(0,0,0,H)
    for(const [stop,a] of [[0,.76],[.12,.36],[.32,.13],[.65,.05],[1,.18]])shade.addColorStop(stop,'rgba(0,3,12,'+a+')')
    ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);ctx.restore()
    } else { motionSky(img); G.skyTiltWant=0 }
    if (near) drawNear(ctx, W, H, G.paused ? 0 : dt);
  }
  if (near) return;   // (It has its own stars, only above Earth.)

  // Star dust.
  if (!dust.length) {
    for (let i = 0; i < 70; i++) dust.push({ x: Math.random(), y: Math.random(), z: Math.random() });
  }
  ctx.save();ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  const f = (dt / 16.7) * speed;
  dust.forEach((d) => {
    d.y += (0.0006 + d.z * 0.0016) * f;
    if (d.y > 1) { d.y -= 1; d.x = Math.random(); }
    const size = 1 + d.z * 2;
    ctx.globalAlpha=visibility(d.x*canvas.width,d.y*canvas.height);
    ctx.fillRect(d.x * canvas.width, d.y * canvas.height, size, size);
  });ctx.restore();
}

// ===========================
// Rocket hit effect
// ===========================
// Red flare around the rocket, red edges on the screen, and a short shake.
export function hurtEffect() {
  G.hurtFlash = 36;
  G.shake = 12;
}

export function drawHurtEffects() {
  // Screen shake (from hits, mine blasts and Nova), by moving the page element.
  if (G.shake > 0) {
    G.shake--;
    const m = G.shake * 0.8, j = G.shakeNext || { x: (Math.random() - 0.5) * m, y: (Math.random() - 0.5) * m };
    G.shakeNext = null;
    canvas.style.transform = G.shake ? `translate(${j.x}px, ${j.y}px)` : '';
  }
  if (!(G.hurtFlash > 0)) return;
  const t = G.hurtFlash / 36;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, glowSprite('255, 30, 20', 0.9), G.targetX, G.targetY, 80 + (1 - t) * 50, t);
  ctx.restore();
  // Red at the edges of the screen, fading out.
  const v = sprite('vignette', 256, 256, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w * 0.72);
    g.addColorStop(0, 'rgba(255, 0, 0, 0)');
    g.addColorStop(1, 'rgba(200, 0, 0, 0.85)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  const a = ctx.globalAlpha;
  ctx.globalAlpha = t * 0.7;
  ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = a;
  G.hurtFlash--;
}
