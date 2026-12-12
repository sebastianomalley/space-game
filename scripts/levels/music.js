// Level music. Levels name a track; two players ("decks") take turns playing
// them so one can fade out while the other fades in. iPhones only let audio
// play if that player was first started during a tap, so reusing the same two
// players (unlocked on the first tap) keeps every level's music working.
const track = (file) => `assets/sound_fx/${file}?v=6`;

export const music = {
  w1: track('ost/world1.mp3'),
  w2: track('ost/world2.mp3'),
  w3: track('ost/world3.mp3'),
  w4: track('ost/world4.mp3'),
  w5: track('ost/world5.mp3'),
  w6: track('ost/world6.mp3'),
  storm: track('ost/boss_storm.mp3'),
  comet: track('ost/boss_comet.mp3'),
  twins: track('ost/boss_twins.mp3'),
  ring: track('ost/boss_ring.mp3'),
  queen: track('ost/boss_queen.mp3'),
  final: track('ost/boss_darkstar.mp3'),
  win: track('ost/boss_win.mp3'),
};

export const decks = [new Audio(music.w1), new Audio(music.storm)];
// A third player just for the short boss-win fanfare, so the two music
// players stay free (one of them already holds the next world's track).
export const stingDeck = new Audio(music.win);
stingDeck.preload = 'auto'; stingDeck.track = music.win;
decks.forEach((d, i) => { d.loop = true; d.preload = 'auto'; d.track = i ? music.storm : music.w1; });

// Download a track ahead of time (into the browser's cache), so it can start
// the instant its board begins instead of waiting on the network.
const fetched = new Set();
export function prefetchTrack(url) {
  if (!url || fetched.has(url)) return;
  fetched.add(url);
  try { fetch(url, { cache: 'force-cache' }).catch(() => fetched.delete(url)); } catch (e) { /* fine */ }
}
