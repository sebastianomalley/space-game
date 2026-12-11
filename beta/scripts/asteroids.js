// Asteroids and satellites: spawning, movement, drawing, hitting the rocket.
import { G } from './state.js?v=202612111348';
import { canvas, ctx } from './canvas.js?v=202612111348';
import { targetRadius } from './config.js?v=202612111348';
import { asteroidImages, satelliteImage } from './images.js?v=202612111348';
import { flashTarget, loseLife } from './player.js?v=202612111348';
import { gameOver } from './screens.js?v=202612111348';
import { rocketHitSound } from './sounds.js?v=202612111348';

export function spawnAsteroid(count = 1) {
  for (let i = 0; i < count; i++) {
    if (G.asteroids.length < G.maxAsteroidsOnScreen) {
      const x = Math.random() * canvas.width; // Random horizontal spawn position.
      let radius = Math.random() * 20 + 15; // Sizes between 15px and 35px.
      let speed = Math.random() * 2 + 1; // Base speeds.
      
      if (G.currentLevel === 2) {
        G.maxAsteroidsOnScreen = 100;
      }

      if (G.currentLevel === 3) {
        G.maxAsteroidsOnScreen = 30;
      }
      // Adjust speed and size for satellites.
      let isSatellite = false;
      if (G.currentLevel === 2 || G.currentLevel === 3) {
        isSatellite = Math.random() < 0.25; // 25% chance for satellites on levels 2 and 3.
        if (isSatellite) {
          speed = Math.random() * 1.5 + 1; // Satellites fall slower.
          radius *= 2.0; // Satellites are larger.
        }
      }

      // Select image based on type.
      const image = isSatellite
        ? satelliteImage
        : asteroidImages[Math.floor(Math.random() * asteroidImages.length)];

      // Assign a small random rotation for satellites.
      const initialRotation = Math.random() * Math.PI * 2;
      const rotationSpeed = isSatellite
        ? (Math.random() * 0.004) - 0.003 // Slow rotation for satellites.
        : (Math.random() * 0.005) - 0.002; // Faster rotation for asteroids.

      // Add the object to the list.
      G.asteroids.push({
        x,
        y: -radius, // Start slightly above the screen.
        radius,
        width: radius * 2,
        height: radius * 2,
        speed, // Individual speed.
        hits: 0,
        isDestroyed: false,
        hitFlashTime: 0,
        image, // Assigned image.
        rotation: initialRotation, // Current rotation angle.
        rotationSpeed // Rotation speed.
      });
    }
  }
}

// Update function to use asteroid-specific speed.
export function updateAsteroids(deltaTime) {
  G.asteroids = G.asteroids.filter((asteroid) => {
    if (asteroid.isDestroyed || asteroid.y > canvas.height) {
      return false; // Remove destroyed or out-of-bounds asteroids.
    }

    asteroid.y += asteroid.speed * deltaTime; // Move the asteroid downwards.

    // Update rotation.
    asteroid.rotation += asteroid.rotationSpeed * deltaTime;

    // Keep rotation within 0 to 2π radians.
    if (asteroid.rotation > Math.PI * 2) {
      asteroid.rotation -= Math.PI * 2;
    } else if (asteroid.rotation < 0) {
      asteroid.rotation += Math.PI * 2;
    }

    drawAsteroid(asteroid); // Draw the asteroid with updated rotation.
    return true;
  });
}

// Draw an asteroid.
export function drawAsteroid(asteroid) {
  if (asteroid.image && !asteroid.isDestroyed) {
    ctx.save(); // Save the current canvas state.

    // Translate to the asteroid's center.
    ctx.translate(asteroid.x, asteroid.y);

    // Rotate the canvas by the asteroid's current rotation angle.
    ctx.rotate(asteroid.rotation);

    // Draw the asteroid image centered at (0, 0) after rotation.
    ctx.drawImage(
      asteroid.image,
      -asteroid.radius, // Offset to center the image.
      -asteroid.radius,
      asteroid.width,
      asteroid.height
    );

    ctx.restore(); // Restore the canvas to its original state.
  }

  // Apply a red glow effect if hit.
  if (asteroid.hitFlashTime > 0) {
    ctx.beginPath();
    ctx.arc(asteroid.x, asteroid.y, asteroid.radius, 0, Math.PI * 2);
    const glowIntensity = Math.min(255, 200 + asteroid.hitFlashTime * 5);
    ctx.fillStyle = `rgba(${glowIntensity}, 0, 0, 0.4)`; // Semi-transparent red glow.
    ctx.fill();
    ctx.closePath();
    asteroid.hitFlashTime = Math.max(0, asteroid.hitFlashTime - 1); // Decrement safely.
  }
}

// ===========================
// Collision Detection
// ===========================
/**
 * Check if the target collides with any asteroids.
 */
export function checkTargetCollision() {
  G.asteroids.forEach((asteroid) => {
    if (Math.hypot(asteroid.x - G.targetX, asteroid.y - G.targetY) < asteroid.radius + targetRadius) {
      if (G.currentLevel === 3) {
        // Decrease health and ensure it doesn't go negative.
        G.rocketHealth -= 15; // Adjust damage as needed for asteroid collision.
        G.rocketHealth = Math.max(G.rocketHealth, 0); // Prevent health from going negative.

        // Play the rocket hit sound.
        console.log("Playing rocketHitSound for asteroid hit...");
        rocketHitSound.currentTime = 0; // Reset to start.
        rocketHitSound.play().catch((err) => console.error("Error playing rocketHitSound:", err));

        // Trigger flashing effect.
        flashTarget();

        console.log(`Rocket Health after asteroid hit: ${G.rocketHealth}`);

        // Check for game over.
        if (G.rocketHealth <= 0) {
          console.log("Game Over triggered by asteroid collision!");
          gameOver();
        }
      } else {
        loseLife(); // For levels 1 and 2, just lose a life.
      }

      asteroid.isDestroyed = true; // Destroy the asteroid after collision.
    }
  });
}
