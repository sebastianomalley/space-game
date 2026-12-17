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
const musicGains = new Map(), impactGains=new WeakMap();
export function gainFor(el) {
  if (!ctx) return null;
  if (!musicGains.has(el)) {
    try {
      const gain = ctx.createGain();
      const duck=ctx.createGain();
      ctx.createMediaElementSource(el).connect(gain).connect(duck).connect(ctx.destination);
      impactGains.set(el,duck);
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
  const notes = kind==="surge"?[[98,0],[196,.035],[392,.08],[784,.13],[587,.21]]:CHIMES[kind] || CHIMES.shield;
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

export function duckImpact(el,final){
  const g=impactGains.get(el)?.gain;
  if(!g)return;
  const now=ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value,now);
  g.linearRampToValueAtTime(.21,now+.013);
  g.setValueAtTime(.21,now+(final?.64:.29));
  g.linearRampToValueAtTime(1,now+(final?1.25:.68));
}

// Short, bounded one-shots. Stopping/pausing flight never leaves a motor loop playing.
const engineClips=new Map()
export function engineSamples(kind,rate=44100){
 const samples=new Float32Array(Math.round(rate*(kind==='repair'?.73:.34)))
 let seed=1637,low=0
 const sin=x=>Math.sin(2*Math.PI*x)
 for(let i=0;i<samples.length;i++){
  const t=i/rate,noise=2*((seed=seed*16807%2147483647)/2147483647)-1
  low+=.18*(noise-low)
  let v=0
  if(kind==='impact'){
   for(const delay of [0,.046]){
    const u=t-delay
    if(u>=0)v+=(delay?.37:1)*(.48*low*Math.exp(-u*23)+.15*noise*Math.exp(-u*77)+
     .18*sin(115*u+1.6*(1-Math.exp(-58*u)))*Math.exp(-u*23)+
     (.06*sin(741*u)+.046*sin(1269*u)+.023*sin(2164*u))*Math.exp(-u*16))
   }
  }else if(kind==='sputter'){
   for(const delay of [0,.07,.166]){
    const u=t-delay
    if(u>=0)v+=(.12*sin(79*u+.9*(1-Math.exp(-35*u)))+.23*low)*Math.exp(-u*32)
   }
  }else{
   for(const [start,f] of [[0,440],[.105,660],[.21,880]]){
    const u=t-start
    if(u>=0)v+=.105*sin(f*u)*Math.min(1,u*100)*Math.exp(-u*7)
   }
  }
  samples[i]=v*Math.min(1,i/55,(samples.length-i)/450)
 }
 return samples
}
export function engineSound(kind){
 if(!ctx||ctx.state!=='running'||document.hidden)return
 if(!engineClips.has(kind)){
  const samples=engineSamples(kind,ctx.sampleRate)
  const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate)
  buffer.copyToChannel(samples,0);engineClips.set(kind,buffer)
 }
 const node=ctx.createBufferSource();node.buffer=engineClips.get(kind)
 node.connect(ctx.destination);node.start()
}

// Fireworks after a boss: a soft pop as each burst opens, then a scatter of
// tiny crackles as the sparks fall. Quiet, so it sits under the win music.
let noiseBuf = null;
function noise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
export function fireworkPop(level = 1) {
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime, out = ctx.createGain();
  out.gain.value = 1.1 * level;
  out.connect(ctx.destination);
  // The pop: a punchy thump with a bright snap on top (phone speakers can't
  // play deep bass, so the snap is what you actually hear).
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(320, t0);
  o.frequency.exponentialRampToValueAtTime(70, t0 + 0.2);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.8, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
  o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.3);
  const snap = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain();
  snap.buffer = noise(); sf.type = 'bandpass'; sf.frequency.value = 1800; sf.Q.value = 0.7;
  sg.gain.setValueAtTime(0.0001, t0);
  sg.gain.exponentialRampToValueAtTime(0.9, t0 + 0.003);
  sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
  snap.connect(sf).connect(sg).connect(out); snap.start(t0, 0, 0.1); snap.stop(t0 + 0.1);
  // The crackle: 26 sharp ticks spread over most of a second, in the range
  // phone speakers play well.
  for (let i = 0; i < 26; i++) {
    const at = t0 + 0.1 + Math.pow(Math.random(), 0.7) * 0.9;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
    s.buffer = noise();
    f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 3000; f.Q.value = 1.2;
    const peak = 0.35 + Math.random() * 0.45;
    v.gain.setValueAtTime(0.0001, at);
    v.gain.exponentialRampToValueAtTime(peak, at + 0.002);
    v.gain.exponentialRampToValueAtTime(0.0001, at + 0.025 + Math.random() * 0.03);
    s.connect(f).connect(v).connect(out);
    s.start(at, Math.random() * 0.02, 0.06); s.stop(at + 0.07);
  }
  setTimeout(() => out.disconnect(), 1500);
}
