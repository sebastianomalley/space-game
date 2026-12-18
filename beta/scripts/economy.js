// STARHALT's economy: Stardust (earned by playing), Crystals (bought), the
// Hangar upgrades, ship skins and engine/laser styles, and the paid items.
//
// Real-money purchases go through the iPhone app (Apple in-app purchases).
// The app provides window.StarhaltStore (see docs/PURCHASES.md):
//   getProducts() -> Promise<[{ id, price }]>   localized prices, optional
//   purchase(id)  -> Promise<{ ok: boolean }>   Apple's purchase sheet
//   restore()     -> Promise<[id, ...]>         products this Apple ID owns
// On the website, paid items say "In the STARHALT app". With ?debug or
// ?storetest in the address, purchases are simulated (no money) for testing.
import { G } from './state.js?v=202612191400';
import { shipImages } from './art.js?v=202612191400';
import { setEngineColor } from '/space-game/beta/plasma.js?v=202612191400';
import { unlockAll } from './edition.js?v=202612191400';
import { MODE } from './mode.js?v=202612191400';

const KEY = 'starhalt-wallet';
const q = new URLSearchParams(location.search);
export const TEST_STORE = q.has('storetest') || q.has('debug') || unlockAll;
const bridge = () => window.StarhaltStore || null;
export const canBuy = () => !!bridge() || TEST_STORE;

// ---------------------------------------------------------------------------
// Saved wallet.
// ---------------------------------------------------------------------------
let cache = null;
export function wallet() {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { cache = {}; }
  cache.dust ??= 0; cache.crystals ??= 0; cache.up ??= {}; cache.owned ??= {}; cache.ent ??= {};
  cache.granted ??= {};   // Apple transaction IDs already given (see reconcile).
  return cache;
}
export function saveWallet() { try { localStorage.setItem(KEY, JSON.stringify(wallet())); } catch (e) { /* private mode */ } }
const listeners = new Set();
export const onWallet = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
function changed() { saveWallet(); applyStyle(); listeners.forEach((fn) => { try { fn(); } catch (e) { /* fine */ } }); }
export const has = (ent) => !!wallet().ent[ent];

// ---------------------------------------------------------------------------
// Stardust: points scored become Stardust when a level ends (1 per 20
// points, twice that with the Stardust Doubler).
// ---------------------------------------------------------------------------
export const DUST_PER_POINTS = 20;
export function notePoints(points) { G.dustPending = (G.dustPending || 0) + points; }
export function bankDust(show = true) {
  const pts = G.dustPending || 0;
  G.dustPending = 0;
  const gain = Math.floor(pts / DUST_PER_POINTS) * (has('doubler') ? 2 : 1);
  if (gain <= 0) return 0;
  wallet().dust += gain; changed();
  // Not shown during play (it only distracted); the total earned since the
  // last boss shows on that boss's victory screen (celebrate.js).
  G.runDust = (G.runDust || 0) + gain;
  return gain;
}
export function addDust(n) { wallet().dust += n; changed(); }
export function addCrystals(n) { wallet().crystals += n; changed(); }

// ---------------------------------------------------------------------------
// Hangar upgrades: 3 levels each, bought with Stardust (or Crystals to skip
// the wait). Small, steady boosts; never anything you can't earn by playing.
// ---------------------------------------------------------------------------
export const UPGRADES = [
  { id: 'power', name: 'Laser Power', icon: '⚡', per: 'Shots hit 12% harder per level' },
  { id: 'rate', name: 'Fire Rate', icon: '≫', per: 'Fire 7% faster per level' },
  { id: 'shield', name: 'Shield Plating', icon: '⬡', per: 'Shields last 20% longer; level 3 adds a 4th hit' },
  { id: 'cells', name: 'Power Cells', icon: '◷', per: 'Power-ups last 15% longer per level' },
  { id: 'charge', name: 'Charge Core', icon: '✦', per: 'Special weapon charges 20% faster per level' },
  { id: 'magnet', name: 'Tractor Beam', icon: '⊙', per: 'Power-ups drift to you from farther away' },
];
export const UPGRADE_DUST = [250, 750, 1800];        // Stardust for levels 1, 2, 3.
export const UPGRADE_CRYSTALS = [25, 75, 180];        // Or Crystals.
export const level = (id) => Math.min(3, wallet().up[id] || 0);
export function buyUpgrade(id, withCrystals = false) {
  const w = wallet(), l = level(id);
  if (l >= 3) return false;
  const cost = withCrystals ? UPGRADE_CRYSTALS[l] : UPGRADE_DUST[l];
  const purse = withCrystals ? 'crystals' : 'dust';
  if (w[purse] < cost) return false;
  w[purse] -= cost; w.up[id] = l + 1; changed();
  return true;
}
// What each upgrade does (used by the game). Boss Rush and Endless have
// worldwide leaderboards, so there everyone flies with standard stats:
// upgrades (which Crystals can speed up) count in the campaign only.
const ranked = () => MODE.kind === 'rush' || MODE.kind === 'endless';
const on = (id) => (ranked() ? 0 : level(id));
export const powerFactor = () => 1 + 0.12 * on('power');
export const rateFactor = () => 1 - 0.07 * on('rate');
export const shieldTime = () => 1 + 0.2 * on('shield');
export const shieldHits = () => 3 + (on('shield') >= 3 ? 1 : 0);
export const cellsFactor = () => 1 + 0.15 * on('cells');
export const chargeStep = () => 1 + 0.2 * on('charge');
export const magnetRange = () => [0, 170, 260, 360][on('magnet')];

// ---------------------------------------------------------------------------
// Looks: ship skins (all six ships) and engine + laser styles, bought with Crystals.
// ---------------------------------------------------------------------------
export const SKINS = [
  { id: 'gold', name: 'Gold Fleet', cost: 250, swatch: '#ffc94a' },
  { id: 'stealth', name: 'Stealth Black', cost: 250, swatch: '#2b3242' },
  { id: 'neon', name: 'Neon Nebula', cost: 250, swatch: '#ff4fd8' },
  { id: 'arctic', name: 'Arctic White', cost: 250, swatch: '#dff4ff' },
];
export const STYLES = [
  { id: 'solar', name: 'Solar Flare', cost: 120, engine: '#ffb020', laser: '#ffd54a' },
  { id: 'plasma', name: 'Plasma Pink', cost: 120, engine: '#ff4fd8', laser: '#ff7be4' },
  { id: 'toxic', name: 'Toxic Green', cost: 120, engine: '#62ff3a', laser: '#9dff5a' },
  { id: 'void', name: 'Void Purple', cost: 120, engine: '#9b5cff', laser: '#c39bff' },
];
export const owns = (id) => !!wallet().owned[id];
export function buyLook(item) {
  const w = wallet();
  if (owns(item.id)) return true;
  if (w.crystals < item.cost) return false;
  w.crystals -= item.cost; w.owned[item.id] = true; changed();
  return true;
}
export const equippedSkin = () => (owns(wallet().skin) ? wallet().skin : '');
export const equippedStyle = () => STYLES.find((s) => s.id === wallet().style && owns(s.id)) || null;
export function equipLook(kind, id) { wallet()[kind] = wallet()[kind] === id ? '' : id; changed(); }

// A recolored copy of each ship picture, made once per skin.
const skinned = {};
function recolor(img, skin) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height), d = px.data;
  // Season skins are described by a tint (red, green, blue strength), a lift
  // (how bright the darks get) and an optional color for the lights.
  const def = SKINS.find((k) => k.id === skin), glow = def?.glow && [1, 3, 5].map((j) => parseInt(def.glow.slice(j, j + 2), 16));
  for (let i = 0; i < d.length; i += 4) {
    if (def?.tint) {
      if (!d[i + 3]) continue;
      const l = 0.3 * d[i] + 0.55 * d[i + 1] + 0.15 * d[i + 2];
      if (glow && l > 205) { d[i] = glow[0]; d[i + 1] = glow[1]; d[i + 2] = glow[2]; continue; }
      d[i] = Math.min(255, l * def.tint[0] + def.lift); d[i + 1] = Math.min(255, l * def.tint[1] + def.lift); d[i + 2] = Math.min(255, l * def.tint[2] + def.lift);
      continue;
    }
    if (!d[i + 3]) continue;
    const r = d[i], gr = d[i + 1], b = d[i + 2], l = 0.3 * r + 0.55 * gr + 0.15 * b;
    const bright = l > 205;   // Lights and cockpit glass keep a glow.
    if (skin === 'gold') { d[i] = Math.min(255, l * 1.2 + 40); d[i + 1] = Math.min(255, l * 0.92 + 18); d[i + 2] = l * 0.38; }
    else if (skin === 'stealth') { if (bright) { d[i] = 90; d[i + 1] = 240; d[i + 2] = 255; } else { d[i] = l * 0.3 + 8; d[i + 1] = l * 0.32 + 10; d[i + 2] = l * 0.4 + 16; } }
    else if (skin === 'neon') { d[i] = Math.min(255, b * 0.6 + l * 0.7 + 30); d[i + 1] = r * 0.25 + l * 0.2; d[i + 2] = Math.min(255, gr * 0.6 + l * 0.8 + 40); }
    else if (skin === 'crimson') { d[i] = Math.min(255, l * 1.15 + 50); d[i + 1] = l * 0.28; d[i + 2] = l * 0.3 + 10; }
    else if (skin === 'chrome') { const m = Math.min(255, l * 1.25 + 10); d[i] = m; d[i + 1] = Math.min(255, m + 6); d[i + 2] = Math.min(255, m + 18); }
    else if (skin === 'arctic') { d[i] = Math.min(255, l * 0.75 + 70); d[i + 1] = Math.min(255, l * 0.82 + 70); d[i + 2] = Math.min(255, l * 0.85 + 90); }
  }
  g.putImageData(px, 0, 0);
  // The game checks pictures with these, so the copy answers like a loaded image.
  c.complete = true; c.naturalWidth = c.width; c.naturalHeight = c.height;
  return c;
}
export function skinFor(mark, skin = equippedSkin()) {
  const img = shipImages[mark - 1];
  if (!skin || !img || !img.naturalWidth) return img;
  const key = skin + mark;
  try { return skinned[key] ??= recolor(img, skin); } catch (e) { return img; }
}

// ---------------------------------------------------------------------------
// Real-money products (App Store). Prices here are the defaults; the app
// can supply the real, localized ones.
// ---------------------------------------------------------------------------
export const PRODUCTS = [
  { id: 'starhalt.fullgame', name: 'Full Game', note: 'Continue from level 7 through all six worlds: every boss and ship, plus Boss Rush, Hard Mode and unlimited Endless', price: '$3.99', ent: 'full', once: true },
  { id: 'starhalt.starter', name: 'Starter Pack', note: '300 Crystals, Gold Fleet skin, 1,000 Stardust', price: '$1.99', ent: 'starter', once: true, best: true },
  { id: 'starhalt.doubler', name: 'Stardust Doubler', note: 'Earn twice the Stardust, forever', price: '$1.99', ent: 'doubler', once: true },
  { id: 'starhalt.noads', name: 'Remove Ads', note: 'No video offers (included with Full Game)', price: '$2.99', ent: 'noads', once: true },
  { id: 'starhalt.crystals100', name: '100 Crystals', note: '', price: '$0.99', crystals: 100 },
  { id: 'starhalt.crystals550', name: '550 Crystals', note: '10% bonus', price: '$4.99', crystals: 550 },
  { id: 'starhalt.crystals1200', name: '1,200 Crystals', note: '20% bonus', price: '$9.99', crystals: 1200, best: true },
  { id: 'starhalt.crystals2600', name: '2,600 Crystals', note: '30% bonus', price: '$19.99', crystals: 2600 },
  // World Packs (one App Store product each; packs.js lists them, packplay.js plays them).
  ...[7, 8, 9, 10, 11, 12].map((n) => ({ id: 'starhalt.world' + n, name: 'World ' + n, note: '5 new levels, a new boss and ship', price: '$2.99', ent: 'world' + n, once: true, world: n })),
  // One Season Pass per season (each its own App Store product; see daily.js for the dates).
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: 'starhalt.season' + n, name: 'Season Pass: Season ' + n, note: 'Unlocks the premium reward row', price: '$4.99', ent: 'season' + n, once: true, season: true })),
];
export const product = (id) => PRODUCTS.find((p) => p.id === id);
export async function loadPrices() {
  try {
    const list = bridge() && await bridge().getProducts();
    for (const { id, price } of list || []) { const p = product(id); if (p && price) { p.price = price; p.live = true; } }
  } catch (e) { /* defaults stay */ }
}
// What a product gives once it's paid for.
function grant(p) {
  const w = wallet();
  if (p.crystals) w.crystals += p.crystals;
  if (p.ent) {
    if (p.once && w.ent[p.ent]) return;
    w.ent[p.ent] = true;
    if (p.ent === 'full') { w.ent.noads = true; try { localStorage.setItem('starhalt-full', '1'); } catch (e) { /* fine */ } }
    if (p.ent === 'starter') { w.crystals += 300; w.dust += 1000; w.owned.gold = true; }
  }
  changed();
}
export const ownsProduct = (p) => !!(p.once && wallet().ent[p.ent]);
// In the app, a product can be bought only once Apple has sent its real,
// local price (never a guessed "$3.99" in another country's store).
export const priceReady = (p) => !!p && (TEST_STORE || !bridge() || !!p.live);
export async function buy(id) {
  const p = product(id);
  if (!p || ownsProduct(p) || !priceReady(p)) return { ok: false };
  try {
    if (bridge()) {
      const r = await bridge().purchase(id);
      if (r && r.ok) {
        const w = wallet();
        if (r.tx && w.granted[r.tx]) return { ok: true };   // Already given.
        if (r.tx) w.granted[r.tx] = 1;
        else { w.unmatched ??= {}; w.unmatched[id] = (w.unmatched[id] || 0) + 1; }   // Matched to its ID on the next check.
        grant(p);   // (grant saves the wallet, with the record, in the same write.)
        return { ok: true };
      }
      return { ok: false };
    }
    if (TEST_STORE) { grant(p); return { ok: true, test: true }; }
  } catch (e) { /* cancelled or failed */ }
  return { ok: false, unavailable: !canBuy() };
}
// Give anything Apple says was bought that this save hasn't been given yet:
// a purchase interrupted by a crash, a reinstall, a new device. Each Apple
// transaction is given exactly once. Returns how many were given.
export function reconcile(list) {
  const w = wallet();
  let n = 0;
  for (const t of list || []) {
    if (!t || !t.id || w.granted[t.id]) continue;
    const p = product(t.product);
    if (!p) continue;
    w.granted[t.id] = 1;
    if (w.unmatched && w.unmatched[t.product] > 0) { w.unmatched[t.product]--; continue; }   // Given at purchase time already.
    if (p.once && ownsProduct(p)) continue;   // Owned already (for example from before this record existed).
    grant(p); n++;
  }
  saveWallet();
  return n;
}
export async function restore() {
  try {
    const list = bridge() ? await bridge().restore() : [];
    return reconcile(list);
  } catch (e) { return -1; }
}

// Free players can get a reward for watching a video (the app provides
// window.StarhaltAds.showRewarded() -> Promise<boolean>). Never forced.
export const adsAvailable = () => !has('noads') && !!(window.StarhaltAds || TEST_STORE);
export async function watchAd() {
  try {
    if (window.StarhaltAds) return !!(await window.StarhaltAds.showRewarded());
    if (TEST_STORE) return true;
  } catch (e) { /* no ad */ }
  return false;
}

// The chosen engine style colors every engine flame.
export function applyStyle() { setEngineColor(equippedStyle()?.engine); }
applyStyle();
export const laserStyle = () => equippedStyle()?.laser || null;

// The iPhone app's purchase check on launch (app/src/bridge.js).
window.addEventListener('starhalt-transactions', (e) => reconcile(e.detail));
