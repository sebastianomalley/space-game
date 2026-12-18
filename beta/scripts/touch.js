import {useAbility} from './weapons.js?v=202612191900'
// Touch controls for phones and tablets.
// Drag anywhere on the screen and the rocket follows your finger's movement
// (so your finger never covers it), while the laser fires on its own.
// On the victory screen, tap to fire a laser toward where you tapped; hold to
// keep firing and drag to sweep it left and right.
import { G } from './state.js?v=202612191900';
import { jetFactor } from './boosts.js';
import { canvas } from './canvas.js?v=202612191900';
import { targetRadius } from './config.js?v=202612191900';
import { levels, isBossLevel } from './levels/index.js?v=202612191900';
import { decks, stingDeck, SILENT } from './levels/music.js?v=202612191900';
import { fadeMusic } from './sfx.js?v=202612191900';
import { unlockTitleMusic } from './audio.js?v=202612191900';
import { startGame, chooseMenu } from './input.js?v=202612191900';
import { shipBounds } from './player.js?v=202612191900';
import { pauseTap } from './pause.js?v=202612191900';
import { openGallery } from './galleryOverlay.js?v=202612191900';
import { openPitch } from './pitch.js?v=202612191900';
import { fireWeapon } from './weapons.js?v=202612191900';
import { fireVictoryLaser } from './screens.js?v=202612191900';
import { fireInterval } from './ship.js?v=202612191900';
import { advanceStory } from './story.js?v=202612191900';
import { initialsTap } from './scoreboard.js?v=202612191900';
import * as sounds from './sounds.js?v=202612191900';

const AUTO_FIRE_MS = 150; // Time between automatic shots.

// Sound gets switched on by the first tap (phones only allow it then).
let primed = false;
// For taps on the menus drawn over the game (level select, credits): those
// taps don't reach the game screen, so they switch the sound on here.
export function primeAll() {
  if (primed || !G.touchMode) return;
  primed = true; unlockTitleMusic(); primeSounds();
  G.soundReady = true;
}

export function setupTouch() {
  // A phone or tablet: a touch-only screen, or any touchscreen at all.
  const touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!touch) return;
  G.touchMode = true;

  let owner=null,tap=null
  const canCast=()=>G.mission?.world!==5&&G.gameStarted&&G.charge>=1&&!G.coach&&!G.storyActive&&!G.paused&&!G.initials&&!G.galleryOpen&&!G.levelAdvancing&&!G.victoryScreenActive&&!G.wreck&&!G.gameOverFlag&&!G.isGameOver&&!G.celebration
  // Suppress scrolling on the play surface only. Keep menus and sheets scrollable.
  const blockPan=e=>{if(G.gameStarted&&!G.paused&&!G.galleryOpen&&e.cancelable)e.preventDefault()}
  canvas.addEventListener('touchstart',blockPan,{passive:false})
  canvas.addEventListener('touchmove',blockPan,{passive:false})
  let dragging = false, lastX = 0, lastY = 0;
  let victoryHold = null;

  // Victory screen: aim at the finger's left/right position.
  const aimAt = (clientX) => {
    const x = clientX * G.viewScale;
    const aim = Math.max(-0.985, Math.min(0.985, (x - canvas.width / 2) / (canvas.width * 0.45)));
    G.laserAngle = Math.asin(aim);
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const rect=canvas.getBoundingClientRect()
    if(useAbility((e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height))return
    if(owner!==null&&owner!==e.pointerId){
      if(dragging&&canCast()){tap=null;useAbility()}
      return
    }
    owner=e.pointerId
    try{canvas.setPointerCapture(owner)}catch{}
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    if (G.initials) {   // Entering initials: taps go to the arrows and OK.
      const box = canvas.getBoundingClientRect();
      initialsTap((e.clientX - box.left) * canvas.width / box.width, (e.clientY - box.top) * canvas.height / box.height);
      return;
    }
    if (!G.gameStarted && performance.now() < 1200) return;   // Just loaded: ignore stray taps.
    if (!primed) {
      primed = true;
      if (!G.victoryScreenActive) { unlockTitleMusic(); primeSounds(); }
      // On the title screen, the first tap just turns the sound on (so the
      // title music gets to play); the next tap starts the game.
      if (!G.gameStarted && !G.victoryScreenActive) {
        G.soundReady = true;
        // A first tap on the full game button opens it too (not just the sound).
        const b = canvas.getBoundingClientRect(), sr = G.storeRect;
        const tx = (e.clientX - b.left) * canvas.width / b.width, ty = (e.clientY - b.top) * canvas.height / b.height;
        if (sr && tx > sr.x && tx < sr.x + sr.w && ty > sr.y && ty < sr.y + sr.h) openPitch();
        return;
      }
    }
    if (G.victoryScreenActive) {
      aimAt(e.clientX);
      G.lastFireTime = 0; // A tap always fires right away.
      fireVictoryLaser();
      clearInterval(victoryHold);
      victoryHold = setInterval(fireVictoryLaser, 200); // Holding keeps firing.
      return;
    }
    const box = canvas.getBoundingClientRect();
    const cx = (e.clientX - box.left) * canvas.width / box.width, cy = (e.clientY - box.top) * canvas.height / box.height;
    if (G.gameStarted && pauseTap(cx, cy)) { dragging = false; return; }   // Pause button, or the pause menu.
    if (G.storyActive) { advanceStory(); return; }
    tap=canCast()?{x:e.clientX,y:e.clientY,time:performance.now()}:null
    if (!G.gameStarted && !G.starting && !G.victoryScreenActive) {
      // The full game button opens the page about the App Store version.
      const sr = G.storeRect;
      if (sr && !G.menuBurst && cx > sr.x && cx < sr.x + sr.w && cy > sr.y && cy < sr.y + sr.h) { openPitch(); return; }
      // The title menu: only a tap on one of its words starts anything.
      const hit = (G.menuRects || []).find((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h);
      if (!hit) return;
      G.menuSel = hit.i;
      chooseMenu(G.menuItems[hit.i].action);
    }
  }, { passive: false });

  canvas.addEventListener('pointermove', (e) => {
    if(e.pointerId!==owner)return
    if (!dragging) return;
    e.preventDefault();
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>9)tap=null
    // A central drag reaches either edge without starting a system swipe.
    const gain=G.victoryScreenActive?1:1.22
    const dx = (e.clientX - lastX) * G.viewScale * gain;
    const dy = (e.clientY - lastY) * G.viewScale;
    lastX = e.clientX; lastY = e.clientY;

    if (G.victoryScreenActive) {
      // After the lap, dragging flies the ship (left/right and forward/back).
      if (G.victoryShip) { G.victoryShip.tx += dx; G.victoryShip.ty += dy; }
      return;
    }
    if (G.storyActive || G.celebration || G.galleryOpen || G.wreck || !G.gameStarted || G.paused || G.gameOverFlag || G.rocketFrozen) return;

    // Stay between the top display and, on boss levels, the NASA bar.
    const { top, bottom } = shipBounds();
    const slow = G.slowFactor || 1; // Nebula clouds slow the engines.
    G.targetX = Math.min(canvas.width, Math.max(0, G.targetX + dx * slow * jetFactor(true)));
    G.targetY = Math.min(bottom, Math.max(top, G.targetY + dy * slow * jetFactor(true)));
  }, { passive: false });

  const end=e=>{
    if(e?.pointerId!=null&&e.pointerId!==owner)return
    const fire=tap&&e?.type==='pointerup'&&performance.now()-tap.time<230&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=9
    owner=null;tap=null;dragging=false;clearInterval(victoryHold);victoryHold=null
    if(fire&&canCast())useAbility()
  }
  canvas.addEventListener('pointerup',end);
  canvas.addEventListener('lostpointercapture',end);
  window.addEventListener('blur',end);
  canvas.addEventListener('pointercancel', end);

  // Constant fire while playing.
  // Fire rate depends on the ship's Mark and the Rapid Fire power-up.
  const autoFire = () => {
    if (!document.hidden && !G.paused && !G.galleryOpen && !G.victoryScreenActive && !G.storyActive && G.gameStarted && !G.gameOverFlag && !G.isGameOver) fireWeapon();
    setTimeout(autoFire, fireInterval());
  };
  setTimeout(autoFire, AUTO_FIRE_MS);
}

// iPhones only let a page play a sound that was first started by a tap.
// On the first tap, start every sound silently and stop it right away so the
// game can play them later.
function primeSounds() {
  // iPhones only let a player play later if it has been started once during
  // a tap. Each player is started here on a tenth of a second of silence
  // (never its real track, so nothing can be heard), then given its track
  // back. The title music is left alone: it's starting for real.
  const all = [...Object.values(sounds), ...decks, stingDeck];
  all.forEach((a) => {
    if (!(a instanceof HTMLMediaElement) || a === sounds.titleMusic || a === G.gameMusic || !a.paused) return;
    const real = a.getAttribute('src') ? a.src : '';
    a.muted = true;
    a.src = SILENT;
    const p = a.play();
    const done = () => {
      if (a === G.gameMusic) return;   // Taken over by the game meanwhile: leave it be.
      a.pause();
      a.muted = false;
      if (real) { a.src = real; try { a.load(); } catch (e) { /* fine */ } }
      fadeMusic(a, 1, 0);
    };
    if (p && p.then) p.then(done, done); else done();
  });
}
