// The story: an opening, a short briefing before each world, and an ending.
// Shown as pages over the game (which pauses its spawning); tap or press
// space to move on, or it moves on by itself after a while.
import { G } from './state.js?v=202612120830';
import { canvas, ctx } from './canvas.js?v=202612120830';
import { worlds } from './levels/index.js?v=202612120830';

export const INTRO = [
  { title: 'YEAR 2091', text: 'A surge of gravity from a distant black hole has torn the solar system loose.' },
  { title: 'EARTH IN DANGER', text: 'Asteroids, dead satellites and worse are falling toward home. One ship stands in the way.' },
];
export const ENDING = [
  { title: 'THE SURGE IS OVER', text: 'The black hole is quiet, and the debris drifts harmlessly by. Earth is safe.' },
  { title: 'THANK YOU, DEFENDER', text: 'Every rock, every satellite, every storm. You held the line.' },
];
export const briefing = (world) => {
  const w = worlds[world - 1];
  return { title: `WORLD ${world}: ${w.name}`, text: w.briefing };
};

// Show pages one after another, then call done().
export function showStory(pages, done) {
  G.storyActive = { pages, i: 0, shownAt: performance.now(), done };
}

export function advanceStory() {
  const s = G.storyActive;
  if (!s) return false;
  if (performance.now() - s.shownAt < 400) return true; // Ignore a double tap.
  s.i++;
  s.shownAt = performance.now();
  if (s.i >= s.pages.length) {
    G.storyActive = null;
    if (s.done) s.done();
  }
  return true;
}

// Wrap text to fit a width.
function wrap(text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

export function drawStory() {
  const s = G.storyActive;
  if (!s) return;
  const page = s.pages[s.i];
  const age = (performance.now() - s.shownAt) / 1000;
  // Waits for the player: nothing moves on until they tap or press a key.
  const fade = Math.min(1, age / 0.5);
  const W = canvas.width, H = canvas.height;

  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 10, ${0.72 * fade})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = fade;
  ctx.textAlign = 'center';

  // Title in the game's font and colors.
  let size = Math.min(72, W / 11);
  ctx.font = `${size}px "Nasalization", sans-serif`;
  while (ctx.measureText(page.title).width > W * 0.9 && size > 24) { size -= 2; ctx.font = `${size}px "Nasalization", sans-serif`; }
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#22e4ff'); g.addColorStop(0.5, '#ff3df2'); g.addColorStop(1, '#ffe14d');
  ctx.fillStyle = g;
  ctx.fillText(page.title, W / 2, H * 0.4);

  // The text, typed out letter by letter.
  ctx.font = `${Math.min(40, W / 20)}px sans-serif`;
  ctx.fillStyle = '#ffffff';
  const shown = page.text.slice(0, Math.floor(age * 45));
  wrap(shown, W * 0.82).forEach((line, i) => ctx.fillText(line, W / 2, H * 0.4 + 80 + i * 52));

  // Prompt.
  if (age > 1.2 && Math.floor(age * 2) % 2 === 0) {
    ctx.font = `${Math.min(30, W / 26)}px "Nasalization", sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText(G.touchMode ? 'TAP TO CONTINUE' : 'PRESS SPACE TO CONTINUE', W / 2, H * 0.78);
  }
  ctx.restore();
}
