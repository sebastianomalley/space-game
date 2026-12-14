// The credits: who made STARHALT, and where everything in it comes from.
import { G } from './state.js?v=202612140212';
import { CONTACT, moreWorldsMail } from './levelSelect.js?v=202612140212';

let box = null;

export function openCredits() {
  if (box) return;
  G.creditsOpen = true;
  box = document.createElement('div');
  box.className = 'pitch credits';
  box.innerHTML = `
    <div class="pitch-card cr-card" role="dialog" aria-label="Credits">
      <h1 class="pitch-title">CREDITS</h1>
      <dl class="cr-list">
        <dt>A GAME BY</dt><dd>A DIGITAL MEDIA STUDIO</dd>
        <dt>DESIGN, CODE AND ART</dt><dd>A DIGITAL MEDIA STUDIO</dd>
        <dt>MUSIC AND SOUND EFFECTS</dt><dd>ORIGINAL, MADE FOR STARHALT</dd>
        <dt>SPACE PHOTOS</dt><dd>COURTESY OF NASA, FROM ASTRONOMY PICTURE OF THE DAY. EACH PHOTO'S CREDIT IS IN SPACE BACKGROUNDS.</dd>
        <dt>SPACE STATION FOOTAGE</dt><dd>COURTESY OF NASA</dd>
        <dt>FONTS</dt><dd>STARHALT SANS, DRAWN FOR THIS GAME<br>PRESS START 2P BY CODEMAN38 (SIL OPEN FONT LICENSE)</dd>
      </dl>
      <p class="cr-note">NASA does not endorse this game or A Digital Media Studio.</p>
      <a class="lv-more" href="${moreWorldsMail()}">WANT MORE WORLDS? TELL US</a>
      <a class="cr-mail" href="mailto:${CONTACT}">${CONTACT.toUpperCase()}</a>
      <div class="cr-copy">&copy; 2026 A DIGITAL MEDIA STUDIO L.L.C.</div>
      <button class="pitch-close" type="button">BACK</button>
    </div>`;
  const close = () => {
    if (!box) return;
    box.remove(); box = null;
    setTimeout(() => { G.creditsOpen = false; }, 50);
    try { window.focus(); } catch (e) { /* fine */ }
  };
  box.querySelector('.pitch-close').addEventListener('click', close);
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
  ['pointerdown', 'touchstart'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  // The tap that opened this page also sends a click a moment later, which
  // would land on whatever is now under the finger: ignore clicks at first.
  const openedAt = performance.now();
  box.addEventListener('click', (e) => { if (performance.now() - openedAt < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.body.appendChild(box);
  box.querySelector('.pitch-close').focus({ preventScroll: true });
}
