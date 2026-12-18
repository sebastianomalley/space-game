// Content packs: the slots for new artwork and new worlds.
//
// Sky Packs: sets of new painted backgrounds, bought with Crystals, that
// players can put on any level they've opened (like the Space Gallery's
// skies). World Packs: whole new worlds (levels, boss, backgrounds), sold in
// the App Store. Both are placeholders until the art is made: set
// `ready: true` and fill in `images` (see docs/CONTENT-PACKS.md).
export const SKY_PACKS = [
  { id: 'sky-wonders', name: 'Celestial Wonders', note: '6 skies of distant galaxies', cost: 150, ready: true, images: ['1.webp', '2.webp', '3.webp?v=2', '4.webp', '5.webp', '6.webp'],
    names: ['Grand Spiral', 'Galactic Embrace', 'Deep Field', 'Knife Edge', 'Golden Core', 'Milky Way'] },
  { id: 'sky-frozen', name: 'Frozen Worlds', note: '6 skies of ice volcanoes, canyons and frozen seas', cost: 150, ready: false, images: [] },
  { id: 'sky-phenomena', name: 'Cosmic Phenomena', note: '6 skies of pulsars, supernovas and stellar storms', cost: 150, ready: false, images: [] },
];
// New world skies: 5 extra painted backgrounds per world (30 in all), each
// unlocked by beating that world's boss. Add files as artwork/alt/<n>.webp
// (n = 1-30: 1-5 are World 1, 6-10 World 2, ...) and list them here, e.g.
// { n: 1, name: 'Aurora Veil' }. Empty until the art arrives: nothing shows.
export const NEW_WORLD_SKIES = [
  { n: 1, name: 'Earthrise', v: 2 },   // (v: raised when a picture is replaced, so phones fetch the new one)
  { n: 2, name: 'Silver Clouds' },
  { n: 3, name: 'Sprite Storm' },
  { n: 4, name: 'Golden Coast' },
  { n: 5, name: 'Far Crescent', v: 2 },
];
export const WORLD_PACKS = [
  { id: 'world7', product: 'starhalt.world7', name: 'World 7: The Outer Rim', note: '5 new levels, a new boss and new skies', price: '$2.99', ready: false },
];
