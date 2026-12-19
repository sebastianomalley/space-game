// World Pack pictures, loaded a world at a time. (They used to load all at
// once with the title screen, so on a phone a level could start before its own
// pictures arrived: glows and outlines with nothing inside.) A level waits for
// its world's set before it starts; see loadLevel and startGame.
import { G } from './state.js?v=202612200800';
const sets = {}, asked = {};
const fetchOne = ([img, src]) => {
  img.src = src;
  return img.decode().catch(() => new Promise((r) => setTimeout(r, 900)).then(() => { img.src = src + (src.includes('?') ? '&' : '?') + 'again'; return img.decode(); })).catch(() => {});   // One more try.
};
// A picture that belongs to a set ('8', 'belt'...). It stays empty until the set is asked for.
export function packImage(set, src) {
  const img = new Image(), one = [img, src]; (sets[set] ??= []).push(one);
  if (asked[set]) fetchOne(one);
  return img;
}
export const loadSet = (set) => (asked[set] ??= Promise.all((sets[set] || []).map(fetchOne)));
// Everything a level needs: its World Pack, or the borrowed structures of
// levels 8, 13 and 18, and the ship's own ability pictures.
const BORROW = { belt: 8, giant: 9, ice: 10 };
export function loadLevelArt(level, settings, mark = G.shipMark) {
  const need = [];
  if (level > 30) need.push(Math.ceil(level / 5));
  if (settings && settings.skin) need.push(BORROW[settings.skin], settings.skin);
  if (mark > 6) need.push(mark);
  return Promise.all(need.map(loadSet));
}
