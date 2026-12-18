// iCloud saving (iPhone/iPad app only). The game saves everything on the
// device (progress, Stardust, Crystals, looks, settings, purchases' unlocks).
// This keeps a copy in the player's iCloud too, so deleting the app or
// moving to a new phone doesn't lose anything.
//
// How it works:
//  - Any change is copied up to iCloud a few seconds later (and when the app
//    goes to the background).
//  - On opening, if iCloud has a newer save than this device (or this device
//    is a fresh install), the iCloud save is used and the game restarts once.
// The app side is window.StarhaltCloud (app/src/bridge.js + CapacitorView.swift).
// On the website this does nothing.
const cloud = () => window.StarhaltCloud;
const STAMP = 'starhalt-save-at';
const SKIP = new Set([STAMP, 'starhalt-news-cache']);   // Copies, not progress.
const LIMIT = 900 * 1024;                                // iCloud allows 1 MB.

function snapshot() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && !SKIP.has(k)) data[k] = localStorage.getItem(k);
  }
  return data;
}

let timer = null, ready = false;
async function push() {
  timer = null;
  if (!ready || !cloud()) return;
  try {
    const at = Date.now(), blob = JSON.stringify({ at, data: snapshot() });
    if (blob.length > LIMIT) return;
    localStorage.setItem(STAMP, String(at));
    await cloud().set(blob);
  } catch (e) { /* tries again on the next change */ }
}
const soon = () => { if (ready && !timer) timer = setTimeout(push, 3000); };

async function start() {
  const c = cloud();
  if (!c) return;
  try {
    const raw = await c.get();
    const saved = raw ? JSON.parse(raw) : null;
    const localAt = +(localStorage.getItem(STAMP) || 0);
    if (saved && saved.data && saved.at > localAt && !sessionStorage.getItem('starhalt-restored')) {
      // Use the iCloud save: replace this device's copy, then restart once.
      const keep = {};
      for (const k of SKIP) { const v = localStorage.getItem(k); if (v !== null) keep[k] = v; }
      localStorage.clear();
      for (const [k, v] of Object.entries(saved.data)) localStorage.setItem(k, v);
      for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
      localStorage.setItem(STAMP, String(saved.at));
      sessionStorage.setItem('starhalt-restored', '1');
      location.reload();
      return;
    }
  } catch (e) { /* no iCloud (signed out, or turned off for the app): plays as normal */ }
  ready = true;
  // Watch for saves from now on.
  const proto = Storage.prototype, set = proto.setItem, remove = proto.removeItem;
  proto.setItem = function (k, v) { set.call(this, k, v); if (this === localStorage && !SKIP.has(k)) soon(); };
  proto.removeItem = function (k) { remove.call(this, k); if (this === localStorage && !SKIP.has(k)) soon(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(); });
  push();
}
start();
