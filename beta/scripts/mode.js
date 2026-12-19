// How the current run is being played, and what that changes about each level.
//   story:   the normal game, level 1 to 30 (or Continue).
//   single:  one level picked from LEVEL SELECT, then back to the list.
//   endless: waves of 30 seconds that keep getting harder, until you're out of lives.
//   rush:    Boss Rush, all six bosses back to back, timed (after beating the game).
//            With MODE.far: Frontier Rush, the World Pack bosses you've beaten.
// Hard mode (unlocked by beating the game, full game only) can be on for a story run.
// Kept free of other imports so the level list can read it.

export const MODE = { kind: 'story', hard: false, wave: 0, fixed: 0 };

// The boss levels in this Boss Rush, in order, and what it's called.
export const rushLevels = () => (MODE.far && MODE.far.length ? MODE.far : [5, 10, 15, 20, 25, 30]);
export const rushName = () => (MODE.far ? 'FRONTIER RUSH' : 'BOSS RUSH');
export const rushAt = (level) => `${Math.max(1, rushLevels().indexOf(level) + 1)} OF ${rushLevels().length}`;

export const WAVE_SECONDS = 30;
// The free version's endless mode stops after this many waves.
export const FREE_WAVES = 5;

// What hard mode and endless waves do to a level's settings.
export function adjust(level) {
  if ((MODE.kind === 'story' || MODE.kind === 'pack') && !MODE.hard) return level;
  const l = { ...level };
  let rolls = 0, speed = 1, boss = 1, drops = 1;
  if (MODE.hard) { rolls += 1; speed *= 1.25; boss *= 1.4; drops *= 1.3; }
  if (MODE.kind === 'endless') {
    const n = Math.max(1, MODE.wave);
    rolls += Math.floor((n - 1) / 6);            // One more spawn roll every 6 waves.
    speed *= Math.min(1.8, 1 + 0.035 * (n - 1)); // A little faster every wave.
    l.goal = { survive: WAVE_SECONDS };
  }
  l.spawnRolls = (level.spawnRolls || 2) + rolls;
  l.speed = (level.speed || 1) * speed;
  if (level.bossHits) l.bossHits = Math.round(level.bossHits * boss);
  if (level.powerupEvery) l.powerupEvery = Math.round(level.powerupEvery * drops);
  return l;
}
