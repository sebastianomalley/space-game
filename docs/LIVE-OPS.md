# STARHALT after launch: updates, news and events

The plan for keeping the game fresh once it's out, and how each piece works.

## The rhythm

| When | What | Needs an App Store update? |
|---|---|---|
| As soon as you know | Bug fixes | Yes |
| Every 4–8 weeks | Something new: a season, a holiday sky pack, ship looks | Usually no (news.json), unless it adds new art or code |
| When the Season Pass ends | A new season | Usually no |
| 1–2 months after launch | Expansion: Worlds 7–8 (one purchase) | Yes |

**How to know it's time for something bigger:** look in App Store Connect →
App Analytics (downloads, how many players come back after 1 and 7 days)
and Sales (what people buy). Read the reviews. If players finish all 30
levels and ask for more, the expansion is next. If many quit early, the next
update should make the early levels better.

## How players hear about it

1. **What's New card (built in).** The first time a returning player opens
   the game after an update, a card lists what's new. Brand-new players
   don't see it. Shown once per update.
2. **Opening cards (built in).** When the game opens, at most one card
   shows, then the clean title screen: What's New (once per update), a new
   season starting (once per season), or an event (once per event). Each
   season's special weekend gets its card automatically
   (see `docs/SEASONS.md`).
3. **App Store In-App Events (set up in App Store Connect).** An event card
   on your App Store page and in search. People can tap "Notify me" and
   Apple alerts them when it starts. Free. App Store Connect → your app →
   In-App Events → +. You need a name, a short description, an image
   (1920 × 1080) and dates. Submit at least a few days ahead for review.
4. **Push notifications (not built yet).** A message on the lock screen.
   Needs a one-time Apple setup (an APNs key in your developer account) and
   a free sending service. Best saved for big moments (the expansion, a new
   season), once a month at most. Ask me when you want it.
5. **Your own channels.** Social posts, the website, the support page.

## Editing the news (no app update needed)

Everything for 1 and 2 lives in **`beta/news.json`**. The game reads the
copy on the website first (so a change shows up within about an hour), and
falls back to the copy built into the app when offline.

```json
{
  "whatsNew": {
    "id": "1.1",
    "title": "FROZEN MOONS",
    "items": ["A new sky pack: 6 icy moons", "Winter Season starts today"]
  },
  "events": [
    {
      "id": "winter-2027",
      "title": "WINTER SEASON",
      "text": "Season Pass rewards · ends Jan 31",
      "start": "2027-01-01",
      "end": "2027-01-31",
      "store": "missions"
    }
  ]
}
```

- **whatsNew.id**: change it for each update (for example the app version).
  A new id means returning players see the card once.
- **events**: any number; the first one running today is shown once, as
  a card when the game opens. Dates are the player's own calendar days,
  start and end included.
- **store** (optional): adds a button on the card that opens that Store
  tab: `upgrades`, `looks`, `missions` or `offers`.
- **preview: true**: shows the event only in the beta (`?debug`), to check
  how it looks before it goes live.

Keep titles short (2–3 words) and the text to one line.

## A sample first year

- **Launch:** full game, all Sky Packs, Season 1.
- **+1 month:** Season 2 (news.json event + In-App Event).
- **+2 months:** Expansion: Worlds 7–8 (app update, What's New card,
  In-App Event, push notification if set up).
- **Holidays:** a themed sky pack or ship look, with an opening card for its dates.
- **Every update:** What's New card with 2–4 short lines.
