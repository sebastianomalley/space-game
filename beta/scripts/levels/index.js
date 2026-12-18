// All 30 levels: six worlds of five (four levels, then a boss).
// To change a level, edit its world file; to add a world, add a file here.
import world1 from './world1.js?v=202612182300';
import world2 from './world2.js?v=202612182300';
import world3 from './world3.js?v=202612182300';
import world4 from './world4.js?v=202612182300';
import world5 from './world5.js?v=202612182300';
import world6 from './world6.js?v=202612182300';
import { MODE, adjust } from '../mode.js?v=202612182300';

export const worlds = [world1, world2, world3, world4, world5, world6];

// One flat list; each level knows its world.
export const levels = worlds.flatMap((w) => w.levels.map((l) => ({ ...l, world: w.world, worldName: w.name })));

// The current level's settings (with hard mode or an endless wave applied).
let memo = { key: '', l: null };
export const levelConfig = (level) => {
  const key = `${level}|${MODE.kind}|${MODE.hard}|${MODE.wave}`;
  if (memo.key !== key) memo = { key, l: adjust(levels[level - 1] || levels[0]) };
  return memo.l;
};
export const isBossLevel = (level) => !!levelConfig(level).boss;
export const isFinalLevel = (level) => level >= levels.length;
export const worldOf = (level) => levelConfig(level).world;
export const firstLevelOfWorld = (world) => (world - 1) * 5 + 1;
export const isFirstLevelOfWorld = (level) => (level - 1) % 5 === 0;
