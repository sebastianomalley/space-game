// Free version and full game.
// The website is the free version: World 1 and the first level of World 2.
// The full game (all 30 levels) is the App Store app after the $3.99 unlock.
// (Testing links with ?debug&full open everything.)

export const FREE_LEVELS = 6;

// Fill in once STARHALT is live, e.g. 'https://apps.apple.com/app/id...'.
// While it's empty, the game says the full game is coming soon.
export const APP_STORE_URL = '';

export function fullGame() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('debug') && q.has('full')) return true;
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() &&
      localStorage.getItem('starhalt-full') === '1');
  } catch (e) { return false; }
}

export const levelOpen = (level) => fullGame() || level <= FREE_LEVELS;

// A testing link's level (?level=N), only if that level is open here.
export function testLevel() {
  const n = parseInt(new URLSearchParams(location.search).get('level'), 10);
  return n >= 1 && levelOpen(n) ? n : NaN;
}

// The world of the last free level (Continue never goes past it).
export const LAST_FREE_WORLD = Math.ceil(FREE_LEVELS / 5);
