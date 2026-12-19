// Starts the game: loads images and sounds, sets up the screen and controls,
// and runs the title screen until the player presses space.
import './cloudsave.js?v=202612200700';   // iCloud saving in the app (first, so a restore happens before anything else).
import { G } from './state.js?v=202612200700';
import { MODE } from './mode.js?v=202612200700';
import { canvas, resizeCanvas } from './canvas.js?v=202612200700';
import { numStars } from './config.js?v=202612200700';
import { levels } from './levels/index.js?v=202612200700';
import { satelliteImage, asteroidImages, targetImage, titleBackgroundImage } from './images.js?v=202612200700';
import { loadImage, checkAllImagesLoaded } from './assets.js?v=202612200700';
import { resolveBackground, levelBackgroundDate, fetchImage} from './backgrounds.js?v=202612200700';
import { unlockTitleMusic } from './audio.js?v=202612200700';
import { animate } from './titleScreen.js?v=202612200700';
import { startNews } from './news.js?v=202612200700';
import { startGameCenter } from './gamecenter.js?v=202612200700';
import { drawTargetNormal } from './player.js?v=202612200700';
import { handleKeyDown, handleKeyUp } from './input.js?v=202612200700';
import { setupTouch } from './touch.js?v=202612200700';
import { openLevelSelect } from './levelSelect.js?v=202612200700';

// Quiet the step-by-step debug messages (they slow phones down).
// The arcade font for scores and prompts (Press Start 2P, SIL Open Font License).
let arcadeFont = Promise.resolve();
try {
  const arcade = new FontFace('Arcade', 'url(assets/fonts/PressStart2P.woff2)');
  arcadeFont = arcade.load().then((f) => document.fonts.add(f)).catch(() => {});
} catch (e) { /* older browsers: falls back to the regular font */ }
// The game's own font, Starhalt Sans (drawn for this game by A Digital Media
// Studio, source in tools/font). Bold is its own family name so canvas code
// can still read the size from ctx.font.
let gameFont = Promise.resolve();
try {
  gameFont = Promise.all([
    ['Starhalt', 'StarhaltSans-Regular'], ['Starhalt Bold', 'StarhaltSans-Bold'],
  ].map(([family, file]) => new FontFace(family, `url(assets/fonts/${file}.woff2)`).load()
    .then((f) => document.fonts.add(f)).catch(() => {})));
} catch (e) { /* older browsers: falls back to the regular font */ }

// Reuse downloaded music on later visits.
// (Also keeps copies of NASA photos so backgrounds load fast on repeat visits.)
if ('serviceWorker' in navigator) {
  try { navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {}); } catch (e) { /* fine without it */ }
}
// Add ?debug to the address to see them.
if (!new URLSearchParams(location.search).has('debug')) console.log = () => {};
else { window.G = G; window.MODE = MODE; } // For poking at the game from the browser console.
if (new URLSearchParams(location.search).has('audio')) G.debugAudio = null; // ?audio: show the music readout.

// Protective onload.
window.addEventListener('load', async function () {

  const params = new URLSearchParams(location.search);
  if (params.has('debug') && params.has('victory')) {
    resizeCanvas();
    window.addEventListener('resize',resizeCanvas);
    const {displayVictoryScreen,preloadVictorySky} = await import('./screens.js?v=202612200700');
    const poster = preloadVictorySky();
    const {paintEarth}=await import('./homecoming.js?v=45');
    const startGlide=performance.now();
    function glide(){
      if(G.gameStarted)return;
      paintEarth(canvas.getContext('2d'),0,null,poster,(performance.now()-startGlide)/1000);
      requestAnimationFrame(glide);
    }
    glide();
    await Promise.all([arcadeFont,gameFont]);
    const play = document.createElement('button');
    play.className = 'victory-next preview-play';
    play.textContent = 'Play victory preview';
    document.body.append(play);
    play.onclick = () => {
      play.remove();
      G.gameStarted=true; G.currentLevel=30; G.shipMark=6; G.score=125000;
      setupTouch();
      document.addEventListener('keydown',handleKeyDown);
      document.addEventListener('keyup',handleKeyUp);
      displayVictoryScreen({preview:true,replay:true,highlights:['HARD MODE UNLOCKED']});
    };
    return;
  }

  satelliteImage.src = 'assets/images/art/hazards/satellite.png';

  // Load all asteroid images.
  for (let i = 1; i <= 3; i++) {
    const img = new Image();
    img.src = `assets/images/art/hazards/rock${i}.png`; // Original STARHALT art.
    img.onload = () => {
      G.imagesLoaded[`asteroid${i}`] = true;
      checkAllImagesLoaded();
    };
    img.onerror = () => {
      console.error(`Failed to load asteroid_${String(i).padStart(3, '0')}.png`);
    };
    asteroidImages.push(img);
  }

  // Load satellite image.
  satelliteImage.onload = () => {
    G.imagesLoaded.satellite = true;
    checkAllImagesLoaded();
  };
  satelliteImage.onerror = () => {
    console.error('Failed to load satellite.png');
  };

  // Start downloading the first two levels' backgrounds right away (each
  // level fetches the one after it while you play).
  levels.slice(0, 2).forEach((_, i) => resolveBackground(levelBackgroundDate(i)));

  // Size the canvas to the window, now and whenever it changes.
  resizeCanvas();
  window.addEventListener('resize', () => {
    resizeCanvas();
  });

  // Rocket image and title screen background.
  loadImage(targetImage, 'assets/images/art/ships/mk1.png', 'target');
  // The title screen shows everything at once: it waits for the photo and
  // the fonts, then fades in as one piece. It never waits more than 1.5 s;
  // anything still on its way then fades in by itself when it arrives.
  // (After the first visit the photo and fonts are saved on the device, so
  // they're ready almost immediately.)
  const upright = window.innerHeight > window.innerWidth;
  Promise.race([
    Promise.all([
      fetchImage('title', titleBackgroundImage, 'titleBackground', upright),
      arcadeFont,
      gameFont,
    ]),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]).then(() => {
    G.titleReady = performance.now();
    // Back from a LEVEL SELECT run: the list opens again (with the next
    // level, or the same one, ready to play).
    let then = '';
    try { then = sessionStorage.getItem('starhalt-then') || ''; sessionStorage.removeItem('starhalt-then'); } catch (e) { /* fine */ }
    if (then.startsWith('levels')) openLevelSelect(parseInt(then.split(':')[1], 10) || 0);
    if (then === 'rush' || then === 'farrush') import('./input.js?v=202612200700').then(({ chooseMenu }) => chooseMenu(then));   // Boss Rush: play again.
    // A World Pack: ?pack=7 (testing link), or PLAY from Game Modes ('pack:7').
    const packWorld = then.startsWith('pack:') ? +then.split(':')[1] : +(new URLSearchParams(location.search).get('pack') || 0);
    if (packWorld) import('./packplay.js?v=202612200700').then(({ playPack }) => playPack(packWorld, +(then.split(':')[2] || 0)));
    // RETRY from Game Over: straight back into flight.
    if (then === 'retry:continue' || then === 'retry:endless') import('./input.js?v=202612200700').then(({ chooseMenu }) => chooseMenu(then === 'retry:endless' ? 'endless' : 'continue'));
    if (then.startsWith('retry:single:')) import('./input.js?v=202612200700').then(({ startRun }) => startRun('single', parseInt(then.split(':')[2], 10) || 1));
  });

  // Blink the "Press Space" prompt.
  setInterval(() => {
    G.blink = !G.blink;
  }, 700); // Toggle every 700ms.

  // Scatter the starfield across the screen.
  for (let i = 0; i < numStars; i++) {
    G.stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.5, // Gentle horizontal drift.
      vy: (Math.random() - 0.5) * 0.5, // Gentle vertical drift.
      baseAlpha: Math.random() * 0.5 + 0.5, // Base brightness.
    });
  }


  // Once the player presses any key or clicks, title music is allowed to play.
  document.addEventListener('keydown', unlockTitleMusic);
  document.addEventListener('click', unlockTitleMusic);

  // Phones: set up touch first, so the very first title frame already uses
  // the phone layout (otherwise the photo drew low for a moment, then jumped).
  setupTouch();

  // Title screen animation.
  G.frameCount = 0;
  animate();
  startNews();   // What's New after an update, and any current event (news.js).
  setTimeout(startGameCenter, 2500);   // Game Center sign-in (app only).

  // Boss starting speeds.
  G.bossSpeedX = Math.random() * 6 + 0.5;
  G.bossSpeedY = Math.random() * 1 + 0.5;

  G.drawTarget = drawTargetNormal;

  // Keyboard controls.
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handleKeyUp);


  console.log('Page loaded!');
});
