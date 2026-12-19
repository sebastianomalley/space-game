// App icon picker (iPhone/iPad app only), opened from the Hangar. The app side
// is window.StarhaltIcon (app/src/bridge.js and CapacitorView.swift). Websites
// can't change their icon, so there the button never shows (add ?debug to
// look at the picker; picking does nothing there).
const ICONS = [['', 'Midnight', 'midnight'], ['AppIconEclipse', 'Eclipse', 'eclipse'], ['AppIconNeonEclipse', 'Neon Eclipse', 'neon-eclipse']];
const debug = () => new URLSearchParams(location.search).has('debug');
export const hasIconPicker = () => !!window.StarhaltIcon || debug();
let trial = '';   // The website preview's pick.
const current = async () => { try { return window.StarhaltIcon ? await window.StarhaltIcon.get() : trial; } catch (e) { return ''; } };
export async function iconPicker(box, pill, back, note = '') {
  const now = await current();
  box.innerHTML = '<header><h2>App Icon</h2>' + pill('return', 'Back') + '</header><small>PICK THE ICON FOR YOUR HOME SCREEN</small>' +
    '<div class="hg-grid hg-icons">' + ICONS.map(([id, name, file]) => '<button data-icon="' + id + '" aria-pressed="' + (id === now) + '"><img alt="" src="/space-game/assets/icons/choose/' + file + '.webp">' + name + '<span>' + (id === now ? '✓ In use' : 'Tap to use') + '</span></button>').join('') + '</div>' +
    '<p role="status" class="hg-caption">' + note + '</p>';
  box.scrollTop = 0;
  box.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab === 'return') { back(); return; }
    if (!('icon' in b.dataset) || b.dataset.icon === now) return;
    let said = '';
    try { if (window.StarhaltIcon) await window.StarhaltIcon.set(b.dataset.icon); else trial = b.dataset.icon; } catch (err) { said = 'The icon could not be changed. Try again.'; }
    iconPicker(box, pill, back, said);
  };
  box.querySelector('button').focus({ preventScroll: true });
}
