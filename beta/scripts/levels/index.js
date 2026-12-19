// All 30 levels: six worlds of five (four levels, then a boss).
// To change a level, edit its world file; to add a world, add a file here.
import world1 from './world1.js?v=202612200700';
import world2 from './world2.js?v=202612200700';
import world3 from './world3.js?v=202612200700';
import world4 from './world4.js?v=202612200700';
import world5 from './world5.js?v=202612200700';
import world6 from './world6.js?v=202612200700';
import world7 from './world7.js?v=202612200700';
import world8 from './world8.js?v=202612200700';
import world10 from './world10.js?v=202612200700';
import world11 from './world11.js?v=202612200700';
import world12 from './world12.js?v=202612200700';
import world9 from './world9.js?v=202612200700';
import { MODE, adjust } from '../mode.js?v=202612200700';

export const worlds = [world1, world2, world3, world4, world5, world6];

// One flat list; each level knows its world.
export const levels = worlds.flatMap((w) => w.levels.map((l) => ({ ...l, world: w.world, worldName: w.name })));

// World Packs (sold separately, played on their own): World 7 is levels 31-35.
export const packWorlds = [world7, world8, world9, world10, world11, world12];
export const packLevels = packWorlds.flatMap((w) => w.levels.map((l) => ({ ...l, world: w.world, worldName: w.name, pack: true })));
export const CAMPAIGN_LEVELS = levels.length;   // 30
export const levelAt = (n) => levels[n - 1] || packLevels[n - 1 - CAMPAIGN_LEVELS] || null;
export const packFirstLevel = (world) => CAMPAIGN_LEVELS + (world - 7) * 5 + 1;
export const packLastLevel = (world) => packFirstLevel(world) + 4;

// The current level's settings (with hard mode or an endless wave applied).
let memo = { key: '', l: null };
export const levelConfig = (level) => {
  const key = `${level}|${MODE.kind}|${MODE.hard}|${MODE.wave}`;
  if (memo.key !== key) memo = { key, l: adjust(levelAt(level) || levels[0]) };
  return memo.l;
};
export const isBossLevel = (level) => !!levelConfig(level).boss;
export const isFinalLevel = (level) => level === CAMPAIGN_LEVELS;   // The campaign's last boss (packs end on their own).
export const worldOf = (level) => levelConfig(level).world;
export const firstLevelOfWorld = (world) => (world - 1) * 5 + 1;
export const isFirstLevelOfWorld = (level) => (level - 1) % 5 === 0;
