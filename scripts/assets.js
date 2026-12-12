// Images the game draws, and tracking when they have loaded.
import { G } from './state.js?v=202612120944';
import { gameLoop } from './gameLoop.js?v=202612120944';
import { asteroidImages, targetImage } from './images.js?v=202612120944';

// Load images.
export function loadImage(img, src, key) {
  img.src = src;
  img.onload = () => {
    G.imagesLoaded[key] = true;
    checkAllImagesLoaded();
  };
  img.onerror = () => {
    console.error(`Failed to load ${key} image.`);
  };
}

// ===========================
// Life Images Initialization
// ===========================
// Initialize lifeImages array with images on game start.
export function initLifeImages() {
  G.lifeImages = new Array(G.lives).fill(targetImage); // Fill array with extra lives icons.
}

// ===========================
// Image Load Completion Check
// ===========================
// Function to check if all images are loaded.
export function checkAllImagesLoaded() {
  const allAsteroidsLoaded = asteroidImages.every((img, index) => G.imagesLoaded[`asteroid${index + 1}`]);
  const allImagesLoaded = allAsteroidsLoaded && G.imagesLoaded.background && G.imagesLoaded.target && G.imagesLoaded.satellite;

  if (allImagesLoaded) {
    initLifeImages(); // Initialize game state including lives.
    requestAnimationFrame(gameLoop);
  }
}
