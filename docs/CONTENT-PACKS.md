# STARHALT content packs: new backgrounds and new worlds

The Store already has spots for these (marked COMING SOON):

- **Sky Packs** (Store → Looks): sets of 6 new backgrounds, 150 Crystals each.
  Players put them on any level they've opened, like Space Gallery skies.
  Planned: Nebula, Frozen Moons, Deep Space.
- **World Packs** (Store → Offers): whole new worlds sold in the App Store.
  Planned: World 7: The Outer Rim ($2.99): 5 levels, a new boss, new skies.

The list lives in `beta/scripts/packs.js`.

## What to ask ChatGPT (or an artist) for

Paste this, changing the theme line:

> Make 6 portrait space backgrounds for my mobile space shooter, STARHALT,
> in the same painted style as the existing level art (rich, glowing,
> realistic sci-fi painting). Theme: **[e.g. glowing nebulas]**.
> - Size: 941 × 1672 pixels (portrait), saved as WebP.
> - The main subject (planet, nebula, black hole...) in the **top third**.
> - The **bottom half mostly dark, plain space**, where the ship flies and
>   enemies need to stand out.
> - **No people, astronauts, faces, or figures. No text, letters, numbers,
>   logos, signatures or watermarks. No NASA logo.**
> - Each one different, but they should look like a set.

For a **World Pack**, also ask for:
- 5 backgrounds in the same format (one per level), on one theme
- A boss design idea (name, look, how it attacks) and, if possible, a boss
  picture on a transparent background (about 600 × 600 PNG)
- A world name and a one-sentence space fact, like the other worlds have

## Adding them to the game

Send me the images (or add them to the repository) and I'll:
1. Put Sky Pack images in `beta/artwork/packs/<pack-id>/1.webp` … `6.webp`.
2. Set `ready: true` and list the images in `packs.js`.
3. For a World Pack: build the 5 levels, the boss and the world-map planet,
   and add the App Store product `starhalt.world7` (Non-Consumable, $2.99)
   to the list in `docs/PURCHASES.md`.

## NASA photos

Either way, the paid packs are the new art (yours to sell). NASA photos stay
a **free reward** (each boss opens that world's levels for the Space Gallery):
- **If NASA says yes:** nothing changes.
- **If NASA says no:** the Space Gallery's NASA photos get switched off,
  and the painted art and Sky Packs fill that role.
