// Content packs: the slots for new artwork and new worlds.
//
// Sky Packs: sets of new painted backgrounds, bought with Crystals, that
// players can put on any level they've opened (like the Space Gallery's
// skies). World Packs: whole new worlds (levels, boss, backgrounds), sold in
// the App Store. Both are placeholders until the art is made: set
// `ready: true` and fill in `images` (see docs/CONTENT-PACKS.md).
export const SKY_PACKS = [
  { id: 'sky-nebula', name: 'Nebula Sky Pack', note: '6 glowing nebula skies', cost: 150, ready: false, images: [] },
  { id: 'sky-ice', name: 'Frozen Moons Pack', note: '6 icy moon and ring skies', cost: 150, ready: false, images: [] },
  { id: 'sky-deep', name: 'Deep Space Pack', note: '6 distant galaxy skies', cost: 150, ready: false, images: [] },
];
// New world skies: 5 extra painted backgrounds per world (30 in all), each
// unlocked by beating that world's boss. Add files as artwork/alt/<n>.webp
// (n = 1-30: 1-5 are World 1, 6-10 World 2, ...) and list them here, e.g.
// { n: 1, name: 'Aurora Veil' }. Empty until the art arrives: nothing shows.
export const NEW_WORLD_SKIES = [
  { n: 1, name: 'Earthrise' },
];
export const WORLD_PACKS = [
  { id: 'world7', product: 'starhalt.world7', name: 'World 7: The Outer Rim', note: '5 new levels, a new boss and new skies', price: '$2.99', ready: false },
];
