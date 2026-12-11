// The drawing surface, sized to fill the window.
import { G } from './state.js';

export const canvas = document.getElementById('gameCanvas');
export const ctx = canvas.getContext('2d');

// Resize canvas and re-center target.
export function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  G.targetX = canvas.width / 2;
  G.targetY = canvas.height * 0.55;
}
