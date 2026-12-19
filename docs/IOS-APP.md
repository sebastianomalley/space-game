# STARHALT iPhone app: step by step

The app project is in the `app` folder of this repository. It packages the
game (from `beta`) inside a real iPhone/iPad app, with Apple in-app purchases
through RevenueCat. Bundle ID: **com.adigitalmediastudio.starhalt**.

## A. One-time setup on your Mac

1. Install **Xcode** from the Mac App Store (free, large download). Open it
   once and let it install its extra components.
2. Install **Node.js 24 or newer** from nodejs.org (the "LTS" download).
3. Install **GitHub Desktop** (desktop.github.com), sign in, and clone
   `sebastianomalley/space-game` (File → Clone Repository).
4. In Xcode: **Settings → Accounts → +** and sign in with the Apple ID that
   owns the developer account (hello@adigitalmediastudio.com). Your team
   "A Digital Media Studio L.L.C." should appear.

## B. Register the app with Apple (once)

1. **developer.apple.com/account → Certificates, IDs & Profiles →
   Identifiers → +** → App IDs → App. Description: `STARHALT`. Bundle ID
   (Explicit): `com.adigitalmediastudio.starhalt`. Leave **In-App
   Purchase** checked. Register.
2. **appstoreconnect.apple.com → Apps → + → New App**:
   - Platform: iOS. Name: `STARHALT` (if taken, try `STARHALT: Space Defense`).
   - Primary language: English (U.S.). Bundle ID: pick the one above.
   - SKU: `STARHALT001`. User access: Full Access.
3. **Turn on iCloud saving** (so progress survives deleting the app or a
   new phone): in Xcode, click the **App** project → **App** target →
   **Signing & Capabilities** → **+ Capability** → **iCloud**. Under iCloud,
   check **Key-value storage** (nothing else). Xcode sets up the rest.
   Without this the game still works; it just saves only on the phone.

## C. Build and upload (every new version)

Open **Terminal**, then:

```
cd ~/Documents/GitHub/space-game/app      # wherever GitHub Desktop put it
npm install                               # first time, or after updates
npm run ios                               # builds the game into the app and opens Xcode
```

In Xcode:
1. Click **App** (blue icon, top left) → **Signing & Capabilities** → Team:
   **A Digital Media Studio L.L.C.** (keep "Automatically manage signing" on).
2. To try it on your iPhone: plug it in, pick it at the top, press ▶.
3. To upload: top menu **Product → Archive**. When it finishes,
   **Distribute App → App Store Connect → Upload**.
4. Before each new upload, raise the **Build** number (App → General →
   Identity), and the **Version** (e.g. 1.0 → 1.1) for a new release.

The upload appears in App Store Connect → your app → **TestFlight** after a
few minutes. Add yourself as a tester to install it through the TestFlight app.

## D. Turn on purchases

1. **App Store Connect → Business**: sign the **Paid Apps agreement**, add the
   LLC's **bank account** and **W-9** (with the EIN). Purchases don't work until
   this shows Active.
2. Create the in-app purchases (exact IDs and prices in `docs/PURCHASES.md`):
   4 Crystal packs, the full game, the Starter Pack, the Stardust Doubler, the 6 World
   Packs, and the Season Pass for the season you launch in. Skip
   `starhalt.noads`: the app has no ads.
3. **RevenueCat** (revenuecat.com, free to start): create a project, add an
   **App Store** app with bundle ID `com.adigitalmediastudio.starhalt`, and
   follow its steps to connect App Store Connect (it asks for an In-App
   Purchase key, which you create in App Store Connect → Users and Access →
   Integrations). Add the same product IDs under Products.
4. Copy RevenueCat's **public Apple API key** (starts with `appl_`) into
   `app/src/config.js`, commit it, then build again (step C).
5. Test with a **Sandbox** account (App Store Connect → Users and Access →
   Sandbox) on a TestFlight build: buy, then delete and reinstall the app
   and tap **Restore Purchases**.

## E. Things App Store Connect asks for

- **EU trader status** (the banner you saw): as an LLC selling the app,
  you're a trader. Apple shows your business address, phone and email on the
  app's EU App Store page. You can provide them, or skip EU countries in
  Pricing and Availability for now.
- **China mainland**: games there need a government license, and Apple now
  also asks for AI-content (AIGC) filings, which matter because the artwork is
  AI-made. Easiest: **leave China mainland unchecked** in Pricing and
  Availability.
- **Age rating**: answer the questionnaire (expect 9+: cartoon space combat,
  no blood). Don't pick the Kids category.
- **Privacy**: a privacy policy URL, and the privacy "nutrition label"
  (purchases; no tracking).
- **Screenshots**: iPhone 6.9" screenshots are required; the 25-second
  progression video can be the app preview (Apple needs specific sizes).

## How updates work

Changes are made and tested in `beta` on the website first. For a new app
version: pull the latest in GitHub Desktop, run `npm run ios`, raise the build
number, Archive and upload (step C), then submit it for review.
