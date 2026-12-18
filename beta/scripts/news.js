// News: the "What's New" card after an update, and events (a new season, a
// holiday pack, a sale) shown on the title screen during their dates.
//
// Everything comes from beta/news.json. The game reads the live copy from
// the website first (so news and events can change any day, without an App
// Store update), then the copy it shipped with (works offline).
// How to edit it: docs/LIVE-OPS.md.
import { G } from './state.js?v=202612180600';
import { openStore } from './store.js';

const LIVE = 'https://sebastianomalley.github.io/space-game/beta/news.json';
const SEEN = 'starhalt-news-seen';
let news = null, shownCard = false, pill = null;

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
  return news;
}

// Events running today (dates are inclusive, in the player's own time zone).
// An event marked "preview": true only shows in the beta (?debug), for trying
// one out before it goes live.
export function activeEvents(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  const preview = new URLSearchParams(location.search).has('debug');
  return (news?.events || []).filter((e) => (!e.preview || preview) && (e.start || '0000-00-00') <= today && today <= (e.end || '9999-12-31'));
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// The What's New card: once per update. Brand-new players skip it (it's all
// new to them), and it's marked seen.
function whatsNew() {
  const w = news?.whatsNew;
  if (!w || !w.id || shownCard) return;
  const seen = store.get(SEEN);
  const newPlayer = !seen && !store.get('starhalt-campaign-v6') && !store.get('starhalt-wallet');
  if (seen === w.id || newPlayer) { store.set(SEEN, w.id); return; }
  shownCard = true;
  G.pitchOpen = true;   // Keeps game input off while the card is up.
  const box = document.createElement('div');
  box.className = 'pitch';
  box.innerHTML = `
    <div class="pitch-card" role="dialog" aria-label="What's new">
      <div class="pitch-kicker">WHAT'S NEW</div>
      <h1 class="pitch-title">${esc(w.title || 'UPDATE')}</h1>
      <ul class="pitch-list">${(w.items || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      <button class="pitch-close" type="button">LET'S GO</button>
    </div>`;
  const close = () => { box.remove(); store.set(SEEN, w.id); setTimeout(() => { G.pitchOpen = false; }, 50); };
  box.querySelector('.pitch-close').addEventListener('click', close);
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); close(); } });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.appendChild(box);
  box.querySelector('.pitch-close').focus({ preventScroll: true });
}

// The current event: a small glowing pill at the top of the title screen.
// Tapping it opens the Store when the event has something to buy.
function eventPill() {
  const e = activeEvents()[0];
  if (!e) return;
  pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'news-pill';
  pill.innerHTML = `<b>${esc(e.title)}</b>${e.text ? `<span>${esc(e.text)}</span>` : ''}`;
  pill.addEventListener('click', () => { if (e.store) openStore(e.store); });
  ['pointerdown', 'touchstart'].forEach((t) => pill.addEventListener(t, (ev) => ev.stopPropagation(), { passive: true }));
  if (!document.getElementById('news-css')) {
    const s = document.createElement('style'); s.id = 'news-css';
    s.textContent = `.news-pill{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);z-index:800;
      max-width:calc(100% - 32px);padding:8px 16px;border-radius:999px;cursor:pointer;color:#e8f6ff;text-align:center;
      background:rgba(6,10,30,.55);border:1px solid rgba(255,214,110,.7);box-shadow:0 0 16px rgba(255,190,80,.35);
      -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font:10px/1.5 "Arcade",monospace;animation:pitch-in .4s ease-out}
      .news-pill b{display:block;color:#ffd66e;font-weight:normal;letter-spacing:1px}.news-pill span{display:block;font-size:9px;opacity:.85}`;
    document.head.append(s);
  }
  document.body.appendChild(pill);
}

// Run once the title screen is up. The pill hides whenever something else is
// on screen (a game, the Store, a menu page).
export async function startNews() {
  await loadNews();
  if (!news) return;
  const tick = () => {
    const title = !G.gameStarted && !G.pitchOpen && !G.levelsOpen && !G.creditsOpen && !G.modesOpen && !G.galleryOpen && G.titleReady;
    if (title && !shownCard) whatsNew();
    if (title && !pill) eventPill();
    if (pill) pill.style.display = title ? '' : 'none';
  };
  setInterval(tick, 400); tick();
}
