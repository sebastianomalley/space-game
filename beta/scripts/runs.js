import { loadLevelArt } from './packart.js?v=202612200800';
import {levelReached,records,gameBeaten,packDone} from './progress.js?v=202612200800'
import { MARK_NAMES } from './ship.js?v=202612200800';
// What happens when a level is cleared outside the normal story run:
// one level from LEVEL SELECT, or the next wave of endless mode.
import { G } from './state.js?v=202612200800';
import { submitScore, unlock } from './gamecenter.js?v=202612200800';
import { MODE, FREE_WAVES, rushLevels, rushName } from './mode.js?v=202612200800';
import { levels, levelAt, isBossLevel } from './levels/index.js?v=202612200800';
import { levelOpen, fullGame } from './edition.js?v=202612200800';
import { awardMedal, saveLevelReached, saveEndless, endlessBest, MEDAL_NAMES } from './progress.js?v=202612200800';
import { loadLevel } from './levels.js?v=202612200800';
import { resolveBackground, levelBackgroundDate } from './backgrounds.js?v=202612200800';
import { fadeMusic } from './sfx.js?v=202612200800';
import { openPitch, showPitch } from './pitch.js?v=202612200800';
import { showStory } from './story.js?v=202612200800';
import { startCelebration, CELEBRATION_MS } from './celebrate.js?v=202612200800';
import { playSting } from './levels.js?v=202612200800';
import { music, loadTrack } from './levels/music.js?v=202612200800';
import { saveRushTime, rushBest, saveFarTime, farBest, fmtScore } from './progress.js?v=202612200800';

// Endless waves use the regular (non-boss) levels, in order, then start
// over (faster each time). The free version uses its free levels.
export function endlessPool() {
  return levels.map((_, i) => i + 1).filter((n) => !isBossLevel(n) && levelOpen(n));
}
const waveLevel = (wave) => { const p = endlessPool(); return p[(wave - 1) % p.length]; };

// Back to the title (a fresh page); `then` says what to open there.
export function backToTitle(then = '') {
  try { if (then) sessionStorage.setItem('starhalt-then', then); } catch (e) { /* fine */ }
  const url = new URL(location.href);
  url.searchParams.delete('level');
  url.searchParams.delete('world');
  url.searchParams.delete('pack');
  location.replace(url.toString());
}

// ---------------------------------------------------------------------------
// Endless: wave cleared.
// ---------------------------------------------------------------------------
export function nextWave() {
  const done = MODE.wave;
  saveEndless(done, G.score);
  submitScore('endless', done); if (done >= 10) unlock('wave10');   // Game Center.
  // The free version stops after a few waves.
  if (!fullGame() && done >= FREE_WAVES) { endFreeEndless(); return; }
  MODE.wave = done + 1;
  // A life every 5 waves (up to 5).
  if (MODE.wave % 5 === 1 && G.lives < 5) { G.lives++; G.lifeImages.push(G.lifeImages[0] || true); }
  G.levelUpSting = true;
  loadLevel(waveLevel(MODE.wave));
  const after = waveLevel(MODE.wave + 1);
  if (after) resolveBackground(levelBackgroundDate(after - 1));
}

function endFreeEndless() {
  G.levelAdvancing = true;
  G.targetAsteroids = 0; G.surviveLeft = 0;
  G.levelTextDisplayTime = 0;
  const after = () => {
    G.isGameOver = true; G.gameOverFlag = true;
    if (G.gameMusic) fadeMusic(G.gameMusic, 0, 1500);
    setTimeout(() => backToTitle(), 900);
  };
  if (showPitch()) {
    openPitch({ ended: true, kicker: `YOU SURVIVED ${FREE_WAVES} WAVES`, title: 'KEEP GOING', done: after });
    return;
  }
  showStory([{ title: 'KEEP GOING', text: `You survived ${FREE_WAVES} waves. Endless mode has no limit in the full game.` }], after);
}

// The line shown under GAME OVER in endless mode.
export function endlessOver() {
  const better = saveEndless(Math.max(0, MODE.wave - 1), G.score);
  const best = endlessBest();
  return { reached: MODE.wave, better, best };
}

// ---------------------------------------------------------------------------
// One level from LEVEL SELECT: cleared. The medal, then back to the list.
// ---------------------------------------------------------------------------
let card = null;
export function finishSingle(level, delay = 0) {
  const { medal, better } = G.lastMedal && G.lastMedal.level === level ? G.lastMedal : awardMedal(level);
  // Replay results never open levels beyond campaign progress.
  G.levelAdvancing = true;
  G.targetAsteroids = 0; G.surviveLeft = 0;
  setTimeout(() => showResult(level, medal, better), delay);
}

function showResult(level, medal, better) {
  if (card) return;
  G.levelsOpen = true;   // Keeps game input off while the card is up.
  if (G.gameMusic) fadeMusic(G.gameMusic, 0.35, 800);
  const next = level + 1;
  const canNext = next<=levelReached() && levels[next - 1] && levelOpen(next);
  card = document.createElement('div');
  card.className = 'pitch levels lv-result';
  card.innerHTML = `
    <div class="pitch-card" role="dialog" aria-label="Level clear">
      <div class="pitch-kicker">${isBossLevel(level) ? 'BOSS DEFEATED' : `LEVEL ${level}`}</div>
      <h1 class="pitch-title">CLEARED!</h1>
      <i class="medal m${medal} lv-big"></i>
      <div class="lv-medal-name">${MEDAL_NAMES[medal]} MEDAL</div>
      <div class="lv-best">${better ? 'NEW BEST!' : ''}</div>
      <p style="color:#a9eeff">Ship ${G.shipMark} · Best ${records(G.shipMark).replays[level]||0}</p>
      ${G.lastMedal?.earned?.length?'<p style="color:#ffdc87">'+G.lastMedal.earned.join(' · ')+'</p>':''}
      <div class="lv-btns">
        ${canNext ? `<button class="pitch-store" data-go="next">NEXT LEVEL</button>` : ''}
        ${level===30 && gameBeaten() ? '<button class="pitch-store" data-go="victory">REPLAY VICTORY</button>' : ''}
        <button class="pitch-store soon" data-go="again">PLAY AGAIN</button>
        <button class="pitch-close" data-go="list">LEVEL SELECT</button>
      </div>
    </div>`;
  const go = (what) => {
    if (what === 'victory' && level === 30 && gameBeaten()) {
      card.remove(); card = null;
      G.levelsOpen = false;
      import('./screens.js?v=202612200800').then(({displayVictoryScreen}) => {
        displayVictoryScreen({replay:true});
      });
      return;
    }
    const pick = what === 'next' ? next : what === 'again' ? level : 0;
    backToTitle(pick ? `levels:${pick}` : 'levels');
  };
  card.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); go('list'); } });
  ['pointerdown', 'touchstart'].forEach((t) => card.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.appendChild(card);
  card.querySelector('button').focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------
// Boss Rush: all six bosses back to back, against the clock.
// ---------------------------------------------------------------------------
export const rushClock = (s) => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };

// A boss is down: the celebration (and +1 life), then the next boss.
export function rushBossDown(bonus) {
  const level = G.currentLevel, list = rushLevels(), next = list[list.indexOf(level) + 1], last = !next;
  if (next) { loadTrack(levelAt(next).music); resolveBackground(levelBackgroundDate(next - 1)); loadLevelArt(next, levelAt(next)); }
  startCelebration(levelAt(level).bossName, bonus, last);
  setTimeout(() => playSting(music.win), 900);
  if (!last) { G.lives++; G.lifeImages.push(G.lifeImages[0] || true); }
  setTimeout(() => {
    if (G.isGameOver) return;
    G.celebration = null;
    G.bossAsteroid = null;
    if (last) { finishRush(); return; }
    loadLevel(next);
    G.levelAdvancing = false;
  }, CELEBRATION_MS);
}

// A World Pack's boss is down: the pack is complete.
export function finishPack(level) {
  const { medal, better } = G.lastMedal && G.lastMedal.level === level ? G.lastMedal : awardMedal(level);
  const l = levelAt(level), first = !!G.lastMedal?.firstWin;
  packDone(l.world);
  G.levelAdvancing = true;
  G.levelsOpen = true;   // Keeps game input off while the card is up.
  if (G.gameMusic) fadeMusic(G.gameMusic, 0.35, 800);
  // Replays and direct pack starts need a self-contained clue, with no extra tap.
  const transmission = l.world === 9
    ? ['SIGNAL 013 · 2061', '“Halley’s Comet is back. Three green flashes, then silence. Logging it as interference.”']
    : l.world === 12
    ? ['SIGNAL 013 · DECODED', '“We have held it back for centuries. We can hold it no longer. Please help us.”']
    : null;
  const box = document.createElement('div');
  box.className = 'pitch levels lv-result';
  box.innerHTML = `
    <div class="pitch-card" role="dialog" aria-label="World complete">
      <div class="pitch-kicker">WORLD ${l.world} COMPLETE</div>
      <h1 class="pitch-title">${l.worldName}</h1>
      <i class="medal m${medal} lv-big"></i>
      <div class="lv-medal-name">${MEDAL_NAMES[medal]} MEDAL</div>
      <div class="lv-best">${better ? 'NEW BEST!' : ''}</div>
      <p style="color:#a9eeff">Score ${fmtScore(G.score)}</p>
      ${first ? `<p style="color:#ffdc87">${MARK_NAMES[l.world]} is in your Hangar<br>5 new skies in the Space Gallery</p>` : ''}
      ${transmission ? `<div style="max-width:38ch;margin:12px auto 18px;font:16px/1.4 system-ui">
        <strong style="color:#9fffd9;letter-spacing:.08em;font-size:13px">${transmission[0]}</strong>
        <div style="margin-top:5px">${transmission[1]}</div>
      </div>` : ''}
      <div class="lv-btns">
        <button class="pitch-store" data-go="again">PLAY AGAIN</button>
        <button class="pitch-close" data-go="menu">MAIN MENU</button>
      </div>
    </div>`;
  box.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => backToTitle(b.dataset.go === 'again' ? 'pack:' + l.world : '')));
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.appendChild(box);
  box.querySelector('button').focus({ preventScroll: true });
}

function finishRush() {
  const time = MODE.rushTime || 0, list = rushLevels(), better = MODE.far ? saveFarTime(time, list) : saveRushTime(time);
  if (!MODE.far) { unlock('rush'); submitScore('rush', Math.round(time * 100)); }   // Game Center: the original six only.
  G.levelAdvancing = true;
  G.levelsOpen = true;   // Keeps game input off while the card is up.
  if (G.gameMusic) fadeMusic(G.gameMusic, 0.35, 800);
  const box = document.createElement('div');
  box.className = 'pitch levels lv-result';
  box.innerHTML = `
    <div class="pitch-card" role="dialog" aria-label="Run complete">
      <div class="pitch-kicker">${rushName()}</div>
      <h1 class="pitch-title">ALL ${list.length} DOWN!</h1>
      <div class="lv-medal-name">TIME ${rushClock(time)}</div>
      <div class="lv-best">${better ? 'NEW BEST TIME!' : 'BEST ' + rushClock(MODE.far ? farBest(list) : rushBest())}</div>
      <p style="color:#a9eeff">Score ${fmtScore(G.score)}</p>
      <div class="lv-btns">
        <button class="pitch-store" data-go="again">PLAY AGAIN</button>
        <button class="pitch-close" data-go="menu">MAIN MENU</button>
      </div>
    </div>`;
  box.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => backToTitle(b.dataset.go === 'again' ? (MODE.far ? 'farrush' : 'rush') : '')));
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.appendChild(box);
  box.querySelector('button').focus({ preventScroll: true });
}
