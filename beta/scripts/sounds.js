// Every sound file the game plays (level music lives with each level).
// Short effects use Sfx (fast, from memory); music uses regular <audio>.
// Every effect and tune here was made for STARHALT, so none needs a credit.
import { Sfx } from './sfx.js?v=202612140655';
export const laserSound = new Sfx('assets/sound_fx/laser.wav');
export const hitSound = new Sfx('assets/sound_fx/hit.wav');
hitSound.volume = 1.0;
export const destroySound = new Sfx('assets/sound_fx/explosion.wav');
destroySound.volume = 1.0;
export const bossHitSound = new Sfx('assets/sound_fx/explosion.wav');
bossHitSound.volume = 0.6;
export const bossExplosionSound = new Sfx('assets/sound_fx/boss_explosion.mp3');
bossExplosionSound.volume = 0.6;
export const rocketHitSound = new Sfx('assets/sound_fx/ship_hit.mp3');
rocketHitSound.volume = 1.0;
export const freezeSound = new Sfx('assets/sound_fx/freeze.mp3');
freezeSound.volume = 1.0;
// The 1-up jingle: the Extra Life power-up.
export const flashSound = new Sfx('assets/sound_fx/power_up.wav');
flashSound.volume = 1.0;
// Losing a life: one falling power-down tone.
export const lifeLostSound = new Sfx('assets/sound_fx/life_lost.wav');
lifeLostSound.volume = 1.0;

export const titleMusic = new Audio('assets/sound_fx/ost/title.mp3?v=3');
titleMusic.loop = true; // Loop during the title screen.
titleMusic.volume = 0.4;
queueMicrotask(() => import('./sfx.js?v=202612140655').then((m) => { const g = m.gainFor(titleMusic); if (g) g.gain.value = 0; }));

export const gameOverSound = new Audio('assets/sound_fx/game_over.mp3');
gameOverSound.volume = 0.4;

export const victoryMusic = new Audio('assets/sound_fx/ost/victory.mp3?v=3');
victoryMusic.volume = 0.5;
victoryMusic.loop = true; // Keeps playing until the credits fade out.

// Three soft bell rings (celesta and glockenspiel) when one regular level
// leads into the next, one per world, each in that world's key so it sits on
// top of the music. It plays as an extra sound: the music is never touched.
export const levelUpSounds = [1, 2, 3, 4, 5, 6].map((w) => {
  const s = new Sfx(`assets/sound_fx/level_chime/w${w}.mp3`);
  s.volume = 0.45;
  return s;
});
