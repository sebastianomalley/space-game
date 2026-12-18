// iCloud saving (iPhone/iPad app only). The game saves everything on the
// device (progress, Stardust, Crystals, looks, settings, purchases' unlocks).
// This keeps a copy in the player's iCloud too, so deleting the app or
// moving to a new phone doesn't lose anything.
//
// How it works:
//  - A save is stamped with the time something in it actually CHANGED (never
//    just the time it was uploaded), and only a changed save is uploaded.
//    So a phone that opens the app offline, with old progress, can't pass
//    itself off as the newest copy.
//  - On opening, the iCloud copy is used only if it is newer AND has at least
//    as much campaign progress as this device. If iCloud is newer but behind,
//    this device's save wins and is uploaded.
//  - Paid unlocks and granted purchases are never lost in a swap: they are
//    carried over from this device into the restored save.
//  - Before replacing anything, a full backup of this device's save is kept
//    (starhalt-backup). If the restore fails partway, the backup goes back.
// The app side is window.StarhaltCloud (app/src/bridge.js + CapacitorView.swift).
// On the website this does nothing.
const cloud = () => window.StarhaltCloud;
const STAMP = 'starhalt-save-at';         // When this device's save last changed.
const PUSHED = 'starhalt-save-pushed';    // The stamp last uploaded to iCloud.
const BACKUP = 'starhalt-backup';         // This device's save before the last restore.
const SKIP = new Set([STAMP, PUSHED, BACKUP, 'starhalt-news-cache', 'starhalt-unlockall']);   // Bookkeeping, not progress.
const LIMIT = 900 * 1024;                 // iCloud allows 1 MB.
const WALLET = 'starhalt-wallet', SAVES = ['starhalt-campaign-v6', 'defender-progress'];

function snapshot() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && !SKIP.has(k)) data[k] = localStorage.getItem(k);
  }
  return data;
}
const parse = (v) => { try { return JSON.parse(v) || {}; } catch (e) { return {}; } };

// How far a save has got: levels reached, bosses beaten, the game finished.
export function progressOf(data) {
  let n = 0;
  for (const key of SAVES) {
    const p = parse(data[key]);
    n += (p.reached || 0) + 10 * Object.keys(p.medals || {}).length + (p.beaten ? 100 : 0);
  }
  return n;
}

// A restored save keeps everything paid for on this device.
function keepPurchases(incoming, local) {
  const a = parse(incoming[WALLET]), b = parse(local[WALLET]);
  a.ent = { ...(b.ent || {}), ...(a.ent || {}) };
  a.owned = { ...(b.owned || {}), ...(a.owned || {}) };
  a.granted = { ...(b.granted || {}), ...(a.granted || {}) };   // Apple transactions already given.
  incoming[WALLET] = JSON.stringify(a);
  if (local['starhalt-full'] === '1') incoming['starhalt-full'] = '1';
  return incoming;
}

const valid = (saved) => saved && typeof saved.at === 'number' && saved.data && typeof saved.data === 'object' &&
  Object.values(saved.data).every((v) => typeof v === 'string');

let timer = null, ready = false, writing = false;
async function push() {
  timer = null;
  if (!ready || !cloud()) return;
  const at = +(localStorage.getItem(STAMP) || 0);
  if (!at || String(at) === localStorage.getItem(PUSHED)) return;   // Nothing new to upload.
  try {
    const blob = JSON.stringify({ at, data: snapshot() });
    if (blob.length > LIMIT) return;
    await cloud().set(blob);
    localStorage.setItem(PUSHED, String(at));
  } catch (e) { /* offline: tries again on the next change or the next launch */ }
}
const soon = () => { if (ready && !timer) timer = setTimeout(push, 3000); };
const touched = () => { if (!writing) { localStorage.setItem(STAMP, String(Date.now())); soon(); } };

function restore(saved) {
  const local = snapshot();
  const keep = {};
  for (const k of SKIP) { const v = localStorage.getItem(k); if (v !== null) keep[k] = v; }
  const backup = JSON.stringify({ at: +(keep[STAMP] || 0), data: local });
  const incoming = keepPurchases({ ...saved.data }, local);
  writing = true;
  try {
    localStorage.clear();
    for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
    localStorage.setItem(BACKUP, backup);
    for (const [k, v] of Object.entries(incoming)) localStorage.setItem(k, v);
    localStorage.setItem(STAMP, String(saved.at));
    localStorage.setItem(PUSHED, String(saved.at));
  } catch (e) {
    // Put this device's save back exactly as it was.
    localStorage.clear();
    for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
    for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v);
    writing = false;
    return false;
  }
  writing = false;
  return true;
}

async function start() {
  const c = cloud();
  if (!c) return;
  try {
    const raw = await c.get();
    const saved = raw ? JSON.parse(raw) : null;
    const localAt = +(localStorage.getItem(STAMP) || 0);
    if (valid(saved) && saved.at > localAt && !sessionStorage.getItem('starhalt-restored')) {
      if (progressOf(saved.data) >= progressOf(snapshot())) {
        if (restore(saved)) {
          sessionStorage.setItem('starhalt-restored', '1');
          location.reload();
          return;
        }
      } else {
        // iCloud is newer but behind this device: this device's save wins.
        localStorage.setItem(STAMP, String(Math.max(Date.now(), saved.at + 1)));
      }
    }
  } catch (e) { /* no iCloud (signed out, or turned off for the app): plays as normal */ }
  ready = true;
  // Watch for saves from now on.
  const proto = Storage.prototype, set = proto.setItem, remove = proto.removeItem;
  proto.setItem = function (k, v) {
    const was = this === localStorage && !SKIP.has(k) ? this.getItem(k) : v;
    set.call(this, k, v);
    if (this === localStorage && !SKIP.has(k) && was !== String(v)) touched();
  };
  proto.removeItem = function (k) {
    const had = this === localStorage && !SKIP.has(k) && this.getItem(k) !== null;
    remove.call(this, k);
    if (had) touched();
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(); });
  // A save that has never been stamped (nothing in iCloud yet) is stamped
  // now, then anything not yet uploaded goes up.
  if (!localStorage.getItem(STAMP) && Object.keys(snapshot()).length) localStorage.setItem(STAMP, String(Date.now()));
  push();
}
start();
