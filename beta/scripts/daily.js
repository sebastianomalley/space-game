// Daily missions (three new ones each day) and the Season Pass (30 tiers of
// rewards, a free row for everyone and a premium row with the Season Pass).
import { G } from './state.js?v=202612192300';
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
      G.runDust = (G.runDust || 0) + MISSION_DUST; (G.runNotes ??= []).push('DAILY GOAL COMPLETE');   // Shown after the next boss.
    }
  }
  if (!d.bonus && d.list.every((m) => m.done)) { d.bonus = true; addCrystals(ALL_DONE_CRYSTALS); (G.runNotes ??= []).push('ALL DAILY GOALS · +' + ALL_DONE_CRYSTALS + ' CRYSTALS'); }
  if (changed) saveWallet();
}
export function hoursLeft() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return Math.ceil((m - n) / 3600000); }

// ---------------------------------------------------------------------------
// Seasons: a new reward bar every two months, all planned ahead. Every
// season is free to play; its Season Pass ($4.99, optional) adds a premium
// row with bigger rewards and three looks only that season gives. All six
// worlds are always open, and looks earned are kept forever.
// 30 tiers, 300 XP each. XP from daily missions (100), clearing levels (20)
// and beating bosses (50); double XP during the season's special weekend.
// After the last season listed, it stays on until a new one is added here.
// The plan and how to add seasons: docs/SEASONS.md.
// ---------------------------------------------------------------------------
export const SEASONS = [
  { n: 1, id: 'season1', theme: { a: '#5dffc4', b: '#b18cff', bg: 'rgba(8,40,44,.9)' }, name: 'Northern Lights', start: '2026-12-01', end: '2027-02-28', color: '#5dffc4',
    event: { name: 'Aurora Weekend', start: '2027-01-15', end: '2027-01-17' },
    looks: [
      { id: 'aurora', name: 'Aurora Trail', kind: 'style', engine: '#5dffc4', laser: '#9dfff0', tier: 10 },
      { id: 'crimson', name: 'Crimson Ace', kind: 'skin', swatch: '#ff3b4a', tier: 20 },
      { id: 'chrome', name: 'Chrome Legend', kind: 'skin', swatch: '#e8ecf4', tier: 30 },
    ] },
  { n: 2, id: 'season2', theme: { a: '#8fe3ff', b: '#c9f2ff', bg: 'rgba(10,30,52,.9)' }, name: 'Ice Rings', start: '2027-03-01', end: '2027-04-30', color: '#9fe8ff',
    event: { name: 'Crystal Rush', start: '2027-03-26', end: '2027-03-28' },
    looks: [
      { id: 'frost', name: 'Frost Trail', kind: 'style', engine: '#9fe8ff', laser: '#e6fbff', tier: 10 },
      { id: 'glacier', name: 'Glacier Ace', kind: 'skin', swatch: '#7fd0ff', tint: [0.55, 0.85, 1.1], lift: 40, tier: 20 },
      { id: 'crystal', name: 'Crystal Legend', kind: 'skin', swatch: '#d9c8ff', tint: [0.9, 0.85, 1.15], lift: 60, tier: 30 },
    ] },
  { n: 3, id: 'season3', theme: { a: '#ffc2f2', b: '#c77dff', bg: 'rgba(44,12,48,.9)' }, name: 'Nebula Bloom', start: '2027-05-01', end: '2027-06-30', color: '#ff8be6',
    event: { name: 'Bloom Weekend', start: '2027-05-21', end: '2027-05-23' },
    looks: [
      { id: 'bloom', name: 'Bloom Trail', kind: 'style', engine: '#ff8be6', laser: '#ffc2f2', tier: 10 },
      { id: 'orchid', name: 'Orchid Ace', kind: 'skin', swatch: '#c77dff', tint: [0.95, 0.55, 1.15], lift: 25, tier: 20 },
      { id: 'starborn', name: 'Starborn Legend', kind: 'skin', swatch: '#ffd6f5', tint: [1.15, 0.9, 1.05], lift: 45, tier: 30 },
    ] },
  { n: 4, id: 'season4', theme: { a: '#ffe07a', b: '#ff7a1a', bg: 'rgba(50,20,6,.9)' }, name: 'Solar Flare', start: '2027-07-01', end: '2027-08-31', color: '#ffb020',
    event: { name: 'Heatwave Weekend', start: '2027-07-23', end: '2027-07-25' },
    looks: [
      { id: 'corona', name: 'Corona Trail', kind: 'style', engine: '#ff7a1a', laser: '#ffe07a', tier: 10 },
      { id: 'ember', name: 'Ember Ace', kind: 'skin', swatch: '#ff6a2a', tint: [1.2, 0.55, 0.25], lift: 30, tier: 20 },
      { id: 'sunforge', name: 'Sunforge Legend', kind: 'skin', swatch: '#fff0b0', tint: [1.2, 1.05, 0.6], lift: 50, tier: 30 },
    ] },
  { n: 5, id: 'season5', theme: { a: '#c9a6ff', b: '#ffcf5a', bg: 'rgba(16,8,30,.92)' }, name: 'Dark Star', start: '2027-09-01', end: '2027-10-31', color: '#b18cff',
    event: { name: 'Eclipse Weekend', start: '2027-10-29', end: '2027-10-31' },
    looks: [
      { id: 'eclipse', name: 'Eclipse Trail', kind: 'style', engine: '#7a3cff', laser: '#c9a6ff', tier: 10 },
      { id: 'shadow', name: 'Shadow Ace', kind: 'skin', swatch: '#3a2a4a', tint: [0.42, 0.3, 0.55], lift: 6, tier: 20 },
      { id: 'horizon', name: 'Event Horizon Legend', kind: 'skin', swatch: '#1c1c24', tint: [0.35, 0.3, 0.25], lift: 4, glow: '#ffcf5a', tier: 30 },
    ] },
  { n: 6, id: 'season6', theme: { a: '#ff6a7a', b: '#5bff9a', bg: 'rgba(40,10,18,.9)' }, name: 'Holiday Comet', start: '2027-11-01', end: '2027-12-31', color: '#ff5a6a',
    event: { name: 'Comet Weekend', start: '2027-12-17', end: '2027-12-19' },
    looks: [
      { id: 'comet', name: 'Comet Trail', kind: 'style', engine: '#bff6ff', laser: '#ffffff', tier: 10 },
      { id: 'evergreen', name: 'Evergreen Ace', kind: 'skin', swatch: '#2fbf6a', tint: [0.35, 1.0, 0.5], lift: 15, tier: 20 },
      { id: 'tinsel', name: 'Tinsel Legend', kind: 'skin', swatch: '#e6e9f2', tint: [1.1, 1.05, 0.85], lift: 40, glow: '#ff5a6a', tier: 30 },
    ] },
];
const pad = (n) => String(n).padStart(2, '0');
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// The season running today (before the first: the first; after the last: the last).
export function currentSeason(day = todayISO()) {
  return SEASONS.find((s) => s.start <= day && day <= s.end) || (day < SEASONS[0].start ? SEASONS[0] : SEASONS[SEASONS.length - 1]);
}
// After the last season on the calendar (until new ones are added): no
// season runs, no Season XP, and no pass is sold. Earned rewards stay.
export const seasonOver = (day = todayISO()) => day > SEASONS[SEASONS.length - 1].end;
export const SEASON_TIERS = 30, SEASON_XP = 300;
// The current season, in the shape the Store uses.
export const SEASON = new Proxy({}, { get: (_, k) => {
  const s = currentSeason();
  return { id: s.id, name: `Season ${s.n}: ${s.name}`, tiers: SEASON_TIERS, xpPer: SEASON_XP, end: s.end, event: s.event, n: s.n }[k];
} });
// Every season's looks go in the Store's lists (hidden until it's their season, see store.js).
export const SEASON_LOOKS = SEASONS.flatMap((s) => s.looks.map((l) => ({ ...l, season: s.id, seasonN: s.n })));
for (const l of SEASON_LOOKS) (l.kind === 'skin' ? SKINS : STYLES).push(l);
const looksOf = (id) => SEASON_LOOKS.filter((l) => l.season === id);
export const doubleXP = (day = todayISO()) => { const e = currentSeason(day).event; return !!e && e.start <= day && day <= e.end; };

export function reward(tier, premium, id = currentSeason().id) {
  if (premium) {
    const look = looksOf(id).find((l) => l.tier === tier);
    if (look) return { look: look.id, label: look.name };
    return tier % 3 === 0 ? { crystals: 40, label: '40 ◆' } : { dust: 500, label: '500 ✦' };
  }
  return tier % 5 === 0 ? { crystals: 15, label: '15 ◆' } : { dust: 150, label: '150 ✦' };
}
// Progress on the current season's bar (each season starts at zero).
export function season(id = currentSeason().id) {
  const w = wallet();
  w.seasons ??= {};
  if (w.season && !w.seasons.season1) { w.seasons.season1 = w.season; delete w.season; saveWallet(); }   // (Saves from before seasons had dates.)
  w.seasons[id] ??= { xp: 0, free: 0, prem: 0 };
  return w.seasons[id];
}
export const tierReached = (id = currentSeason().id) => Math.min(SEASON_TIERS, Math.floor(season(id).xp / SEASON_XP));
// Hand out every reward reached so far (the premium row only with that season's pass).
export function claimSeason(id = currentSeason().id) {
  const s = season(id), t = tierReached(id);
  const give = (r) => { if (r.dust) addDust(r.dust); if (r.crystals) addCrystals(r.crystals); if (r.look) { wallet().owned[r.look] = true; saveWallet(); } };
  while (s.free < t) give(reward(++s.free, false, id));
  if (has(id)) while (s.prem < t) give(reward(++s.prem, true, id));
  saveWallet();
}
export function addXP(n, show = true) {
  if (seasonOver()) return;
  const id = currentSeason().id, before = tierReached(id);
  season(id).xp += n * (doubleXP() ? 2 : 1); saveWallet();
  if (tierReached(id) > before) {
    claimSeason(id);
    if (show) (G.runNotes ??= []).push('SEASON TIER ' + tierReached(id) + ' REACHED');
  }
}
// Buying a pass later still gives every premium reward already reached.
onWallet(() => { const id = currentSeason().id; if (has(id) && season(id).prem < tierReached(id)) claimSeason(id); });
