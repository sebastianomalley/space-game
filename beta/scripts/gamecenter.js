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

let signedIn = null;
const queue = [];
async function whenReady(fn) {
  if (!gc()) return;
  if (signedIn === true) { try { await fn(); } catch (e) { /* offline: Game Center retries on its own */ } return; }
  queue.push(fn);
}
// Sign in once, a moment after the title screen appears (Apple shows its own
// small "Welcome back" banner). Anything earned before that is sent after.
export async function startGameCenter() {
  if (!gc()) return;
  try { signedIn = await gc().signIn(); } catch (e) { signedIn = false; }
  if (signedIn) while (queue.length) { try { await queue.shift()(); } catch (e) { /* fine */ } }
}
export const submitScore = (key, value) => { if (value > 0) whenReady(() => gc().submitScore(BOARDS[key], value)); };
export const unlock = (key) => whenReady(() => gc().unlock(ACHIEVEMENTS[key]));
export const showLeaderboards = () => gc() && gc().show();
export const hasGameCenter = () => !!gc();
