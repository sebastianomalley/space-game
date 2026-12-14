// The title screen: drifting starfield, chrome STARHALT logo, blinking prompt.
import { testLevel, APP_STORE_URL } from './edition.js?v=202612140212';
import { showPitch } from './pitch.js?v=202612140212';
import { G } from './state.js?v=202612140212';
import { canvas, ctx, fitFont } from './canvas.js?v=202612140212';
import { drawCover } from './effects.js?v=202612140212';
import { highScore, savedWorld, levelReached, medals } from './progress.js?v=202612140212';
import { hardUnlocked } from './input.js?v=202612140212';
import { glowSprite, drawGlow } from './sprites.js?v=202612140212';
import { drawBoard } from './scoreboard.js?v=202612140212';
import { titleBackgroundImage } from './images.js?v=202612140212';
import { destroySound } from './sounds.js?v=202612140212';

// Draw and update stars.
export function drawAndUpdateStars() {
  for (let star of G.stars) {
    // Twinkle effect.
    const twinkle = Math.sin(G.frameCount / 20 + star.x + star.y) * 0.3;
    const alpha = Math.min(1, Math.max(0, star.baseAlpha + twinkle));

    // Update position.
    star.x += star.vx;
    star.y += star.vy;

    // Wrap around edges.
    if (star.x < 0) star.x = canvas.width;
    if (star.x > canvas.width) star.x = 0;
    if (star.y < 0) star.y = canvas.height;
    if (star.y > canvas.height) star.y = 0;

    // Draw the star.
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Integrate this into the drawTitleScreen function.
export function drawTitleScreen() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Until the photo and fonts are ready (at most 1.5 s): a black screen.
  // Then everything fades in together.
  if (!G.titleReady) {
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    G.menuRects = [];
    return;
  }

  // The Saturn photo (its space is kept even before it arrives, so nothing
  // shifts when it does).
  drawTitlePhoto();

  // Draw the stars first.
  drawAndUpdateStars();

  drawLogo();

  // Blinking prompt text (unchanged).
  if (G.loading) {
    ctx.font = '30px "Starhalt", sans-serif';
    outlinedText("LOADING\u2026", canvas.width / 2, promptY());
  } else if (G.touchMode && !G.soundReady) {
    // Pale cyan with a soft pulse and a little speaker, so it reads at a glance.
    const size = Math.min(26, canvas.width / 26);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(performance.now() / 380);
    ctx.font = `${size}px "Arcade", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = 'TAP FOR SOUND', tw = ctx.measureText(label).width;
    const cx = canvas.width / 2 + size * 0.9, y = promptY();
    arcadeText(label, cx, y, '#9ff0ff');
    drawSpeaker(cx - tw / 2 - size * 1.1, y, size, '#9ff0ff');
    ctx.restore();
  }

  // Draw the black line at the bottom last to cover artist info.  Clean look. 
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  const barHeight = 100;
  ctx.fillStyle = 'black';
  ctx.fillRect(0, canvas.height - barHeight, canvas.width, barHeight);

  // Arcade-style score panel: HI-SCORE in red over a big zero-padded number,
  // then where "start" picks up.
  const world = savedWorld(), best = highScore();
  const pick = testLevel();
  // The menu, Contra style: CONTINUE above START NEW GAME, centered, both in
  // the same style. Each word cycles through a rainbow with
  // a light sweeping across it. Tap (or click) either one and it bursts into
  // pixels, then the game starts. On a computer the up/down keys pick one
  // (the other is dimmed) and Enter bursts it.
  const items = [];
  if (G.modeAsk) {
    // Start New Game once the full game is beaten: normal or hard.
    items.push({ label: 'NORMAL', action: 'normal' }, { label: 'HARD MODE', action: 'hard' }, { label: 'BACK', action: 'back' });
  } else if (G.photoAsk) {
    // Start New Game with the player's own photos on some levels: keep them,
    // or put back the originals.
    items.push({ label: 'KEEP MY PHOTOS', action: 'keep' }, { label: 'RESTORE ORIGINALS', action: 'restore' }, { label: 'BACK', action: 'back' });
  } else {
    if (pick > 0) items.push({ label: `TEST LEVEL ${pick}`, action: 'test' });
    else if (world > 1) items.push({ label: 'CONTINUE', action: 'continue' });
    items.push({ label: 'START NEW GAME', action: 'new' });
    // LEVEL SELECT once there's more than level 1 to pick from.
    if (levelReached() > 1 || Object.keys(medals()).length) items.push({ label: 'LEVEL SELECT', action: 'levels' });
    items.push({ label: 'ENDLESS', action: 'endless' });
    items.push({ label: 'SPACE BACKGROUNDS', action: 'photos' });   // Opens the gallery.
  }
  ctx.textAlign = 'center';
  let px = Math.min(22, canvas.width / 30, canvas.height / 40);
  // Short screens (computers) with a long menu: the scores and menu get a
  // little smaller so they all fit under the logo.
  // If that's not enough, the board shows just the top score.
  let rows = 3;
  const need = (p) => (p * 2.2 + rows * p * 1.75 + Math.round(p * 1.25) * 2.4 * items.length + p * 0.7) * 1.1;
  const room = canvas.height - (showPitch() ? 140 * (G.viewScale || 1) : 120) - (promptY() + px * 1.5);
  if (need(px) > room) rows = 1;
  if (need(px) > room) px = Math.max(px * 0.55, px * room / need(px));
  // Placed lower, with room above (the logo and photo) and below (the button).
  const btnTop = canvas.height - 100 - 30 - 60;
  let y = promptY() + Math.max(px * 4, (btnTop - promptY()) * 0.2);
  // On short screens (computers), raise the scores so the menu still fits under them.
  const ms0 = Math.round(px * 1.25);
  const block = px * 2.2 + rows * px * 1.75 + ms0 * 2.4 * items.length + ms0 * 0.5;
  y = Math.max(promptY() + px * 1.5, Math.min(y, canvas.height - 120 - block));
  // The top 3 (initials and scores), always three rows so nothing shifts.
  // (While asking about photos on a new game, the question takes their place.)
  if (G.photoAsk || G.modeAsk) y += px * 2.5; else y += drawBoard(canvas.width / 2, y, px, -1, rows);
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${Math.round(px * 0.8)}px "Arcade", monospace`;
  G.menuItems = items;
  if (!(G.menuSel >= 0 && G.menuSel < items.length)) G.menuSel = 0;
  const ms = Math.round(px * 1.25), step = ms * 2.4;
  G.menuMs = ms;   // (The burst draws the word at this size.)
  // Right under the scores, but never down into the black bar at the bottom.
  const reserve = showPitch() ? 140 * (G.viewScale || 1) : 120;   // Room for the full game button.
  const top = Math.min(y + ms * 2.4, canvas.height - reserve - step * (items.length - 1) - ms * 0.5);
  if ((G.photoAsk || G.modeAsk) && !G.menuBurst) {
    // The question, small, just above the choices.
    const qs = Math.max(9, Math.round(ms * 0.6));
    ctx.save();
    ctx.font = `${qs}px "Arcade", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    arcadeText(G.modeAsk ? 'NEW GAME: WHICH MODE?' : 'NEW GAME: YOUR LEVEL PHOTOS?', canvas.width / 2, top - step * 0.75, '#9ff0ff');
    ctx.restore();
  }
  const hue = (G.frameCount || 0) % 360;
  const now = performance.now(), burst = G.menuBurst;
  G.menuRects = [];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  items.forEach((it, i) => {
    const yy = top + i * step;
    ctx.font = `${ms}px "Arcade", monospace`;
    const w = ctx.measureText(it.label).width;
    G.menuRects.push({ x: canvas.width / 2 - w / 2 - ms, y: yy - step * 0.45, w: w + ms * 2, h: step * 0.9, i });
    let alpha = 1;
    if (burst) {
      if (burst.i === i) return;                                       // Already burst into pixels.
      alpha = Math.max(0, 1 - (now - burst.t0) / 250);                 // The other choice fades out quickly.
      if (alpha <= 0) return;
    } else if (!G.touchMode && items.length > 1 && i !== G.menuSel) alpha = 0.45;
    // The gallery: same font and size, but steady chrome (it opens somewhere else).
    if (it.action === 'photos') { drawChromeWord(it.label, yy, ms, alpha, i); it.y = yy; return; }
    drawShinyWord(it.label, yy, ms, hue, i, alpha);
    it.y = yy;
  });
  if (burst) drawMenuBurst(now);
  drawStoreButton(burst);
  drawCreditsLink(burst);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  // The whole screen fades in as one piece once it's ready.
  const fadeIn = Math.min(1, (performance.now() - G.titleReady) / 700);
  if (fadeIn < 1) {
    ctx.save(); ctx.globalAlpha = 1 - fadeIn; ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore();
  }
}

// The full game button (website only), along the bottom: opens the page
// about the App Store version. Upfront, but quiet: no pop-ups.
function drawStoreButton(hidden) {
  if (hidden || G.starting || G.photoAsk || !showPitch()) { G.storeRect = null; return; }
  const vs = G.viewScale || 1;
  const h = Math.round(50 * vs), w = Math.round(Math.min(canvas.width * 0.86, 330 * vs));
  const x = Math.round((canvas.width - w) / 2);
  const upright = canvas.height > canvas.width;
  const y = Math.round(canvas.height - h - (upright ? 34 : 22) * vs);
  G.storeRect = { x, y, w, h };
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 900);
  ctx.shadowColor = 'rgba(255, 46, 200, 0.8)'; ctx.shadowBlur = (10 + 10 * pulse) * vs;
  ctx.fillStyle = 'rgba(16, 8, 38, 0.92)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#ff2ec8'); g.addColorStop(0.55, '#a46bff'); g.addColorStop(1, '#38d8ff');
  ctx.strokeStyle = g; ctx.lineWidth = Math.max(2, 2 * vs);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const big = Math.round(Math.min(13 * vs, w / 22)), small = Math.round(big * 0.72);
  ctx.font = `${big}px "Arcade", monospace`; ctx.fillStyle = '#ffffff';
  ctx.fillText('GET THE FULL GAME', canvas.width / 2, y + h * 0.37);
  ctx.font = `${small}px "Arcade", monospace`; ctx.fillStyle = '#9ff0ff';
  ctx.fillText(APP_STORE_URL ? 'ON THE APP STORE' : 'COMING SOON TO THE APP STORE', canvas.width / 2, y + h * 0.7);
  ctx.restore();
}

// CREDITS, small in the top-right corner.
function drawCreditsLink(hidden) {
  if (hidden || G.starting || G.photoAsk || G.modeAsk) { G.creditsRect = null; return; }
  const vs = G.viewScale || 1, size = Math.round(10 * vs), pad = Math.round(16 * vs);
  ctx.save();
  ctx.font = `${size}px "Arcade", monospace`; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  const w = ctx.measureText('CREDITS').width;
  const x = canvas.width - pad, y = pad + Math.round(6 * vs);
  ctx.globalAlpha = 0.75;
  arcadeText('CREDITS', x, y, '#9ff0ff');
  ctx.restore();
  // A generous tap area around the word.
  G.creditsRect = { x: x - w - pad, y: 0, w: w + pad * 2, h: y + size + pad };
}

// Where the Saturn photo is drawn this frame (canvas pixels).
let photo = null;

// The title photo (Saturn at Night). Upright phones show nearly the whole
// photo, a touch larger than an exact fit, sitting a bit above center.
// Phones held sideways, and computers, fill the screen edge to edge.
function drawTitlePhoto() {
  const img = titleBackgroundImage;
  const ready = G.imagesLoaded.titleBackground && img.naturalWidth && img.naturalHeight;
  // Before the photo arrives, use its shape from last time (or a close guess)
  // to keep its space, so the logo and menu don't jump when it shows up.
  let shape = 1.6;
  try { shape = parseFloat(localStorage.getItem('defender-title-shape')) || 1.6; } catch (e) { /* guess */ }
  if (ready && !G.titleShapeSaved) {
    G.titleShapeSaved = true;
    try { localStorage.setItem('defender-title-shape', String(img.naturalWidth / img.naturalHeight)); } catch (e) { /* fine */ }
  }
  const iw = ready ? img.naturalWidth : 1000 * shape, ih = ready ? img.naturalHeight : 1000;
  // Sized by the screen's shape, not by whether it's a touchscreen, so an
  // upright phone always gets the fitted Saturn (it can't come out huge if
  // the phone isn't recognized as one).
  const upright = canvas.height > canvas.width;
  const scale = upright
    ? Math.min(canvas.width / iw, canvas.height / ih) * 0.95
    : Math.max(canvas.width / iw, canvas.height / ih);
  const w = iw * scale, h = ih * scale;
  const x = (canvas.width - w) / 2;
  const y = upright ? canvas.height * 0.36 - h / 2 : (canvas.height - h) / 2;
  // Normally the photo is ready when the screen fades in. If it arrived
  // late (slow connection), it fades in softly instead of popping.
  if (!ready) { photo = { x, y, w, h }; return; }
  if (!G.titlePhotoAt) G.titlePhotoAt = Math.max(performance.now(), G.titleReady || 0);
  const late = G.titlePhotoAt - (G.titleReady || 0) > 50;
  ctx.globalAlpha = late ? Math.min(1, (performance.now() - G.titlePhotoAt) / 700) : 1;
  ctx.drawImage(img, x, y, w, h);
  ctx.globalAlpha = 1;
  photo = { x, y, w, h };
  if (upright) {
    // Cover the small photo credit printed in the bottom corner (on wider
    // screens it's off the edge or under the black bar at the bottom).
    ctx.fillStyle = 'black';
    ctx.fillRect(x + w * 0.55, y + h * 0.94, w * 0.45, h * 0.06);
  }
}

// The STARHALT logo: 80s chrome letters (a blue sky top, a hard horizon, a
// sunset bottom) with a dark edge, a thin bright rim and a pink glow. Drawn once to a side canvas for each size and reused
// every frame; a band of light sweeps across it every few seconds.
let logoCache = null;
function buildLogo(size) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = `${size}px "Starhalt Bold", sans-serif`;
  x.font = font;
  const spacing = size * 0.07;
  if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
  const w = x.measureText('STARHALT').width, pad = size * 0.5;
  c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(size * 1.0 + pad * 2);
  x.font = font; if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  const cx = c.width / 2, base = pad + size * 0.72, top = base - size * 0.72;
  // Pink glow: soft layered outlines (cheaper and cleaner than shadowBlur on iPhones).
  x.strokeStyle = '#ff2ec8';
  [[size * 0.42, 0.06], [size * 0.3, 0.1], [size * 0.2, 0.16], [size * 0.12, 0.28]].forEach(([lw, a]) => {
    x.globalAlpha = a; x.lineWidth = lw; x.strokeText('STARHALT', cx, base);
  });
  x.globalAlpha = 1;
  // Dark edge, then a thin bright rim just inside it.
  x.strokeStyle = '#140a3c'; x.lineWidth = size * 0.1; x.strokeText('STARHALT', cx, base);
  x.strokeStyle = '#fff0ff'; x.lineWidth = size * 0.035; x.strokeText('STARHALT', cx, base);
  // Chrome fill.
  const g = x.createLinearGradient(0, top, 0, base);
  [[0, '#285ac8'], [0.3, '#aadcff'], [0.49, '#ffffff'], [0.5, '#3c1e28'], [0.62, '#c85a28'], [0.85, '#ffd278'], [1, '#fffadc']]
    .forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillText('STARHALT', cx, base);
  return { c, size, base, cx };
}
function drawLogo() {
  ctx.save();
  ctx.font = '170px "Starhalt Bold", sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${170 * 0.07}px`;
  fitFont('STARHALT', canvas.width * 0.74);   // Room at the edges, a touch narrower than Saturn.
  const size = Math.round(parseFloat(ctx.font.match(/([\d.]+)px/)[1]));
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
  if (!logoCache || logoCache.size !== size) logoCache = buildLogo(size);
  const L = logoCache;
  const baseY = promptY() - 60;
  const x0 = canvas.width / 2 - L.cx, y0 = baseY - L.base;
  ctx.drawImage(L.c, x0, y0);

  // The light sweep: a soft white band crossing the letters for 0.9 s every 6 s.
  const t = (performance.now() % 6000) / 900;
  if (t < 1) {
    if (!L.sweep) { L.sweep = document.createElement('canvas'); L.sweep.width = L.c.width; L.sweep.height = L.c.height; }
    const s = L.sweep.getContext('2d');
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, L.sweep.width, L.sweep.height);
    s.drawImage(L.c, 0, 0);
    s.globalCompositeOperation = 'source-atop';
    const bx = -L.c.width * 0.2 + t * L.c.width * 1.4, bw = L.size * 0.9;
    const bg = s.createLinearGradient(bx - bw, 0, bx + bw, 0);
    bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(0.5, 'rgba(255,255,255,0.55)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
    s.fillStyle = bg; s.fillRect(0, 0, L.sweep.width, L.sweep.height);
    ctx.save(); ctx.globalAlpha = Math.sin(t * Math.PI); ctx.drawImage(L.sweep, x0, y0); ctx.restore();
  }

}

// Height of the "Tap to defend" line. On phones it sits in the dark lower
// part of Saturn, with STARHALT just above; on computers it stays where it
// always was.
function promptY() {
  const upright = canvas.height > canvas.width;
  if (photo && (G.touchMode || upright)) {
    return photo.y + photo.h * (upright ? 0.68 : 0.64); // A bit higher when sideways.
  }
  return canvas.height / 2 - 40;
}

// One menu word: a hard black drop shadow, a soft glow, then the letters in
// the logo's rainbow with a band of light sweeping across them now and then.
// (Drawn on a small side canvas so the light only lands on the letters.)
const wordCanvas = document.createElement('canvas');
export function drawShinyWord(label, y, size, hue, index, alpha) {
  const W = canvas.width, cx = W / 2, H = Math.ceil(size * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px "Arcade", monospace`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const d = Math.max(2, Math.round(size / 8));
  ctx.fillStyle = '#000';
  ctx.fillText(label, cx + d, y + d);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = `hsl(${(hue + 60) % 360}, 100%, 60%)`;
  [[size * 0.5, 0.08], [size * 0.3, 0.14], [size * 0.15, 0.25]].forEach(([lw, a]) => {
    ctx.globalAlpha = alpha * a; ctx.lineWidth = lw; ctx.strokeText(label, cx, y);
  });
  ctx.restore();
  if (wordCanvas.width !== W || wordCanvas.height !== H) { wordCanvas.width = W; wordCanvas.height = H; }
  const c = wordCanvas.getContext('2d');
  c.clearRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over';
  c.font = `${size}px "Arcade", monospace`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, `hsl(${hue}, 100%, 62%)`);
  g.addColorStop(0.5, `hsl(${(hue + 120) % 360}, 100%, 62%)`);
  g.addColorStop(1, `hsl(${(hue + 240) % 360}, 100%, 62%)`);
  c.fillStyle = g;
  c.fillText(label, cx, H / 2);
  // The light: crosses every 3.5 seconds, the second word a little after the first.
  const phase = ((performance.now() / 1000 + index * 0.6) % 3.5) / 3.5;
  const sx = -W * 0.3 + phase * W * 2.2;   // Past the right edge = a pause between sweeps.
  c.globalCompositeOperation = 'source-atop';
  const band = c.createLinearGradient(sx - size * 1.6, 0, sx + size * 1.6, 0);
  band.addColorStop(0, 'rgba(255,255,255,0)');
  band.addColorStop(0.5, 'rgba(255,255,255,0.95)');
  band.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = band;
  c.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(wordCanvas, 0, Math.round(y - H / 2));
  ctx.restore();
}

// Tapping a menu choice: the word bursts into pixels of its own colors (with
// a faint flash and the explosion sound), and `done` runs about a second later.
export function burstMenu(i, done) {
  const it = (G.menuItems || [])[i];
  if (!it || G.menuBurst) return false;
  const parts = [];
  if (wordCanvas.width && it.y !== undefined) {
    const H = wordCanvas.height, W = wordCanvas.width;
    const ms = G.menuMs || Math.round(Math.min(22, canvas.width / 30) * 1.25);
    // Draw the word once more, plain rainbow, and turn its pixels into sparks.
    const c = wordCanvas.getContext('2d');
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, W, H);
    c.font = `${ms}px "Arcade", monospace`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const hue = (G.frameCount || 0) % 360;
    const g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, `hsl(${hue}, 100%, 62%)`);
    g.addColorStop(0.5, `hsl(${(hue + 120) % 360}, 100%, 62%)`);
    g.addColorStop(1, `hsl(${(hue + 240) % 360}, 100%, 62%)`);
    c.fillStyle = g;
    c.fillText(it.label, W / 2, H / 2);
    const data = c.getImageData(0, 0, W, H).data, gap = Math.max(3, Math.round(ms / 7));
    const speed = canvas.width / 360;
    for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) {
      const k = (y * W + x) * 4;
      if (data[k + 3] > 120) {
        const a = Math.random() * Math.PI * 2, s = (40 + Math.random() * 220) * speed;
        parts.push({ x, y: it.y - H / 2 + y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40 * speed,
          color: `rgb(${data[k]},${data[k + 1]},${data[k + 2]})`, size: gap });
      }
    }
  }
  G.menuBurst = { i, t0: performance.now(), last: performance.now(), parts };
  try { destroySound.currentTime = 0; destroySound.play().catch(() => {}); } catch (e) { /* no sound is fine */ }
  setTimeout(done, 1000);
  return true;
}

function drawMenuBurst(now) {
  const b = G.menuBurst;
  const dt = Math.min(0.05, (now - b.last) / 1000);
  b.last = now;
  const life = Math.max(0, 1 - (now - b.t0) / 950);
  ctx.save();
  ctx.globalAlpha = life;
  for (const p of b.parts) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.94; p.vy *= 0.94;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  // A faint white flash at the moment it bursts.
  const flash = 0.16 * Math.max(0, 1 - (now - b.t0) / 200);
  if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.restore();
}

// A small speaker with two sound waves, drawn centered at (x, y).
function drawSpeaker(x, y, size, color) {
  const s = size / 2;
  ctx.save();
  ctx.translate(x, y);
  [[2, '#000'], [0, color]].forEach(([d, c]) => {
    ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = Math.max(2, size / 9);
    ctx.beginPath();
    ctx.moveTo(-s + d, -s * 0.4 + d); ctx.lineTo(-s * 0.45 + d, -s * 0.4 + d); ctx.lineTo(s * 0.15 + d, -s + d);
    ctx.lineTo(s * 0.15 + d, s + d); ctx.lineTo(-s * 0.45 + d, s * 0.4 + d); ctx.lineTo(-s + d, s * 0.4 + d);
    ctx.closePath(); ctx.fill();
    [0.55, 0.95].forEach((r) => { ctx.beginPath(); ctx.arc(s * 0.2 + d, d, s * r, -0.8, 0.8); ctx.stroke(); });
  });
  ctx.restore();
}

// Pixel-font text with a hard black drop shadow, like an arcade screen.
export function arcadeText(text, x, y, color) {
  const d = Math.max(2, Math.round(parseInt(ctx.font, 10) / 8));
  ctx.fillStyle = '#000';
  ctx.fillText(text, x + d, y + d);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function outlinedText(text, x, y) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = 'white';
  ctx.fillText(text, x, y);
}

// Move the stars one step without drawing them.
function stepStars() {
  for (let star of G.stars) {
    star.x += star.vx;
    star.y += star.vy;
    if (star.x < 0) star.x = canvas.width;
    if (star.x > canvas.width) star.x = 0;
    if (star.y < 0) star.y = canvas.height;
    if (star.y > canvas.height) star.y = 0;
  }
}

// The title screen used to run two copies of this loop at once, drawing
// everything twice per frame. Now it draws once but still moves the stars
// and colors two steps per frame, so it looks the same at half the work.
export function animate() {
  if (!G.gameStarted) {
    stepStars();
    G.frameCount++;
    drawTitleScreen();
    G.frameCount++;
    requestAnimationFrame(animate);
  }
}

// A menu word in the logo's chrome (blue sky over a gold horizon), with a
// pink glow and the same light sweep as the other words. Shrinks a little if
// it's wider than the screen.
const chromeCanvas = document.createElement('canvas');
function drawChromeWord(label, y, size0, alpha, index) {
  const W = canvas.width, cx = W / 2;
  ctx.save(); ctx.font = `${size0}px "Arcade", monospace`;
  const w0 = ctx.measureText(label).width; ctx.restore();
  const size = Math.round(Math.min(size0, size0 * (W * 0.9) / w0));
  const H = Math.ceil(size * 2);
  const stops = [[0, '#285ac8'], [0.3, '#aadcff'], [0.48, '#ffffff'], [0.52, '#3c1e28'], [0.64, '#c85a28'], [0.86, '#ffd278'], [1, '#fffadc']];
  const glow = '#ff2ec8';
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = `${size}px "Arcade", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const d = Math.max(2, Math.round(size / 8));
  ctx.fillStyle = '#000'; ctx.fillText(label, cx + d, y + d);
  ctx.lineJoin = 'round'; ctx.strokeStyle = glow;
  [[size * 0.5, 0.08], [size * 0.3, 0.14], [size * 0.15, 0.25]].forEach(([lw, a]) => { ctx.globalAlpha = alpha * a; ctx.lineWidth = lw; ctx.strokeText(label, cx, y); });
  ctx.restore();
  if (chromeCanvas.width !== W || chromeCanvas.height !== H) { chromeCanvas.width = W; chromeCanvas.height = H; }
  const c = chromeCanvas.getContext('2d');
  c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
  c.font = `${size}px "Arcade", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const g = c.createLinearGradient(0, H / 2 - size * 0.5, 0, H / 2 + size * 0.5);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  c.fillStyle = g; c.fillText(label, cx, H / 2);
  const phase = ((performance.now() / 1000 + index * 0.6) % 3.5) / 3.5;
  const sx = -W * 0.3 + phase * W * 2.2;
  c.globalCompositeOperation = 'source-atop';
  const band = c.createLinearGradient(sx - size * 1.6, 0, sx + size * 1.6, 0);
  band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(0.5, 'rgba(255,255,255,0.9)'); band.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = band; c.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(chromeCanvas, 0, Math.round(y - H / 2)); ctx.restore();
}
