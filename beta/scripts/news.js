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
import { G } from './state.js?v=202612200300';
import { openStore } from './store.js';
import { currentSeason, todayISO, SEASONS } from './daily.js';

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
    return { ...seasonCard(s), seen: () => store.set('starhalt-season-seen', s.id) };
  if (ev && store.get('starhalt-event-seen') !== ev.id)
    return { kicker: 'EVENT', title: ev.title, items: ev.text ? [ev.text] : [], store: ev.store, theme: s.theme, seen: () => store.set('starhalt-event-seen', ev.id) };
  return null;
}

// A season's card: its own colors, and the new looks picked out.
function seasonCard(s) {
  return { kicker: `SEASON ${s.n} IS HERE`, title: s.name.toUpperCase(), store: 'missions', theme: s.theme,
    items: ['A new reward bar to fill by playing',
      { html: '3 new looks: ' + s.looks.map((l) => `<b>${esc(l.name)}</b>`).join(', ') },
      'Runs until ' + fmt(s.end)] };
}
const DEFAULT_THEME = { a: '#9ff0ff', b: '#ff4fd8', bg: 'rgba(20, 10, 48, .9)' };
function cardStyle() {
  if (document.getElementById('news-css')) return;
  const st = document.createElement('style'); st.id = 'news-css';
  st.textContent = `
  .news-card{background:radial-gradient(ellipse at 50% 0%,color-mix(in srgb,var(--b) 22%,transparent),transparent 60%),linear-gradient(180deg,var(--bg),rgba(4,2,14,.95));
    border:1px solid color-mix(in srgb,var(--b) 60%,transparent);box-shadow:0 0 44px color-mix(in srgb,var(--b) 30%,transparent),inset 0 1px 0 rgba(255,255,255,.08)}
  .news-card .pitch-kicker{color:var(--a);letter-spacing:3px}
  .news-card .pitch-title{margin:12px 0 10px;background:linear-gradient(180deg,var(--a) 0%,#fff 46%,var(--b) 54%,color-mix(in srgb,var(--a) 70%,#fff) 100%);
    -webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 12px color-mix(in srgb,var(--b) 70%,transparent)) drop-shadow(0 0 2px #0a0620)}
  .news-rule{height:2px;margin:0 auto 6px;width:70%;background:linear-gradient(90deg,transparent,var(--a),transparent);opacity:.8}
  .news-list{list-style:none;margin:10px 0 8px;padding:0}
  .news-list li{font:600 16px/1.5 "Starhalt",system-ui,sans-serif;letter-spacing:.03em;color:#e6efff;padding:11px 8px;border-top:1px solid rgba(255,255,255,.08)}
  .news-list li:first-child{border-top:0}
  .news-list li::before{content:"";display:inline-block;width:7px;height:7px;margin:0 12px 2px 0;transform:rotate(45deg);background:var(--a);box-shadow:0 0 8px var(--a)}
  .news-list b{color:var(--a);font-weight:700}`;
  document.head.append(st);
}

function showCard(c, next) {
  shown = true;
  cardStyle();
  G.pitchOpen = true;   // Keeps game input off while the card is up.
  const t = c.theme || DEFAULT_THEME;
  const box = document.createElement('div');
  box.className = 'pitch';
  box.innerHTML = `
    <div class="pitch-card news-card" role="dialog" aria-label="${esc(c.kicker)}" style="--a:${t.a};--b:${t.b};--bg:${t.bg}">
      <div class="pitch-kicker">${esc(c.kicker)}</div>
      <h1 class="pitch-title">${esc(c.title)}</h1>
      <div class="news-rule"></div>
      <ul class="news-list">${c.items.map((i) => `<li>${typeof i === 'string' ? esc(i) : i.html}</li>`).join('')}</ul>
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
  const pick = +new URLSearchParams(location.search).get('season');
  const s = SEASONS.find((x) => x.n === pick) || currentSeason(), w = news?.whatsNew;
  const list = [];
  if (w) list.push({ kicker: "WHAT'S NEW", title: w.title || 'UPDATE', items: w.items || [] });
  list.push(seasonCard(s));
  if (s.event) list.push({ kicker: 'EVENT', title: s.event.name.toUpperCase(), store: 'missions', theme: s.theme,
    items: [`Double Season XP through ${fmt(s.event.end)}`] });
  const step = () => { const c = list.shift(); if (c) showCard({ ...c, seen: () => {} }, step); };
  step();
}
