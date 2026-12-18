// Opening cards: when the game opens, at most ONE card, then the clean title
// screen. In this order of importance:
//   1. What's New (once per update)
//   2. A new season starting (once per season, from the calendar in daily.js)
//   3. An event: the season's special weekend, or one listed in news.json
//      (once per event)
// Brand-new players see none of these on their first visit (it's all new).
//
// news.json is read from the website first (so news and events can change
// any day, without an App Store update), then the copy the game shipped with
// (works offline). How to edit it: docs/LIVE-OPS.md.
import { G } from './state.js?v=202612181000';
import { openStore } from './store.js';
import { currentSeason, todayISO } from './daily.js';

const LIVE = 'https://sebastianomalley.github.io/space-game/beta/news.json';
let news = null, shown = false;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* fine */ } },
};

async function fetchJSON(url, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal, cache: 'no-cache' }); return r.ok ? await r.json() : null; }
  catch (e) { return null; } finally { clearTimeout(t); }
}
export async function loadNews() {
  news = (await fetchJSON(LIVE + '?t=' + Math.floor(Date.now() / 3.6e6), 3500))   // (Fresh at most hourly.)
    || (await fetchJSON(new URL('../news.json', import.meta.url).href, 3000));
  if (news) store.set('starhalt-news-cache', JSON.stringify(news));
  else { try { news = JSON.parse(store.get('starhalt-news-cache') || 'null'); } catch (e) { news = null; } }
  return news || {};
}

const fmt = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Events running today: news.json's, then the current season's weekend.
// An event marked "preview": true only shows in the beta (?debug).
export function activeEvents(day = todayISO()) {
  const preview = new URLSearchParams(location.search).has('debug');
  const s = currentSeason(), list = (news?.events || []).filter((e) => !e.preview || preview);
  if (s.event) list.push({ id: s.id + '-weekend', title: s.event.name.toUpperCase(), text: `Double Season XP through ${fmt(s.event.end)}`, start: s.event.start, end: s.event.end, store: 'missions' });
  return list.filter((e) => (e.start || '0000-00-00') <= day && day <= (e.end || '9999-12-31'));
}

// The one card for this opening (or none).
function pickCard() {
  const newPlayer = !store.get('starhalt-news-seen') && !store.get('starhalt-campaign-v6') && !store.get('starhalt-wallet');
  const s = currentSeason(), w = news?.whatsNew, ev = activeEvents()[0];
  const mark = () => {   // Everything current counts as seen.
    if (w?.id) store.set('starhalt-news-seen', w.id);
    store.set('starhalt-season-seen', s.id);
    if (ev) store.set('starhalt-event-seen', ev.id);
  };
  if (newPlayer) { mark(); return null; }
  if (w?.id && store.get('starhalt-news-seen') !== w.id)
    return { kicker: "WHAT'S NEW", title: w.title || 'UPDATE', items: w.items || [], seen: () => store.set('starhalt-news-seen', w.id) };
  if (store.get('starhalt-season-seen') !== s.id)
    return { kicker: `SEASON ${s.n} IS HERE`, title: s.name.toUpperCase(), color: s.color, store: 'missions',
      items: ['A new reward bar to fill by playing', '3 new looks: ' + s.looks.map((l) => l.name).join(', '), 'Runs until ' + fmt(s.end)],
      seen: () => store.set('starhalt-season-seen', s.id) };
  if (ev && store.get('starhalt-event-seen') !== ev.id)
    return { kicker: 'EVENT', title: ev.title, items: ev.text ? [ev.text] : [], store: ev.store, seen: () => store.set('starhalt-event-seen', ev.id) };
  return null;
}

function showCard(c, next) {
  shown = true;
  G.pitchOpen = true;   // Keeps game input off while the card is up.
  const box = document.createElement('div');
  box.className = 'pitch';
  box.innerHTML = `
    <div class="pitch-card" role="dialog" aria-label="${esc(c.kicker)}">
      <div class="pitch-kicker"${c.color ? ` style="color:${c.color}"` : ''}>${esc(c.kicker)}</div>
      <h1 class="pitch-title">${esc(c.title)}</h1>
      <ul class="pitch-list">${c.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      ${c.store ? '<button class="pitch-close" type="button" data-look style="margin-right:8px">SEE REWARDS</button>' : ''}
      <button class="pitch-close" type="button" data-go>CONTINUE</button>
    </div>`;
  const close = (then) => { box.remove(); c.seen(); setTimeout(() => { G.pitchOpen = false; then && then(); }, 50); };
  box.querySelector('[data-go]').addEventListener('click', () => close(next));
  box.querySelector('[data-look]')?.addEventListener('click', () => close(() => openStore(c.store)));
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); close(); } });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.appendChild(box);
  box.querySelector('[data-go]').focus({ preventScroll: true });
}

// Run once at startup: waits for the title screen, then shows the card (if any).
export async function startNews() {
  await loadNews();
  const wait = setInterval(() => {
    if (shown) { clearInterval(wait); return; }
    const title = !G.gameStarted && !G.pitchOpen && !G.levelsOpen && !G.creditsOpen && !G.modesOpen && !G.galleryOpen && G.titleReady;
    if (!title) return;
    clearInterval(wait);
    if (new URLSearchParams(location.search).has('cards')) { walkthrough(); return; }
    const c = pickCard();
    if (c) showCard(c); else shown = true;
  }, 400);
}

// Preview (?cards in the address): every kind of opening card, one after
// another, as a returning player would see them across several openings.
function walkthrough() {
  const s = currentSeason(), w = news?.whatsNew;
  const list = [];
  if (w) list.push({ kicker: "WHAT'S NEW", title: w.title || 'UPDATE', items: w.items || [] });
  list.push({ kicker: `SEASON ${s.n} IS HERE`, title: s.name.toUpperCase(), color: s.color, store: 'missions',
    items: ['A new reward bar to fill by playing', '3 new looks: ' + s.looks.map((l) => l.name).join(', '), 'Runs until ' + fmt(s.end)] });
  if (s.event) list.push({ kicker: 'EVENT', title: s.event.name.toUpperCase(), store: 'missions',
    items: [`Double Season XP through ${fmt(s.event.end)}`] });
  const step = () => { const c = list.shift(); if (c) showCard({ ...c, seen: () => {} }, step); };
  step();
}
