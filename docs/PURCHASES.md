# STARHALT purchases: setup guide

The game side of the Store is built (in `beta/scripts/economy.js` and
`beta/scripts/store.js`). This guide covers what still has to happen outside
the game code before real purchases work in the iPhone app.

## 1. Apple account setup (Jason)

1. **Apple Developer Program** membership ($99/year): developer.apple.com.
2. In **App Store Connect → Business**: sign the **Paid Apps agreement** and
   add **bank account** and **tax** details. Apple won't sell anything until
   these are done.
3. Apply to the **App Store Small Business Program** (lower commission for
   small developers): developer.apple.com/app-store/small-business-program/.
4. In App Store Connect → your app → **In-App Purchases**, create each
   product below with exactly these Product IDs, a display name,
   description, price and a review screenshot (a screenshot of the Store is fine).

| Product ID | Type | Price | What it unlocks |
|---|---|---|---|
| `starhalt.fullgame` | Non-Consumable | $3.99 | Levels 7-30 (all six worlds, every boss and ship), Boss Rush, Hard Mode, unlimited Endless |
| `starhalt.starter` | Non-Consumable | $1.99 | 300 Crystals, Gold Fleet skin, 1,000 Stardust (once) |
| `starhalt.doubler` | Non-Consumable | $1.99 | Twice the Stardust from play, forever |
| `starhalt.noads` | Non-Consumable | $2.99 | No video offers |
| `starhalt.season1` | Non-Consumable | $4.99 | Season 1 premium reward row (Northern Lights) |
| `starhalt.season2` | Non-Consumable | $4.99 | Season 2 premium reward row (Ice Rings) |
| `starhalt.season3` | Non-Consumable | $4.99 | Season 3 premium reward row (Nebula Bloom) |
| `starhalt.season4` | Non-Consumable | $4.99 | Season 4 premium reward row (Solar Flare) |
| `starhalt.season5` | Non-Consumable | $4.99 | Season 5 premium reward row (Dark Star) |
| `starhalt.season6` | Non-Consumable | $4.99 | Season 6 premium reward row (Holiday Comet) |
| `starhalt.world7` | Non-Consumable | $2.99 | World 7: The Outer Rim (levels 31-35, the Occulter, 5 skies, the Mark VII) |
| `starhalt.world8` | Non-Consumable | $2.99 | World 8: The Colony (levels 36-40, Dockmaster, 5 skies, the Mark VIII) |
| `starhalt.world9` | Non-Consumable | $2.99 | World 9: The Graveyard (levels 41-45, The Undertaker, 5 skies, the Mark IX) |
| `starhalt.world10` | Non-Consumable | $2.99 | World 10: Mining Frontier (levels 46-50, The Borer, 5 skies, the Mark X) |
| `starhalt.world11` | Non-Consumable | $2.99 | World 11: Mars Outpost (levels 51-55, The Dust Walker, 5 skies, the Mark XI) |
| `starhalt.world12` | Non-Consumable | $2.99 | World 12: The Beacon Network (levels 56-60, The Conductor, 5 skies, the Mark XII) |
| `starhalt.crystals100` | Consumable | $0.99 | 100 Crystals |
| `starhalt.crystals550` | Consumable | $4.99 | 550 Crystals |
| `starhalt.crystals1200` | Consumable | $9.99 | 1,200 Crystals |
| `starhalt.crystals2600` | Consumable | $19.99 | 2,600 Crystals |

**Other countries:** set each price once, with **United States** as the base
country. Apple then works out the matching price and currency for every other
country, and keeps them updated as exchange rates change. Check the euro price it
suggests on each product; you can set your own for any country, but then Apple stops
updating that one.

Prices can be changed later in App Store Connect; the game always shows the price
Apple reports for the player's country.

5. **Privacy**: a privacy policy URL is required. App Store "privacy
   nutrition labels" must list purchases (and, if ads are added, advertising data).
6. **Age rating**: answer the questionnaire honestly (expected 9+). Don't
   choose the Kids category (it restricts ads and purchases).
7. **Testing**: create Sandbox tester accounts (Users and Access → Sandbox)
   and test with TestFlight before release.

## 2. iPhone app wiring (whoever maintains the Capacitor app)

The game looks for a `window.StarhaltStore` object. The app provides it,
for example with RevenueCat's Capacitor plugin (`@revenuecat/purchases-capacitor`)
or `cordova-plugin-purchase`:

```js
window.StarhaltStore = {
  // Optional: localized prices, e.g. [{ id: 'starhalt.fullgame', price: '$3.99' }]
  async getProducts() { /* fetch the products above from Apple */ },
  // Show Apple's purchase sheet. Resolve { ok: true } only after the purchase
  // is confirmed (and, for consumables, finished/acknowledged).
  async purchase(id) { /* ... */ return { ok: true }; },
  // Return the IDs of the non-consumables this Apple ID owns.
  async restore() { /* ... */ return ['starhalt.fullgame']; },
};
```

- The game grants the item itself when `purchase` resolves `{ ok: true }`
  (Crystals added, skins and entitlements saved).
- **Full Game**: the game already treats the app as full once
  `localStorage['starhalt-full'] === '1'`; the game sets this when
  `starhalt.fullgame` is bought or restored.
- **Restore Purchases**: the Store has the button Apple requires; it calls `restore()`.
- On app start, it's best to also call `restore()` silently, so a
  reinstall keeps the Full Game.

### Optional reward videos (ads)

If you add ads (e.g. Google AdMob via `@capacitor-community/admob`), provide:

```js
window.StarhaltAds = { async showRewarded() { /* show a rewarded video */ return true; } };
```

Return `true` only if the player watched to the end. Ads never show for
players who own Full Game or Remove Ads. Use non-personalized ads unless the
player agrees to tracking (Apple's App Tracking Transparency prompt).

## 3. Testing without real money

On the website, add `?storetest` (or `?debug`) to the address: every
purchase is simulated, nothing is charged, and a yellow "TEST STORE" note
shows at the top of the Store. Without it, the website's Store shows paid
items as "In the STARHALT app".
