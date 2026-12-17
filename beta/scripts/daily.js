// Daily missions (three new ones each day) and the Season Pass (30 tiers of
// rewards, a free row for everyone and a premium row with the Season Pass).
import { G } from './state.js?v=202612171200';
import { wallet, saveWallet, onWallet, has, addDust, addCrystals, SKINS, STYLES } from './economy.js';

// ---------------------------------------------------------------------------
// Daily missions.
// ---------------------------------------------------------------------------
const POOL = [
  { id: 'kill', text: (n) => `Destroy ${n} asteroids or satellites`, n: [60, 120, 200] },
  { id: 'boss', text: () => 'Defeat a boss', n: [1] },
  { id: 'powerup', text: (n) => `Collect ${n} power-ups`, n: [4, 8] },
  { id: 'levels', text: (n) => `Clear ${n} levels`, n: [3, 5] },
  { id: 'special', text: (n) => `Use your special weapon ${n} times`, n: [3, 6] },
  { id: 'score', text: (n) => `Score ${n.toLocaleString('en-US')} points in one game`, n: [5000, 12000], best: true },
];
export const MISSION_DUST = 200, MISSION_XP = 100, ALL_DONE_CRYSTALS = 20;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function seeded(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
export function dailies() {
  const w = wallet();
  if (!w.daily || w.daily.date !== today()) {
    const rand = seeded(today()), pool = [...POOL], list = [];
    while (list.length < 3) {
      const m = pool.splice(Math.floor(rand() * pool.length), 1)[0];
      list.push({ id: m.id, n: m.n[Math.floor(rand() * m.n.length)], have: 0, done: false });
    }
    w.daily = { date: today(), list, bonus: false };
    saveWallet();
  }
  return w.daily;
}
export const missionText = (m) => POOL.find((p) => p.id === m.id).text(m.n);
// Something happened in the game that a mission might count.
export function track(id, amount = 1) {
  const d = dailies();
  let changed = false;
  for (const m of d.list) {
    if (m.id !== id || m.done) continue;
    m.have = POOL.find((p) => p.id === id).best ? Math.max(m.have, amount) : m.have + amount;
    changed = true;
    if (m.have >= m.n) {
      m.done = true; m.have = m.n;
      addDust(MISSION_DUST); addXP(MISSION_XP, false);
      G.dustToast = { text: 'MISSION COMPLETE  ·  +' + MISSION_DUST + ' STARDUST', until: performance.now() + 3000 };
    }
  }
  if (!d.bonus && d.list.every((m) => m.done)) { d.bonus = true; addCrystals(ALL_DONE_CRYSTALS); G.dustToast = { text: 'ALL DAILY MISSIONS  ·  +' + ALL_DONE_CRYSTALS + ' CRYSTALS', until: performance.now() + 3200 }; }
  if (changed) saveWallet();
}
export function hoursLeft() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return Math.ceil((m - n) / 3600000); }

// ---------------------------------------------------------------------------
// Season Pass: Season 1. 30 tiers, 300 XP each. XP from daily missions
// (100 each), clearing levels (20) and beating bosses (50).
// ---------------------------------------------------------------------------
export const SEASON = { id: 'season1', name: 'Season 1: First Contact', tiers: 30, xpPer: 300 };
// Season-only looks (premium row): added to the Store's lists so they can be equipped.
export const SEASON_LOOKS = [
  { id: 'aurora', name: 'Aurora Trail', engine: '#5dffc4', laser: '#9dfff0', season: true, kind: 'style', tier: 10 },
  { id: 'crimson', name: 'Crimson Ace', swatch: '#ff3b4a', season: true, kind: 'skin', tier: 20 },
  { id: 'chrome', name: 'Chrome Legend', swatch: '#e8ecf4', season: true, kind: 'skin', tier: 30 },
];
for (const l of SEASON_LOOKS) (l.kind === 'skin' ? SKINS : STYLES).push(l);
export function reward(tier, premium) {
  if (premium) {
    const look = SEASON_LOOKS.find((l) => l.tier === tier);
    if (look) return { look: look.id, label: look.name };
    return tier % 3 === 0 ? { crystals: 40, label: '40 ◆' } : { dust: 500, label: '500 ✦' };
  }
  return tier % 5 === 0 ? { crystals: 15, label: '15 ◆' } : { dust: 150, label: '150 ✦' };
}
export function season() {
  const w = wallet();
  w.season ??= { xp: 0, free: 0, prem: 0 };
  return w.season;
}
export const tierReached = () => Math.min(SEASON.tiers, Math.floor(season().xp / SEASON.xpPer));
// Hand out every reward reached so far (the premium row only with the pass).
export function claimSeason() {
  const s = season(), t = tierReached();
  const give = (r) => { if (r.dust) addDust(r.dust); if (r.crystals) addCrystals(r.crystals); if (r.look) { wallet().owned[r.look] = true; saveWallet(); } };
  while (s.free < t) give(reward(++s.free, false));
  if (has('season1')) while (s.prem < t) give(reward(++s.prem, true));
  saveWallet();
}
export function addXP(n, show = true) {
  const before = tierReached();
  season().xp += n; saveWallet();
  if (tierReached() > before) {
    claimSeason();
    if (show) G.dustToast = { text: 'SEASON TIER ' + tierReached() + ' REACHED', until: performance.now() + 2600 };
  }
}
// Buying the pass later still gives every premium reward already reached.
onWallet(() => { if (has('season1') && season().prem < tierReached()) claimSeason(); });
