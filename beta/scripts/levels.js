import { loadLevelArt } from './packart.js?v=202612200700';
import {MARK_NAMES} from './ship.js?v=202612200700'
import {beginMission} from './missions.js'
import {beginW7} from './w7.js?v=202612200700'
import {beginW10} from './w10.js?v=202612200700'
import {beginW11} from './w11.js?v=202612200700'
import {beginW12} from './w12.js?v=202612200700'
import {beginW9} from './w9.js?v=202612200700'
import {beginW8} from './w8.js?v=202612200700'
// Starting each level: background, boss, music and the "Level N" banner.
import { fadeMusic, musicLevel, audioState } from './sfx.js?v=202612200700';
import { G } from './state.js?v=202612200700';
import { preloadVictorySky } from './screens.js?v=202612200700';
import { fetchImage, levelBackgroundDate, resolveBackground } from './backgrounds.js?v=202612200700';
import { prepareNear } from './nearEarth.js?v=202612200700';
import { spawnBossAsteroid } from './boss.js?v=202612200700';
import { bossLightningDelay, maxRocketHealth } from './config.js?v=202612200700';
import { showLevelText } from './hud.js?v=202612200700';
import { backgroundImage } from './images.js?v=202612200700';
import { endlessSky } from './skies.js?v=202612200700';
import { decks, stingDeck, music, prefetchTrack, trackSrc } from './levels/music.js?v=202612200700';
import { titleMusic, victoryMusic, levelUpSounds } from './sounds.js?v=202612200700';
import { resetHazards } from './hazards.js?v=202612200700';
import { resetPowerups } from './powerups.js?v=202612200700';
import { createExplosion } from './effects.js?v=202612200700';
import { levels, levelConfig, isFinalLevel, levelAt } from './levels/index.js?v=202612200700';
import { MODE, WAVE_SECONDS, rushAt, rushName } from './mode.js?v=202612200700';
import { savePackLevel, saveLevelReached } from './progress.js?v=202612200700';

// ===========================
// Level Loading Function
// ===========================
export async function loadLevel(level) {
  const settings = levelConfig(level);
  G.currentLevel = level;
  G.engineDamage=null;
  beginMission(level,MODE.kind==='endless');
  beginW12(level);   // World 12's.
  beginW11(level);   // World 11's.
  beginW10(level);   // World 10's.
  beginW9(level);   // World 9's.
  beginW8(level);   // World 8's.
  beginW7(level);   // World 7's rules (no-op elsewhere).
  G.packBrief = settings.brief && !G.mission ? { mission: settings.title, goal: settings.briefGoal || 'Scan with the probe  ·  destroy what it finds', brief: settings.brief } : null;
  G.targetAsteroids = settings.goal ? (settings.goal.destroy || 0) : 1; // Boss levels: the boss.
  G.surviveLeft = settings.goal && settings.goal.survive ? settings.goal.survive : 0;
  G.asteroidsDestroyed = 0; // Reset asteroid destruction count.
  G.asteroids.forEach((a) => createExplosion(a.x, a.y, a.radius, 8, 6)); // Leftovers sparkle away.
  G.asteroids = []; // Clear existing asteroids.
  G.spawnHoldUntil = performance.now() + 1500; // A clear moment before things start falling.
  G.enemyShots = [];
  G.bossProjectiles = [];
  G.showerTimer = settings.showerEvery || 0;
  G.cometTimer = settings.cometEvery || 0;
  G.maxAsteroidsOnScreen = settings.maxOnScreen || 50;
  G.bgSpeed = settings.boss ? 0.25 : 1; // Background drifts slower during boss fights.

  // Switch the music right away (before the background loads), with a quick
  // crossfade: the old track fades out as the new one fades in.
  switchLevelMusic(level);
  // Get the next boards' music (and the boss-win fanfare) downloading now, so
  // each one starts the moment its board begins.
  [level + 1, level + 2].forEach((n) => { if (levelAt(n)) prefetchTrack(levelAt(n).music); });
  if (levelAt(level + 1) && levelAt(level + 1).boss) prefetchTrack(music.win);
  // And load the next board's track (if it's different) into the idle player.
  const nextUrl = levelAt(level + 1) && levelAt(level + 1).music;
  if (nextUrl && nextUrl !== settings.music) {
    setTimeout(() => {
      const idle = decks.find((d) => d !== G.gameMusic && d.paused);
      if (idle && idle.track !== nextUrl) { idle.src = trackSrc(nextUrl); idle.track = nextUrl; idle.preload = 'auto'; try { idle.load(); } catch (e) { /* fine */ } }
    }, 2500);
  }

  G.shipMark = MODE.fixed || settings.world || 1; // Each world's ship.
  G.levelHitFree = true; // Bonus if you clear it without getting hit.
  G.levelLivesStart = G.lives; // For the level's medal.
  G.levelScoreStart = G.score || 0; // RESTART MISSION goes back to it.
  if (MODE.kind === 'pack') savePackLevel(level);   // RETRY, and the next visit, start here.
  if (MODE.kind === 'story') saveLevelReached(level);   // Opens it in LEVEL SELECT.
  resetHazards();
  resetPowerups(false);
  // The level's photo first, so the board appears all at once: the photo,
  // then the banner, then the asteroids. (Usually already downloaded, since
  // the next level's is fetched while you play; never waits more than 5 s.)
  if (settings.skyId) {
    await Promise.race([
      fetchImage(levelBackgroundDate(settings.skyId - 1), backgroundImage, 'background'),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
  }
  // And its pictures (usually here already), so nothing shows up as an empty outline.
  await Promise.race([loadLevelArt(level, settings), new Promise((resolve) => setTimeout(resolve, 10000))]);
  if (G.currentLevel !== level) return;
  const after = levelAt(level + 1); if (after) setTimeout(() => { if (G.currentLevel === level) loadLevelArt(level + 1, after); }, 3000);
  G.spawnHoldUntil = performance.now() + 1500; // A clear moment before things start falling.
  // Coming from the level before (not a boss board, not the first level of
  // a game): the level-up chime, along with the banner. The music keeps
  // playing at its normal loudness underneath.
  if (G.levelUpSting) {
    G.levelUpSting = false;
    // First time finishing level 1: a one-time tip about level photos.
    if (level === 2) {
      let seen = true;
      try { seen = !!localStorage.getItem('starhalt-tip-photo'); localStorage.setItem('starhalt-tip-photo', '1'); } catch (e) { /* fine */ }
    }
    const chime = !settings.boss && levelUpSounds[(settings.world || 1) - 1];
    if (chime) { chime.volume=.23;chime.currentTime=0;chime.play(); }
  }
  if(!G.storyActive)showLevelBanner(level);
  // Start downloading the next level's background now.
  if (levelAt(level + 1)) resolveBackground(levelBackgroundDate(level));
  if (level < 5 && levelBackgroundDate(level) === level + 1) setTimeout(() => { if (G.currentLevel === level) prepareNear(level + 1); }, 6000);

  // Boss level logic.
  if (settings.boss) {
    G.rocketHealth = maxRocketHealth; // Full health for every boss.
    spawnBossAsteroid();
    if (isFinalLevel(level)) preloadVictorySky(); // Get the victory sky ready.

    // Ensure bossLightningReady is false, initially.
    G.bossLightningReady = false;
    G.bossFireCooldown = 0;

    // Introduce a delay before allowing the boss to attack.
    setTimeout(() => {
      G.bossLightningReady = true;
    }, bossLightningDelay); // 5 seconds delay.
  } else {
    G.bossAsteroid = null;
  }
}

// The banner: level number, then the goal or the boss's name.
export function showLevelBanner(level) {
  // (No 'MARK N EQUIPPED' note: you can see which ship you're flying.)
  const settings = levelConfig(level);
  if (MODE.kind === 'endless') { 
    const id = levelBackgroundDate(level - 1), sky = typeof id === 'string' && endlessSky(MODE.wave);   // An extra sky: say which.
    showLevelText(`WAVE ${MODE.wave}`, sky && sky.id === id ? `${sky.open || !/^pack-/.test(id) ? 'Space Gallery' : 'Sky Pack preview'}  ·  ${sky.name}` : `Survive ${WAVE_SECONDS} seconds`); return;
  }
  const mb=G.mission||G.packBrief
  if(mb){
    // Mission levels open with a briefing. Nothing comes at you while it's up:
    // read it, then tap (or wait) to start.
    showLevelText(mb.mission,mb.goal+(mb.world===1?'  ·  in a row scores more':''),99999)
    const hold=performance.now()+12000
    G.briefing=true;G.spawnHoldUntil=hold;G.safeUntil=hold;G.asteroids=[];G.laserPositions=[]
    // The first time: taps do nothing until there's been time to read.
    // Seen before (a retry, a restart, a replay): tap to start right away.
    let seen={};try{seen=JSON.parse(localStorage.getItem('starhalt-briefs'))||{}}catch(e){}
    G.briefingReadyAt=performance.now()+(seen[level]?0:3500)
    if(!seen[level]){seen[level]=1;try{localStorage.setItem('starhalt-briefs',JSON.stringify(seen))}catch(e){}}
    G.targetY=G.prevShipY=document.getElementById('gameCanvas').height*(mb.world===3?.7:.8)   // The ship waits below the text (above the station on World 3).
    return
  }   // (Long enough to read the briefing.)   // (A hint that rescue streaks pay more.)
  // Bosses are announced by name, not as a numbered level.
  if (settings.boss) { showLevelText(settings.bossName.toUpperCase(), MODE.kind === 'rush' ? `${rushName()} · ${rushAt(level)}` : `WORLD ${settings.world} BOSS`); return; }
  // World Pack levels have names and their own goals.
  if (settings.sub) { showLevelText(settings.title, settings.sub); return; }
  if (settings.w7) {
    const n = settings.goal.destroy, sub = settings.w7 === 'kites' ? `Shoot ${n} Kite scouts` : settings.w7 === 'veils' ? `Destroy ${n} Veils  ·  a Prism shows them` : `Survive ${settings.goal.survive} seconds  ·  vents push, never hurt`;
    showLevelText(settings.title, sub); return;
  }
  const goal = settings.boss ? `BOSS: ${settings.bossName}`
    : settings.goal.survive ? `Survive ${settings.goal.survive} seconds${settings.hint ? '  ·  ' + settings.hint : ''}`
    : `Destroy ${settings.goal.destroy}`;
  showLevelText(`Level ${level}`, goal);
}

// Crossfade from the current level's music to this level's. Levels that
// share a track keep it playing without a break.
// A short, non-looping piece (the boss-win fanfare) on the free player,
// while the level music fades out. Level music resumes at the next level.
export function playSting(url) {
  const previous = G.gameMusic;
  const d = stingDeck;
  if (previous) {
    fadeMusic(previous, 0, 600);
    setTimeout(() => { if (previous !== G.gameMusic) { previous.pause(); previous.currentTime = 0; } }, 650);
  }
  G.musicHold = true;   // Don't let the keep-playing check restart anything.
  if (d.track !== url) { d.src = trackSrc(url); d.track = url; }
  try { d.currentTime = 0; } catch (e) { /* not loaded yet */ }
  d.loop = false; d.muted = false;
  G.gameMusic = d;
  fadeMusic(d, 1, 0);
  d.play().catch(() => {});
}

export function switchLevelMusic(level) {
  G.musicHold = false;
  const settings = levelConfig(level);
  const url = settings.music;
  if (!url) {
    console.warn(`Music for level ${level} is missing or undefined.`);
    return;
  }
  const previous = G.gameMusic;
  if (previous && previous.track === url) {
    // Same track (even if it's still loading): keep it, never start a second copy.
    if (previous.paused) previous.play().catch(() => {});
    if (!previous._fadeTimer) fadeMusic(previous, 1, 300);
    return;
  }

  // Use the player that already has this track loaded if there is one;
  // otherwise the one that isn't playing, so the old one can fade out.
  const next = decks.find((dk) => dk.track === url && dk !== previous) || (previous === decks[0] ? decks[1] : decks[0]);
  // A crossfade: the old track fades under the new one. Into a boss it's
  // quick, and the boss track is already at full energy.
  const quick = !!settings.boss;
  const outMs = quick ? 600 : 1800, inMs = quick ? 250 : 900;
  if (previous) {
    fadeMusic(previous, 0, outMs);
    setTimeout(() => {
      if (previous !== G.gameMusic) {
        previous.pause(); previous.currentTime = 0;
        // Load the next board's track into this now-idle player, so the next
        // switch can start instantly.
        const upcoming = levelAt(level + 1) && levelAt(level + 1).music;
        if (upcoming && upcoming !== url && previous.track !== upcoming) {
          previous.src = trackSrc(upcoming); previous.track = upcoming; previous.preload = 'auto';
          try { previous.load(); } catch (e) { /* fine */ }
        }
      }
    }, outMs + 100);
  }

  const start = settings.musicStart || 0;
  if (next.track !== url) {
    // "#t=5" starts the track 5 seconds in, even before it has loaded.
    next.src = start ? `${trackSrc(url)}#t=${start}` : trackSrc(url);
    next.track = url;
  } else {
    try { next.currentTime = start; } catch (e) { /* not ready yet */ }
  }
  // Some browsers ignore "#t=": jump there once it's actually playing.
  if (start) {
    next.addEventListener('playing', () => {
      if (next.track === url && next.currentTime < start - 0.3) { try { next.currentTime = start; } catch (e) {} }
    }, { once: true });
  }
  next.loop = true;
  next.muted = false;
  G.gameMusic = next;
  fadeMusic(next, 0, 0);
  next.play().catch((err) => console.error("Error playing game music:", err));
  fadeMusic(next, 1, inMs);
  // Safety: make sure it ends up at full volume even if a fade got stuck.
  setTimeout(() => { if (G.gameMusic === next) fadeMusic(next, 1, 0); }, inMs + 400);
}

// Called every couple of seconds: if the music that should be playing
// isn't (the phone stopped it, or a switch failed), put it right.
export function checkLevelMusic() {
  if (!G.gameStarted || G.paused || G.isGameOver || G.musicHold || G.victoryScreenActive || G.celebration) return;
  const want = levelConfig(G.currentLevel).music;
  const m = G.gameMusic;
  if (!m || m.track !== want) { switchLevelMusic(G.currentLevel); return; }
  if (m.paused) m.play().catch(() => {});
  if (!m._fadeTimer && musicLevel(m) < 0.95) fadeMusic(m, 1, 300);   // Stuck quiet: bring it back.
  // Stuck at the same spot while "playing" (the phone stalled it): only
  // judged from samples at least 1.5 seconds apart, so several checks in a
  // row (one tap fires three events) can never look like a stall. A track
  // that's still downloading isn't stuck either.
  const now = performance.now(), t = m.currentTime;
  if (now - (m._sampleAt || 0) >= 1500) {
    const moved = Math.abs(t - (m._lastT ?? -1)) >= 0.05;
    m._stuck = (!m.paused && m.readyState >= 3 && !moved) ? (m._stuck || 0) + 1 : 0;
    m._lastT = t; m._sampleAt = now;
    if (m._stuck >= 3) {   // Truly stuck for about 4.5 seconds: nudge it, then reload if needed.
      m._stuck = 0;
      m._kicks = (m._kicks || 0) + 1;
      try { m.pause(); } catch (e) {}
      if (m._kicks % 2 === 0) { const src = m.src; m.src = src; m.load(); }
      m.play().catch(() => {});
    }
  }
  if (G.debugAudio !== undefined) G.debugAudio = { ctx: audioState(), track: (m.track || '').split('/').pop(), paused: m.paused, t: Math.round(m.currentTime), level: Math.round(musicLevel(m) * 100) / 100 };
}
// A tap only restarts music that's actually paused (phones allow it during
// a tap); it never counts toward deciding the music is stuck.
window.addEventListener('music-check', () => {
  const m = G.gameMusic;
  if (G.gameStarted && !G.paused && !G.storyActive && !G.musicHold && m && m.paused && !G.isGameOver && !G.victoryScreenActive) m.play().catch(() => {});
});

// When the game goes to the background (another app, the screen locks,
// another tab), pause whatever music is playing, and pick it back up on
// return. Keeps a game left open in another tab from playing over this one.
const pausedForHide = [];
document.addEventListener('visibilitychange', () => {
  const players = [titleMusic, victoryMusic, ...decks, stingDeck];
  if (document.visibilityState === 'hidden') {
    players.forEach((a) => { if (!a.paused) { a.pause(); pausedForHide.push(a); } });
  } else if (G.paused) {
    pausedForHide.length = 0;   // The game paused itself: Resume brings the music back.
  } else {
    pausedForHide.splice(0).forEach((a) => a.play().catch(() => {}));
  }
});
window.addEventListener('pagehide', () => {
  [titleMusic, victoryMusic, ...decks, stingDeck].forEach((a) => { try { a.pause(); } catch (e) { /* fine */ } });
});

// Ends a mission briefing: on a tap or key press, or after 12 seconds.
export function endBriefing(){
  if(!G.briefing)return
  G.briefing=false
  const now=performance.now()
  G.spawnHoldUntil=now;G.safeUntil=now+800
  G.levelTextDisplayTime=Math.min(G.levelTextDisplayTime,30)   // The banner fades out.
}
const tapToStart=(e)=>{ if(G.briefing&&!G.paused&&performance.now()>=(G.briefingReadyAt||0)){ endBriefing() } }
document.addEventListener('pointerdown',tapToStart,true)
document.addEventListener('keydown',tapToStart,true)
