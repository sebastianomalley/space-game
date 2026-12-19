// The Skies picker: put any painted background you've unlocked on any level
// you've opened. It's the Space Gallery in the app and on
// the website (?nasa opens the older NASA photo gallery instead).
//
// What's in it:
//   World skies: each level's own painting (open once its world's boss is beaten)
//   New skies:   5 extra paintings per world, also unlocked by its boss (packs.js)
//   Discoveries: 12 rare paintings for special feats
//   Sky Packs:   sets bought in the Store with Crystals (packs.js)
// Choices are saved in the same place as gallery photos (collection.js).
import { packWorlds, packFirstLevel } from './levels/index.js?v=202612200700';
import { G } from './state.js?v=202612200700';
import { collection, names, art, pickKey, read, slotOpen } from '/space-game/beta/collection.js';
import { SKY_PACKS, NEW_WORLD_SKIES } from './packs.js';
import { owns } from './economy.js';
import { atlas } from '/space-game/beta/atlas.js';

export const useSkiesPicker = () => {
  // Our own skies everywhere, so the website shows what the app has. (?nasa opens
  // the NASA photo gallery instead; it also has its own page, beta/gallery/.)
  return !new URLSearchParams(location.search).has('nasa');
};

// Every sky, with where its picture is and whether it's yours yet.
export function catalog() {
  const p = read(), col = collection(p);
  const list = col.map((c) => ({ id: c.id, src: art(c.id), name: c.name, open: c.open, hint: c.hint, group: c.id <= 30 ? 'world' : 'rare' }));
  for (const s of NEW_WORLD_SKIES) {
    const world = Math.ceil(s.n / 5);
    list.push({ id: 'alt-' + s.n, src: `/space-game/beta/artwork/alt/${s.n}.webp${s.v ? '?v=' + s.v : ''}`, name: s.name, open: slotOpen(world * 5, p), hint: 'Defeat ' + atlas[world - 1].boss, group: 'new' });
  }
  // World Packs: each pack's five skies, once its boss is beaten.
  for (const w of packWorlds) w.levels.forEach((l, i) => {
    const n = packFirstLevel(w.world) + i;
    list.push({ id: `w${w.world}-sky-${n}`, src: `/space-game/beta/artwork/w${w.world}/sky-${n}.webp`, name: l.title || l.bossName, open: !!p.medals?.[w.world * 5], hint: `Defeat ${w.levels[4].bossName} (World ${w.world})`, group: 'worlds' });
  });
  for (const pack of SKY_PACKS) if (pack.ready) pack.images.forEach((file, i) => {
    list.push({ id: `pack-${pack.id}-${i + 1}`, src: `/space-game/beta/artwork/packs/${pack.id}/${file}`, name: (pack.names && pack.names[i]) || pack.name + ' ' + (i + 1), open: owns(pack.id), hint: 'Store → Looks', group: 'pack' });
  });
  return list;
}
// Endless: every third wave shows one of the 30 extra skies, and waves 5, 15,
// 25... show one from a Sky Pack (a preview, until it's bought). New order each run.
const mixed = (l) => l.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
let tour = null;
export function endlessSky(wave) {
  const pack = wave % 10 === 5; if (!pack && wave % 3) return null;
  tour ??= { extra: mixed(catalog().filter((s) => /^alt-/.test(s.id))), pack: mixed(catalog().filter((s) => /^pack-/.test(s.id))).sort((a, b) => a.open - b.open) };
  const l = pack ? tour.pack : tour.extra; return l.length ? l[(pack ? (wave - 5) / 10 : Math.floor(wave / 3) - 1) % l.length] : null;
}
export const skyById = (id) => catalog().find((s) => String(s.id) === String(id));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
.skies .pitch-card{max-width:680px;text-align:left;padding:22px 16px 18px}
.skies h1{text-align:center}
.sk-h{font:11px "Arcade",monospace;color:#9ff0ff;letter-spacing:2px;margin:18px 4px 8px}
.sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
.sk-tile{position:relative;aspect-ratio:9/16;border-radius:10px;overflow:hidden;border:2px solid transparent;padding:0;background:#0a0f22;cursor:pointer}
.sk-tile img{width:100%;height:100%;object-fit:cover;display:block}
.sk-tile.on{border-color:#ffd66e;box-shadow:0 0 14px rgba(255,214,110,.6)}
.sk-tile.locked img{filter:brightness(.28) blur(2px)}
.sk-lock{position:absolute;left:50%;top:50%;width:26px;height:26px;transform:translate(-50%,-50%);filter:drop-shadow(0 0 8px rgba(255,200,90,.55))}
.sk-tile span{position:absolute;left:0;right:0;bottom:0;padding:14px 4px 4px;font:600 10px/1.2 system-ui,sans-serif;color:#e6efff;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.85))}
.sk-tile.hint{border-color:rgba(255,214,110,.5)}
.skies{padding-top:0}
.skies::before{content:"";position:fixed;top:0;left:0;right:0;height:calc(env(safe-area-inset-top,0px) + 26px);z-index:2;pointer-events:none;
  background:linear-gradient(rgba(4,2,12,.97) 55%,rgba(4,2,12,0))}
.skies .pitch-card{margin-top:calc(env(safe-area-inset-top,0px) + 14px)}
.sk-bar{position:sticky;bottom:-18px;margin:16px -16px -18px;padding:12px 0 max(12px,calc(env(safe-area-inset-bottom,0px) - 14px));
  background:#0a0820;border-top:1px solid rgba(159,240,255,.25);border-radius:0 0 22px 22px}
.sk-bar b{display:block;padding:0 16px;font:600 13px/1.35 system-ui,sans-serif;color:#e6efff;min-height:18px}
.sk-bar b.lk{color:#ffd66e}
.sk-world{display:block;padding:10px 16px 0;font:10px "Arcade",monospace;letter-spacing:2px;color:#9ff0ff}
.sk-levels{display:flex;gap:10px;overflow-x:auto;padding:12px 20px 16px;margin:-4px 0 -4px;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.sk-levels::-webkit-scrollbar{display:none}
.sk-lv{flex:0 0 auto;width:44px;height:44px;border-radius:50%;scroll-snap-align:center;cursor:pointer;
  font:13px "Arcade",monospace;color:#cfe6ff;background:radial-gradient(circle at 50% 35%,#1b2450,#0a0f26);border:1px solid rgba(159,240,255,.35)}
.sk-lv.on{color:#fff;border:0;background:linear-gradient(135deg,#38d8ff,#7a3cff 60%,#ff2ec8);box-shadow:0 0 14px rgba(56,216,255,.7),0 0 26px rgba(255,46,200,.35);transform:scale(1.1)}
.sk-lv.gap{margin-left:12px}
.sk-go{display:flex;gap:10px;padding:0 16px}
.sk-go .sk-back{flex:0 0 auto;padding:13px 18px;border-radius:999px;font:11px "Arcade",monospace;cursor:pointer;color:#e6efff;background:#141a3a;border:1px solid rgba(159,240,255,.45)}
.sk-go [data-apply]{flex:1;padding:13px 16px;border-radius:999px;border:0;font:11px "Arcade",monospace;cursor:pointer;background:linear-gradient(90deg,#ff2ec8,#7a3cff 55%,#38d8ff);color:#fff}
.sk-go [data-apply]:disabled{background:#1a1a38;color:#6f7aa0;cursor:default}
.sk-note{font:600 12px/1.5 system-ui,sans-serif;color:#b9c6da;margin:6px 4px}
.sk-foot{display:flex;justify-content:center;gap:10px;margin-top:14px}`;

// Small gold padlock drawn on locked skies (no text on the tile).
const LOCK = `<svg class="sk-lock" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="skg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#d99a2b"/></linearGradient></defs>
<path d="M7.5 10V7.6a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="url(#skg)" stroke-width="2.2" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11" rx="2.6" fill="url(#skg)"/><circle cx="12" cy="15.2" r="1.6" fill="#5a3a08"/></svg>`;

let box = null;
// level: open on that level (0 = let the player choose); done: runs on close.
// inGame: opened from the pause menu, so the way out says BACK TO GAME and resumes play.
export function openSkies(level = 0, done = null, inGame = false) {
  const backLabel = inGame ? 'BACK TO GAME' : 'BACK';
  if (box) return;
  if (!document.getElementById('skies-css')) { const s = document.createElement('style'); s.id = 'skies-css'; s.textContent = CSS; document.head.append(s); }
  G.galleryOpen = true;
  const open = Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => slotOpen(n));
  let pick = null, hint = null, jump = false, target = open.includes(level) ? level : open[0] || 0;
  box = document.createElement('div');
  box.className = 'pitch skies';
  const render = () => {
    const keep = box.scrollTop;   // Stay where the player was scrolled to.
    requestAnimationFrame(() => { if (box) box.scrollTop = keep; });
    const sky = catalog(), picks = read(pickKey);
    const tile = (s) => `<button class="sk-tile${s.open ? '' : ' locked'}${String(pick) === String(s.id) ? ' on' : ''}" data-id="${s.id}" ${String(hint) === String(s.id) ? ' hint' : ''}" data-id="${s.id}" aria-label="${esc(s.open ? s.name : 'Locked: ' + s.hint)}">
        <img loading="lazy" alt="" src="${s.src}">${s.open ? `<span>${esc(s.name)}</span>` : LOCK}</button>`;
    const group = (g, title) => { const l = sky.filter((s) => s.group === g); return l.length ? `<div class="sk-h">${title}</div><div class="sk-grid">${l.map(tile).join('')}</div>` : ''; };
    const cur = target ? (skyById(picks[target]) || skyById(target)) : null;
    const locked = hint ? skyById(hint) : null, w = (n) => Math.ceil(n / 5);
    const msg = locked ? `<b class="lk">Locked · ${esc(locked.hint)}</b>`
      : `<b>${pick ? 'Put “' + esc(skyById(pick)?.name || '') + '” on:' : 'Level ' + target + ' shows “' + esc(cur?.name || names[target - 1]) + '”. Tap a sky to change it.'}</b>`;
    const lvScroll = box.querySelector('.sk-levels')?.scrollLeft;
    box.innerHTML = `<div class="pitch-card" role="dialog" aria-label="Skies">
      <div class="pitch-kicker" style="text-align:center">SPACE GALLERY</div>
      <h1 class="pitch-title" style="font-size:clamp(30px,8vw,44px)">YOUR SKIES</h1>
      <p class="sk-note">Beat a world's boss to open its levels and unlock new skies. Pick a sky, then a level to put it on.</p>
      ${group('world', 'WORLD SKIES')}${group('new', 'NEW SKIES')}${group('rare', 'DISCOVERIES')}${group('worlds', 'WORLD PACK SKIES')}${group('pack', 'SKY PACKS')}
      <div class="sk-foot"><button class="pitch-close" type="button" data-reset>RESTORE ORIGINALS</button></div>
      <div class="sk-bar">${open.length ? `${msg}
        <span class="sk-world">LEVEL ${target} · ${esc(atlas[w(target) - 1].name.toUpperCase())}</span>
        <div class="sk-levels">${open.map((n, i) => `<button type="button" class="sk-lv${n === target ? ' on' : ''}${i && w(open[i - 1]) !== w(n) ? ' gap' : ''}" data-lv="${n}" aria-label="Level ${n}">${n}</button>`).join('')}</div>
        <div class="sk-go"><button type="button" class="sk-back" data-close>${backLabel}</button><button type="button" data-apply ${pick ? '' : 'disabled'}>USE IT</button></div>` : `${locked ? msg : ''}<b>Beat The Storm on Level 5 to start choosing skies.</b>
        <div class="sk-go"><button type="button" class="sk-back" data-close style="flex:1">${backLabel}</button></div>`}</div>
    </div>`;
    const row = box.querySelector('.sk-levels'), on = row && row.querySelector('.on');
    if (row) {
      if (lvScroll != null) row.scrollLeft = lvScroll;
      if (on && (lvScroll == null || jump)) requestAnimationFrame(() => on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: lvScroll == null ? 'auto' : 'smooth' }));
    }
    jump = false;
  };
  const close = () => { if (!box) return; box.remove(); box = null; setTimeout(() => { G.galleryOpen = false; done && done(); }, 50); };
  box.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.id) {
      const s = skyById(t.dataset.id);
      if (s && !s.open) { hint = String(hint) === t.dataset.id ? null : t.dataset.id; pick = null; }
      else { pick = t.dataset.id; hint = null; }
      render(); return;
    }
    if (t.dataset.lv) { target = +t.dataset.lv; hint = null; jump = true; render(); return; }
    if ('apply' in t.dataset && pick && target) {
      const id = /^\d+$/.test(pick) ? +pick : pick;
      try { localStorage.setItem(pickKey, JSON.stringify({ ...read(pickKey), [target]: id })); } catch (err) { /* fine */ }
      window.dispatchEvent(new CustomEvent('starhalt:sky', { detail: { level: target } }));
      pick = null; hint = null; render(); return;
    }
    if ('reset' in t.dataset) { try { localStorage.removeItem(pickKey); } catch (err) { /* fine */ } pick = null; render(); return; }
    if ('close' in t.dataset) close();
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } e.stopPropagation(); });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  render();
  document.body.appendChild(box);
}
