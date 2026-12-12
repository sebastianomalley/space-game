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

// A tenth of a second of silence. Used to "unlock" the players on the first
// tap (iPhones require it), so no real track is ever started during that.
export const SILENT = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

// The players start empty; each gets its track only when it's needed.
export const decks = [new Audio(), new Audio()];
// A third player just for the short boss-win fanfare, so the two music
// players stay free (one of them already holds the next world's track).
export const stingDeck = new Audio();
[...decks, stingDeck].forEach((d) => { d.preload = 'auto'; d.track = null; });
decks.forEach((d) => { d.loop = true; });

// Each track is downloaded whole into memory before it plays, so a slow
// connection can never make the music stop partway (streamed tracks did:
// the player ran out of downloaded music and went quiet). Tracks are also
// saved on the device after the first visit (see sw.js).
const whole = {};      // url -> promise of a ready-to-play copy
const ready = {};      // url -> the ready copy, once it's here
export function loadTrack(url) {
  if (!url) return Promise.resolve(null);
  if (!whole[url]) {
    whole[url] = fetch(url)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then((b) => (ready[url] = URL.createObjectURL(b)))
      .catch(() => { delete whole[url]; return null; });
  }
  return whole[url];
}
// The best source for a track right now: the whole copy if it's downloaded,
// otherwise the file itself (streams while it plays).
export function trackSrc(url) { return ready[url] || url; }
export const prefetchTrack = loadTrack;
