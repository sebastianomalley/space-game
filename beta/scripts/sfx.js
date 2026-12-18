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

// Fireworks after a boss: a rising whistle now and then, a deep boom with
// a bright crack on top and an echo rolling off into the distance, then a
// long shower of crackles as the sparks fall. All made in code.
let noiseBuf = null, fwBus = null;
function noise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
function bus() {
  // One shared path: a gentle limiter (so overlapping bursts never distort)
  // and an echo that makes each boom sound big and far away.
  if (fwBus) return fwBus;
  const input = ctx.createGain(), comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.2;
  const delay = ctx.createDelay(1), fb = ctx.createGain(), tone = ctx.createBiquadFilter(), wet = ctx.createGain();
  delay.delayTime.value = 0.21; fb.gain.value = 0.38; tone.type = 'lowpass'; tone.frequency.value = 1400; wet.gain.value = 0.55;
  input.connect(comp);
  input.connect(delay); delay.connect(tone); tone.connect(fb); fb.connect(delay); tone.connect(wet); wet.connect(comp);
  comp.connect(ctx.destination);
  fwBus = input;
  return input;
}
function burstNoise(at, len, type, freq, q, peak, decay, out) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
  s.buffer = noise(); f.type = type; f.frequency.setValueAtTime(freq, at); if (q) f.Q.value = q;
  v.gain.setValueAtTime(0.0001, at);
  v.gain.exponentialRampToValueAtTime(peak, at + 0.004);
  v.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  s.connect(f).connect(v).connect(out);
  s.start(at, Math.random() * 0.5, len); s.stop(at + len);
  return f;
}
export function fireworkPop(level = 1, big = false) {
  // big: the game's finale (the ending) — deeper, longer, more crackle.
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime, out = ctx.createGain();
  out.gain.value = level * (big ? 1.15 : 1);
  out.connect(bus());
  // The boom: a low thump plus a rumble that rolls down in pitch.
  const o = ctx.createOscillator(), g = ctx.createGain(), len = big ? 1.1 : 0.6;
  o.type = 'sine';
  o.frequency.setValueAtTime(big ? 95 : 120, t0);
  o.frequency.exponentialRampToValueAtTime(big ? 30 : 38, t0 + len * 0.85);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(1, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  o.connect(g).connect(out); o.start(t0); o.stop(t0 + len + 0.05);
  const rumble = burstNoise(t0, big ? 1.2 : 0.9, 'lowpass', 900, 0.5, 0.9, big ? 1.15 : 0.8, out);
  rumble.frequency.exponentialRampToValueAtTime(big ? 120 : 160, t0 + (big ? 1.0 : 0.7));
  // The crack: what phone speakers carry best.
  burstNoise(t0, 0.15, 'bandpass', 1600, 0.6, 1.0, big ? 0.16 : 0.12, out);
  // The crackle: a long, thinning shower of sharp ticks.
  for (let i = 0; i < (big ? 70 : 44); i++) {
    const at = t0 + 0.25 + Math.pow(Math.random(), 1.6) * (big ? 2.2 : 1.5);
    burstNoise(at, 0.06, 'bandpass', 1800 + Math.random() * 3500, 1.4, 0.25 + Math.random() * 0.5, 0.02 + Math.random() * 0.03, out);
  }
  setTimeout(() => out.disconnect(), 2600);
}
// A rising whistle that ends right as the next burst opens (lead = seconds).
export function fireworkWhistle(lead, level = 1) {
  if (!ctx || ctx.state !== 'running' || lead < 0.25) return;
  const t0 = ctx.currentTime, len = Math.min(0.7, lead), start = t0 + lead - len;
  const o = ctx.createOscillator(), g = ctx.createGain(), out = bus();
  o.type = 'sine';
  o.frequency.setValueAtTime(900, start);
  o.frequency.exponentialRampToValueAtTime(2600, start + len);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(0.16 * level, start + len * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, start + len);
  o.connect(g).connect(out); o.start(start); o.stop(start + len + 0.02);
}
