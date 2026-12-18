// The Store: Hangar upgrades (Stardust), Looks (Crystals), and Crystals &
// Offers (real money, through the App Store). Opened from the title menu
// and from the Ship Hangar.
import { G } from './state.js?v=202612191600';
import { shipImages } from './art.js?v=202612191600';
import {
  wallet, onWallet, UPGRADES, UPGRADE_DUST, UPGRADE_CRYSTALS, level, buyUpgrade, SKINS, STYLES, owns, buyLook,
  equippedSkin, equippedStyle, equipLook, skinFor, PRODUCTS, ownsProduct, buy, restore, loadPrices, canBuy, priceReady, TEST_STORE,
} from './economy.js';
import { dailies, missionText, hoursLeft, MISSION_DUST, ALL_DONE_CRYSTALS, SEASON, season, tierReached, reward, SEASON_LOOKS, currentSeason, doubleXP, SEASONS, todayISO, seasonOver } from './daily.js';
import { isNativeApp } from './pitch.js?v=202612191600';
import { has } from './economy.js';
import { SKY_PACKS, WORLD_PACKS } from './packs.js';

const CSS = `
.store{position:fixed;inset:0;z-index:60;display:flex;justify-content:center;background:radial-gradient(circle at 50% 0,#12224a,#030714 60%);color:#eaf6ff;font:15px system-ui,sans-serif;overscroll-behavior:contain}
.store .st-card{width:min(100%,560px);height:100%;overflow-y:auto;padding:max(16px,env(safe-area-inset-top)) 16px 40px;box-sizing:border-box}
.store header{display:flex;align-items:center;justify-content:space-between;gap:10px}
.store h2{font:22px "Starhalt Bold",sans-serif;letter-spacing:2px;margin:0}
.store button{font:inherit;color:inherit;cursor:pointer}
.st-back{background:#101b31;border:1px solid #2b3d5c;border-radius:12px;padding:8px 14px}
.st-purse{display:flex;gap:10px;margin:14px 0 10px}
.st-purse span{flex:1;padding:9px 12px;border-radius:12px;background:#0b1428;border:1px solid #23365a;font:700 16px system-ui}
.st-purse i{font-style:normal;font-weight:400;font-size:12px;color:#8fa6c8;display:block;letter-spacing:1px}
.st-dust{color:#ffd66e}.st-crys{color:#7ff3ff}
.st-tabs{display:flex;gap:6px;margin:8px 0 14px}
.st-tabs button{flex:1;padding:10px 4px;border-radius:12px;background:#0b1428;border:1px solid #23365a;font:700 12px system-ui;letter-spacing:1px}
.st-tabs button[aria-pressed=true]{background:#14385a;border-color:#7ef0ff;box-shadow:0 0 14px -4px #7ef0ff}
.st-test{margin:-4px 0 12px;padding:7px 10px;border-radius:10px;background:#3a2a05;border:1px solid #ffcf5a;color:#ffe3a0;font:12px system-ui}
.st-row{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;background:#0d1730;border:1px solid #20314f;margin-bottom:10px}
.st-row.best{border-color:#ffcf5a;box-shadow:0 0 16px -6px #ffcf5a}
.st-ico{width:46px;height:46px;flex:none;display:grid;place-items:center;border-radius:12px;background:#132445;font-size:24px;color:#7ef0ff}
.st-ico img{max-width:40px;max-height:42px}
.st-txt{flex:1;min-width:0}.st-txt b{display:block;font-size:15px}.st-txt small{color:#9fb3cf;font-size:12px}
.st-pips{display:flex;gap:4px;margin-top:5px}.st-pips i{width:22px;height:5px;border-radius:3px;background:#283a5c}.st-pips i.on{background:#7ef0ff;box-shadow:0 0 6px #7ef0ff}
.st-buy{display:flex;flex-direction:column;gap:5px;flex:none}
.st-buy button{min-width:84px;padding:8px 10px;border-radius:10px;border:0;background:#7ef0ff;color:#04101f;font:700 13px system-ui}
.st-buy button.alt{background:#132445;color:#7ff3ff;border:1px solid #2f5a85}
.st-buy button:disabled{opacity:.45;cursor:default}
.st-buy button.own{background:#1d3b2a;color:#8dffb4;border:1px solid #3c8a5c}
.st-flag{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#ffcf5a;color:#2a1b00;font:700 10px system-ui;vertical-align:middle}
.st-h{font:700 12px system-ui;letter-spacing:2px;color:#8fa6c8;margin:16px 0 8px}
.st-swatch{width:30px;height:30px;border-radius:50%;border:2px solid #fff4}
.st-foot{display:flex;gap:8px;margin-top:16px}.st-foot button{flex:1;padding:11px;border-radius:12px;background:#101b31;border:1px solid #2b3d5c}
.st-bar{height:7px;border-radius:4px;background:#22314f;margin:6px 0 4px;overflow:hidden}.st-bar i{display:block;height:100%;background:linear-gradient(90deg,#7ef0ff,#c38bff);border-radius:4px}
.st-rowlabels{display:flex;flex-direction:column;gap:0;float:left;margin:28px 6px 0 0;font:700 9px system-ui;letter-spacing:1px;color:#8fa6c8}.st-rowlabels span{height:58px;display:flex;align-items:center}
.st-track{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 10px}
.st-col{display:flex;flex-direction:column;gap:6px;align-items:center;flex:none}.st-col>b{font:700 11px system-ui;color:#5d6f8f}.st-col>b.on{color:#7ef0ff}
.st-tier{width:64px;height:52px;border-radius:10px;background:#0d1730;border:1px solid #20314f;display:grid;place-items:center;text-align:center;padding:2px}
.st-tier small{font:700 11px system-ui;color:#cfe0f5}.st-tier.prem{background:#1b1530;border-color:#4d3a7a}.st-tier.big{border-color:#ffcf5a}
.st-tier.got{border-color:#7ef0ff;box-shadow:inset 0 0 12px -4px #7ef0ff}.st-tier.got small:after{content:" ✓";color:#8dffb4}
.st-tier.lock{opacity:.55}
.st-note{color:#8fa6c8;font-size:12px;line-height:1.4;margin-top:12px}
.st-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);padding:10px 16px;border-radius:999px;background:#071226f2;border:1px solid #7ef0ff;font:700 13px system-ui;z-index:61;pointer-events:none}
`;
let box = null, tab = 'upgrades', off = null;
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

function toast(text) {
  const t = document.createElement('div'); t.className = 'st-toast'; t.textContent = text;
  document.body.append(t); setTimeout(() => t.remove(), 1800);
}
function pips(n) { return '<div class="st-pips">' + [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') + '</div>'; }

function upgradesTab() {
  const w = wallet();
  return '<div class="st-h">HANGAR UPGRADES · EARN STARDUST BY PLAYING</div>' + UPGRADES.map((u) => {
    const l = level(u.id), max = l >= 3;
    return `<div class="st-row"><div class="st-ico">${u.icon}</div><div class="st-txt"><b>${u.name}</b><small>${u.per}</small>${pips(l)}</div>
      <div class="st-buy">${max ? '<button class="own" disabled>MAX</button>' : `
        <button data-up="${u.id}" ${w.dust < UPGRADE_DUST[l] ? 'disabled' : ''}>✦ ${fmt(UPGRADE_DUST[l])}</button>
        <button class="alt" data-upc="${u.id}" ${w.crystals < UPGRADE_CRYSTALS[l] ? 'disabled' : ''}>◆ ${UPGRADE_CRYSTALS[l]}</button>`}</div></div>`;
  }).join('') + '<p class="st-note">Every level you finish turns your points into Stardust (1 per 20 points). Upgrades power up the campaign and Level Select; Boss Rush and Endless use standard ships so the leaderboards stay fair.</p>';
}

function looksTab() {
  const w = wallet(), mark = Math.min(6, Math.max(1, G.shipMark || 1));
  const skinRow = (s) => {
    const own = owns(s.id), on = equippedSkin() === s.id, pic = skinFor(mark, s.id);
    let src = ''; try { src = pic.toDataURL ? pic.toDataURL() : pic.src; } catch (e) { src = shipImages[mark - 1].src; }
    return `<div class="st-row"><div class="st-ico"><img alt="" src="${src}"></div><div class="st-txt"><b>${s.name}</b><small>${s.season ? 'Season ' + s.seasonN + ' premium reward' : 'Ship skin for all six ships'}</small></div>
      <div class="st-buy">${own ? `<button class="${on ? 'own' : 'alt'}" data-equip="skin:${s.id}">${on ? '✓ ON' : 'USE'}</button>` : s.season ? `<button class="alt" disabled>SEASON ${s.tier}</button>` : `<button data-look="${s.id}" ${w.crystals < s.cost ? 'disabled' : ''}>◆ ${s.cost}</button>`}</div></div>`;
  };
  const styleRow = (s) => {
    const own = owns(s.id), on = equippedStyle()?.id === s.id;
    return `<div class="st-row"><div class="st-ico"><span class="st-swatch" style="background:linear-gradient(135deg,${s.engine},${s.laser})"></span></div><div class="st-txt"><b>${s.name}</b><small>${s.season ? 'Season ' + s.seasonN + ' premium reward' : 'Engine flames and laser color'}</small></div>
      <div class="st-buy">${own ? `<button class="${on ? 'own' : 'alt'}" data-equip="style:${s.id}">${on ? '✓ ON' : 'USE'}</button>` : s.season ? `<button class="alt" disabled>SEASON ${s.tier}</button>` : `<button data-look="${s.id}" ${w.crystals < s.cost ? 'disabled' : ''}>◆ ${s.cost}</button>`}</div></div>`;
  };
  // New painted backgrounds (coming soon until the art is added: see packs.js).
  const skyRow = (s) => `<div class="st-row"><div class="st-ico">${s.ready && s.images[0] ? `<img alt="" src="/space-game/beta/artwork/packs/${s.id}/${s.images[0]}">` : '🌌'}</div><div class="st-txt"><b>${s.name}</b><small>${s.note}${owns(s.id) ? ' · in Space Gallery' : ''}</small></div>
    <div class="st-buy">${!s.ready ? '<button class="alt" disabled>COMING SOON</button>' : owns(s.id) ? '<button class="own" disabled>OWNED</button>' : `<button data-pack="${s.id}" ${w.crystals < s.cost ? 'disabled' : ''}>◆ ${s.cost}</button>`}</div></div>`;
  // Season looks show during their season, or once you own them.
  const now = currentSeason().id, shown = (s) => !s.season || s.season === now || owns(s.id);
  // In the app, nothing "coming soon" is listed (Apple wants every item to work).
  const skies = SKY_PACKS.filter((p) => p.ready || !isNativeApp());
  return '<div class="st-h">SHIP SKINS</div>' + SKINS.filter(shown).map(skinRow).join('') + '<div class="st-h">ENGINE & LASER STYLES</div>' + STYLES.filter(shown).map(styleRow).join('') +
    (skies.length ? '<div class="st-h">SKY PACKS · NEW BACKGROUNDS</div>' + skies.map(skyRow).join('') : '');
}

function offersTab() {
  const row = (p) => {
    const own = ownsProduct(p);
    const icon = p.crystals ? '◆' : { full: '★', starter: '🎁', doubler: '✦', noads: '⊘', season1: '🏆' }[p.ent] || '★';
    const btn = own ? '<button class="own" disabled>OWNED</button>' : canBuy() && priceReady(p) ? `<button data-buy="${p.id}">${p.price}</button>` : `<button class="alt" disabled>${isNativeApp() ? 'COMING SOON' : 'IN THE APP'}</button>`;
    return `<div class="st-row${p.best && !own ? ' best' : ''}"><div class="st-ico">${icon}</div><div class="st-txt"><b>${p.name}${p.best && !own ? '<span class="st-flag">BEST VALUE</span>' : ''}</b><small>${p.note}</small></div><div class="st-buy">${btn}</div></div>`;
  };
  // Season Passes live on the Missions tab; Remove Ads only shows if the game ever has video offers.
  const once = PRODUCTS.filter((p) => !p.crystals && !p.season && !p.world && (p.ent !== 'noads' || window.StarhaltAds)), packs = PRODUCTS.filter((p) => p.crystals);
  const worlds = WORLD_PACKS.filter((w) => w.ready || !isNativeApp());
  const worldRow = (w) => { const p = w.ready && PRODUCTS.find((x) => x.id === w.product);
    return p ? row({ ...p, name: w.name, note: w.note }) : `<div class="st-row"><div class="st-ico">🪐</div><div class="st-txt"><b>${w.name}</b><small>${w.note}</small></div>
    <div class="st-buy"><button class="alt" disabled>COMING SOON</button></div></div>`; };
  return '<div class="st-h">OFFERS</div>' + once.map(row).join('') + (worlds.length ? '<div class="st-h">WORLD PACKS</div>' + worlds.map(worldRow).join('') : '') + '<div class="st-h">CRYSTALS</div>' + packs.map(row).join('') +
    `<div class="st-foot"><button data-restore>Restore Purchases</button></div>
     <p class="st-note">Purchases are one-time unless marked as Crystals. Crystals buy skins, styles and instant upgrades. Nothing in the Store is needed to finish the game.</p>
     <p class="st-note"><a href="https://sebastianomalley.github.io/space-game/privacy.html" target="_blank" rel="noopener" style="color:#7ff3ff">Privacy Policy</a> &nbsp;·&nbsp; <a href="https://sebastianomalley.github.io/space-game/support.html" target="_blank" rel="noopener" style="color:#7ff3ff">Support</a></p>`;
}

function missionsTab() {
  const d = dailies();
  const rows = d.list.map((m) => `<div class="st-row"><div class="st-ico">${m.done ? '✓' : '◎'}</div><div class="st-txt"><b>${missionText(m)}</b>
    <div class="st-bar"><i style="width:${Math.round(100 * m.have / m.n)}%"></i></div><small>${m.done ? 'Complete' : Math.floor(m.have).toLocaleString('en-US') + ' / ' + m.n.toLocaleString('en-US')}</small></div>
    <div class="st-buy"><button class="${m.done ? 'own' : 'alt'}" disabled>${m.done ? '✓ +' + MISSION_DUST : '✦ ' + MISSION_DUST}</button></div></div>`).join('');
  const cur = currentSeason(), pid = 'starhalt.' + cur.id;
  const s = season(), t = tierReached(), into = s.xp - t * SEASON.xpPer, prem = has(cur.id);
  const endDate = new Date(cur.end + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const ev = cur.event, evDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const cell = (tier, premium) => {
    const r = reward(tier, premium), got = tier <= t && (!premium || prem);
    return `<div class="st-tier${got ? ' got' : ''}${premium ? ' prem' : ''}${premium && !prem ? ' lock' : ''}${cur.looks.some((l) => l.tier === tier) && premium ? ' big' : ''}"><small>${r.label}</small></div>`;
  };
  const track = Array.from({ length: SEASON.tiers }, (_, i) => i + 1).map((n) => `<div class="st-col"><b class="${n <= t ? 'on' : ''}">${n}</b>${cell(n, false)}${cell(n, true)}</div>`).join('');
  return `<div class="st-h">DAILY MISSIONS · NEW ONES IN ${hoursLeft()}H</div>${rows}
    <p class="st-note">Finish all three for a bonus ${ALL_DONE_CRYSTALS} Crystals. Each mission also gives Season XP.</p>
    <div class="st-h">${seasonOver() ? SEASON.name.toUpperCase() + ' HAS ENDED · NEW SEASON COMING SOON' : SEASON.name.toUpperCase() + ' · ENDS ' + endDate.toUpperCase()}</div>
    ${doubleXP() ? `<p class="st-note" style="color:#ffd66e">${ev.name.toUpperCase()}: DOUBLE SEASON XP THROUGH ${evDate(ev.end).toUpperCase()}</p>` : ''}
    ${(() => {   // In a season's last three weeks: a look ahead at the next one.
      const next = SEASONS.find((x) => x.n === cur.n + 1), left = (new Date(cur.end + 'T23:59:59') - new Date(todayISO() + 'T00:00:00')) / 864e5;
      return next && left <= 21 ? `<p class="st-note" style="color:${next.color}">NEXT: SEASON ${next.n} · ${next.name.toUpperCase()} · STARTS ${evDate(next.start).toUpperCase()}</p>` : '';
    })()}
    <div class="st-row"><div class="st-ico">🏆</div><div class="st-txt"><b>Tier ${t} / ${SEASON.tiers}</b><div class="st-bar"><i style="width:${t >= SEASON.tiers ? 100 : Math.round(100 * into / SEASON.xpPer)}%"></i></div><small>${t >= SEASON.tiers ? 'Season complete!' : into + ' / ' + SEASON.xpPer + ' XP to the next tier'}</small></div>
      <div class="st-buy">${prem ? '<button class="own" disabled>PREMIUM ✓</button>' : seasonOver() ? '<button class="alt" disabled>ENDED</button>' : (canBuy() && priceReady(PRODUCTS.find((p) => p.id === pid)) ? `<button data-buy="${pid}">${PRODUCTS.find((p) => p.id === pid).price}</button>` : `<button class="alt" disabled>${isNativeApp() ? 'COMING SOON' : 'IN THE APP'}</button>`)}</div></div>
    <div class="st-rowlabels"><span>FREE</span><span>PREMIUM</span></div>
    <div class="st-track">${track}</div>
    <p class="st-note">Free row: everyone earns it by playing. Premium row (Season Pass): bigger Stardust and Crystal drops, plus looks only this season gives: ${cur.looks.map((l) => `${l.name} (tier ${l.tier})`).join(', ')}. Rewards already reached are given the moment you get the pass. Looks you earn are yours to keep. ${ev ? `Double XP during ${ev.name}, ${evDate(ev.start)}–${evDate(ev.end)}.` : ''}</p>`;
}

function render() {
  if (!box) return;
  const w = wallet(), keep = box.querySelector('.st-card')?.scrollTop || 0;
  box.querySelector('.st-card').innerHTML = `
    <header><h2>STORE</h2><button class="st-back" data-close>Back</button></header>
    <div class="st-purse"><span class="st-dust"><i>STARDUST</i>✦ ${fmt(w.dust)}</span><span class="st-crys"><i>CRYSTALS</i>◆ ${fmt(w.crystals)}</span></div>
    ${TEST_STORE ? '<div class="st-test">TEST STORE: purchases here are simulated. No money is charged.</div>' : ''}
    <div class="st-tabs">${[['upgrades', 'UPGRADES'], ['looks', 'LOOKS'], ['missions', 'MISSIONS'], ['offers', 'OFFERS']].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>
    ${tab === 'upgrades' ? upgradesTab() : tab === 'looks' ? looksTab() : tab === 'missions' ? missionsTab() : offersTab()}`;
  box.querySelector('.st-card').scrollTop = keep;
}

export function openStore(startTab, onClose) {
  if (box) return;
  if (startTab) tab = startTab;
  if (!document.getElementById('store-css')) { const s = document.createElement('style'); s.id = 'store-css'; s.textContent = CSS; document.head.append(s); }
  G.modesOpen = true;
  box = document.createElement('div');
  box.className = 'store'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Store');
  box.innerHTML = '<div class="st-card"></div>';
  document.body.append(box);
  render();
  loadPrices().then(render);
  off = onWallet(render);
  const close = () => {
    if (!box) return;
    off && off(); box.remove(); box = null;
    setTimeout(() => { G.modesOpen = false; }, 50);
    onClose && onClose();
  };
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if ('close' in d) return close();
    if (d.tab) { tab = d.tab; box.querySelector('.st-card').scrollTop = 0; return render(); }
    if (d.up) { if (buyUpgrade(d.up)) toast('Upgraded!'); return; }
    if (d.upc) { if (buyUpgrade(d.upc, true)) toast('Upgraded!'); return; }
    if (d.pack) { const pack = SKY_PACKS.find((x) => x.id === d.pack); if (pack && buyLook(pack)) toast(pack.name + ': new skies in the Space Gallery'); return; }
    if (d.look) { const item = [...SKINS, ...STYLES].find((x) => x.id === d.look); if (item && buyLook(item)) { equipLook(SKINS.includes(item) ? 'skin' : 'style', item.id); toast(item.name + ' unlocked'); } return; }
    if (d.equip) { const [kind, id] = d.equip.split(':'); equipLook(kind, id); return; }
    if (d.buy) {
      b.disabled = true; b.textContent = '…';
      const r = await buy(d.buy);
      toast(r.ok ? (r.test ? 'Test purchase complete' : 'Thank you!') : r.unavailable ? 'Available in the STARHALT app' : 'Purchase not completed');
      render(); return;
    }
    if ('restore' in d) { const n = await restore(); toast(n > 0 ? 'Restored ' + n + ' purchase' + (n > 1 ? 's' : '') : n === 0 ? 'Nothing to restore' : 'Could not restore right now'); render(); }
  });
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  const openedAt = performance.now();
  box.addEventListener('click', (e) => { if (performance.now() - openedAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  box.querySelector('[data-close]')?.focus({ preventScroll: true });
}
