# STARHALT seasons

A season is about two months with its own reward bar. Everyone plays every
season for free and all six worlds are always open. The optional Season
Pass ($4.99, one per season) adds a premium row: more Stardust and
Crystals, plus three looks only that season gives. Looks earned are kept
forever. Seasons start and end on their own; nothing to switch on.

## The first year (built into the game: `beta/scripts/daily.js`)

| # | Season | Dates | Special weekend (double XP) | Looks (tier 10 / 20 / 30) |
|---|---|---|---|---|
| 1 | Northern Lights | Launch – Feb 28, 2027 | Aurora Weekend, Jan 15–17 | Aurora Trail, Crimson Ace, Chrome Legend |
| 2 | Ice Rings | Mar 1 – Apr 30 | Crystal Rush, Mar 26–28 | Frost Trail, Glacier Ace, Crystal Legend |
| 3 | Nebula Bloom | May 1 – Jun 30 | Bloom Weekend, May 21–23 | Bloom Trail, Orchid Ace, Starborn Legend |
| 4 | Solar Flare | Jul 1 – Aug 31 | Heatwave Weekend, Jul 23–25 | Corona Trail, Ember Ace, Sunforge Legend |
| 5 | Dark Star | Sep 1 – Oct 31 | Eclipse Weekend, Oct 29–31 | Eclipse Trail, Shadow Ace, Event Horizon Legend |
| 6 | Holiday Comet | Nov 1 – Dec 31 | Comet Weekend, Dec 17–19 | Comet Trail, Evergreen Ace, Tinsel Legend |

After Season 6 it stays on until new seasons are added (tell me, and I'll
add the next year, often the same themes with new looks).

## What players see

- **When a season starts:** one card on opening, "SEASON 2 IS HERE · ICE
  RINGS," with the three new looks and the end date. Tap Continue (or See
  Rewards to open the Store).
- **On the special weekend:** one card on opening, and the Store shows
  "Double Season XP."
- **In the Store → Missions:** the season's bar, free and premium rows,
  the end date, and the Season Pass button.

## Each season, your to-do (about 30 minutes)

1. **App Store Connect → In-App Purchases:** the six passes
   (`starhalt.season1` … `starhalt.season6`, $4.99 each, Non-Consumable)
   are all created once, before launch (see `docs/PURCHASES.md`).
2. **App Store Connect → In-App Events:** a week before each season, post
   its event (name, one-line description, dates, and its image from
   `docs/ART-REQUESTS.md` Part 4).
3. Optional: a social post on the first day.

Everything else (dates, rewards, looks, the cards) happens by itself.
