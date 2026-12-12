// Every sound file the game plays (level music lives with each level).
// Short effects use Sfx (fast, from memory); music uses regular <audio>.
import { Sfx } from './sfx.js?v=202612121719';
export const laserSound = new Sfx('assets/sound_fx/laser3.wav');
export const hitSound = new Sfx('assets/sound_fx/hit_sound.wav');
hitSound.volume = 1.0;
export const destroySound = new Sfx('assets/sound_fx/explosion3.wav');
destroySound.volume = 1.0;
export const bossHitSound = new Sfx('assets/sound_fx/explosion3.wav');
bossHitSound.volume = 0.6;
export const bossExplosionSound = new Sfx('assets/sound_fx/huge_explosion.wav');
bossExplosionSound.volume = 0.6;
export const rocketHitSound = new Sfx('assets/sound_fx/rocket_hit.mp3');
rocketHitSound.volume = 1.0;
export const freezeSound = new Sfx('assets/sound_fx/rocket_buzz.mp3');
freezeSound.volume = 1.0;
export const flashSound = new Sfx('assets/sound_fx/one_up.wav');
flashSound.volume = 1.0;

export const titleMusic = new Audio('assets/sound_fx/ost/title.mp3?v=3');
titleMusic.loop = true; // Loop during the title screen.
titleMusic.volume = 0.4;
// Download the whole title track once the page is up, and switch to that
// copy if the music hasn't started yet, so it never stops to buffer.
window.addEventListener('load', () => {
  fetch(titleMusic.src).then((r) => (r.ok ? r.blob() : null)).then((b) => {
    if (b && !titleMusic._softTimer && titleMusic.paused && !titleMusic.currentTime) titleMusic.src = URL.createObjectURL(b);
  }).catch(() => {});
});
queueMicrotask(() => import('./sfx.js?v=202612121719').then((m) => { const g = m.gainFor(titleMusic); if (g) g.gain.value = 0; }));

export const gameOverSound = new Audio('assets/sound_fx/theme3.wav');
gameOverSound.volume = 0.4;

export const victoryMusic = new Audio('assets/sound_fx/ost/victory.mp3?v=3');
victoryMusic.volume = 0.5;
victoryMusic.loop = true; // Keeps playing until the credits fade out.

// A short brass "ta-da" when one regular level leads into the next, one per
// world, each in that world's key so it sits on top of the music. It plays
// as an extra sound: the music itself is never touched.
export const levelUpSounds = [1, 2, 3, 4, 5, 6].map((w) => {
  const s = new Sfx(`assets/sound_fx/level_up/w${w}.mp3`);
  s.volume = 0.55;
  return s;
});
