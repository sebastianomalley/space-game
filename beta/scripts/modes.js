import {selectCraft} from './launchCue.js'
import {hasGameCenter, showLeaderboards} from './gamecenter.js?v=202612192359'
import {MARK_NAMES} from './ship.js?v=202612192359'
import {equipped,savedWorld} from './progress.js?v=202612192359'
// GAME MODES (from the title menu): Level Select, Endless and Hard Mode,
// with Credits and "Want more worlds? Tell us" at the bottom.
import { G } from './state.js?v=202612192359';
import { fullGame } from './edition.js?v=202612192359';
import { endlessBest, gameBeaten, rushBest } from './progress.js?v=202612192359';
import { rushClock } from './runs.js?v=202612192359';
import { FREE_WAVES } from './mode.js?v=202612192359';
import { openPitch, showPitch } from './pitch.js?v=202612192359';
import { chooseMenu } from './input.js?v=202612192359';
import { primeAll } from './touch.js?v=202612192359';
import { openLevelSelect, moreWorldsMail } from './levelSelect.js?v=202612192359';
import { ownsPack, playPack } from './packplay.js?v=202612192359';
import { openCredits } from './credits.js?v=202612192359';

const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

let box = null;

export function openModes() {
  if (box) return;
  G.modesOpen = true;
  const best = endlessBest();
  const endlessNote = best.wave > 0 ? `YOUR BEST: WAVE ${best.wave}` : fullGame() ? 'NO LIMIT' : `FREE: ${FREE_WAVES} WAVES`;
  // Hard mode: the full game, after beating it.
  const hard = !fullGame() ? 'full' : gameBeaten() ? 'open' : 'locked';
  const hardNote = hard === 'open' ? 'TOUGHER ENEMIES AND BOSSES' : hard === 'full' ? 'IN THE FULL GAME' : 'BEAT THE GAME TO UNLOCK';
  box = document.createElement('div');
  box.className = 'pitch modes';
  box.innerHTML = `
    <div class="pitch-card md-card" role="dialog" aria-label="Game modes">
      <h1 class="pitch-title md-title">GAME MODES</h1>
      <label class="pick-mark">Ship <select><option value="0">Default ships</option>${MARK_NAMES.slice(1,savedWorld()+1).map((name,i)=>'<option value="'+(i+1)+'" '+(equipped()===i+1?'selected':'')+'>'+name+'</option>').join('')}</select></label>
      <button class="md-tile" data-mode="levels">
        <span class="md-name">LEVEL SELECT</span>
        <span class="md-note">REPLAY LEVELS, EARN MEDALS</span>
      </button>
      <button class="md-tile" data-mode="endless">
        <span class="md-name">ENDLESS</span>
        <span class="md-note">${MARK_NAMES[equipped()||1]} · BEST ${best.score} · ${best.wave} WAVES CLEARED</span>
      </button>
      <button class="md-tile${hard === 'open' ? '' : ' locked'}" data-mode="hard"${hard === 'locked' ? ' aria-disabled="true"' : ''}>
        <span class="md-name">${hard === 'open' ? '' : LOCK}HARD MODE</span>
        <span class="md-note">${hardNote}</span>
      </button>
      <button class="md-tile${hard === 'open' ? '' : ' locked'}" data-mode="rush"${hard === 'locked' ? ' aria-disabled="true"' : ''}>
        <span class="md-name">${hard === 'open' ? '' : LOCK}BOSS RUSH</span>
        <span class="md-note">${hard === 'open' ? (rushBest() ? 'ALL 6 BOSSES · BEST ' + rushClock(rushBest()) : 'ALL 6 BOSSES, BACK TO BACK') : hardNote}</span>
      </button>
      <button class="md-tile" data-mode="pack7">
        <span class="md-name">WORLD 7</span>
        <span class="md-note">${ownsPack(7) ? 'THE OUTER RIM · 5 NEW LEVELS · PLAY' : 'THE OUTER RIM · WORLD PACK · IN THE STORE'}</span>
      </button>
      <button class="md-tile" data-mode="pack8">
        <span class="md-name">WORLD 8</span>
        <span class="md-note">${ownsPack(8) ? 'THE COLONY · 5 NEW LEVELS · PLAY' : 'THE COLONY · WORLD PACK · IN THE STORE'}</span>
      </button>
      <button class="md-tile" data-mode="pack9">
        <span class="md-name">WORLD 9</span>
        <span class="md-note">${ownsPack(9) ? 'THE GRAVEYARD · 5 NEW LEVELS · PLAY' : 'THE GRAVEYARD · WORLD PACK · IN THE STORE'}</span>
      </button>
      <button class="md-tile" data-mode="pack10">
        <span class="md-name">WORLD 10</span>
        <span class="md-note">${ownsPack(10) ? 'MINING FRONTIER · 5 NEW LEVELS · PLAY' : 'MINING FRONTIER · WORLD PACK · IN THE STORE'}</span>
      </button>
      <div class="md-links">
        ${new URLSearchParams(location.search).has("campaign")?'<button class="md-link" data-mode="map" type="button">WORLD MAP</button>':""}
        <button class="md-link" data-mode="credits" type="button">CREDITS</button>
        ${hasGameCenter() ? '<button class="md-link" data-mode="leaders" type="button">LEADERBOARDS</button>' : ''}
        <a class="md-link" href="https://sebastianomalley.github.io/space-game/support.html" target="_blank" rel="noopener">HELP &amp; SUPPORT</a>
        <a class="md-link" href="https://sebastianomalley.github.io/space-game/privacy.html" target="_blank" rel="noopener">PRIVACY</a>
        <a class="md-link" href="${moreWorldsMail()}">WANT MORE WORLDS? TELL US</a>
      </div>
      <button class="pitch-close" type="button">BACK</button>
    </div>`;
  box.querySelector('select').onkeydown=e=>e.stopPropagation()
  box.querySelector('select').onchange=e=>{
    selectCraft(Number(e.target.value),e.target)
    const b=endlessBest()
    box.querySelector('[data-mode=endless] .md-note').textContent=MARK_NAMES[equipped()||1]+' · BEST '+b.score+' · '+b.wave+' WAVES CLEARED'
  }
  const close = () => {
    if (!box) return;
    box.remove(); box = null;
    setTimeout(() => { G.modesOpen = false; }, 50);   // So the closing tap doesn't reach the title menu.
    try { window.focus(); } catch (e) { /* fine */ }
  };
  const pick = (mode) => {
    if(mode==="map"){location.href="/space-game/beta/deck.html#map";return}
    if (mode === 'levels') { close(); openLevelSelect(0, openModes); return; }
    if (mode === 'credits') { close(); openCredits(openModes); return; }
    if (mode === 'leaders') { showLeaderboards(); return; }   // Game Center's worldwide boards.
    if (/^pack\d+$/.test(mode)) { primeAll(); close(); G.modesOpen = false; playPack(+mode.slice(4)); return; }   // World Pack (packplay.js).
    if ((mode === 'hard' || mode === 'rush') && hard !== 'open') { if (hard === 'full' && showPitch()) openPitch(); return; }
    primeAll();
    close();
    G.modesOpen = false;   // The run starts right away.
    chooseMenu(mode);      // 'endless' or 'hard'.
  };
  box.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.mode)));
  box.querySelector('.pitch-close').addEventListener('click', close);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...box.querySelectorAll('.md-tile, .md-link, .pitch-close')];
    const at = all.indexOf(document.activeElement);
    all[(at + step + all.length) % all.length].focus();
  });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  // The tap that opened this page also sends a click a moment later: ignore it.
  const openedAt = performance.now();
  box.addEventListener('click', (e) => { if (performance.now() - openedAt < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.body.appendChild(box);
  box.querySelector('.md-tile').focus({ preventScroll: true });
}
