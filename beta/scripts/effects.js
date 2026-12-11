// Explosions and the level background.
import { G } from './state.js?v=202612111250';
import { canvas, ctx } from './canvas.js?v=202612111250';
import { backgroundImage } from './images.js?v=202612111250';

// ===========================
// Explosion Effects
// ===========================
export function createExplosion(x, y, radius, duration) {
  const particles = [];
  const particleCount = 50; // Number of particles in the explosion.
  const particleLifetime = duration * 2; // Adjust this multiplier to increase how long particles stay on screen.

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: x,
      y: y,
      angle: Math.random() * 2 * Math.PI,
      speed: Math.random() * 3 + 2, // Random speed.
      radius: Math.random() * radius * 0.1, // Random particle size.
      life: particleLifetime, // Increased lifespan for particles.
    });
  }
  
  /**
   * Draw and update explosion particles.
   */
  function drawParticles() {
    // Clear only the affected areas for better performance.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground(); // Redraw background.
    G.drawTarget(); // Redraw player rocket.

    particles.forEach((particle, index) => {
      if (particle.life > 0) {
        const vx = Math.cos(particle.angle) * particle.speed;
        const vy = Math.sin(particle.angle) * particle.speed;
        particle.x += vx;
        particle.y += vy;
        particle.life--;

        // Draw particle.
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, ${Math.random() * 255}, 0, ${particle.life / particleLifetime})`; // Fade out gradually.
        ctx.fill();
        ctx.closePath();
      } else {
        particles.splice(index, 1); // Remove expired particles.
      }
    });

    if (particles.length > 0) {
      requestAnimationFrame(drawParticles);
    }
  }

  drawParticles();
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

// Draw background.
export function drawBackground() {
  if (G.imagesLoaded.background) {
    drawCover(backgroundImage);
  }
}
