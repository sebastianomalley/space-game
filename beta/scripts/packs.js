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
  { id: 'sky-frozen', name: 'Frozen Worlds', note: '6 skies of ice volcanoes, canyons and frozen seas', cost: 150, ready: true, images: ['1.webp', '2.webp', '3.webp', '4.webp?v=2', '5.webp', '6.webp?v=2'],
    names: ['Ice Volcano', 'Blue Canyon', 'Frozen Sea', 'Geyser Field', 'Frost Aurora', 'Glacier Sky'] },
  { id: 'sky-phenomena', name: 'Cosmic Phenomena', note: '6 skies of pulsars, supernovas and stellar storms', cost: 150, ready: true, images: ['1.webp', '2.webp', '3.webp', '4.webp?v=2', '5.webp', '6.webp'],
    names: ['Pulsar', 'Shockwave', 'Star Flare', 'Magnetic Storm', 'Star Merger', 'Star Bubble'] },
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
  { n: 6, name: 'Mother Lode' },
  { n: 7, name: 'Twin Rock' },
  { n: 8, name: 'Salt Crater' },
  { n: 9, name: 'Crater Spire' },
  { n: 10, name: 'Iron Giant' },
  { n: 11, name: 'Moon Shadow' },
  { n: 12, name: 'Cyclone Crown' },
  { n: 13, name: 'Polar Glow' },
  { n: 14, name: 'Blue Tempest' },
  { n: 15, name: 'Tilted Giant' },
  { n: 16, name: 'Hexagon Storm' },
  { n: 17, name: 'Ring Shadow', v: 2 },
  { n: 18, name: 'Ring Waves' },
  { n: 19, name: 'Great Crater' },
  { n: 20, name: 'Haze Moon' },
  { n: 21, name: "Cat's Eye" },
  { n: 22, name: 'Planet Cradle' },
  { n: 23, name: 'Dark Horse' },
  { n: 24, name: 'Blue Cluster' },
  { n: 25, name: 'Ancient Veil' },
  { n: 26, name: 'Twin Jets', v: 2 },
  { n: 27, name: 'Star Eater', v: 2 },
  { n: 28, name: 'Bent Galaxy' },
  { n: 29, name: 'Dark Waltz' },
  { n: 30, name: 'Galactic Heart' },
];
export const WORLD_PACKS = [
  { id: 'world7', product: 'starhalt.world7', name: 'World 7: The Outer Rim', note: 'Beyond Neptune: Kite scouts, Veils, scan cones and 5 new skies. Play it from Game Modes.', price: '$2.99', ready: true },
  { id: 'world8', product: 'starhalt.world8', name: 'World 8: The Colony', note: 'A shipyard city: moving gates, Clamp bots, cargo lanes and 5 new skies. Play it from Game Modes.', price: '$2.99', ready: true },
  { id: 'world9', product: 'starhalt.world9', name: 'World 9: The Graveyard', note: 'A dead fleet: tumbling wrecks, striped tanks, Harpoons and 5 new skies. Play it from Game Modes.', price: '$2.99', ready: true },
  { id: 'world10', product: 'starhalt.world10', name: 'World 10: Mining Frontier', note: 'Cut your own way out: bright seams, crushers, Blast carts and 5 new skies. Play it from Game Modes.', price: '$2.99', ready: true },
  { id: 'world11', product: 'starhalt.world11', name: 'World 11: Mars Outpost', note: 'Defend the first city on Mars: Skimmers, Burrowers, a convoy home and 5 new skies. Play it from Game Modes.', price: '$2.99', ready: true },
  { id: 'world12', product: 'starhalt.world12', name: 'World 12: The Beacon Network', note: 'Carry the signal: shape gates, Jammers, mirrors and 5 new skies. Play it from Game Modes.', price: '$2.99', ready: true },
];
