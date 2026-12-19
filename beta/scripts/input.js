import { loadLevelArt } from './packart.js?v=202612200800';
import { packLevel,lockLoadout,farBosses} from './progress.js?v=202612200800'
import {openHangar,offerGuide} from './hangar.js'
import {placeGalaxy} from './galleryBadge.js'
import {useAbility} from './weapons.js?v=202612200800'
// Keyboard controls.
import { testLevel } from './edition.js?v=202612200800';
import { fireInterval } from './ship.js?v=202612200800';
import { MODE, rushLevels } from './mode.js?v=202612200800';
import { endlessPool } from './runs.js?v=202612200800';
import { openModes } from './modes.js?v=202612200800';
import { pauseKey, pauseTap } from './pause.js?v=202612200800';
import { openGallery } from './galleryOverlay.js?v=202612200800';
import { openPitch } from './pitch.js?v=202612200800';
import { levels, levelAt, packFirstLevel } from './levels/index.js?v=202612200800';
import { G } from './state.js?v=202612200800';
import { resolveBackground, levelBackgroundDate, customPhotoCount, restoreOriginalPhotos } from './backgrounds.js?v=202612200800';
import { stopTitleMusic } from './audio.js?v=202612200800';
import { gameLoop } from './gameLoop.js?v=202612200800';
import { loadLevel, switchLevelMusic } from './levels.js?v=202612200800';
import { fireVictoryLaser } from './screens.js?v=202612200800';
import { savedWorld, routeWorld } from './progress.js?v=202612200800';
import { INTRO, briefing, upgradeSequence, showStory, advanceStory } from './story.js?v=202612200800';
import { firstLevelOfWorld } from './levels/index.js?v=202612200800';
import { showLevelBanner } from './levels.js?v=202612200800';
import { initialsKey } from './scoreboard.js?v=202612200800';
import { fireWeapon } from './weapons.js?v=202612200800';
import { loadTrack } from './levels/music.js?v=202612200800';
import { burstMenu } from './titleScreen.js?v=202612200800';

// ===========================
// Event Handlers
// ===========================
export function handleKeyDown(e) {
  if (G.initials) { e.preventDefault(); initialsKey(e.keyCode); return; } // Entering initials.
  if (G.galleryOpen || G.pitchOpen || G.levelsOpen || G.creditsOpen || G.modesOpen) return;   // A page is on top of the game.
  if (G.gameStarted && pauseKey(e)) return;           // P / Esc, and the pause menu.
  if(G.gameStarted && e.key==='Shift'&&!e.repeat){useAbility();return}
  G.keys[e.keyCode] = true; // Track key state.

  console.log(`Key pressed: ${e.keyCode}`);

  if (G.victoryScreenActive) {
    console.log("Victory screen key handling triggered.");

    if (e.keyCode === 37) { // Left arrow key to adjust laser angle.
      G.laserAngle -= Math.PI / 18; // Decrease angle (10 degrees).
      console.log(`Laser angle adjusted left to ${G.laserAngle}`);
    } else if (e.keyCode === 39) { // Right arrow key to adjust laser angle.
      G.laserAngle += Math.PI / 18; // Increase angle (10 degrees).
      console.log(`Laser angle adjusted right to ${G.laserAngle}`);
    } else if (e.keyCode === 32) { // Spacebar to fire lasers on victory screen.
      e.preventDefault();
      console.log("Spacebar pressed to fire laser.");
      fireVictoryLaser();
    }
    return; // Do not process further if on the victory screen.
  }

  if (G.storyActive && (e.keyCode === 32 || e.keyCode === 13)) { e.preventDefault(); advanceStory(); return; }
  if (!G.gameStarted) {
    // The title menu: up/down pick a choice, Enter or Space bursts it.
    const items = G.menuItems || [];
    if (G.menuBurst) { e.preventDefault(); return; }
    if (e.keyCode === 27 && G.photoAsk) { e.preventDefault(); chooseMenu('back'); return; }
    if (e.keyCode === 38 || e.keyCode === 40) {
      e.preventDefault();
      G.menuSel = ((G.menuSel || 0) + (e.keyCode === 40 ? 1 : -1) + items.length) % Math.max(1, items.length);
    } else if ((e.keyCode === 13 || e.keyCode === 32) && items.length) {
      e.preventDefault();
      chooseMenu(items[G.menuSel || 0].action);
    }
    return;
  }

  if (G.gameOverFlag) {
    console.log("Game over, no input allowed.");
    return;
  }

  if (e.keyCode === 32) { // Spacebar to fire in-game weapon.
    e.preventDefault();
    if (e.repeat) return;   // Holding it down: the steady fire below takes over.
    fireWeapon();
    holdFire();
  }
}

// Holding the space bar fires steadily at the ship's own rate (twice as fast
// with Rapid Fire), not at the keyboard's key-repeat speed, which is slower
// on many computers and starts with a pause.
let holdTimer = null;
function holdFire() {
  clearTimeout(holdTimer);
  const step = () => {
    if (!G.keys[32]) { holdTimer = null; return; }
    if (!G.paused && !G.galleryOpen) fireWeapon();
    holdTimer = setTimeout(step, fireInterval());
  };
  holdTimer = setTimeout(step, fireInterval());
}

// Handle key up events (stop movement).
export function handleKeyUp(e) {
  G.keys[e.keyCode] = false;
}

// Switching away from the window drops any held key (so firing stops).
window.addEventListener('blur', () => { G.keys = {}; });

// Leave the title screen and start level 1 (space bar, or a tap on phones).
// Waits for level 1's background so play never starts on a blank sky
// (LOADING shows meanwhile; gives up waiting after 8 seconds). Levels 2 and 3
// keep downloading in the background while you play level 1.
// A title menu choice: continue at the furthest world, start a new game, or
// (on a test link) start the test level.
export function chooseMenu(action,guided=false) {
  if (G.starting || G.menuBurst) return;
  // Hard mode (from Game Modes): a new game, hard.
  if (action === 'hard') { MODE.hard = true; action = 'new'; }
  // Start New Game when some levels use the player's own gallery photos:
  // ask first whether to keep them or go back to the original photos.
  if (action === 'new' && !G.photoAsk && customPhotoCount() > 0) { G.photoAsk = true; G.menuSel = 0; return; }
  if (action === 'back') { G.photoAsk = false; MODE.hard = false; G.menuSel = 0; return; }
  if(action==='hangar'){openHangar();return}
  if(action==='store'){import('./store.js').then(({openStore})=>openStore());return}
  if(!guided&&['new','keep','restore'].includes(action)&&offerGuide(()=>chooseMenu(action,true)))return;
  if (action === 'photos') { openGallery(); return; }   // The gallery: no burst, the menu stays.
  if (action === 'modes') { openModes(); return; }      // Level Select, Endless, Hard Mode.
  if (action === 'endless') MODE.kind = 'endless';
  if (action === 'rush' || action === 'farrush') { MODE.kind = 'rush'; MODE.hard = false; MODE.far = action === 'farrush' ? farBosses() : null; }
  // The chosen word bursts first; the game starts when the burst is done.
  const i = (G.menuItems || []).findIndex((it) => it.action === action);
  G.charge=0;G.nextCharge=0;G.nextBossMark=0;
  const firstLevel = action === 'continue' ? firstLevelOfWorld(routeWorld() || savedWorld()) : action === 'test' ? testLevel() || 1
    : action === 'endless' ? endlessPool()[0] : MODE.kind === 'rush' ? rushLevels()[0] : 1;
  if (levelAt(firstLevel)) loadTrack(levelAt(firstLevel).music);
  const go = () => {
    if (action === 'continue') G.continueGame = true;
    else if (action === 'new' || action === 'keep' || action === 'restore') G.newGameButton = true;
    if (action === 'restore') restoreOriginalPhotos();
    startGame();
  };
  if (!burstMenu(i, go)) go();
}

// Computers: a mouse click on a title menu word chooses it.
document.addEventListener('click', (e) => {
  if (G.touchMode || G.galleryOpen || G.pitchOpen || G.levelsOpen || G.creditsOpen || G.modesOpen) return;
  const c = document.getElementById('gameCanvas');
  if (!c || e.target !== c) return;
  const box = c.getBoundingClientRect();
  const cx = (e.clientX - box.left) * c.width / box.width, cy = (e.clientY - box.top) * c.height / box.height;
  if (G.storyActive && !G.paused) { advanceStory(); return; }
  if (G.gameStarted) { if(!useAbility(cx,cy))pauseTap(cx, cy); return; }   // The pause button, or the pause menu.
  if (G.starting) return;
  const sr = G.storeRect;
  if (sr && !G.menuBurst && cx > sr.x && cx < sr.x + sr.w && cy > sr.y && cy < sr.y + sr.h) { openPitch(); return; }
  const hit = (G.menuRects || []).find((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h);
  if (hit) chooseMenu(G.menuItems[hit.i].action);
});

// A World Pack, played on its own: from where you left off, or from a level
// picked in LEVEL SELECT.
export function startPack(world = 7, level = 0) {
  if (G.starting || G.gameStarted) return;
  MODE.kind = 'pack'; MODE.hard = false; MODE.pack = world;
  const first = G.packStart = level || packLevel(world);
  if (levelAt(first)) loadTrack(levelAt(first).music);
  startGame();
}

// One level from LEVEL SELECT ('single', with its number).
export function startRun(kind, level) {
  if (G.starting || G.gameStarted) return;
  MODE.kind = kind; MODE.hard = false;
  G.pickLevel = level;
  if (levelAt(level)) loadTrack(levelAt(level).music);
  startGame();
}

export async function startGame() {
  if (G.starting) return;
  G.starting = true;
  placeGalaxy(null,null,0);
  G.loading = true;
  G.photoAsk = false;
  // Where to start: a new game at level 1, or continue at the start of the
  // furthest world reached. (Testing shortcut: ?level=6 starts on level 6.)
  const pick = testLevel();
  // Start: a tap begins a new game at level 1 (or, on a test link, that
  // level); Continue picks up at the furthest world; New Game on a test link
  // starts over at level 1.
  G.newGame = !G.continueGame && (!pick || !!G.newGameButton);
  const world = G.continueGame ? (routeWorld() || savedWorld()) : 1;
  if (G.newGame && pick) {
    const url = new URL(location.href); url.searchParams.delete('level');
    history.replaceState(null, '', url.toString());
  }
  // New Game always means level 1, even on a test link.
  let first = G.newGame ? 1 : G.continueGame ? firstLevelOfWorld(world) : pick >= 1 && pick <= levels.length ? pick : 1;
  if (MODE.kind === 'single') first = G.pickLevel || 1;
  if (MODE.kind === 'endless') { MODE.wave = 1; first = endlessPool()[0]; }
  if (MODE.kind === 'rush') { first = rushLevels()[0]; MODE.rushTime = 0; G.lives = 5; G.lifeImages = new Array(5).fill(G.lifeImages[0] || true); }
  if (MODE.kind === 'pack') { first = G.packStart || packFirstLevel(MODE.pack || 7); G.lives = 5; G.lifeImages = new Array(5).fill(G.lifeImages[0] || true); }
  if (MODE.kind !== 'story') G.newGame = false;
  lockLoadout(first);
  G.shipMark = MODE.fixed || levelAt(first).world;
  G.score = 0;
  if (G.continueGame && world > 1) { G.lives = Math.min(5, 3 + world - 1); G.lifeImages = new Array(G.lives).fill(G.lifeImages[0]); }
  // One level from LEVEL SELECT: the same lives Continue would give for that world.
  if (MODE.kind === 'single') { G.lives = Math.min(5, 3 + levels[first - 1].world - 1); G.lifeImages = new Array(G.lives).fill(G.lifeImages[0]); }
  // Swap title music for level music right now, during the tap.
  // The first board's photo and whole music track arrive before it starts
  // (never more than 8 s), so the music can't run out partway.
  const cinematic = G.newGame && first === 1 && !MODE.hard;
  if (cinematic) stopTitleMusic();
  const opening = cinematic ? playNightfallIntro().catch(() => false) : false;
  await Promise.race([
    Promise.all([resolveBackground(levelBackgroundDate(first - 1)), loadTrack(levelAt(first).music), loadLevelArt(first, levelAt(first))]),
    new Promise((resolve) => setTimeout(resolve, first > 30 ? 14000 : 8000)),
  ]);
  if (cinematic) await opening;
  stopTitleMusic();
  switchLevelMusic(first);
  G.loading = false;

  loadLevel(first);
  G.gameStarted = true;

  // Story first: the opening for a new game, the world briefing when continuing.
  if(!G.newGame && !G.continueGame && pick===first && first>1 && first%5===1 && new URLSearchParams(location.search).has('arrival')){
    G.levelAdvancing=true;
    showStory(upgradeSequence(G.shipMark),()=>{G.levelAdvancing=false;G.spawnHoldUntil=performance.now()+1500;showLevelBanner(first)});
  } else if (G.newGame || G.continueGame) {
    const pages = first === 1 ? [...INTRO, briefing(1)] : [briefing(world)];
    G.levelAdvancing = true;
    G.levelTextDisplayTime = 0;
    showStory(pages, () => {
      G.levelAdvancing = false;
      G.spawnHoldUntil=performance.now()+1500;
      showLevelBanner(first);
    });
  }

  if (G.starsAnimationFrameId !== null) {
    cancelAnimationFrame(G.starsAnimationFrameId);
    G.starsAnimationFrameId = null;
  }

  requestAnimationFrame(gameLoop);
  if (!G.loopWatch) {
    G.loopWatch = setInterval(() => {
      if (!G.gameStarted || G.isGameOver || G.victoryScreenActive || document.hidden) return;
      if (performance.now() - (G.lastLoopTime || 0) > 700) {
        G.lastLoopStamp = null;
        requestAnimationFrame(gameLoop);
      }
    }, 500);
  }
}

// Only invoked on a fresh normal campaign. No video request on the title screen.
function playNightfallIntro() {
  return new Promise(resolve => {
    const host = document.createElement('div');
    const movie = document.createElement('video');
    const sound = document.createElement('button');
    const score = document.createElement('audio');
    const skip = document.createElement('button');
    const oldFocus = document.activeElement;
    let done = false, last = 0, progress = performance.now(), watchdog;
    let audible = true, running = false, attempt = 0;
    function align() {
      if (running && audible && score.readyState && Math.abs(score.currentTime-movie.currentTime) > .2)
        score.currentTime = movie.currentTime;
    }
    function pauseScore() {
      attempt++;
      score.pause();
    }
    function startScore() {
      if (done || !audible || document.hidden) return;
      const id = ++attempt;
      align();
      score.play().catch(() => {
        if (done || id !== attempt) return;
        audible = false;
        sound.textContent = 'Enable sound';
      });
    }
    movie.onplaying = () => {
      running = true;
      startScore();
    };
    movie.onpause = movie.onwaiting = movie.onseeking = () => {
      running = false;
      pauseScore();
    };
    movie.ontimeupdate = score.onloadedmetadata = align;
    score.preload = 'auto';
    score.volume = 1;
    score.src = new URL('../assets/world1/STARHALT-Finale-Louder.m4a',import.meta.url).href;
    function finish(ok) {
      if (done) return;
      done = true;
      movie.onplaying = movie.onpause = movie.onwaiting = movie.onseeking = null;
      movie.ontimeupdate = score.onloadedmetadata = null;
      pauseScore();
      score.removeAttribute('src');
      score.load();
      clearInterval(watchdog);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('keydown', key, true);
      movie.onerror = movie.onended = null;
      movie.pause();
      movie.removeAttribute('src');
      movie.load();
      host.remove();
      if (oldFocus?.isConnected) oldFocus.focus({preventScroll:true});
      resolve(ok);
    }
    function play() {
      try { movie.play()?.catch(() => { if (!document.hidden) finish(false); }); }
      catch { finish(false); }
    }
    function visibility() {
      progress = performance.now();
      if (document.hidden) { running = false; pauseScore(); movie.pause(); }
      else play();
    }
    function key(e) {
      e.stopImmediatePropagation();
      if (e.target === sound && e.key !== 'Escape') return;
      if (['Escape','Enter',' '].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) finish(true);
      }
    }
    host.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#000;touch-action:none';
    movie.style.cssText='display:block;width:100%;height:100%;object-fit:contain;pointer-events:none';
    movie.muted = movie.defaultMuted = movie.playsInline = true;
    movie.setAttribute('playsinline','');
    movie.setAttribute('muted','');
    movie.disablePictureInPicture = true;
    skip.type='button';
    skip.textContent='Skip intro';
    skip.style.cssText='position:absolute;right:16px;bottom:calc(12px + env(safe-area-inset-bottom));min-height:44px;padding:0 18px;border:1px solid #8deaff88;border-radius:24px;background:#061124cb;color:#cbf5ff;font:600 15px system-ui;touch-action:manipulation';
    skip.onclick=e=>{e.stopPropagation();finish(true)};
    for(const name of ['touchstart','touchend','pointerdown','pointerup','click'])host.addEventListener(name,e=>e.stopPropagation());
    sound.type = 'button';
    sound.style.cssText = skip.style.cssText.replace('right:16px','left:16px');
    sound.textContent = 'Mute';
    sound.onclick = e => {
      e.stopPropagation();
      audible = !audible;
      sound.textContent = audible ? 'Mute' : 'Enable sound';
      if (!audible) pauseScore();
      else if (running) startScore();
    };
    host.append(movie,sound,skip);
    document.body.append(host);
    skip.focus({preventScroll:true});
    window.addEventListener('keydown',key,true);
    document.addEventListener('visibilitychange',visibility);
    movie.onerror=()=>finish(false);
    movie.onended=()=>finish(true);
    watchdog=setInterval(()=>{
      if(document.hidden)return;
      if(movie.currentTime>last+.03){last=movie.currentTime;progress=performance.now();}
      else if(performance.now()-progress>6000)finish(false);
    },500);
    movie.src=new URL('../assets/world1/STARHALT-Nightfall-Silent.mp4',import.meta.url).href;
    visibility();
  });
}
