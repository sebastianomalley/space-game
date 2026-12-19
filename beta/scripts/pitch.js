// The full-game page (website only): what the App Store version adds, with a
// button to it. Opened from the title screen's FULL GAME button, and shown
// when the free levels run out. In the App Store app the same page has an
// in-app purchase button instead (Apple requires buying inside the app).
import { G } from './state.js?v=202612200700';
import { APP_STORE_URL, fullGame } from './edition.js?v=202612200700';
import { buy, restore, product, priceReady, loadPrices } from './economy.js';

export const isNativeApp = () => {
  try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; }
};
// Whether to offer the full game (website: link to the App Store; app: buy it).
export const showPitch = () => !fullGame();

// The app shows only the price Apple reports for the player's country (with its
// own currency), never a typed-in one. The website shows the US price.
const full = () => product('starhalt.fullgame');
const unlockText = () => (priceReady(full()) ? 'UNLOCK FOR ' + full().price : 'UNLOCK THE FULL GAME');
const priceText = () => (isNativeApp() ? (priceReady(full()) ? `<b>${full().price}</b> ` : '') : '<b>$3.99</b> US &middot; ') + 'ONE TIME<br>NO ADS &middot; NO SUBSCRIPTION';

let box = null;

// ended: true when the free levels have just run out (different heading and
// a CONTINUE button); done runs when the page is closed.
export function openPitch({ ended = false, done = null, kicker = '', title = '' } = {}) {
  if (box) return;
  G.pitchOpen = true;
  box = document.createElement('div');
  box.className = 'pitch';
  const ships = [1, 2, 3, 4, 5, 6].map((n) =>
    `<img src="assets/images/art/ships/mk${n}.png" alt="" class="${n === 1 ? 'mine' : 'locked'}" draggable="false">`).join('');
  const native = isNativeApp();
  const store = native
    ? `<button class="pitch-store" type="button" data-unlock>${unlockText()}</button><button class="pitch-close" type="button" data-restore style="margin-top:8px">RESTORE PURCHASE</button>`
    : APP_STORE_URL
    ? `<a class="pitch-store" href="${APP_STORE_URL}" target="_blank" rel="noopener">GET IT ON THE APP STORE</a>`
    : `<div class="pitch-store soon">COMING SOON TO THE APP STORE</div>`;
  box.innerHTML = `
    <div class="pitch-card" role="dialog" aria-label="The full game">
      <div class="pitch-kicker">${kicker || (ended ? "YOU'VE CLEARED THE FREE LEVELS" : 'STARHALT')}</div>
      <h1 class="pitch-title">${title || (ended ? 'TO BE CONTINUED' : 'THE FULL GAME')}</h1>
      <div class="pitch-ships">${ships}</div>
      <div class="pitch-caption">5 MORE SHIPS TO EARN</div>
      <ul class="pitch-list">
        <li><b>30</b> LEVELS ACROSS <b>6</b> WORLDS</li>
        <li><b>5</b> MORE BOSSES, ALL THE WAY TO THE DARK STAR</li>
        <li>ENDLESS MODE WITH NO LIMIT, AND HARD MODE</li>
        <li>30 CAMPAIGN SKIES AND 12 RARE DISCOVERIES</li>
      </ul>
      <div class="pitch-price">${priceText()}</div>
      ${store}
      ${native ? '' : '<div class="pitch-where">FOR iPHONE, iPAD AND MAC</div>'}
      <button class="pitch-close" type="button">${ended ? 'CONTINUE' : 'KEEP PLAYING FREE'}</button>
    </div>`;
  const close = () => {
    if (!box) return;
    box.remove(); box = null;
    setTimeout(() => { G.pitchOpen = false; }, 50);   // So the closing tap doesn't reach the title menu.
    try { window.focus(); } catch (e) { /* fine */ }
    if (done) done();
  };
  box.querySelector('.pitch-close:not([data-restore])').addEventListener('click', close);
  // In the app: buy (or restore) the Full Game right here.
  const unlock = box.querySelector('[data-unlock]'), again = box.querySelector('[data-restore]');
  if (native) Promise.resolve(loadPrices()).then(() => {   // Apple's price can arrive after the page opens.
    if (!box || unlock.disabled) return;
    unlock.textContent = unlockText(); box.querySelector('.pitch-price').innerHTML = priceText();
  }).catch(() => {});
  if (unlock) unlock.addEventListener('click', async () => {
    unlock.disabled = true; unlock.textContent = '…';
    const r = await buy('starhalt.fullgame');
    if (r.ok || fullGame()) { unlock.textContent = 'UNLOCKED! ALL 6 WORLDS OPEN'; setTimeout(close, 1200); }
    else { unlock.disabled = false; unlock.textContent = unlockText(); }
  });
  if (again) again.addEventListener('click', async () => { again.textContent = '…'; await restore(); again.textContent = fullGame() ? 'RESTORED!' : 'NOTHING TO RESTORE'; if (fullGame()) setTimeout(close, 1000); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); close(); } });
  // Taps here stay here (the game listens for taps on the page).
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.appendChild(box);
  box.querySelector('.pitch-close:not([data-restore])').focus({ preventScroll: true });
}
