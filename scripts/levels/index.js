// All 30 levels: six worlds of five (four levels, then a boss).
// To change a level, edit its world file; to add a world, add a file here.
import world1 from './world1.js?v=202612121504';
import world2 from './world2.js?v=202612121504';
import world3 from './world3.js?v=202612121504';
import world4 from './world4.js?v=202612121504';
import world5 from './world5.js?v=202612121504';
import world6 from './world6.js?v=202612121504';

export const worlds = [world1, world2, world3, world4, world5, world6];

// One flat list; each level knows its world.
export const levels = worlds.flatMap((w) => w.levels.map((l) => ({ ...l, world: w.world, worldName: w.name })));

// The current level's settings.
export const levelConfig = (level) => levels[level - 1] || levels[0];
export const isBossLevel = (level) => !!levelConfig(level).boss;
export const isFinalLevel = (level) => level >= levels.length;
export const worldOf = (level) => levelConfig(level).world;
export const firstLevelOfWorld = (world) => (world - 1) * 5 + 1;
export const isFirstLevelOfWorld = (level) => (level - 1) % 5 === 0;
