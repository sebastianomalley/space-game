// Fast sound effects using the Web Audio API.
// Playing a short <audio> file over and over (every laser shot) makes phones
// stutter. These are loaded once and played from memory instead. Each one
// behaves like an <audio> element as the game uses it: set currentTime = 0,
// call play(), pause(), and change volume (including fading out).

const AudioCtx = window.AudioContext || window.webkitAudioContext;
const ctx = AudioCtx ? new AudioCtx() : null;

// iPhones: let game sounds play even with the ring/silent switch on, like music.
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

// Browsers start audio paused until the player taps or presses a key.
// If the phone interrupts audio mid-game (a notification, memory clean-up,
// switching apps), bring it back on its own, and again on the next tap.
if (ctx) {
  const wake = () => {
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    window.dispatchEvent(new Event('music-check'));
    window.dispatchEvent(new Event('audio-wake'));
  };
  ['pointerdown', 'keydown', 'click', 'touchend'].forEach((t) => document.addEventListener(t, wake, true));
  ctx.addEventListener('statechange', () => {
    if (ctx.state !== 'running' && document.visibilityState === 'visible') setTimeout(() => ctx.resume().catch(() => {}), 300);
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
}

export const audioState = () => (ctx ? ctx.state : 'none');

export class Sfx {
  constructor(src) {
    this._volume = 1;
    this.currentTime = 0;
    this._source = null;
    this._gain = null;
    if (!ctx) { this._fallback = new Audio(src); return; }
    this._buffer = null;
    fetch(src)
      .then((r) => r.arrayBuffer())
      .then((data) => new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
      .then((buf) => { this._buffer = buf; })
      .catch((err) => console.error('Could not load sound', src, err));
  }

  get volume() { return this._fallback ? this._fallback.volume : this._volume; }
  set volume(v) {
    if (this._fallback) { this._fallback.volume = v; return; }
    this._volume = v;
    if (this._gain) this._gain.gain.value = v; // Fades work on a sound that's playing.
  }

  play() {
    if (this._fallback) { this._fallback.currentTime = 0; return this._fallback.play(); }
    if (!this._buffer) return Promise.resolve();
    if (ctx.state !== 'running') {
      // Audio still waking up (first moments, or after the phone paused it):
      // wake it, then play this sound as soon as it's ready.
      ctx.resume().then(() => this._start()).catch(() => {});
      return Promise.resolve();
    }
    return this._start();
  }

  _start() {
    this.pause(); // One voice per sound, like an <audio> element restarting.
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = this._volume;
    src.buffer = this._buffer;
    src.connect(gain).connect(ctx.destination);
    src.start();
    src.onended = () => { if (this._source === src) { this._source = null; this._gain = null; } };
    this._source = src;
    this._gain = gain;
    return Promise.resolve();
  }

  pause() {
    if (this._fallback) { this._fallback.pause(); return; }
    if (this._source) {
      try { this._source.stop(); } catch (e) {}
      this._source = null;
      this._gain = null;
    }
  }
}

// Music fades. iPhones ignore an <audio> element's volume setting, so music
// is routed through a Web Audio volume control that works everywhere.
const musicGains = new Map();
export function gainFor(el) {
  if (!ctx) return null;
  if (!musicGains.has(el)) {
    try {
      const gain = ctx.createGain();
      ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination);
      musicGains.set(el, gain);
    } catch (e) {
      musicGains.set(el, null);
    }
  }
  return musicGains.get(el);
}

// Smoothly change a music track's loudness (0 to 1) over `ms` milliseconds.
// Music fades are stepped by the game itself (a small change every 30 ms)
// instead of being scheduled on the audio clock. Scheduled fades could get
// stuck on iPhones (the music kept "playing" at zero volume), so a fade can
// now never leave a track silent by accident.
export function musicLevel(el) {
  const gain = gainFor(el);
  return gain ? gain.gain.value : el.volume;
}
function setLevel(el, v) {
  const gain = gainFor(el);
  if (gain) { gain.gain.cancelScheduledValues(0); gain.gain.value = v; }
  else el.volume = Math.max(0, Math.min(1, v));
}
export function fadeMusic(el, to, ms) {
  if (!el) return;
  clearInterval(el._fadeTimer);
  if (!ms) { setLevel(el, to); return; }
  const from = musicLevel(el), t0 = performance.now();
  el._fadeTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    setLevel(el, from + (to - from) * k);
    if (k >= 1) clearInterval(el._fadeTimer);
  }, 30);
}

// Short synthesized sounds for power-ups (no audio files needed).
const CHIMES = {
  shield: [[523, 0], [784, 0.08], [1047, 0.16]],
  rapid: [[880, 0], [1175, 0.05], [880, 0.1], [1175, 0.15]],
  spread: [[659, 0], [988, 0.07], [1319, 0.14]],
  life: [[523, 0], [659, 0.09], [784, 0.18], [1047, 0.27]],
  nova: [[220, 0], [440, 0.06], [880, 0.12], [1760, 0.18]],
  shieldBreak: [[700, 0], [500, 0.05], [320, 0.1], [200, 0.15]],
};
// A soft, ringing chord that swells in when you arrive in a new world.
export function arrival() {
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime;
  [[196, 0], [294, 0.12], [392, 0.24], [587, 0.36], [784, 0.5]].forEach(([f, at]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t0 + at);
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.exponentialRampToValueAtTime(0.12, t0 + at + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 2.6);
    o.connect(g).connect(ctx.destination);
    o.start(t0 + at);
    o.stop(t0 + at + 2.7);
  });
}
export function chime(kind) {
  if (!ctx || ctx.state !== 'running') return;
  const notes = CHIMES[kind] || CHIMES.shield;
  const t0 = ctx.currentTime;
  notes.forEach(([f, at]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = kind === 'shieldBreak' ? 'sawtooth' : 'triangle';
    o.frequency.setValueAtTime(f, t0 + at);
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.exponentialRampToValueAtTime(0.25, t0 + at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.22);
    o.connect(g).connect(ctx.destination);
    o.start(t0 + at);
    o.stop(t0 + at + 0.25);
  });
}

// A soft fade-in that doesn't depend on the audio clock: the volume is
// stepped up a little at a time. Used for the title music, which starts on
// the very first tap while the phone is still waking its audio up.
export function softStart(el, to = 1, ms = 4000) {
  const gain = gainFor(el);
  clearInterval(el._fadeTimer);
  const set = (v) => { if (gain) { gain.gain.cancelScheduledValues(0); gain.gain.value = v; } else el.volume = Math.min(1, v * 0.4); };
  set(0);
  const p = el.play();
  if (p && p.catch) p.catch(() => {});
  const t0 = performance.now();
  clearInterval(el._softTimer);
  el._softTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    set(to * k * k);   // Eases in: very quiet at first.
    if (k >= 1) clearInterval(el._softTimer);
  }, 50);
}
