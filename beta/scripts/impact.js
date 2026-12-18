import { Sfx, duckImpact } from './sfx.js?v=202612192000';
import { lossCue } from '/space-game/beta/plasma.js?v=202612192000';
const files=['/space-game/assets/sound_fx/ship_blast.wav','/space-game/assets/sound_fx/ship_final.wav'];
const sounds=files.map(path=>new Sfx(path));
let fallback;
export function playImpact(final, music){
  const i=final?1:0;
  lossCue(final);
  sounds.forEach(sound=>sound.pause());
  fallback?.pause();
  if(music)duckImpact(music,final);
  const sound=sounds[i];
  if(sound._buffer||sound._fallback)sound.play().catch(()=>{});
  else{
    fallback=new Audio(files[i]);
    fallback.play().catch(()=>{});
  }
}
