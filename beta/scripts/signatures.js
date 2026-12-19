import {atlas} from '/space-game/beta/atlas.js'
// Ships beyond the six campaign Marks (World Packs). Mark VII, Nightjar:
// Forecast shows where every enemy and shot is about to go, for 4 seconds.
const PACK_MARKS={7:{world:7,ability:'Forecast',color:'#82e6cd',detail:'Shows where every enemy and shot is about to go for 4 seconds.'},
 // Mark VIII, Kestrel (World 8).
 8:{world:8,ability:'Vector brake',color:'#ffd471',detail:'Holds the scenery still for 2 seconds while you keep steering. Gates and enemy fire carry on.'},
 // Mark IX, Wraith (World 9).
 9:{world:9,ability:'Ghost buoy',color:'#d7b0ff',detail:'Leaves a decoy for 5 seconds. Anything that aims, aims at the decoy.'},
 // Mark X, Auger (World 10).
 10:{world:10,ability:'Rivet',color:'#ff9457',detail:'Your next hit plants a charge. One second later it strips the armor there for 4 seconds.'},
 // Mark XI, Meridian (World 11).
 11:{world:11,ability:'Interceptor',color:'#ff8a76',detail:'Launches a drone for 6 seconds. It stops the next three shots or raiders that come close.'},
 // Mark XII, Chorus (World 12).
 12:{world:12,ability:'Loop',color:'#83b4ff',detail:'Records 2 seconds of your shots, then plays them back twice from where you fired them.'}}
export const markDef=k=>atlas[k-1]||PACK_MARKS[k]
import { startLoop } from './w12.js?v=202612200200';
import { shipImage } from './ship.js?v=202612200200';
import { track } from './daily.js';
import { chargeStep } from './economy.js';
import {G} from './state.js?v=202612200200'
import {ctx as c,canvas} from './canvas.js?v=202612200200'
import {chime} from './sfx.js?v=202612200200'
export function charge(laser,boss=false){
 const now=performance.now()
 if(laser.special||laser.echo||G.charge>=1||now<(G.nextCharge||0)||G.paused||G.levelAdvancing)return
 if(boss){
  if(now<(G.nextBossMark||0))return
  G.nextBossMark=now+1000
 }
 G.charge=Math.min(1,(G.charge||0)+chargeStep()/20)   // Charge Core upgrade charges faster.
}
// The ability badge, bottom right: a round charge dial with the ability's
// icon, and its name and status beside it. Tapping anywhere on it works.
function dial(){
 const R=Math.round(Math.max(40,Math.min(58,canvas.width*.062)))
 // Boss fights have the health bar along the bottom: sit above it.
 const lift=G.bossAsteroid&&!G.bossAsteroid.isDestroyed?178:30
 // A quick shake when tapped before it's charged (the dial already shows
 // how far along it is, so no words needed).
 const n=(performance.now()-(G.sigNudge||-1e9))/1000
 const shake=n<.35?Math.sin(n*60)*7*(1-n/.35):0
 return {R,cx:canvas.width-R-26+shake,cy:canvas.height-R-lift}
}
// Where the dial's top sits (other messages keep clear of it).
export const dialTop=()=>{const {R,cy}=dial();return cy-R}
function button(){
 const {R,cx,cy}=dial(),w=R*2+Math.min(250,canvas.width*.3)
 return {w,h:R*2+8,x:cx+R-w,y:cy-R-4}
}
export function activate(releaseNow,x,y){
 const b=button()
 if(x!==undefined&&(x<b.x||y<b.y||x>b.x+b.w||y>b.y+b.h))return false
 if(!G.gameStarted||G.coach||G.paused||G.storyActive||G.levelAdvancing||G.celebration||G.wreck||G.isGameOver||G.gameOverFlag||G.galleryOpen||G.victoryScreenActive||G.initials)return false
 if(!(G.charge>=1)){
  G.sigNudge=performance.now()
  return true
 }
 releaseNow()
 if(G.charge>=1)G.sigNudge=performance.now()   // Nothing to hit yet: it stays ready.
 return true
}
export function release(speed,damage,hit){
 if(!(G.charge>=1))return
 const k=G.shipMark,def=markDef(k),x=G.targetX,y=G.targetY-40
 const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const start={x,y},rays=[]
 const visible=a=>a.y>=0&&a.y<canvas.height&&a.x>=0&&a.x<=canvas.width
 const targets=G.asteroids.filter(a=>!a.isDestroyed&&visible(a)).sort((a,b)=>near(start,a)-near(start,b))
 const boss=G.bossAsteroid?.bodies?.find(b=>b.alive&&visible(b))
 const incoming=[...(G.enemyShots||[]),...(G.bossProjectiles||[])]
 // Mark VII: Forecast works any time (it predicts; it doesn't fire).
 if(k===7){G.charge=0;G.nextCharge=performance.now()+3500;chime('surge');track('special');G.forecastUntil=performance.now()+4000;return}
 if(k===8){G.charge=0;G.nextCharge=performance.now()+3500;chime('surge');track('special');G.brakeUntil=performance.now()+2000;return}
 if(k===9){G.charge=0;G.nextCharge=performance.now()+3500;chime('surge');track('special');G.buoy={x:G.targetX,y:G.targetY,until:performance.now()+5000,img:shipImage()};return}
 if(k===10){G.charge=0;G.nextCharge=performance.now()+3500;chime('surge');track('special');G.rivet='ready';return}
 if(k===11){G.charge=0;G.nextCharge=performance.now()+3500;chime('surge');track('special');G.interceptUntil=performance.now()+6000;G.interceptLeft=3;G.interceptCool=0;return}
 if(k===12){G.charge=0;G.nextCharge=performance.now()+6500;chime('surge');track('special');startLoop();return}
 if(!targets.length&&!boss&&!incoming.length)return
 if((k===3||k===5)&&!boss&&!targets.length)return
 G.charge=0;G.nextCharge=performance.now()+3500;chime('surge');track('special')
 G.special={k,x,y,t:0,rays,color:def.color}
 const ray=(from,to)=>rays.push([from.x,from.y,to.x,to.y])
 function shot(angle,power,target){
  G.laserPositions.push({x,y,vx:Math.sin(angle)*speed*2,vy:-Math.cos(angle)*speed*2,dmg:power*damage,power,color:def.color,special:true,target})
 }
 function strike(a){if(!a.isDestroyed)hit({x:a.x,y:a.y,special:true,power:Math.max(8,a.maxHits||0)},a)}
 if(k===1||k===2||k===6){
  G.enemyShots=[];G.bossProjectiles=[]
  for(const a of incoming.filter(visible).slice(0,7))ray(start,a)
 }
 if(k===1){
  for(const a of targets.slice(0,3)){ray(start,a);strike(a)}
  if(boss){ray(start,boss);G.damageBoss(10*damage,boss)}
 }
 if(k===2){
  for(const d of [-1,1])ray({x:x+d*33,y},{x:x+d*60,y:0})
  for(const a of targets.filter(a=>a.y<=y&&Math.abs(a.x-x)<105+a.radius)){ray(start,a);strike(a)}
  if(!targets.some(a=>a.y<=y&&Math.abs(a.x-x)<105+a.radius)&&targets.length){ray(start,targets[0]);strike(targets[0])}
  if(boss){ray(start,boss);G.damageBoss(12*damage,boss)}
 }
 if(k===3){
  for(let j=-4;j<=4;j++)shot(j*.24,4,j===0?boss||targets[0]:undefined)
 }
 if(k===4){G.chill=4;for(const a of targets.slice(0,6))ray(start,a)}
 if(k===5){
  let from=start
  for(let i=0;i<6&&targets.length;i++){
   targets.sort((a,b)=>near(from,a)-near(from,b))
   const a=targets.shift()
   if(a.isDestroyed)continue
   ray(from,a);strike(a);from=a
  }
  if(boss){ray(from,boss);G.damageBoss(12*damage,boss)}
 }
 if(k===6){
  for(const a of targets){ray(start,a);strike(a)}
  if(boss){ray(start,boss);G.damageBoss(14*damage,boss)}
 }
}
function paint(a,dt,W,H){
 a.t+=dt
 const f=Math.min(1,a.t/.78),fade=(1-f)**1.5
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round'
 function beam(){
  for(const [width,tint,strength] of [[27,a.color,.14],[11,a.color,.54],[3,'#efffff',1]]){
   c.lineWidth=width;c.strokeStyle=tint;c.globalAlpha=fade*strength;c.stroke()
  }
 }
 c.beginPath()
 for(const [x,y,u,v] of a.rays){
  c.moveTo(x,y)
  for(let j=1;j<=14;j++){
   const r=j/14,wobble=(a.k===1||a.k===5)?Math.sin(r*Math.PI)*Math.sin(j*4.9+a.t*21)*16:0
   c.lineTo(x+(u-x)*r+wobble,y+(v-y)*r-wobble*.6)
  }
 }
 beam()
 const ends=[[a.x,a.y],...a.rays.slice(0,9).map(r=>r.slice(2))]
 for(const [x,y] of ends){
  const R=90*(1-f)+10,g=c.createRadialGradient(x,y,0,x,y,R)
  g.addColorStop(0,'#ffffff');g.addColorStop(.25,a.color);g.addColorStop(1,a.color+'00')
  c.fillStyle=g;c.globalAlpha=fade;c.fillRect(x-R,y-R,R*2,R*2)
  c.beginPath()
  for(let j=0;j<12;j++){
   const t=j*2.4,d=(1-(1-f)**3)*(45+18*(j%5))
   c.moveTo(x+d*.65*Math.cos(t),y+d*.65*Math.sin(t));c.lineTo(x+d*Math.cos(t),y+d*Math.sin(t))
  }
  c.strokeStyle=a.color;c.lineWidth=2;c.stroke()
 }
 if(a.k===4||a.k===6){
  const r=Math.hypot(W,H)*f
  c.beginPath()
  for(let i=0;i<=96;i++){
   const t=i*Math.PI/48,d=r*(1+.05*Math.sin(12*t+f*6))
   c.lineTo(a.x+d*Math.cos(t),a.y+d*Math.sin(t))
  }
  beam()
 }
 c.restore()
 if(f>=1)G.special=null
}
const tau=2*Math.PI
// Simple icons for the six abilities (drawn in a 2x2 box around 0,0).
function icon(k,color){
 c.save();c.strokeStyle=color;c.fillStyle=color;c.lineWidth=.13;c.lineCap='round';c.lineJoin='round'
 if(k===1){c.beginPath();c.moveTo(.18,-.95);c.lineTo(-.42,.08);c.lineTo(.02,.08);c.lineTo(-.2,.95);c.lineTo(.46,-.16);c.lineTo(.02,-.16);c.closePath();c.fill()}
 else if(k===2){for(const x of [-.34,.34]){c.beginPath();c.moveTo(x,.8);c.lineTo(x,-.8);c.stroke();c.beginPath();c.moveTo(x-.2,-.52);c.lineTo(x,-.86);c.lineTo(x+.2,-.52);c.stroke()}}
 else if(k===3){for(let i=-2;i<=2;i++){const a=i*.36;c.beginPath();c.moveTo(Math.sin(a)*.2,.65-Math.cos(a)*.2);c.lineTo(Math.sin(a)*.9,.65-Math.cos(a)*1.45);c.stroke()}c.beginPath();c.arc(0,.65,.2,0,tau);c.fill()}
 else if(k===4){for(let i=0;i<3;i++){c.save();c.rotate(i*Math.PI/3);c.beginPath();c.moveTo(0,-.9);c.lineTo(0,.9);c.moveTo(-.22,-.62);c.lineTo(0,-.42);c.lineTo(.22,-.62);c.moveTo(-.22,.62);c.lineTo(0,.42);c.lineTo(.22,.62);c.stroke();c.restore()}}
 else if(k===5){const p=[[-.75,.55],[-.2,-.15],[.15,.4],[.72,-.6]];c.beginPath();p.forEach(q=>c.lineTo(...q));c.stroke();for(const q of p){c.beginPath();c.arc(q[0],q[1],.17,0,tau);c.fill()}}
 else if(k===7){c.beginPath();c.moveTo(-.9,0);c.quadraticCurveTo(0,-.75,.9,0);c.quadraticCurveTo(0,.75,-.9,0);c.stroke();c.beginPath();c.arc(0,0,.28,0,tau);c.fill()}   // An eye: Forecast.
 else if(k===8){for(const x of [-.34,.34]){c.beginPath();c.moveTo(x,-.6);c.lineTo(x,.6);c.lineWidth=.26;c.stroke()}}   // Two bars, held: Vector Brake.
 else if(k===9){c.beginPath();c.arc(0,0,.26,0,tau);c.fill();for(const a of [-.75,Math.PI-.75]){c.beginPath();c.arc(0,0,.66,a,a+1.5);c.stroke()}}   // A beacon: Ghost Buoy.
 else if(k===10){c.beginPath();for(let i=0;i<6;i++){const a=i*tau/6;c[i?'lineTo':'moveTo'](.66*Math.cos(a),.66*Math.sin(a))}c.closePath();c.stroke();c.beginPath();c.arc(0,0,.24,0,tau);c.fill()}   // A bolt head: Rivet.
 else if(k===11){c.beginPath();c.moveTo(0,-.8);c.lineTo(.5,.3);c.lineTo(0,.08);c.lineTo(-.5,.3);c.closePath();c.fill();c.beginPath();c.arc(0,0,.9,.35,Math.PI-.35);c.stroke()}   // A drone over a shield: Interceptor.
 else if(k===12){c.beginPath();c.arc(0,0,.66,-.4,tau-1.1);c.stroke();c.beginPath();c.moveTo(.3,-.86);c.lineTo(.3,-.3);c.lineTo(.8,-.5);c.closePath();c.fill()}   // Round again: Loop.
 else{c.beginPath();c.arc(0,0,.3,0,tau);c.fill();for(const r of [.58,.86]){c.globalAlpha*=.8;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}}
 c.restore()
}
let readySince=0
export function signatureHUD(dt){
 if(G.storyActive||G.celebration||G.wreck||G.levelAdvancing)return
 const def=markDef(G.shipMark),W=canvas.width,H=canvas.height
 if(!def)return
 const jammed=G.mission?.world===5
 if(G.special&&!jammed)paint(G.special,dt,W,H)
 const {R,cx,cy}=dial(),now=performance.now()
 const ready=!jammed&&G.charge>=1,charge=jammed?0:(G.charge||0)
 if(ready&&!readySince){readySince=now;readyTick()}
 if(!ready)readySince=0
 const age=ready?(now-readySince)/1000:0,col=jammed?'#ffcf7a':def.color
 c.save()
 // Name and status, right-aligned beside the dial.
 c.textAlign='right';c.textBaseline='middle'
 const tx=cx-R-14,name=Math.round(Math.min(24,W/30)),small=Math.round(name*.78)
 c.font=name+'px "Starhalt Bold",sans-serif';c.lineJoin='round'
 const title=jammed?'LASERS JAMMED':def.ability.toUpperCase()
 const status=jammed?(G.mission.field?.active?(G.mission.score>=10?'ESCORT BOOST':'ESCORTS ONLINE'):'CALL ESCORTS')
  :ready?(G.touchMode?'READY · TAP':'READY · SHIFT')
  :G.chill>0?'SLOW · '+G.chill.toFixed(1)+'s':Math.round(charge*20)+' / 20'
 c.lineWidth=5;c.strokeStyle='#020617d0'
 c.strokeText(title,tx,cy-small*.62);c.fillStyle=ready||jammed?col:'#dce8f7';c.fillText(title,tx,cy-small*.62)
 c.font=small+'px "Starhalt Bold",sans-serif'
 c.strokeText(status,tx,cy+name*.62);c.fillStyle=ready?'#ffffff':'#9fb3cc';c.fillText(status,tx,cy+name*.62)
 // The dial.
 c.translate(cx,cy)
 if(ready){
  const pulse=.5+.5*Math.sin(age*4.5)
  c.shadowColor=col;c.shadowBlur=18+16*pulse
  // A ring that ripples out every second or so.
  const f=(age%1.3)/1.3
  c.save();c.globalAlpha=(1-f)*.7;c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.arc(0,0,R+4+f*R*.55,0,tau);c.stroke();c.restore()
 }
 const disc=c.createRadialGradient(0,-R*.3,R*.1,0,0,R)
 disc.addColorStop(0,ready?'#1c3a5c':'#13213a');disc.addColorStop(1,'#050b1c')
 c.beginPath();c.arc(0,0,R,0,tau);c.fillStyle=disc;c.globalAlpha=.94;c.fill();c.globalAlpha=1;c.shadowBlur=0
 // 20 charge ticks around the edge.
 const filled=Math.round(charge*20)
 c.lineCap='round';c.lineWidth=Math.max(3,R*.1)
 for(let i=0;i<20;i++){
  const a0=-Math.PI/2+i*tau/20+.05,a1=a0+tau/20-.1
  c.strokeStyle=i<filled?col:'#2b3a55'
  c.beginPath();c.arc(0,0,R-R*.12,a0,a1);c.stroke()
 }
 if(ready){   // A bright spark running around the full ring.
  const a=-Math.PI/2+age*3.2
  c.strokeStyle='#ffffff';c.globalAlpha=.85;c.lineWidth=Math.max(3,R*.1)
  c.beginPath();c.arc(0,0,R-R*.12,a,a+.5);c.stroke();c.globalAlpha=1
 }
 c.beginPath();c.arc(0,0,R,0,tau);c.lineWidth=2;c.strokeStyle=ready?col:'#3c5276';c.stroke()
 // The icon (a little pop the moment it becomes ready).
 const pop=ready?1+.25*Math.max(0,1-age*3)+.04*Math.sin(age*4.5):1
 c.save();c.scale(R*.42*pop,R*.42*pop)
 if(jammed){c.strokeStyle='#ffcf7a';c.lineWidth=.14;c.beginPath();c.arc(0,0,.7,0,tau);c.moveTo(-.5,.5);c.lineTo(.5,-.5);c.stroke()}
 else{c.globalAlpha=ready?1:.45+.4*charge;if(ready){c.shadowColor=col;c.shadowBlur=12};icon(def.world||G.shipMark,ready?'#ffffff':col)}
 c.restore()
 c.restore()
}
// The moment the ability is ready: its symbol pops up beside the ship for a
// second (eyes are on the ship, not the corner), with a soft tap on phones.
function readyTick(){
 try{const h=globalThis.Capacitor?.Plugins?.Haptics;if(h?.impact)Promise.resolve(h.impact({style:'LIGHT'})).catch(()=>{})}catch(e){}
}
export function readyEcho(){
 if(!readySince||G.storyActive||G.celebration||G.wreck||G.levelAdvancing||G.paused)return
 const age=(performance.now()-readySince)/1000;if(age>1.3)return
 const def=markDef(G.shipMark);if(!def)return
 const k=Math.min(1,age/.18),fade=Math.min(1,(1.3-age)/.45),R=36*(.7+.3*k)
 const x=G.targetX+70,y=G.targetY-50-age*14
 c.save();c.globalAlpha=fade;c.translate(x,y)
 c.shadowColor=def.color;c.shadowBlur=18
 c.beginPath();c.arc(0,0,R,0,tau);c.fillStyle='rgba(8,16,36,.85)';c.fill()
 c.lineWidth=2.5;c.strokeStyle=def.color;c.stroke();c.shadowBlur=0
 c.scale(R*.5,R*.5);icon(def.world||G.shipMark,'#ffffff')
 c.restore()
}
