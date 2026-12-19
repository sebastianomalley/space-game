// Connects the game's Store to Apple in-app purchases (through RevenueCat).
// The game looks for window.StarhaltStore (see beta/scripts/economy.js and
// docs/PURCHASES.md). Bundled by scripts/build.mjs into www/app-bridge.js.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Purchases } from '@revenuecat/purchases-capacitor';
import { REVENUECAT_APPLE_KEY } from './config.js';

// A Season Pass for each of the six planned seasons (see beta/scripts/daily.js).
const SEASON_PASSES = [1, 2, 3, 4, 5, 6].map((n) => 'starhalt.season' + n);
const WORLD_PACKS = [7, 8, 9, 10, 11, 12].map((n) => 'starhalt.world' + n);
const IDS = [
  'starhalt.fullgame', 'starhalt.starter', 'starhalt.doubler', 'starhalt.noads', ...SEASON_PASSES, ...WORLD_PACKS,
  'starhalt.crystals100', 'starhalt.crystals550', 'starhalt.crystals1200', 'starhalt.crystals2600',
];
// One-time purchases (restorable). Crystal packs are used up and can't be restored.
const ONCE = new Set(['starhalt.fullgame', 'starhalt.starter', 'starhalt.doubler', 'starhalt.noads', ...SEASON_PASSES, ...WORLD_PACKS]);

if (Capacitor.isNativePlatform() && REVENUECAT_APPLE_KEY) {
  const ready = Purchases.configure({ apiKey: REVENUECAT_APPLE_KEY }).catch((e) => console.warn('Purchases setup failed', e));
  let products = null;
  const load = async () => {
    await ready;
    if (!products) products = (await Purchases.getProducts({ productIdentifiers: IDS })).products || [];
    return products;
  };
  // Every App Store purchase this Apple ID has made (one-time and Crystal
  // packs), each with Apple's transaction ID. The game keeps a record of the
  // IDs it has already granted, so nothing is lost or given twice.
  const transactions = (info) => (info?.nonSubscriptionTransactions || [])
    .filter((t) => IDS.includes(t.productIdentifier))
    .map((t) => ({ id: t.transactionIdentifier, product: t.productIdentifier }));

  window.StarhaltStore = {
    async getProducts() {
      return (await load()).map((p) => ({ id: p.identifier, price: p.priceString }));
    },
    async purchase(id) {
      const product = (await load()).find((p) => p.identifier === id);
      if (!product) return { ok: false };
      try {
        const result = await Purchases.purchaseStoreProduct({ product });
        return { ok: result?.productIdentifier === id || !!result?.customerInfo, tx: result?.transaction?.transactionIdentifier || '' };
      } catch (e) {
        return { ok: false, cancelled: !!e?.userCancelled };
      }
    },
    async restore() {
      await ready;
      const { customerInfo } = await Purchases.restorePurchases();
      return transactions(customerInfo);
    },
    async transactions() {
      await ready;
      const { customerInfo } = await Purchases.getCustomerInfo();
      return transactions(customerInfo);
    },
  };

  // On every launch: anything paid for but not yet given (a crash mid-purchase,
  // a reinstall, a new device) is given now (beta/scripts/economy.js).
  ready.then(() => window.StarhaltStore.transactions()).then((list) => {
    if (list.length) window.dispatchEvent(new CustomEvent('starhalt-transactions', { detail: list }));
  }).catch(() => {});
}

// iCloud saving: the native side is ICloudSavePlugin (ios/App/App/CapacitorView.swift);
// the game's side is beta/scripts/cloudsave.js.
if (Capacitor.isNativePlatform()) {
  const ICloudSave = registerPlugin('ICloudSave');
  window.StarhaltCloud = {
    get: async () => (await ICloudSave.get()).value || '',
    set: (value) => ICloudSave.set({ value }),
  };
}

// Game Center: the native side is GameCenterPlugin (ios/App/App/CapacitorView.swift);
// the game's side is beta/scripts/gamecenter.js.
if (Capacitor.isNativePlatform()) {
  const GameCenter = registerPlugin('GameCenter');
  window.StarhaltGameCenter = {
    signIn: async () => !!(await GameCenter.signIn()).signedIn,
    submitScore: (board, value) => GameCenter.submitScore({ board, value: Math.round(value) }),
    unlock: (id) => GameCenter.unlock({ id }),
    show: () => GameCenter.show(),
  };
}

// App icon: the native side is AppIconPlugin (ios/App/App/CapacitorView.swift);
// the game's side is beta/scripts/appicon.js.
if (Capacitor.isNativePlatform()) {
  const AppIcon = registerPlugin('AppIcon');
  window.StarhaltIcon = {
    get: async () => (await AppIcon.get()).name || '',
    set: (name) => AppIcon.set({ name }),
  };
}
