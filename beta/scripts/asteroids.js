import {registerImpact} from './engineDamage.js'
import {shieldRadius, shipSize} from './ship.js?v=202612200800';
import {collision} from '/space-game/beta/plasma.js?v=202612200800';
// Asteroids and satellites: spawning, movement, drawing, hitting the rocket.
import { G } from './state.js?v=202612200800';
import { canvas, ctx } from './canvas.js?v=202612200800';
import { targetRadius } from './config.js?v=202612200800';
import { asteroidImages, satelliteImage } from './images.js?v=202612200800';
import { flashTarget, loseLife } from './player.js?v=202612200800';
import {destroyShip} from './destruction.js';
import { rocketHitSound } from './sounds.js?v=202612200800';
import { sprite, ballSprite, dotSprite, tailSprite, drawCentered, drawTail, glowSprite, drawGlow } from './sprites.js?v=202612200800';
import { hurtEffect } from './effects.js?v=202612200800';
import { art, pieceImages, ready } from './art.js?v=202612200800';
import { updateW10Object, drawW10Object } from './w10.js?v=202612200800';
import { updateW11Object, drawW11Object } from './w11.js?v=202612200800';
import { updateW12Object, drawW12Object } from './w12.js?v=202612200800';
import { updateW9Object, drawW9Object, decoy } from './w9.js?v=202612200800';
import { updateW8Object, drawW8Object, w8Touch } from './w8.js?v=202612200800';
import { spawnW7, updateW7Object, drawW7Object } from './w7.js?v=202612200800';
import { createExplosion } from './effects.js?v=202612200800';
import { explodeMine, updateHazardObject } from './hazards.js?v=202612200800';
import { shieldBlocks } from './powerups.js?v=202612200800';
import { levelConfig, isBossLevel } from './levels/index.js?v=202612200800';

// Settings for the level being played.
const cfg = () => levelConfig(G.currentLevel);

// Add one falling object to the screen.
function addObject(o) {
  const radius = o.radius;
  G.asteroids.push({
    kind: 'rock',
    vx: 0,
    hits: 0,
    maxHits: 5,
    isDestroyed: false,
    hitFlashTime: 0,
    image: art.rocks[Math.floor(Math.random() * art.rocks.length)],
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() * 0.005) - 0.002,
    ...o,
    width: o.size || radius * 2,     // (size: a picture drawn larger than its hit area)
    height: o.size || radius * 2,
  });
}

export function spawnAsteroid(count = 1) {
  const level = cfg();
  G.maxAsteroidsOnScreen = Math.round((level.maxOnScreen || 50) * Math.min(1, canvas.width / 1000)); // Fewer at once on a zoomed-in screen.
  const speedUp = level.speed || 1;
  for (let i = 0; i < count; i++) {
    if (G.asteroids.length >= G.maxAsteroidsOnScreen) return;
    const x = Math.random() * canvas.width; // Random horizontal spawn position.
    let radius = Math.random() * 20 + 15; // Sizes between 15px and 35px.
    const speed = (Math.random() * 2 + 1) * speedUp; // Base speeds.
    const spin = () => (Math.random() * 0.004) - 0.003;

    // What shows up depends on the level's chances for each kind.
    const kinds = [
      ['gunsat', level.gunsatChance], ['satellite', level.satelliteChance], ['junk', level.junkChance],
      ['mine', level.mineChance], ['drone', level.droneChance], ['ice', level.iceChance], ['splitter', level.splitterChance],
      ['kite', level.kiteChance], ['veil', level.veilChance],   // World 7 (w7.js).
    ];
    let roll = Math.random(), kind = 'rock';
    for (const [k, p] of kinds) { if (roll < (p || 0)) { kind = k; break; } roll -= (p || 0); }

    if (kind === 'kite' || kind === 'veil') { spawnW7(kind, x, speedUp); continue; }
    if (kind === 'gunsat') {
      addObject({
        kind, x, y: -radius * 2, radius: radius * 2,
        speed: (Math.random() * 1 + 0.8) * speedUp, maxHits: 6,
        image: art.gunsat, rotation: 0, rotationSpeed: 0, // Gun always points down at you.
        fireIn: 1.5 + Math.random() * 1.5,
      });
    } else if (kind === 'satellite') {
      radius *= 2.0; // Satellites are larger.
      addObject({ kind, x, y: -radius, radius, speed: (Math.random() * 1.5 + 1) * speedUp, image: art.satellite, rotationSpeed: spin() });
    } else if (kind === 'junk') {
      radius = Math.random() * 12 + 34;
      addObject({ kind, x, y: -radius, radius, speed: speed * 0.8, maxHits: 4, image: art.junk[Math.floor(Math.random() * art.junk.length)], rotationSpeed: (Math.random() - 0.5) * 0.03 });
    } else if (kind === 'mine') {
      addObject({ kind, x, y: -40, radius: 30, speed: 0.9 * speedUp, maxHits: 2, image: art.mine, rotationSpeed: 0.01, fuse: 0 });
    } else if (kind === 'drone') {
      addObject({
        kind, x, y: -40, radius: 32, speed: 2.2, maxHits: 3, image: art.drone, rotation: 0, rotationSpeed: 0,
        hoverY: canvas.height * (0.15 + Math.random() * 0.2), fireIn: 2 + Math.random() * 1.5, life: 0,
      });
    } else if (kind === 'ice') {
      radius = Math.random() * 10 + 28;
      addObject({ kind, x, y: -radius, radius, speed: speed * 0.85, maxHits: 4, image: art.ice, rotationSpeed: spin() * 2 });
    } else if (kind === 'splitter') {
      radius = Math.random() * 10 + 30;
      if (ready(pieceImages.boulder)) addObject({ kind, x, y: -radius, radius, speed: speed * 0.8, maxHits: 6, image: pieceImages.boulder, size: radius * 2.5, rotation: (Math.random() - 0.5) * 0.4, rotationSpeed: (Math.random() - 0.5) * 0.004 });
      else addObject({ kind, x, y: -radius, radius, speed: speed * 0.8, maxHits: 6, image: art.molten });
    } else {
      addObject({ x, y: -radius, radius, speed });
    }
  }
}

// A splitting rock breaks into three fast shards.
export function spawnShards(parent) {
  // Molten rocks break into rock shards, ice into small ice chips.
  const ice = parent.kind === 'ice';
  // The painted split boulder breaks along its glowing seam into its two halves.
  if (parent.kind === 'splitter' && parent.image === pieceImages.boulder) {
    const c = Math.cos(parent.rotation || 0), sn = Math.sin(parent.rotation || 0);
    [[-1, pieceImages.fragL], [1, pieceImages.fragR]].forEach(([side, image]) => {
      const radius = 17;
      addObject({
        kind: 'shard', x: parent.x + side * c * parent.radius * 0.45, y: parent.y + side * sn * parent.radius * 0.45, radius,
        vx: side * (2.6 + Math.random() * 0.8), speed: parent.speed + 1.6 + Math.random(),
        maxHits: 1, image, size: radius * 2.6, rotation: parent.rotation || 0, rotationSpeed: side * 0.02,
      });
    });
    return;
  }
  for (let i = 0; i < 3; i++) {
    const radius = Math.random() * 4 + 11;
    addObject({
      kind: 'shard', x: parent.x, y: parent.y, radius,
      vx: (i - 1) * (2 + Math.random() * 1.5),
      speed: parent.speed + 2 + Math.random() * 2,
      maxHits: 1, rotationSpeed: 0.02,   // One hit, like the pieces of any rock.
      image: ice ? art.ice : art.fragments[i % art.fragments.length],
    });
  }
}

// A wall of ice chunks across the screen with one gap to fly through.
export function spawnIceWave() {
  const n = Math.max(6, Math.round(canvas.width / 95));
  const step = canvas.width / n;
  const gap = Math.floor(Math.random() * (n - 2)) + 1; // Never at the very edge.
  for (let i = 0; i < n; i++) {
    if (i === gap || i === gap + 1) continue; // Two-chunk-wide gap.
    // Painted ice wedges, spikes pointing at the gap, standing still so the wall reads as a wall.
    if (ready(pieceImages.wedgeL) && ready(pieceImages.wedgeR)) {
      addObject({ kind: 'ice', x: step * (i + 0.5), y: -50, radius: 30, speed: 1.6, maxHits: 3, image: i < gap ? pieceImages.wedgeR : pieceImages.wedgeL, size: step * 1.12, rotation: 0, rotationSpeed: 0, wave: true });
      continue;
    }
    addObject({ kind: 'ice', x: step * (i + 0.5), y: -40, radius: 30, speed: 1.6, maxHits: 3, image: art.ice, rotationSpeed: (Math.random() - 0.5) * 0.02, wave: true });
  }
}

// A comet streaks across the screen from one side.
export function spawnComet() {
  const fromLeft = Math.random() < 0.5;
  const speedUp = cfg().speed || 1;
  const radius = 22;
  addObject({
    kind: 'comet', radius, maxHits: 3,
    x: fromLeft ? -radius * 3 : canvas.width + radius * 3,
    y: canvas.height * (0.18 + Math.random() * 0.35),
    vx: (fromLeft ? 1 : -1) * (7 + Math.random() * 3) * speedUp,
    speed: 0.8 + Math.random() * 1.2,
    image: null,
  });
}

// Level 22. Staggered fragments and hot cores drift across the scout's path.
export function spawnEscortWave(n,progress){
 const W=canvas.width,count=Math.min(16,Math.max(9,Math.round(W/78)))+Math.floor(progress*5)
 const drift=n%2?1.25:-1.25
 for(let i=0;i<count&&G.asteroids.length<52;i++){
  const core=i%4===0,radius=core?26:12+Math.random()*7
  addObject({kind:'meteor',escort:true,radius,maxHits:core?3:1,
   speed:(5.8+Math.random()*1.8+progress*1.4)*Math.max(.75,canvas.height/1600),
   x:W*(i+.22+Math.random()*.56)/count,y:-40-((i*127+n*51)%420),
   vx:drift*(.65+Math.random()*.5),rotationSpeed:.025*(i%2?1:-1),
   image:core?art.molten:art.rocks[i%3]})
 }
}
function intercepted(a,r){
 const m=G.mission,f=m?.field
 if(!f?.active||G.paused||G.levelAdvancing||G.wreck)return false
 const shield=[f,...(f.ships||[]).filter(s=>s.fly>=.86)].find(s=>
  (a.x-s.x)**2+(a.y-s.y)**2<=(s.r+r)**2)
 if(!shield)return false
 const angle=Math.atan2(a.y-shield.y,a.x-shield.x)
 shield.hit={angle,start:m.time}
 // A cluster still breaks up, but cannot keep a wingman offline indefinitely.
 if(shield!==f&&m.time>=(shield.rearm??0)){
  shield.rearm=m.time+1.5
  shield.cd=Math.max(shield.cd,.8)
 }
 for(let i=0;i<8&&f.sparks.length<96;i++){
  const theta=angle+(i-3.5)*.42,dist=44+(i*47)%71
  f.sparks.push({x:shield.x+shield.r*Math.cos(angle),y:shield.y+shield.r*Math.sin(angle),
    dx:dist*Math.cos(theta),dy:dist*Math.sin(theta),age:0,col:i%3?'#b0ffec':'#ffcc7c'})
 }
 return true
}
// A meteor shower: a wave of small, fast rocks all falling the same way.
export function spawnShower() {
  const drift = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 1.5);
  const speedUp = cfg().speed || 1;
  for (let i = 0; i < 14; i++) {
    const radius = Math.random() * 8 + 12;
    addObject({
      kind: 'meteor', radius, maxHits: 2,
      x: Math.random() * canvas.width,
      y: -radius - Math.random() * 700,
      vx: drift,
      speed: (5 + Math.random() * 2) * speedUp,
      rotationSpeed: 0.03,
    });
  }
}

// A rock thrown straight at the rocket (bosses do this).
export function throwRock(fromX, fromY, angleOffset = 0, speed = 7, image = null) {
  const angle = Math.atan2(G.targetY - fromY, G.targetX - fromX) + angleOffset;
  const radius = 18;
  addObject({
    kind: 'thrown', x: fromX, y: fromY, radius, maxHits: 2,
    vx: Math.cos(angle) * speed, speed: Math.sin(angle) * speed,
    rotationSpeed: 0.04,
    ...(image ? { image } : {}),
  });
}

// A drone launched by the Swarm Queen from (x, y).
export function spawnDroneAt(x, y) {
  addObject({
    kind: 'drone', x, y, radius: 32, speed: 2.2, maxHits: 3, image: art.drone, rotation: 0, rotationSpeed: 0,
    hoverY: Math.min(canvas.height * 0.55, y + 120 + Math.random() * 160), fireIn: 1.5 + Math.random() * 1.5, life: 0,
  });
}

// Update function to use asteroid-specific speed.
export function updateAsteroids(deltaTime) {
  G.asteroids = G.asteroids.filter((asteroid) => {
    const off = asteroid.y > canvas.height + asteroid.radius
      || asteroid.x < -asteroid.radius * 4 && asteroid.vx <= 0
      || asteroid.x > canvas.width + asteroid.radius * 4 && asteroid.vx >= 0
      || asteroid.y < -900;
    if (asteroid.isDestroyed || off) {
      return false; // Remove destroyed or out-of-bounds asteroids.
    }

    asteroid.y += asteroid.speed * deltaTime; // Move the asteroid downwards.
    asteroid.x += asteroid.vx * deltaTime;

    if(deltaTime>0&&intercepted(asteroid,asteroid.radius))return false
    // Update rotation.
    asteroid.rotation += asteroid.rotationSpeed * deltaTime;

    // Keep rotation within 0 to 2π radians.
    if (asteroid.rotation > Math.PI * 2) {
      asteroid.rotation -= Math.PI * 2;
    } else if (asteroid.rotation < 0) {
      asteroid.rotation += Math.PI * 2;
    }

    // Mines arm and blow; drones hover, chase and fire.
    if (asteroid.kind === 'mine' || asteroid.kind === 'drone') updateHazardObject(asteroid, deltaTime);
    if (asteroid.w7) updateW7Object(asteroid, deltaTime);
    if (asteroid.w11) updateW11Object(asteroid, deltaTime);
    if (asteroid.w12) updateW12Object(asteroid, deltaTime);
    if (asteroid.w10) updateW10Object(asteroid, deltaTime);
    if (asteroid.w9) updateW9Object(asteroid, deltaTime);
    if (asteroid.w8) updateW8Object(asteroid, deltaTime);

    // Armed satellites shoot at the rocket while they're in view.
    if (asteroid.kind === 'gunsat' && asteroid.y > 0 && asteroid.y < canvas.height * 0.7) {
      asteroid.fireIn -= deltaTime / 60;
      if (asteroid.fireIn <= 0) {
        const [lo, hi] = cfg().gunFire || [2.5, 4];
        fireEnemyShot(asteroid.x, asteroid.y + asteroid.radius * 0.5, 0, cfg().shotSpeed || 5);
        asteroid.fireIn = lo + Math.random() * (hi - lo);
      }
    }

    drawAsteroid(asteroid); // Draw the asteroid with updated rotation.
    return true;
  });
}

// ===========================
// Enemy fire
// ===========================
export function fireEnemyShot(x, y, angleOffset = 0, speed = 7, color = 'red') {
  const at = decoy() || { x: G.targetX, y: G.targetY };   // (A Ghost Buoy draws aimed fire.)
  const angle = Math.atan2(at.y - y, at.x - x) + angleOffset;
  G.enemyShots.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color });
}

export function updateEnemyShots(deltaTime) {
  G.enemyShots = G.enemyShots.filter((shot) => {
    shot.x += shot.vx * deltaTime;
    shot.y += shot.vy * deltaTime;
    if (shot.x < -20 || shot.x > canvas.width + 20 || shot.y < -20 || shot.y > canvas.height + 20) return false;

    if(deltaTime>0&&intercepted(shot,6))return false
    // Glowing bolt: faint wide circle, bright core (pre-drawn).
    drawCentered(ctx, shotSprite(shot.color), shot.x, shot.y);

    if (!G.isGameOver && (G.shield || performance.now() >= (G.safeUntil || 0)) && Math.hypot(shot.x - G.targetX, shot.y - G.targetY) < (G.shield?shieldRadius():targetRadius) + 6) {
      hurtRocket(10,shot);
      return false;
    }
    return true;
  });
}

// Something hit the rocket: boss levels take health, other levels a life.
export function hurtRocket(healthDamage,obj) {
  if (G.wreck || G.isGameOver || (!G.shield && performance.now() < (G.safeUntil || 0))) return;
  if(G.mission?.field?.active)return
  // World Pack bosses: one hit at a time. (Their beams and blasts last many frames, and must not hurt on every one.)
  if (G.currentLevel > 30 && isBossLevel(G.currentLevel)) { const now = performance.now(); if (now < (G.packGrace || 0)) return; G.packGrace = now + 700; }
  if (G.levelAdvancing && (!G.bossAsteroid || G.bossAsteroid.isDestroyed)) return; // Between levels (and once the boss is down) nothing hurts.
  if(!G.shield) collision(G.targetX,G.targetY,obj,false,obj?.kind||'rock');
  if (shieldBlocks(obj)) return; // The shield takes it.
  G.levelHitFree = false;
  if (isBossLevel(G.currentLevel)) {
    G.rocketHealth = Math.max(G.rocketHealth - healthDamage, 0);
    if (G.rocketHealth <= 0) return destroyShip(true);
    registerImpact(obj);
    rocketHitSound.currentTime = 0;
    rocketHitSound.play().catch(() => {});
    flashTarget();
    hurtEffect();

  } else {
    loseLife();
  }
}

// Enemy bolt: faint glow, a dark edge (so it shows on any sky), bright core, white center.
function shotSprite(color) {
  return sprite('shot:' + color, 38, 38, (c) => {
    const parts = color === 'red'
      ? [[17, 'rgba(255, 40, 40, 0.22)'], [10.5, 'rgba(14, 2, 8, 0.85)'], [8, '#ff3b48'], [4.2, 'white']]
      : [[17, 'rgba(190, 80, 255, 0.22)'], [10.5, 'rgba(10, 2, 20, 0.85)'], [8, '#d27cff'], [4.2, 'white']];
    parts.forEach(([r, fill]) => { c.beginPath(); c.arc(19, 19, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); });
  });
}

// Comets are drawn, not photos: a glowing head with a long tail (pre-drawn).
function drawComet(c) {
  const r = c.radius;
  const len = Math.hypot(c.vx, c.speed) * 9 * 1.6;
  const tail = sprite('cometTail:' + r, 400 + r * 1.6, r * 1.6, (t, w, h) => {
    const g = t.createLinearGradient(h / 2, 0, w - h / 2, 0);
    g.addColorStop(0, 'rgba(180, 230, 255, 0.85)');
    g.addColorStop(1, 'rgba(80, 140, 255, 0)');
    t.strokeStyle = g; t.lineCap = 'round';
    t.lineWidth = h * 0.98; t.beginPath(); t.moveTo(h / 2, h / 2); t.lineTo(w - h / 2, h / 2); t.stroke();
    t.lineWidth = r * 0.6; t.beginPath(); t.moveTo(h / 2, h / 2); t.lineTo(w - h / 2, h / 2); t.stroke();
  });
  drawTail(ctx, tail, c.x, c.y, Math.atan2(-c.speed, -c.vx), len);
  const head = sprite('cometHead:' + r, r * 3 + 2, r * 3 + 2, (h, w) => {
    h.beginPath(); h.arc(w / 2, w / 2, r * 1.5, 0, Math.PI * 2); h.fillStyle = 'rgba(150, 210, 255, 0.3)'; h.fill();
    h.beginPath(); h.arc(w / 2, w / 2, r, 0, Math.PI * 2); h.fillStyle = '#dff4ff'; h.fill();
  });
  if(!art.ice.naturalWidth){drawCentered(ctx,head,c.x,c.y);return}
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.atan2(-c.speed,-c.vx))
  for(let i=-2;i<=2;i++){
    const u=i*r*.29
    const g=ctx.createLinearGradient(0,0,len,0)
    g.addColorStop(0,'#e7faff');g.addColorStop(1,'#76baff00')
    ctx.strokeStyle=g;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,u)
    ctx.quadraticCurveTo(len*.36,u*1.7,len*(.94-.12*Math.abs(i)),u*.5);ctx.stroke()
  }
  ctx.rotate(c.x*.006);ctx.drawImage(art.ice,-r,-r,2*r,2*r);ctx.restore()
}

// Armed satellite's blinking red light (pre-drawn).
const gunLight = () => sprite('gunLight', 30, 30, (c) => {
  c.beginPath(); c.arc(15, 15, 14, 0, Math.PI * 2); c.fillStyle = 'rgba(255, 0, 0, 0.35)'; c.fill();
  c.beginPath(); c.arc(15, 15, 6, 0, Math.PI * 2); c.fillStyle = '#ff3030'; c.fill();
});

// Draw an asteroid.
export function drawAsteroid(asteroid) {
  if (asteroid.w11) { if (!asteroid.isDestroyed) drawW11Object(asteroid); return; }   // World 11's raiders.
  if (asteroid.w12) { if (!asteroid.isDestroyed) drawW12Object(asteroid); return; }   // World 12's Jammers and Mimics.
  if (asteroid.w10) { if (!asteroid.isDestroyed) drawW10Object(asteroid); return; }   // World 10's mites.
  if (asteroid.w9) { if (!asteroid.isDestroyed) drawW9Object(asteroid); return; }   // World 9's scavengers and harpoons.
  if (asteroid.w8) { if (!asteroid.isDestroyed) drawW8Object(asteroid); return; }   // World 8's machines.
  if (asteroid.w7) { if (!asteroid.isDestroyed) drawW7Object(asteroid); return; }   // World 7's hidden ships.
  if (asteroid.kind === 'comet' && !asteroid.isDestroyed) drawComet(asteroid);
  // Splitting rocks glow orange; meteors and thrown rocks leave a short streak.
  if (asteroid.kind === 'splitter') {
    // Molten glow that breathes: each rock at its own pace, fading softly
    // at the edge instead of a hard orange disc.
    if (asteroid.pulse === undefined) { asteroid.pulse = Math.random() * 6.28; asteroid.pulseRate = 0.0025 + Math.random() * 0.002; }
    const p = Math.sin(Date.now() * asteroid.pulseRate + asteroid.pulse);
    drawGlow(ctx, glowSprite('255, 120, 20', 0.75), asteroid.x, asteroid.y, asteroid.radius * (1.7 + p * 0.18), 0.6 + p * 0.35);
    drawGlow(ctx, glowSprite('255, 210, 120', 0.6), asteroid.x, asteroid.y, asteroid.radius * 1.15, 0.35 + p * 0.25);
  } else if (asteroid.kind === 'meteor' || asteroid.kind === 'thrown' || asteroid.kind === 'shard') {
    ctx.save();
    ctx.lineCap = 'round';
    if(asteroid.escort){
      const a=asteroid,l=15
      const g=ctx.createLinearGradient(a.x,a.y,a.x-a.vx*l,a.y-a.speed*l)
      g.addColorStop(0,'#ffd681e6');g.addColorStop(.3,'#ff935799');g.addColorStop(1,'#fd604000')
      ctx.strokeStyle=g;ctx.lineWidth=a.radius*.72
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.x-a.vx*l,a.y-a.speed*l);ctx.stroke()
    }
    ctx.strokeStyle=asteroid.escort?'#ffb04448':'rgba(255,170,60,.35)';
    ctx.lineWidth = asteroid.radius;
    ctx.beginPath();
    ctx.moveTo(asteroid.x, asteroid.y);
    ctx.lineTo(asteroid.x - asteroid.vx * 6, asteroid.y - asteroid.speed * 6);
    ctx.stroke();
    ctx.restore();
  }
  if (asteroid.image && !asteroid.isDestroyed) {
    ctx.save(); // Save the current canvas state.

    // Translate to the asteroid's center.
    ctx.translate(asteroid.x, asteroid.y);

    // Rotate the canvas by the asteroid's current rotation angle.
    ctx.rotate(asteroid.rotation);
    // Shrinks as the black hole pulls it in.
    const sink = asteroid.sink ?? 1;
    if (sink < 1) ctx.scale(sink, sink);

    // Draw the asteroid image centered at (0, 0) after rotation.
    ctx.drawImage(
      asteroid.image,
      -asteroid.width / 2, // Offset to center the image.
      -asteroid.height / 2,
      asteroid.width,
      asteroid.height
    );

    // Just hit: the object itself flashes red and glows (no circle).
    if (asteroid.hitFlashTime > 0) {
      const k = Math.min(1, asteroid.hitFlashTime / 10);
      const red = redCopy(asteroid.image);
      if (red) {
        ctx.globalAlpha = 0.85 * k;
        ctx.shadowColor = 'rgba(255, 40, 20, 0.9)'; ctx.shadowBlur = 22 * k;
        ctx.drawImage(red, -asteroid.width / 2, -asteroid.height / 2, asteroid.width, asteroid.height);
      }
    }

    ctx.restore(); // Restore the canvas to its original state.

    // Armed satellites carry a blinking red light.
    if (asteroid.kind === 'gunsat') {
      // Warning: for the last 0.6s before it fires, a red glow swells and
      // the light blinks fast, so you can see a shot coming.
      const charging = asteroid.y > 0 && asteroid.fireIn < 0.6;
      if (charging) {
        const k = 1 - asteroid.fireIn / 0.6;
        drawGlow(ctx, glowSprite('255, 40, 40', 0.8), asteroid.x, asteroid.y, 18 + k * 34, 0.5 + k * 0.5);
      }
      if (Math.floor(Date.now() / (charging ? 80 : 250)) % 2 === 0) drawCentered(ctx, gunLight(), asteroid.x, asteroid.y);
    }
  }

  if (asteroid.hitFlashTime > 0) asteroid.hitFlashTime = Math.max(0, asteroid.hitFlashTime - 1);
}


// A red-hot copy of an object's picture (same shape and detail), made once per picture.
const redCopies = new WeakMap();
function redCopy(img) {
  if (!img || !(img.naturalWidth || img.width)) return null;
  let red = redCopies.get(img);
  if (!red) {
    red = document.createElement('canvas');
    red.width = img.naturalWidth || img.width; red.height = img.naturalHeight || img.height;
    const r = red.getContext('2d');
    r.drawImage(img, 0, 0);
    r.globalCompositeOperation = 'source-atop';
    const g = r.createRadialGradient(red.width / 2, red.height / 2, 0, red.width / 2, red.height / 2, Math.max(red.width, red.height) * 0.6);
    g.addColorStop(0, 'rgba(255, 190, 150, 0.75)'); g.addColorStop(0.5, 'rgba(255, 60, 30, 0.8)'); g.addColorStop(1, 'rgba(190, 10, 10, 0.85)');
    r.fillStyle = g; r.fillRect(0, 0, red.width, red.height);
    redCopies.set(img, red);
  }
  return red;
}

// ===========================
// Collision Detection
// ===========================
/**
 * Check if the target collides with any asteroids.
 */
export function checkTargetCollision() {
  if (!G.shield && performance.now() < (G.safeUntil || 0)) return; // Just lost a life (or the shield just broke).
  for (const asteroid of G.asteroids) {
    if (asteroid.isDestroyed || asteroid.ghost) continue;   // (ghost: too high, or underground.)
    const ar = asteroid.radius * (asteroid.sink ?? 1);
    // The ship's body, not just its center: an oval about as wide as the
    // fuselage and inner wings, and most of its length (the wingtips stay a
    // little forgiving).
    const { w, h } = shipSize();
    const ex = (asteroid.x - G.targetX) / (w * 0.3 + ar * 0.85), ey = (asteroid.y - G.targetY) / (h * 0.4 + ar * 0.85);
    const touching = G.shield ? Math.hypot(asteroid.x - G.targetX, asteroid.y - G.targetY) < ar + shieldRadius() : ex * ex + ey * ey < 1;
    if (touching) {
      if (asteroid.w8 && w8Touch(asteroid)) return;   // (A Clamp bot grabs on instead.)
      asteroid.isDestroyed = true; // Destroy the asteroid after collision.
      if(G.shield || isBossLevel(G.currentLevel)) createExplosion(asteroid.x, asteroid.y, asteroid.radius, 15, 25);
      if (asteroid.kind === 'mine') explodeMine(asteroid);
      hurtRocket(15,asteroid);
      return; // One hit at a time.
    }
  }
}
