// Moving skies: a sky whose subject really travels and flows, behind play.
// Each entry names one picture (by its own file, so a sky put on another
// level, or a NASA photo, never gets the wrong motion), its layers and its
// movement. The painted still is always the fallback: reduced-motion
// settings, a missing layer, no WebGL, or a phone that can't keep up.
//
// How it works: the empty sky replaces the still at the same crop, scroll and
// zoom. The subject is redrawn a few dozen times a second by a small shader
// into its own little canvas (the head stays put while the tail streams and
// bends more toward its tip), and that canvas glides across the upper third.
// Nothing here touches play: no hitboxes, no hazards.
//
// Two kinds of scene:
//   a subject that travels (Star Eater, Cometfall), and
//   a painting that moves in place (World 1's five skies: auroras, clouds,
//   sunlight, lightning), redrawn from the artwork itself and laid over it at
//   the same crop, scroll and zoom. Its own lightning and storm swirl replace
//   the older ones in weather.js while it's on, so there's only ever one.
//
// Test links: ?debug&full&level=1&motion=on (World 1, levels 1-5) shows the
// MOTION button on the campaign's own skies.
// ?debug&full&level=27&sky=alt-27 (Star Eater) and
// ?debug&full&level=10&sky=10 (Cometfall) start on that sky, with a MOTION
// button (or the M key) to compare the moving and still versions.
import { G } from './state.js?v=202612192200';
import { NEAR_EARTH, TOP } from './nearEarthShader.js?v=202612192200';

const q = new URLSearchParams(location.search);
export const testSky = q.has('debug') && q.get('sky') ? (/^\d+$/.test(q.get('sky')) ? +q.get('sky') : q.get('sky')) : null;
const dir = '/space-game/beta/artwork/motion/';
// head: the nucleus in the layer picture (0-1); r: its radius (fraction of the width);
// width: size across the screen; top: the head's height on the screen;
// cross: seconds for one pass; gap: quiet seconds before the next;
// bend: how far the tip sways (fraction of the layer's height);
// flow: how far the tail streams; flare: how much filaments brighten.
const SCENES = {
  'artwork/1': { paint: 1 }, 'artwork/2': { paint: 2 }, 'artwork/3': { paint: 3 }, 'artwork/4': { paint: 4 }, 'artwork/5': { paint: 5 },   // Near Earth.
  'alt/27': { bg: 'sky-27-bg.webp', body: 'sky-27-ball.webp', head: [0.215, 0.545], r: 0.15, width: 0.72, top: 0.32, cross: 18, gap: 5, bend: 0.03, flow: 0.075, flare: 0.5, alpha: 0.9, boil: 0.006 },   // Star Eater.
  // Cometfall: ready to look at on the test link; the campaign keeps its still until it's approved.
  'artwork/10': { bg: 'sky-10-bg.webp', body: 'sky-10-comet.webp', head: [0.125, 0.57], r: 0.06, width: 0.72, top: 0.3, cross: 20, gap: 5, bend: 0.03, flow: 0.09, flare: 0.4, alpha: 0.85, boil: 0.002, testOnly: true },
};
const keyOf = (img) => { const m = /(alt\/\d+|artwork\/\d+)\.webp/.exec(img && (img.currentSrc || img.src) || ''); return m ? m[1] : ''; };
const still = matchMedia('(prefers-reduced-motion: reduce)');

const VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 uv;uniform sampler2D tex;uniform float t,bend,flow,flare,r,boil;uniform vec2 head;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.6+n(p*2.1+7.)*.28+n(p*4.3+3.)*.12;}
void main(){
  float k=clamp((uv.x-head.x-r*.5)/(1.-head.x-r*.5),0.,1.);      // 0 on the nucleus, 1 at the tip.
  float s=k*k*(3.-2.*k);
  // The tail bends in a travelling wave, more toward the tip.
  float sway=(sin(k*5.2-t*1.15)*.62+sin(k*9.1-t*1.9+1.3)*.38)*bend*s;
  vec2 p=vec2(uv.x,uv.y+sway);
  // Filaments wander on their own, at their own pace.
  vec2 w=vec2(fbm(vec2(p.x*7.-t*.55,p.y*16.)),fbm(vec2(p.x*8.-t*.8,p.y*13.+9.)))-.5;
  vec2 q=p+w*vec2(.02,.045)*s;
  // The surface of the head simmers very slightly in place.
  float inside=1.-smoothstep(r*.8,r*1.5,length((uv-head)*vec2(1.,.5)));
  q+=(vec2(fbm(uv*vec2(26.,13.)+t*.22),fbm(uv*vec2(24.,12.)-t*.19+5.))-.5)*boil*2.*inside;
  // Streaming: two copies slide back along the tail and trade places, so it
  // flows without ever jumping.
  float a=fract(t*.23),b=fract(t*.23+.5),v=flow*s*(1.-smoothstep(.45,.8,k))*(.6+.8*fbm(vec2(p.y*18.,t*.1)));   // (Not at the thin tip, where two copies would show.)
  vec4 A=texture2D(tex,q-vec2(v*(a-.5),0.)),B=texture2D(tex,q-vec2(v*(b-.5),0.));
  vec4 c=mix(A,B,abs(2.*a-1.));
  float f=fbm(vec2(p.x*9.-t*1.5,p.y*20.+t*.12));
  c.rgb*=1.+flare*(f-.45)*(1.2*s+.35);
  float edge=smoothstep(0.,.02,uv.x)*smoothstep(0.,.02,1.-uv.x)*smoothstep(0.,.03,uv.y)*smoothstep(0.,.03,1.-uv.y);
  gl_FragColor=min(c,vec4(c.a))*edge;                             // (Colors are premultiplied.)
}`;

let gl = null, glCanvas = null, loc = null, broken = false;
function setup() {
  if (gl || broken) return !!gl;
  try {
    glCanvas = document.createElement('canvas');
    gl = glCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('no webgl');
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    loc = Object.fromEntries(['t', 'bend', 'flow', 'flare', 'r', 'boil', 'head'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    // The phone took the graphics memory back: stills from here on.
    glCanvas.addEventListener('webglcontextlost', () => { broken = true; gl = null; drop(); });
    return true;
  } catch (e) { console.warn('Moving skies are off:', e.message); broken = true; gl = null; return false; }
}

// The painting renderer (WebGL 2), with its own small surface.
let pg = null, pCanvas = null, pLoc = null, pBroken = false;
function setupPaint() {
  if (pg || pBroken) return !!pg;
  try {
    pCanvas = document.createElement('canvas');
    const g = pCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true });
    if (!g) throw new Error('no webgl2');
    const prog = g.createProgram();
    for (const [type, code] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'], [g.FRAGMENT_SHADER, NEAR_EARTH]]) {
      const sh = g.createShader(type); g.shaderSource(sh, code); g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh));
      g.attachShader(prog, sh);
    }
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error('link');
    g.useProgram(prog);
    pLoc = Object.fromEntries(['t', 'scene', 'resolution', 'top', 'detail'].map((n) => [n, g.getUniformLocation(prog, n)]));
    pCanvas.addEventListener('webglcontextlost', () => { pBroken = true; pg = null; if (scene && scene.set.paint) drop(); });
    pg = g;
    return true;
  } catch (e) { console.warn('Moving paintings are off:', e.message); pBroken = true; return false; }
}
function paint(x, y, w, h, c, s) {
  const pic = scene; pic.t += s;
  if ((pic.t - pic.drawn > (detail > 0.6 ? 0.03 : 0.045) && !tired) || pic.drawn < 0) {
    pic.drawn = pic.t;
    const pw = Math.round(720 * detail / 2) * 2, ph = Math.round(pw * h / w * TOP);
    if (pCanvas.width !== pw || pCanvas.height !== ph) { pCanvas.width = pw; pCanvas.height = ph; }
    pg.viewport(0, 0, pw, ph);
    pg.uniform1f(pLoc.t, pic.t); pg.uniform1i(pLoc.scene, pic.set.paint); pg.uniform2f(pLoc.resolution, pw, ph);
    pg.uniform1f(pLoc.top, TOP); pg.uniform1f(pLoc.detail, detail);
    pg.drawArrays(pg.TRIANGLES, 0, 3);
  }
  c.drawImage(pCanvas, x, y, w, h * TOP);
}
// Built while the title screen is up, so level 1 doesn't start with a hitch.
if (!still.matches && q.get('motion') !== '0') setTimeout(() => { if (!G.gameStarted) setupPaint(); }, 2500);

// One scene at a time. A load that finishes after the sky has changed is ignored.
let scene = null, ticket = 0, hidden = q.get('motion') === '0';
function drop() { ticket++; if (scene && scene.tex) { const g = scene.set.paint ? pg : gl; if (g) g.deleteTexture(scene.tex); } scene = null; }
const fetchLayer = async (name) => { const img = new Image(); img.src = dir + name; await img.decode(); return img; };
async function begin(key, img) {
  drop();
  if (SCENES[key].paint) {                                  // The painting is already loaded: use it as is.
    scene = { key, set: SCENES[key], ready: false, t: 0, age: 0, drawn: -1 };
    if (!setupPaint()) { scene.failed = true; return; }
    try {
      const tex = pg.createTexture();
      pg.bindTexture(pg.TEXTURE_2D, tex);
      pg.texImage2D(pg.TEXTURE_2D, 0, pg.RGBA, pg.RGBA, pg.UNSIGNED_BYTE, img);
      for (const [k, v] of [[pg.TEXTURE_MIN_FILTER, pg.LINEAR], [pg.TEXTURE_MAG_FILTER, pg.LINEAR], [pg.TEXTURE_WRAP_S, pg.CLAMP_TO_EDGE], [pg.TEXTURE_WRAP_T, pg.CLAMP_TO_EDGE]]) pg.texParameteri(pg.TEXTURE_2D, k, v);
      Object.assign(scene, { tex, bg: img, ready: true });
    } catch (e) { scene.failed = true; }
    return;
  }
  const mine = ticket, set = SCENES[key];
  scene = { key, set, ready: false, t: 0, age: 0, drawn: -1 };
  try {
    const [bg, body] = await Promise.all([fetchLayer(set.bg), fetchLayer(set.body)]);
    if (mine !== ticket || !scene || !setup()) return;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, body);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    Object.assign(scene, { bg, tex, ratio: body.naturalHeight / body.naturalWidth, ready: true });
  } catch (e) { console.warn('Moving sky layer missing, using the still:', set.body); if (mine === ticket && scene) scene.failed = true; }
}

// Frames running long for a while: first a smaller layer, then the flames
// hold still while the subject keeps gliding (that costs almost nothing, and
// nothing pops mid-level). The next sky after that is the painted still.
// (?motion=1 turns this off, for testing.)
let slow = 0, even = 0, count = 0, capped = false, detail = 1, tired = false;
function watch(ms) {
  if (ms <= 0 || ms > 250 || capped || q.get('motion') === '1') return;
  if (ms > 24) { slow++; count++; if (Math.abs(ms - 33.3) < 3) even++; } else slow = Math.max(0, slow - 0.5);
  if (slow <= 90) return;
  // A rock-steady 30 frames a second that less work doesn't change is the
  // phone saving battery (Low Power Mode), not struggling: leave it be.
  const steady = even / count > 0.85;
  slow = even = count = 0;
  if (detail < 1 && steady) { capped = true; return; }
  if (detail > 0.8) detail = 0.7; else if (detail > 0.6) detail = 0.5; else tired = true;
}

// The sky to draw in place of the still right now, or null to keep the still.
export function motionSky(img) {
  const key = keyOf(img), set = SCENES[key];
  if (!set || (set.testOnly && testSky === null)) { if (scene) drop(); return null; }
  if (hidden || still.matches || (set.paint ? pBroken : broken)) return null;
  if (!scene || scene.key !== key) { if (tired) return null; begin(key, img); }
  if (scene && scene.set.paint && scene.ready) scene.bg = img;
  return scene && scene.ready ? scene.bg : null;
}

// The traveling subject, drawn right after the empty sky. dt in milliseconds
// (0 while paused); W, H: the screen in game pixels; shiftY: the sky's own slow slide.
export function drawMotion(c, W, H, dt, x0, y0, w0, h0) {
  if (!scene || !scene.ready) return;
  const set = scene.set, s = Math.min(50, dt) / 1000;
  watch(dt);
  if (set.paint) { if (pg) paint(x0, y0, w0, h0, c, s); return; }
  if (!gl) return;
  scene.t += s; scene.age += s;
  const w = Math.min(W * set.width, H * 0.62), h = w * scene.ratio, total = set.cross + set.gap;
  const at = (scene.age + set.cross * 0.12) % total;       // The first one is already on its way in.
  scene.box = null;
  if (at > set.cross) return;                              // The quiet gap.
  const k = at / set.cross, x = W - k * (W + w), y = H * set.top - h * set.head[1] + Math.sin(k * Math.PI) * -H * 0.018;
  // Redraw the flames about 40 times a second; the glide itself is every frame.
  if ((scene.t - scene.drawn > 0.024 && !tired) || scene.drawn < 0) {
    scene.drawn = scene.t;
    const pw = Math.round(Math.min(1100, w * 1.25) * detail / 2) * 2, ph = Math.round(pw * scene.ratio);
    if (glCanvas.width !== pw || glCanvas.height !== ph) { glCanvas.width = pw; glCanvas.height = ph; }
    gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const n of ['bend', 'flow', 'flare', 'r', 'boil']) gl.uniform1f(loc[n], set[n]);
    gl.uniform1f(loc.t, scene.t + 20); gl.uniform2f(loc.head, set.head[0], set.head[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  c.save(); c.globalAlpha = set.alpha; c.drawImage(glCanvas, x, y, w, h); c.restore();
  scene.box = { x: x + w * 0.04, y: y + h * 0.16, w: w * 0.9, h: h * 0.7 };
}
// Star dust must not twinkle in front of the subject.
export const behindSubject = (x, y) => { const b = scene && scene.ready && scene.box; return !!b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; };
export const motionState = () => ({ key: scene && scene.key, ready: !!(scene && scene.ready), off: hidden, tired, broken, detail, at: scene ? scene.age % (scene.set.cross + scene.set.gap) : 0 });

if (testSky !== null || q.has('motion')) {
  const b = document.createElement('button');
  const label = () => { b.textContent = hidden ? 'MOTION: OFF' : 'MOTION: ON'; };
  const flip = () => { hidden = !hidden; label(); };
  b.style.cssText = 'position:fixed;right:10px;top:calc(env(safe-area-inset-top,0px) + 112px);z-index:900;font:11px "Arcade",monospace;letter-spacing:1px;color:#dff;background:rgba(10,14,40,.75);border:1px solid rgba(159,240,255,.5);border-radius:999px;padding:9px 14px;touch-action:manipulation';
  for (const e of ['pointerdown', 'touchstart', 'mousedown']) b.addEventListener(e, (ev) => ev.stopPropagation(), { passive: true });
  b.addEventListener('click', (e) => { e.stopPropagation(); flip(); b.blur(); });
  addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') flip(); });
  label(); document.body.append(b);
}
