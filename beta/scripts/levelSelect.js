import {selectCraft} from './launchCue.js'
import {MARK_NAMES} from './ship.js?v=202612200300'
import {equipped,savedWorld} from './progress.js?v=202612200300'
// LEVEL SELECT: every level you've reached, with the medal you've earned on
// it. Pick one to play just that level; after it you come back here.
// Medals: gold, silver or bronze (see levelMedal in progress.js).
// Also the "Want more worlds? Tell us" link, which opens an email.
import { G } from './state.js?v=202612200300';
import { ownsPack, playPack } from './packplay.js?v=202612200300';
import { packReached, packWon } from './progress.js?v=202612200300';
import { worlds, levels, isBossLevel, packWorlds, packFirstLevel } from './levels/index.js?v=202612200300';
import { levelOpen } from './edition.js?v=202612200300';
import { medals, levelReached, MEDAL_NAMES } from './progress.js?v=202612200300';
import { openPitch, showPitch } from './pitch.js?v=202612200300';
import { startRun } from './input.js?v=202612200300';
import { primeAll } from './touch.js?v=202612200300';

export const CONTACT = 'hello@adigitalmediastudio.com';
export const moreWorldsMail = () =>
  `mailto:${CONTACT}?subject=${encodeURIComponent('STARHALT: more worlds')}` +
  `&body=${encodeURIComponent("I'd play more worlds! Here's what I'd like to see:\n\n")}`;

const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

let box = null;

// pick: a level to have ready (after PLAY AGAIN or NEXT LEVEL).
// back: what BACK returns to (the Game Modes page, when opened from there).
export function openLevelSelect(pick = 0, back = null) {
  if (box) return;
  G.levelsOpen = true;
  const got = medals(), reached = levelReached();
  const count = (m) => Object.entries(got).filter(([n, v]) => +n <= 30 && v === m).length;
  box = document.createElement('div');
  box.className = 'pitch levels';
  const rows = worlds.map((w) => {
    const tiles = w.levels.map((_, i) => {
      const n = (w.world - 1) * 5 + i + 1;
      const open = levelOpen(n), here = n <= reached;
      const m = got[n] || 0;
      const label = isBossLevel(n) ? 'BOSS' : String(n);
      const boss = isBossLevel(n) ? ' boss' : '';
      if (!open) return `<button class="lv-tile locked${boss}" data-lock="1" aria-label="Level ${n}, in the full game">${LOCK}<span>${label}</span></button>`;
      if (!here) return `<button class="lv-tile far${boss}" disabled aria-label="Level ${n}, not reached yet"><span>${label}</span></button>`;
      return `<button class="lv-tile${boss}${n === pick ? ' pick' : ''}" data-level="${n}" aria-label="Level ${n}${m ? ', ' + MEDAL_NAMES[m].toLowerCase() + ' medal' : ''}">` +
        `<span>${label}</span><i class="medal m${m}"></i></button>`;
    }).join('');
    return `<div class="lv-world"><div class="lv-name">WORLD ${w.world} &middot; ${w.name}</div><div class="lv-row">${tiles}</div></div>`;
  }).join('');
  // World Packs: tap a level you've reached to play on from there.
  const packRows = packWorlds.map((w) => {
    const mine = ownsPack(w.world), first = packFirstLevel(w.world), far = packReached(w.world);
    const tiles = w.levels.map((_, i) => {
      const n = first + i, m = got[n] || 0, boss = i === 4 ? ' boss' : '', label = boss ? 'BOSS' : String(n);
      if (!mine) return `<button class="lv-tile locked${boss}" data-pack="${w.world}" aria-label="Level ${n}, World Pack">${LOCK}<span>${label}</span></button>`;
      if (n > far) return `<button class="lv-tile far${boss}" disabled aria-label="Level ${n}, not reached yet"><span>${label}</span></button>`;
      return `<button class="lv-tile${boss}${n === pick ? ' pick' : ''}" data-pack="${w.world}" data-at="${n}" aria-label="Level ${n}${m ? ', ' + MEDAL_NAMES[m].toLowerCase() + ' medal' : ''}"><span>${label}</span><i class="medal m${m}"></i></button>`;
    }).join('');
    return `<div class="lv-world"><div class="lv-name">WORLD ${w.world} &middot; ${w.name}</div><div class="lv-row">${tiles}</div></div>`;
  }).join('');
  const playPick = pick && levelOpen(pick) && pick <= reached
    ? `<button class="pitch-store lv-play" data-level="${pick}">PLAY LEVEL ${pick}</button>` : '';
  box.innerHTML = `
    <div class="pitch-card lv-card" role="dialog" aria-label="Level select">
      <h1 class="pitch-title lv-title">LEVEL SELECT</h1>
      <label class="pick-mark">Replay ship <select><option value="0">World default</option>${MARK_NAMES.map((name,n)=>n&&(n<=savedWorld()||n>6&&packWon(n))?'<option value="'+n+'" '+(equipped()===n?'selected':'')+'>'+name+'</option>':'').join('')}</select></label>
      ${playPick}
      <div class="lv-medals"><span><i class="medal m3"></i>${count(3)}</span><span><i class="medal m2"></i>${count(2)}</span><span><i class="medal m1"></i>${count(1)}</span><span class="lv-of">OF ${levels.length}</span></div>
      ${rows}
      <div class="lv-name lv-packs">WORLD PACKS</div>
      ${packRows}
      <div class="lv-key">GOLD: NO HITS &middot; SILVER: ONE LIFE LOST<br>BOSSES: GOLD WITH 70% HEALTH LEFT, SILVER WITH 35%</div>
      <button class="pitch-close" type="button">BACK</button>
    </div>`;
  box.querySelector('select').onchange=e=>selectCraft(Number(e.target.value),e.target)
  box.querySelector('select').onkeydown=e=>e.stopPropagation()
  const close = () => {
    if (!box) return;
    box.remove(); box = null;
    setTimeout(() => { G.levelsOpen = false; }, 50);   // So the closing tap doesn't reach the title menu.
    try { window.focus(); } catch (e) { /* fine */ }
  };
  box.querySelector('.pitch-close').addEventListener('click', () => { close(); if (back) back(); });
  box.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => {
    primeAll();
    const n = parseInt(b.dataset.level, 10);
    close();
    startRun('single', n);
  }));
  box.querySelectorAll('[data-pack]').forEach((b) => b.addEventListener('click', () => { primeAll(); close(); playPack(+b.dataset.pack, +(b.dataset.at || 0)); }));
  box.querySelectorAll('[data-lock]').forEach((b) => b.addEventListener('click', () => {
    if (showPitch()) openPitch();
  }));
  // Arrow keys move between levels (five to a row).
  const tiles = [...box.querySelectorAll('.lv-tile:not([disabled]), .lv-play')];
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); if (back) back(); return; }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...box.querySelectorAll('.lv-tile')];
    const at = all.indexOf(document.activeElement);
    for (let i = at + step; at >= 0 && i >= 0 && i < all.length; i += step) {
      if (!all[i].disabled) { all[i].focus(); return; }
    }
    if (at < 0 && tiles[0]) tiles[0].focus();
  });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  // The tap that opened this page also sends a click a moment later, which
  // would land on whatever is now under the finger: ignore clicks at first.
  const openedAt = performance.now();
  box.addEventListener('click', (e) => { if (performance.now() - openedAt < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.body.appendChild(box);
  const first = box.querySelector('.lv-play') || box.querySelector(`.lv-tile[data-level="${pick}"]`) ||
    [...box.querySelectorAll('.lv-tile[data-level]')].pop();
  (first || box.querySelector('.pitch-close')).focus({ preventScroll: true });
}
