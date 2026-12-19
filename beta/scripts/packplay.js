// Playing a World Pack: owned (bought, or the test store / friends link)?
// Then straight into its first level. Otherwise the Store's World Packs.
import { has, TEST_STORE } from './economy.js';
import { unlockAll } from './edition.js?v=202612200200';
export const ownsPack = (world) => !!(TEST_STORE || unlockAll || has('world' + world));
export async function playPack(world, level = 0) {
  if (!ownsPack(world)) { const { openStore } = await import('./store.js?v=202612200200'); openStore('offers'); return; }
  const { startPack } = await import('./input.js?v=202612200200');
  startPack(world, level);
}
