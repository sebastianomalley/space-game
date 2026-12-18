# STARHALT: everything to ask ChatGPT for

The complete list of pictures the game needs before launch, in the order
to make them. Each request is ready to paste into ChatGPT. Check items off
as you go, then send me the pictures (or add them to the repository) and
I'll put them in.

**For every picture:** no text, letters, numbers, logos, signatures or
watermarks; no people, faces or astronauts; no NASA or other agency logos.

**Total: 61 pictures** (7 game pieces, 30 world backgrounds, 18 Sky Pack
backgrounds, 6 season images). Roughly 15 ChatGPT rounds.

---

## Part 1. Game pieces (7), transparent PNG

### 1a. Five power-up capsules
Attach `docs/art-powerups-reference.png`.

> I'm making a mobile space shooter. Attached are my power-up capsules. The
> top row is the finished, painted style. Please paint five more capsules in
> exactly that style: the same riveted metal ring with two small amber
> lights, glowing colored glass, and a bright white symbol in the middle.
> Each one 512 × 512, transparent background, one capsule per image:
> 1. **Jet Boost**: teal glass, two upward chevrons with a small flame.
> 2. **Rockets**: crimson red glass, a missile pointing up.
> 3. **Twin**: pink glass, two small fighter ships side by side.
> 4. **Flame Shot**: orange-red glass, a flame.
> 5. **Meteor Strike**: amber glass, a meteor with a streak.

- [ ] Jet Boost  - [ ] Rockets  - [ ] Twin  - [ ] Flame Shot  - [ ] Meteor Strike

### 1b. Crystal pickup (World 4)
> A single collectible crystal for a mobile space shooter, 512 × 512,
> transparent background. A cluster of 3 upright crystal prisms growing from
> one point (one tall, two shorter fanned out), clear and glowing from
> inside with a rainbow shimmer (iridescent violet, cyan and gold), bright
> white highlights on the facets. It must look like a precious gem or
> treasure, **not** like an ice rock: the rocks in this world are pale blue,
> rough and lumpy. Painted, realistic sci-fi style. No ring or frame.

- [ ] Crystal

### 1c. Research station (World 3)
> A small orbital research station seen from above at a slight angle, for a
> mobile space shooter, 768 × 384 (wide), transparent background. A central
> hub with lit windows, a ring around it, a horizontal truss with two
> blue-and-gold solar panel wings on each side, a short antenna, a few small
> red and green lights. White and silver metal, clean and high-tech.
> Painted, realistic sci-fi style. It should read clearly as "a space
> station" even when small.

- [ ] Station

---

## Part 2. World backgrounds (30): the free unlocks

The game already has 42 painted skies (one for each of the 30 levels, plus
12 rare Discoveries). These 30 are **new extras**: beating each world's
boss unlocks 5 new skies to put on any level in the Space Gallery. Drop
them in as `beta/artwork/alt/1.webp` … `30.webp` (1–5 World 1, 6–10
World 2, and so on) and list them in `beta/scripts/packs.js`. Paste the **setup** once at the start of a ChatGPT conversation,
then one **batch** at a time (5 pictures each).

**Setup (paste first):**
> I'm making a mobile space shooter called STARHALT. I need portrait
> background paintings for its levels. Every one: 941 × 1672 pixels
> (portrait), rich, glowing, realistic sci-fi painting style. The main
> subject sits in the **top third**; the **bottom half is mostly dark,
> plain space** (that's where the player's ship flies and enemies must
> stand out). No people, astronauts, spacecraft, text, logos or
> watermarks. Original paintings, not copies of real photos. I'll ask for
> 5 at a time; make each one different, but they should look like a set.

**Batch 1: Near Earth**
> 1. Green and violet aurora curtains over Earth's night side, seen from orbit.
> 2. Sunrise breaking over Earth's curved horizon, a thin blue glow.
> 3. The Moon rising behind Earth's limb.
> 4. City lights across Earth's night side, faint clouds.
> 5. A giant spiral storm over the ocean, seen from orbit.

**Batch 2: Asteroid Belt**
> 1. A dense asteroid field lit by a distant Sun.
> 2. A round dwarf planet with bright spots, asteroids drifting past.
> 3. A dusty belt of rocks with a small red Mars far in the distance.
> 4. A huge metallic asteroid close up, glinting.
> 5. A comet with a long tail passing through the belt.

**Batch 3: Gas Giants**
> 1. Jupiter's giant red storm, swirling bands.
> 2. Jupiter with its volcanic orange moon in front.
> 3. Close-up of banded gas-giant clouds with lightning glows.
> 4. A deep-blue ice giant with a dark storm and faint rings.
> 5. A pale gas giant with thin rings and three small moons.

**Batch 4: Ice Rings**
> 1. Saturn's rings seen nearly edge-on, a bright thin line.
> 2. Close-up of ring particles: chunks of ice catching sunlight.
> 3. An icy moon with plumes of water spraying from its south pole.
> 4. Saturn from below its rings, sunlight glaring through them.
> 5. A frozen moon's cracked surface with Saturn huge in the sky.

**Batch 5: The Nebula**
> 1. Tall pillars of glowing gas and dust.
> 2. A pink and teal emission nebula, bright and soft.
> 3. A cluster of newborn blue stars inside a glowing cloud.
> 4. Dark dust lanes crossing a field of bright stars.
> 5. A glowing ring-shaped nebula around a dying star.

**Batch 6: The Black Hole**
> 1. A black hole with a bright orange accretion disk.
> 2. A ring of bent light around a black hole (gravitational lensing).
> 3. Two blue-white jets shooting from a black hole.
> 4. A star being stretched and pulled into a black hole.
> 5. A dark void with stars warped and smeared around it.

- [ ] Batch 1  - [ ] Batch 2  - [ ] Batch 3  - [ ] Batch 4  - [ ] Batch 5  - [ ] Batch 6

---

## Part 3. Sky Packs (18): sold in the Store for Crystals

Same setup as Part 2. Each pack is 6 pictures on one theme.

**Pack 1: Nebula (6)**
> Six different glowing nebulas: violet and gold; deep red with dark
> lanes; blue and teal wisps; a nebula shaped like a seahorse; a nebula
> with a bright star cluster at its heart; soft rainbow gas clouds.

**Pack 2: Frozen Moons (6)**
> Six icy moons: a cracked blue moon with a ringed planet behind; a
> moon with ice cliffs; a moon with geysers at sunset; a frosty moon
> under a green aurora; a moon with a frozen ocean surface; two icy
> moons passing each other.

**Pack 3: Deep Space (6)**
> Six distant-galaxy views: a face-on spiral galaxy; two galaxies
> colliding; a field of hundreds of tiny galaxies; an edge-on galaxy
> with a dark dust lane; a glowing galaxy core; a quiet starfield
> with the Milky Way's band.

- [ ] Nebula  - [ ] Frozen Moons  - [ ] Deep Space

---

## Part 4. Season images (6): for the App Store "In-App Events"

One per season, shown on the App Store page when a season starts.
**1920 × 1080 (wide)**, no text (Apple adds the title).

> A wide 1920 × 1080 promotional painting for a mobile space shooter's
> new season, no text. A sleek silver-and-orange fighter ship (attached)
> flying toward the viewer, with this theme filling the background:
> 1. **Northern Lights**: green and violet auroras over a dark planet.
> 2. **Ice Rings**: a ringed planet's icy rings, cold blue light.
> 3. **Nebula Bloom**: pink and violet nebula clouds, bright and soft.
> 4. **Solar Flare**: a blazing orange sun throwing a huge flare.
> 5. **Dark Star**: a black hole with a glowing ring, eerie purple.
> 6. **Holiday Comet**: a bright comet with a long tail over a snowy moon.

Attach `assets/images/art/ships/mk1.png` so the ship matches.

- [ ] 1  - [ ] 2  - [ ] 3  - [ ] 4  - [ ] 5  - [ ] 6

---

## Not needed from ChatGPT

- **Season ship looks**: made in the game's code (color styles), already built for all 6 seasons.
- **App Store screenshots and video**: taken from the game itself.
- **App icon and splash**: done.

## Later (with the expansion)

Worlds 7–8: 10 level backgrounds, 2 boss pictures, 2 planets for the
world map. I'll write these when we start the expansion.
