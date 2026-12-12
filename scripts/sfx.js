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
    window.dispatchEvent(new Event('audio-wake'));
  };
  ['pointerdown', 'keydown', 'click', 'touchend'].forEach((t) => document.addEventListener(t, wake, true));
  ctx.addEventListener('statechange', () => {
    if (ctx.state !== 'running' && document.visibilityState === 'visible') setTimeout(() => ctx.resume().catch(() => {}), 300);
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
}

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
function gainFor(el) {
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
export function fadeMusic(el, to, ms) {
  const gain = gainFor(el);
  if (gain) {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + ms / 1000);
    return;
  }
  // No Web Audio: step the element's own volume instead.
  const from = el.volume, steps = 15;
  let i = 0;
  const timer = setInterval(() => {
    i++;
    el.volume = Math.max(0, Math.min(1, from + (to - from) * (i / steps)));
    if (i >= steps) clearInterval(timer);
  }, ms / steps);
}
