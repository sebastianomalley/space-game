# STARHALT: from your Mac to TestFlight

Do these in order. Parts 1-3 happen once. Part 4 (upload) and Part 5
(testers) repeat for every new build. Screens may look slightly different
from these words; the names of the buttons are what matter.

---

## Part 1. Business setup (after the bank account is open)

In a browser: **appstoreconnect.apple.com**, signed in as hello@adigitalmediastudio.com.

1. **Business** (the briefcase icon) → **Agreements** → **Paid Apps** → **View and Agree to Terms**.
2. Same page → **Bank Accounts** → **Add** → the LLC's new checking account.
3. Same page → **Tax Forms** → **Set Up** → **U.S. Form W-9** (for the LLC).
4. Wait for the Paid Apps agreement to say **Active** (usually within a day).

Don't send me any bank or tax details; they go only into Apple's site.

---

## Part 2. The app and its products

### 2a. The app record (skip if STARHALT already appears under Apps)
**Apps** → **+** → **New App**:
- Platform: **iOS**
- Name: **STARHALT**
- Primary language: **English (U.S.)**
- Bundle ID: **com.adigitalmediastudio.starhalt**
- SKU: **starhalt**
- User access: **Full Access**

### 2b. In-app purchases
**Apps** → **STARHALT** → **Monetization** → **In-App Purchases** → **+**.
Create each product in `docs/PURCHASES.md` with **exactly** that Product ID,
type and price. Each one also needs a display name, a one-line description
(both under **Localization**) and a **Review Screenshot** (a screenshot of
the game's Store is fine).

### 2c. RevenueCat (handles purchases for the game)
1. **app.revenuecat.com** → create a project **STARHALT** → **Apps** → **+ App Store**.
2. Bundle ID **com.adigitalmediastudio.starhalt**. Follow its steps to add an
   **In-App Purchase Key** from App Store Connect (**Users and Access** →
   **Integrations** → **In-App Purchase**).
3. **Products** → **Import** (brings in the products from 2b).
4. **API Keys** → copy the **Apple public key** (starts with `appl_`). Paste it
   into `app/src/config.js` on your Mac, between the quotes. (It's a public
   key; it's fine to keep in the code.)

### 2d. Game Center
Follow `docs/GAME-CENTER.md` (3 leaderboards, 10 achievements, exact IDs).

---

## Part 3. Xcode, once

Open the project the usual way (`npm run ios` in Terminal). In Xcode:
1. Left column: click **App** (the blue icon at the top) → **Signing & Capabilities**.
2. Team: **A Digital Media Studio L.L.C.**
3. Check these are listed. If one is missing, click **+ Capability** and add it:
   - **In-App Purchase**
   - **Game Center**
   - **iCloud**, with **Key-value storage** ticked

---

## Part 4. Upload a build (every time)

1. Get the latest code: GitHub Desktop → **Fetch origin** → **Pull origin**.
2. Terminal: `cd ~/Documents/GitHub/space-game/app && npm run ios`
3. In Xcode, **App** → **General** → **Identity**: raise **Build** by 1 each
   upload (1, 2, 3 …). **Version** stays **1.0** until the public release.
4. Menu: **Product** → **Destination** → **Any iOS Device (arm64)**.
5. Menu: **Product** → **Archive**. Wait for the Organizer window.
6. **Distribute App** → **App Store Connect** → **Distribute** (keep the
   default choices). When it says **Uploaded**, you're done.
7. The build appears in App Store Connect after 10-30 minutes of processing,
   and Apple emails you.

The encryption question is already answered inside the app, so Apple won't
ask it.

---

## Part 5. Testers

On your iPhone, install **TestFlight** from the App Store.

**You and your team (internal, no review):**
App Store Connect → **STARHALT** → **TestFlight** → **Internal Testing** →
**+** → name it **Team** → add yourself → tick the build. The TestFlight app
on your phone shows STARHALT; tap **Install**. Updates arrive the same way,
no cable needed.

**Friends and outside testers (external):**
**TestFlight** → **External Testing** → **+** → name it **Friends** → add the
build → fill in **Test Information** (what to test, your email) → **Submit
for Review**. Apple's beta review usually takes about a day. Then add people
by email, or turn on **Public Link** and send them the link.

Purchases in TestFlight are free test purchases: nobody is charged.

---

## Before the public release (Claude)

- Switch off the unlock-everything link (`?unlockall`).
- Add the next year of seasons before December 31, 2027.
