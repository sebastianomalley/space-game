// The Skies picker: put any painted background you've unlocked on any level
// you've opened. It replaces the NASA photo gallery in the App Store app
// (the website keeps the NASA gallery; ?skies shows this one there too).
//
// What's in it:
//   World skies: each level's own painting (open once its world's boss is beaten)
//   New skies:   5 extra paintings per world, also unlocked by its boss (packs.js)
//   Discoveries: 12 rare paintings for special feats
//   Sky Packs:   sets bought in the Store with Crystals (packs.js)
// Choices are saved in the same place as gallery photos (collection.js).
import { G } from './state.js?v=202612181400';
import { collection, names, art, pickKey, read, slotOpen } from '/space-game/beta/collection.js';
import { SKY_PACKS, NEW_WORLD_SKIES } from './packs.js';
import { owns } from './economy.js';
import { atlas } from '/space-game/beta/atlas.js';

export const useSkiesPicker = () => {
  const q = new URLSearchParams(location.search);
  if (q.has('skies')) return true;
  try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; }
};

// Every sky, with where its picture is and whether it's yours yet.
export function catalog() {
  const p = read(), col = collection(p);
  const list = col.map((c) => ({ id: c.id, src: art(c.id), name: c.name, open: c.open, hint: c.hint, group: c.id <= 30 ? 'world' : 'rare' }));
  for (const s of NEW_WORLD_SKIES) {
    const world = Math.ceil(s.n / 5);
    list.push({ id: 'alt-' + s.n, src: `/space-game/beta/artwork/alt/${s.n}.webp`, name: s.name, open: slotOpen(world * 5, p), hint: 'Defeat ' + atlas[world - 1].boss, group: 'new' });
  }
  for (const pack of SKY_PACKS) if (pack.ready) pack.images.forEach((file, i) => {
    list.push({ id: `pack-${pack.id}-${i + 1}`, src: `/space-game/beta/artwork/packs/${pack.id}/${file}`, name: pack.name + ' ' + (i + 1), open: owns(pack.id), hint: 'Store → Looks', group: 'pack' });
  });
  return list;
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
.sk-tile.locked{cursor:default}.sk-tile.locked img{filter:brightness(.25) blur(2px)}
.sk-tile span{position:absolute;left:0;right:0;bottom:0;padding:14px 4px 4px;font:600 10px/1.2 system-ui,sans-serif;color:#e6efff;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.85))}
.sk-tile.locked span{color:#9aa8c2}
.sk-bar{position:sticky;bottom:-18px;margin:16px -16px -18px;padding:12px 16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;
  background:rgba(8,6,24,.96);border-top:1px solid rgba(159,240,255,.25)}
.sk-bar b{flex:1 1 100%;font:600 13px system-ui,sans-serif;color:#e6efff}
.sk-bar select{flex:1;min-width:0;padding:10px;border-radius:10px;background:#0f1530;color:#e6efff;border:1px solid rgba(159,240,255,.4);font:600 14px system-ui,sans-serif}
.sk-bar button{padding:10px 16px;border-radius:999px;border:0;font:11px "Arcade",monospace;cursor:pointer;background:linear-gradient(90deg,#ff2ec8,#7a3cff 55%,#38d8ff);color:#fff}
.sk-bar button:disabled{opacity:.4;cursor:default}
.sk-note{font:600 12px/1.5 system-ui,sans-serif;color:#b9c6da;margin:6px 4px}
.sk-foot{display:flex;justify-content:center;gap:10px;margin-top:14px}`;

let box = null;
// level: open on that level (0 = let the player choose); done: runs on close.
export function openSkies(level = 0, done = null) {
  if (box) return;
  if (!document.getElementById('skies-css')) { const s = document.createElement('style'); s.id = 'skies-css'; s.textContent = CSS; document.head.append(s); }
  G.galleryOpen = true;
  const open = Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => slotOpen(n));
  let pick = null, target = open.includes(level) ? level : open[0] || 0;
  box = document.createElement('div');
  box.className = 'pitch skies';
  const render = () => {
    const keep = box.scrollTop;   // Stay where the player was scrolled to.
    requestAnimationFrame(() => { if (box) box.scrollTop = keep; });
    const sky = catalog(), picks = read(pickKey);
    const tile = (s) => `<button class="sk-tile${s.open ? '' : ' locked'}${String(pick) === String(s.id) ? ' on' : ''}" data-id="${s.id}" ${s.open ? '' : 'disabled'} aria-label="${esc(s.name)}">
        <img loading="lazy" alt="" src="${s.src}"><span>${s.open ? esc(s.name) : '🔒 ' + esc(s.hint)}</span></button>`;
    const group = (g, title) => { const l = sky.filter((s) => s.group === g); return l.length ? `<div class="sk-h">${title}</div><div class="sk-grid">${l.map(tile).join('')}</div>` : ''; };
    const cur = target ? (skyById(picks[target]) || skyById(target)) : null;
    box.innerHTML = `<div class="pitch-card" role="dialog" aria-label="Skies">
      <div class="pitch-kicker" style="text-align:center">SPACE GALLERY</div>
      <h1 class="pitch-title" style="font-size:clamp(30px,8vw,44px)">YOUR SKIES</h1>
      <p class="sk-note">Beat a world's boss to open its levels and unlock new skies. Pick a sky, then a level to put it on.</p>
      ${group('world', 'WORLD SKIES')}${group('new', 'NEW SKIES')}${group('rare', 'DISCOVERIES')}${group('pack', 'SKY PACKS')}
      <div class="sk-foot"><button class="pitch-close" type="button" data-reset>RESTORE ORIGINALS</button><button class="pitch-close" type="button" data-close>DONE</button></div>
      <div class="sk-bar">${open.length ? `
        <b>${pick ? 'Put “' + esc(skyById(pick)?.name || '') + '” on:' : 'Level ' + target + ' now shows “' + esc(cur?.name || names[target - 1]) + '”. Tap a sky to change it.'}</b>
        <select data-level>${open.map((n) => `<option value="${n}" ${n === target ? 'selected' : ''}>Level ${n}</option>`).join('')}</select>
        <button type="button" data-apply ${pick ? '' : 'disabled'}>USE IT</button>` : '<b>Beat The Storm on Level 5 to start choosing skies.</b>'}</div>
    </div>`;
  };
  const close = () => { if (!box) return; box.remove(); box = null; setTimeout(() => { G.galleryOpen = false; done && done(); }, 50); };
  box.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.id) { pick = t.dataset.id; render(); return; }
    if ('apply' in t.dataset && pick && target) {
      const id = /^\d+$/.test(pick) ? +pick : pick;
      try { localStorage.setItem(pickKey, JSON.stringify({ ...read(pickKey), [target]: id })); } catch (err) { /* fine */ }
      window.dispatchEvent(new CustomEvent('starhalt:sky', { detail: { level: target } }));
      pick = null; render(); return;
    }
    if ('reset' in t.dataset) { try { localStorage.removeItem(pickKey); } catch (err) { /* fine */ } pick = null; render(); return; }
    if ('close' in t.dataset) close();
  });
  box.addEventListener('change', (e) => { if (e.target.dataset.level !== undefined) { target = +e.target.value; render(); } });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } e.stopPropagation(); });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  render();
  document.body.appendChild(box);
}
