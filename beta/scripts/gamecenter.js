// Game Center (iPhone/iPad app only): worldwide leaderboards and achievements.
// The app side is window.StarhaltGameCenter (app/src/bridge.js and
// CapacitorView.swift). On the website everything here quietly does nothing.
// The IDs must match App Store Connect exactly: docs/GAME-CENTER.md.
const gc = () => window.StarhaltGameCenter;

export const BOARDS = {
  score: 'starhalt.highscore',     // Highest score in the campaign.
  rush: 'starhalt.bossrush',       // Fastest Boss Rush (hundredths of a second, lower is better).
  endless: 'starhalt.endless',     // Most Endless waves cleared.
};
export const ACHIEVEMENTS = {
  boss1: 'starhalt.boss1', boss2: 'starhalt.boss2', boss3: 'starhalt.boss3',
  boss4: 'starhalt.boss4', boss5: 'starhalt.boss5', boss6: 'starhalt.boss6',
  careful: 'starhalt.carefulpilot', rush: 'starhalt.bossrush.done',
  hard: 'starhalt.hardmode', wave10: 'starhalt.endless10',
};

// Everything earned is also written down on the device (starhalt-gc), and
// the whole record is sent again after every sign-in. Game Center keeps
// only the best score and ignores achievements it already has, so sending
// twice is harmless, and nothing earned offline, signed out, or before an
// error is ever lost.
const REC = 'starhalt-gc';
const rec = () => { try { return JSON.parse(localStorage.getItem(REC)) || {}; } catch (e) { return {}; } };
function note(kind, key, value) {
  const r = rec(); r.s ??= {}; r.a ??= {};
  if (kind === 'a') r.a[key] = 1;
  else if (!(key in r.s) || (key === 'rush' ? value < r.s[key] : value > r.s[key])) r.s[key] = value;   // Boss Rush: lower is better.
  try { localStorage.setItem(REC, JSON.stringify(r)); } catch (e) { /* fine */ }
}
// Progress earned before this record existed (from the campaign save).
function fromSave() {
  try {
    const p = JSON.parse(localStorage.getItem('starhalt-campaign-v6')) || {};
    for (let w = 1; w <= 6; w++) if (p.medals && p.medals[w * 5]) note('a', 'boss' + w);
    if (p.hardFinish) note('a', 'hard');
    if (p.highScore > 0) note('s', 'score', p.highScore);
    if (p.rushBest > 0) { note('a', 'rush'); note('s', 'rush', Math.round(p.rushBest * 100)); }
    const waves = Math.max(0, ...Object.values(p.wavesByShip || {}).map((b) => b.wave || 0));
    if (waves > 0) note('s', 'endless', waves);
    if (waves >= 10) note('a', 'wave10');
  } catch (e) { /* fine */ }
}

let signedIn = false;
async function send(kind, key, value) {
  if (!gc() || !signedIn) return;
  try { if (kind === 'a') await gc().unlock(ACHIEVEMENTS[key]); else await gc().submitScore(BOARDS[key], value); } catch (e) { /* sent again next sign-in */ }
}
// Sign in once, a moment after the title screen appears (Apple shows its own
// small "Welcome back" banner), then send the whole record.
export async function startGameCenter() {
  if (!gc()) return;
  try { signedIn = await gc().signIn(); } catch (e) { signedIn = false; }
  if (!signedIn) return;
  fromSave();
  const r = rec();
  for (const k of Object.keys(r.a || {})) await send('a', k);
  for (const [k, v] of Object.entries(r.s || {})) await send('s', k, v);
}
export const submitScore = (key, value) => { if (value > 0 && BOARDS[key]) { note('s', key, value); send('s', key, value); } };
export const unlock = (key) => { if (ACHIEVEMENTS[key]) { note('a', key); send('a', key); } };
export const showLeaderboards = () => gc() && gc().show();
export const hasGameCenter = () => !!gc();
