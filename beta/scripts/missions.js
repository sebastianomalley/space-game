import {shipImages,art,pieceImages,ready} from './art.js?v=202612200600'
import {bubble,engines} from '/space-game/beta/plasma.js?v=202612200600'
import {hurtRocket,spawnEscortWave} from './asteroids.js?v=202612200600'
import {atlas} from '/space-game/beta/atlas.js'
import {G} from './state.js?v=202612200600'
import {unlock} from './gamecenter.js?v=202612200600'
import {canvas,ctx as c} from './canvas.js?v=202612200600'
import {chime} from './sfx.js?v=202612200600'
import {addScore,saveArtifact} from './progress.js?v=202612200600'
import {notePoints} from './economy.js'
import {drawGoal,drawMeter} from './hud.js?v=202612200600'
import {createExplosion} from './effects.js?v=202612200600'
import {dialTop} from './signatures.js'
const tau=2*Math.PI
export function beginMission(level,endless){
 const def=atlas.find(a=>a.level===level)
 G.mission=(!endless&&def)?{...def,score:0,time:0,wait:.8,objects:[],remaining:35,integrity:3,serial:0}:null
 if(G.mission?.world===5)G.laserPositions=[]
 if(G.mission?.world===1)G.spreadUntil=0   // Orbital rescue: no Spread Shot (it can't avoid the crew).
 G.charge=G.charge||0;G.special=null;G.chill=0;G.levelDone=false
}
function circle(x,y,r,fill,line,width=3){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
}
function label(text,x,y,size,color='#fff'){
 c.save();c.font=size+'px "Starhalt",sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.lineWidth=5;c.strokeStyle='#030818';c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);c.restore()
}
// World 4 pickup: a small cluster of ice crystals, catching the light.
function path(pts){c.beginPath();for(const q of pts)c.lineTo(...q);c.closePath()}
function iceCrystal(x,y,t,seed=0){
 // A treasure, not a rock: the ice rocks here are pale blue and tumble; a
 // crystal is a rainbow-shimmering gem standing upright inside a turning
 // gold ring that pings outward, with sparkles around it.
 const r=36,hue=(t*60+seed*47)%360
 c.save();c.translate(x,y+3*Math.sin(t*2.2+seed))
 const g=c.createRadialGradient(0,0,0,0,0,r*2)
 g.addColorStop(0,'#fff6d8b0');g.addColorStop(.35,`hsla(${hue},100%,70%,.35)`);g.addColorStop(1,'#ffd66e00')
 c.fillStyle=g;c.fillRect(-r*2,-r*2,r*4,r*4)
 for(let i=0;i<2;i++){            // Gold pings.
  const f=(t*.7+i*.5+seed*.13)%1
  c.globalAlpha=(1-f)*.85;c.lineWidth=3*(1-f)+1;c.strokeStyle='#ffe08a'
  c.beginPath();c.arc(0,0,r*(1.05+f*.9),0,tau);c.stroke()
 }
 c.globalAlpha=.95;c.lineWidth=2.5;c.strokeStyle='#ffd66e'   // A gold ring turning around it.
 c.setLineDash([r*.5,r*.32]);c.lineDashOffset=-t*40
 c.beginPath();c.arc(0,0,r*1.08,0,tau);c.stroke();c.setLineDash([])
 c.globalAlpha=1
 if(ready(pieceImages.crystal)){    // The painted gem.
  const S=r*2.15;c.save();c.rotate(.1*Math.sin(t*1.3+seed));c.drawImage(pieceImages.crystal,-S/2,-S/2,S,S);c.restore()
 }else{
 c.save();c.rotate(.1*Math.sin(t*1.3+seed));c.translate(0,r*.55)
 // Three prisms from one point, each face a shifting rainbow color.
 for(const [a,L,W,k] of [[-.55,.95,.2,0],[.5,.85,.19,1],[.06,1.4,.27,2]]){
  c.save();c.rotate(a);c.scale(r,r)
  const h=(hue+k*70)%360
  const lit=c.createLinearGradient(-W,0,0,-L);lit.addColorStop(0,'#ffffff');lit.addColorStop(1,`hsl(${h},100%,80%)`)
  path([[0,0],[-W,-W*.4],[-W,-L+W],[0,-L]]);c.fillStyle=lit;c.fill()
  const shade=c.createLinearGradient(0,0,W,-L);shade.addColorStop(0,`hsl(${(h+60)%360},95%,62%)`);shade.addColorStop(1,`hsl(${(h+130)%360},85%,45%)`)
  path([[0,0],[W,-W*.4],[W,-L+W],[0,-L]]);c.fillStyle=shade;c.fill()
  path([[0,0],[-W,-W*.4],[-W,-L+W],[0,-L],[W,-L+W],[W,-W*.4]])
  c.lineWidth=.045;c.strokeStyle='#fffdf0';c.stroke()
  c.beginPath();c.moveTo(0,-L);c.lineTo(0,0);c.lineWidth=.03;c.strokeStyle='#ffffffd0';c.stroke()
  c.restore()
 }
 c.restore()
 }
 for(let i=0;i<4;i++){              // Sparkles that blink around it.
  const k=Math.pow(Math.max(0,Math.sin(t*2.6+i*1.7+seed)),6),s=3+9*k,a=i*1.57+seed
  c.save();c.translate(Math.cos(a)*r*.95,Math.sin(a)*r*.95-r*.2);c.globalAlpha=k;c.fillStyle='#fff'
  path([[0,-s],[s*.18,-s*.18],[s,0],[s*.18,s*.18],[0,s],[-s*.18,s*.18],[-s,0],[-s*.18,-s*.18]]);c.fill();c.restore()
 }
 c.restore()
}
// World 6 pickup: a signal beacon, pinging, with two little orbit rings.
function beacon(x,y,t,size=1){
 c.save();c.translate(x,y);c.scale(size,size)
 c.lineWidth=2
 for(let i=0;i<2;i++){
  const f=(t*.85+i*.5)%1
  c.globalAlpha=(1-f)*.75;c.strokeStyle='#ffd877'
  c.beginPath();c.arc(0,0,13+f*30,0,tau);c.stroke()
 }
 c.globalAlpha=1
 const glow=c.createRadialGradient(0,0,0,0,0,30)
 glow.addColorStop(0,'#fff6d6');glow.addColorStop(.25,'#ffc85acc');glow.addColorStop(1,'#ff9a2c00')
 c.fillStyle=glow;c.fillRect(-30,-30,60,60)
 for(const k of [0,1]){
  c.save();c.rotate(k?1.15-t*1.2:-.5+t*.9);c.scale(1,.36)
  c.lineWidth=2.6;c.strokeStyle=k?'#ffeab0':'#ff9d45'
  c.beginPath();c.arc(0,0,19,0,tau);c.stroke();c.restore()
 }
 const pulse=.5+.5*Math.sin(t*5)
 circle(0,0,6.5+1.5*pulse,'#fffdf2')
 c.globalAlpha=.55+.45*pulse;c.fillStyle='#fff'
 c.fillRect(-15,-1,30,2);c.fillRect(-1,-15,2,30)
 c.restore()
}
// World 3 threat: an incoming missile headed for the station, with red
// target brackets so you know to shoot it.
function threat(o,tx,ty){
 const ang=Math.atan2(ty-o.y,tx-o.x),blink=Math.floor(o.t*6)%2
 c.save();c.translate(o.x,o.y)
 c.save();c.rotate(o.t*1.4);c.strokeStyle='#ff5148';c.lineWidth=3;c.lineCap='round'
 c.globalAlpha=.55+.35*Math.sin(o.t*7)
 const b=32+3*Math.sin(o.t*7)
 for(let i=0;i<4;i++){c.rotate(tau/4);c.beginPath();c.moveTo(b,-b*.42);c.lineTo(b,-b);c.lineTo(b*.42,-b);c.stroke()}
 c.restore()
 c.rotate(ang)
 const fl=14+6*Math.sin(o.t*40)
 const flame=c.createLinearGradient(-18,0,-18-fl*2,0)
 flame.addColorStop(0,'#fff3c4');flame.addColorStop(.35,'#ff9a2e');flame.addColorStop(1,'#ff3a1400')
 c.fillStyle=flame;c.beginPath();c.moveTo(-16,-5);c.lineTo(-18-fl*2,0);c.lineTo(-16,5);c.closePath();c.fill()
 c.fillStyle='#7a1c1c';path([[-16,-5],[-24,-13],[-9,-5]]);c.fill();path([[-16,5],[-24,13],[-9,5]]);c.fill()
 const body=c.createLinearGradient(0,-6,0,6);body.addColorStop(0,'#f4f6fb');body.addColorStop(.5,'#aab3c4');body.addColorStop(1,'#59627a')
 c.fillStyle=body;c.beginPath();c.roundRect(-17,-6,28,12,3);c.fill()
 c.fillStyle='#ff3b30';c.beginPath();c.moveTo(11,-6);c.quadraticCurveTo(24,-4,27,0);c.quadraticCurveTo(24,4,11,6);c.closePath();c.fill()
 c.fillStyle='#ffffff99';c.fillRect(-12,-4,18,2)
 if(blink){c.shadowColor='#ff2020';c.shadowBlur=12;circle(-4,0,2.6,'#ff5050')}
 c.restore()
}
function feedback(m,dt){
 if(!m.reward)return
 const p=m.reward,f=(p.age+=dt)/.55
 if(f>=1){m.reward=null;return}
 c.save();c.globalAlpha=(1-f)**1.4;c.lineWidth=3;c.lineCap='round'
 for(let i=0;i<14;i++){
  const a=i*tau/14,d=(1-(1-f)**3)*(65+i%4*16)
  c.strokeStyle=i%2?'#fff':p.color;c.beginPath();c.moveTo(p.x+d*Math.cos(a),p.y+d*Math.sin(a))
  c.lineTo(p.x+(d+13)*Math.cos(a),p.y+(d+13)*Math.sin(a));c.stroke()
 }
 c.restore()
}
const crew=new Image()
crew.src='/space-game/assets/images/art/crew.png'
let sprite
function pickup(m,o){
 const {x,y}=o
 if(m.world===4){const t=o.t,sd=o.seed;(G.lateDraw||(G.lateDraw=[])).push(()=>iceCrystal(x,y,t,sd));return}   // Drawn over the rocks (see drawLate).
 if(m.world!==1){beacon(x,y,o.t);return}
 if(!sprite&&crew.naturalWidth){
  sprite=document.createElement('canvas')
  sprite.width=sprite.height=256
  const pen=sprite.getContext('2d');pen.imageSmoothingQuality='high'
  pen.drawImage(crew,0,0,256,256)
 }
 c.save();c.translate(x,y);c.rotate(.28*Math.sin(o.t*1.85+o.seed))
 const glow=c.createRadialGradient(0,0,4,0,0,69)
 glow.addColorStop(0,'#041222ed');glow.addColorStop(.58,'#06102890');glow.addColorStop(1,'#00163000')
 c.fillStyle=glow;c.fillRect(-70,-70,140,140)
 if(sprite){
  // Isolate the raised forearm and lower leg with overlap at the joints.
  const phase=o.seed*2.37,beat=o.t*(1.62+.11*(o.seed%3))+phase
  const reach=Math.pow(.5+.5*Math.cos(beat),2)
  c.save();c.scale(.245,.245);c.translate(-210,-210)
  function joint(path,x,y,angle){
   c.save();c.translate(x,y);c.rotate(angle);c.translate(-x,-y)
   c.clip(new Path2D(path));c.drawImage(sprite,0,0,420,420);c.restore()
  }
  joint('M0 0H278L301 98L319 127L335 164L319 245L282 283L211 274L171 281L119 245L0 230Z',0,0,0)
  joint('M251 0H420V163L340 155L286 127L266 87L278 61Z',303,102,-.23*reach+.055*Math.sin(beat*2))
  joint('M0 212L104 217L166 247L192 290L176 420H0Z',134,268,.115*Math.sin(beat*.65))
  joint('M213 237L250 196L420 190V420H216Z',270,265,-.1*Math.sin(beat*.72))
  c.restore()
  const pulse=.5+.5*Math.sin(o.t*5)
  c.globalAlpha=.6+.4*pulse;c.shadowColor='#57ffff';c.shadowBlur=10
  circle(24,-7,2+2*pulse,'#aaffff')
 }else label('SOS',0,0,28,'#9efbff')
 c.restore()
}
// World 3: the research station you're defending. A small orbital station
// (solar wings, a spinning ring, a lit hub) with a hull bar under it that
// runs green to red. When a threat gets through, it bursts, shakes and
// flashes red, and says STATION HIT, so it's clear what you're protecting.
function station(x,y,m){
 const t=m.time||0,hurt=Math.max(0,(m.hurtAt??-9)+.7-t)/.7
 c.save();c.translate(x,y)
 if(hurt)c.translate((Math.random()-.5)*10*hurt,(Math.random()-.5)*6*hurt)
 const halo=c.createRadialGradient(0,0,0,0,0,140)
 halo.addColorStop(0,hurt?'#ff3c5070':'#6fdcff38');halo.addColorStop(1,'#6fdcff00')
 c.fillStyle=halo;c.fillRect(-140,-140,280,280)
 const painted=ready(pieceImages.station)
 if(painted)c.drawImage(pieceImages.station,-125,-62.5,250,125)   // The painted station (hub at the center).
 else{
 // Truss.
 const truss=c.createLinearGradient(0,-5,0,5);truss.addColorStop(0,'#e3e9f2');truss.addColorStop(1,'#6a7484')
 c.fillStyle=truss;c.fillRect(-118,-4,236,8)
 // Solar wings: two panels a side, blue cells in gold frames.
 for(const sd of [-1,1])for(let i=0;i<2;i++){
  const px=sd*(60+i*34)-15,py=-26
  c.fillStyle='#0d2a66';c.fillRect(px,py,30,52)
  c.strokeStyle='#e8c46a';c.lineWidth=2;c.strokeRect(px,py,30,52)
  c.strokeStyle='#4f8cff66';c.lineWidth=1;c.beginPath()
  for(let k=1;k<3;k++){c.moveTo(px+k*10,py);c.lineTo(px+k*10,py+52)}
  for(let k=1;k<5;k++){c.moveTo(px,py+k*10.4);c.lineTo(px+30,py+k*10.4)}
  c.stroke()
 }
 // The ring, turning slowly (seen at an angle).
 c.save();c.scale(1,.42)
 c.lineWidth=11;c.strokeStyle='#8f9bb0';c.beginPath();c.arc(0,0,44,0,tau);c.stroke()
 c.lineWidth=3;c.strokeStyle='#e6eef8';c.beginPath();c.arc(0,0,44,Math.PI+t*.8,Math.PI+t*.8+1.2);c.stroke()
 for(let i=0;i<8;i++){const a=i*tau/8+t*.8;c.fillStyle='#ffe7a0';c.beginPath();c.arc(Math.cos(a)*44,Math.sin(a)*44,2.2,0,tau);c.fill()}
 c.restore()
 // Hub, with lit windows.
 const hub=c.createLinearGradient(-20,-20,20,20);hub.addColorStop(0,'#f2f6fb');hub.addColorStop(1,'#7d8798')
 c.fillStyle=hub;c.beginPath();c.arc(0,0,19,0,tau);c.fill()
 c.fillStyle=hurt?'#ff5a6a':'#7fe8ff';c.shadowColor=c.fillStyle;c.shadowBlur=10
 for(let i=0;i<6;i++){const a=i*tau/6;c.beginPath();c.arc(Math.cos(a)*11,Math.sin(a)*11,2.4,0,tau);c.fill()}
 c.shadowBlur=0
 c.fillStyle='#c9d3e2';c.fillRect(-2,-40,4,22)    // Antenna.
 }
 const blink=Math.floor(t*2)%2,tip=painted?-44:-42,wing=painted?121:118   // Blinking lights (antenna tip, wing tips).
 c.shadowBlur=8
 c.shadowColor=c.fillStyle=blink?'#ff4b4b':'#5bff8a';c.beginPath();c.arc(0,tip,3.5,0,tau);c.fill()
 for(const sd of [-1,1]){c.shadowColor=c.fillStyle=blink?'#5bff8a':'#ff4b4b';c.beginPath();c.arc(sd*wing,0,3,0,tau);c.fill()}
 c.shadowBlur=0
 if(hurt){c.globalAlpha=hurt*.5;c.fillStyle='#ff2840';c.globalCompositeOperation='lighter';c.beginPath();c.arc(0,0,60,0,tau);c.fill()}
 c.restore()
 // Hull bar under it: green when whole, yellow, then red.
 const r=Math.max(0,m.integrity)/3,cols=r>.67?['#57ff9a','#22d47a']:r>.34?['#ffe066','#ffab2e']:['#ff7a59','#ff3b5c']
 drawMeter(x,y+(ready(pieceImages.station)?56:48),150,12,r,cols,r>.34?'120, 255, 170':'255, 90, 100',r<=.34)
 if(t<6){                               // A label at the start.
  c.save();c.globalAlpha=Math.min(1,t*3,(6-t)/1.2)
  c.font='600 18px system-ui, sans-serif';c.textAlign='center';c.letterSpacing='4px'
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle='rgba(2,6,22,.85)';c.strokeText('PROTECT THE STATION',x,y-62)
  c.fillStyle='#bff3ff';c.fillText('PROTECT THE STATION',x,y-62)
  c.restore()
 }
}
function pass(m,o){
 if([2,4,6].includes(m.world))m.reward={x:o.x,y:o.y,age:0,color:m.world===2?'#75ffac':m.color}
 o.done=true;m.score++;m.flash=.3;chime('rapid');if(m.score<=(m.best||0))return;m.best=m.score
 if(m.world!==1){addScore(75,o.x,o.y);return}
 // Astronauts: a neon-green glow as they're beamed aboard (see savedCrew).
 o.done=false;o.saved=true;o.savedT=0;o.sx=o.x;o.sy=o.y
 // +150, and +50 more for each one rescued in a row (up to +400).
 m.streak=(m.streak||0)+1
 addScore(Math.min(400,150+50*(m.streak-1)),o.x,o.y)
 if(m.streak>=2)G.popups.push({x:o.x,y:o.y-46,text:'STREAK ×'+m.streak,t:1.3,size:26,color:'#9dfff0',glow:'#2fd6ff'})
}
// World 1: shooting an astronaut. They're lost: a flash, then they tumble
// off into space and fade away (nothing graphic). 250 points off and no
// Careful Pilot bonus. New ones keep coming, so the mission can still be finished.
function crewHit(m,o,shot){
 if(o.lost)return
 const away=Math.atan2(o.y-(shot?.y??o.y+1),o.x-(shot?.x??o.x))||-Math.PI/2
 Object.assign(o,{lost:true,lostT:0,vx:Math.cos(away)*140+(Math.random()-.5)*80,vy:Math.sin(away)*140-60,spin:(Math.random()<.5?-1:1)*(5+Math.random()*3)})
 m.crewHits=(m.crewHits||0)+1;m.streak=0
 G.score=(G.score||0)-250;notePoints(-250)   // Can go below zero.
 G.popups.push({x:o.x,y:o.y-50,text:'CREW LOST  -250',t:1.6,size:32,color:'#ff7a7a',glow:'#ff2a2a'})
 chime('shieldBreak')
}
function lostCrew(m,o,dt){
 o.lostT+=dt;o.x+=o.vx*dt;o.y+=o.vy*dt
 const f=Math.min(1,o.lostT/1.3)
 if(f>=1){o.done=true;return}
 c.save();c.globalAlpha=(1-f)*(1-f)
 c.translate(o.x,o.y);c.rotate(o.spin*o.lostT);const s=1-.55*f;c.scale(s,s);c.translate(-o.x,-o.y)
 pickup(m,o)
 c.restore()
 if(o.lostT<.25){c.save();c.globalAlpha=1-o.lostT/.25;c.globalCompositeOperation='lighter';const g=c.createRadialGradient(o.x,o.y,0,o.x,o.y,70);g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#ff8080aa');g.addColorStop(1,'#ff404000');c.fillStyle=g;c.fillRect(o.x-70,o.y-70,140,140);c.restore()}
}
// A rescued astronaut glows neon green and is pulled into the ship.
function savedCrew(m,o,dt){
 o.savedT+=dt
 const f=Math.min(1,o.savedT/.45),e=f*f
 if(f>=1){o.done=true;return}
 o.x=o.sx+(G.targetX-o.sx)*e;o.y=o.sy+(G.targetY-o.sy)*e
 c.save();c.globalCompositeOperation='lighter'
 const g=c.createRadialGradient(o.x,o.y,0,o.x,o.y,70);g.addColorStop(0,'#7dffb0ee');g.addColorStop(.5,'#39ff8a66');g.addColorStop(1,'#39ff8a00')
 c.globalAlpha=1-f*.5;c.fillStyle=g;c.fillRect(o.x-70,o.y-70,140,140);c.restore()
 c.save();c.globalAlpha=1-f;c.translate(o.x,o.y);const s=1-.6*e;c.scale(s,s);c.translate(-o.x,-o.y)
 pickup(m,o)
 c.globalCompositeOperation='lighter';c.globalAlpha=(1-f)*.75;c.fillStyle='#39ff8a';c.beginPath();c.arc(o.x,o.y,34,0,tau);c.fill()
 c.restore()
 c.save();c.globalAlpha=1-f;c.strokeStyle='#7dffb0';c.lineWidth=3;c.beginPath();c.arc(o.x,o.y,40+f*50,0,tau);c.stroke();c.restore()
}
function reset(m,msg){
 m.score=0;m.remaining=35;m.integrity=3;m.objects=[];m.wait=1
 G.levelHitFree=false;G.tip={text:msg,until:performance.now()+2100}
}
// The convoy supplies the guns. No player ammo, score or charge is spent.
function wingmen(m,f,dt,W){
 const {x,y,r,active}=f
 const ships=f.ships??=[{side:-1,mark:1,fly:0,cd:.2},{side:1,mark:2,fly:0,cd:.63}]
 for(const s of ships){
  const joined=active
  s.fly=Math.max(0,Math.min(1,s.fly+dt*(joined?1.35:-1.55)))
  if(!s.fly){s.shot=null;continue}
  const progress=s.fly*s.fly*(3-2*s.fly),home=s.side<0?-74:W+74
  const h=Math.min(r*.67,124),w=h*(shipImages[s.mark-1].naturalWidth/shipImages[s.mark-1].naturalHeight||1)
  const flank=x+s.side*(r*1.15+w*.5)
  const px=home+(flank-home)*progress
  const py=y+(.73-.94*progress)*r+Math.sin(m.time*2.5)*5
  Object.assign(s,{x:px,y:py,r:h*.54})
  const color=s.mark===1?'#8defff':'#ffd487'
  s.cd=Math.max(0,s.cd-dt)
  if(dt>0&&joined&&s.fly>=.86&&!s.cd){
   let best=null,distance=Infinity
   for(const a of G.asteroids){
    if(a.isDestroyed||a.y<85||a.y>py-52||a.x<0||a.x>W)continue
    const d=Math.hypot(a.x-px,a.y-py)+(s.side*(a.x-x)<0?r*.75:0)
    if(d<distance&&d<r*7.3){best=a;distance=d}
   }
   if(best){
    s.shot={x:best.x,y:best.y,age:0};s.cd=(m.score>=10?.39:.61)+s.mark*.035
    best.isDestroyed=true
   }
  }
  const shot=s.shot
  const aim=shot?Math.atan2(shot.x-px,py-shot.y)*.33:0
  s.bank=(s.bank||0)+(Math.max(-.19,Math.min(.19,aim))-(s.bank||0))*(1-Math.exp(-dt*11))
  if(shot){
   shot.age+=dt
   const t=shot.age/.34
   if(t>=1)s.shot=null
   else{
    c.save();c.lineCap='round';c.globalCompositeOperation='lighter'
    for(let j=0;j<s.mark;j++){
     const dx=s.mark===1?0:(j?17:-17)
     for(let pulse=0;pulse<2;pulse++){
      let start=Math.max(0,4*t-.6*pulse-.59),end=Math.min(1,4*t-.6*pulse)
      if(start>=end)continue
      const bx=px+dx+h*.41*Math.sin(s.bank),by=py-h*.41*Math.cos(s.bank)
      c.beginPath();c.moveTo(bx+(shot.x-bx)*start,by+(shot.y-by)*start)
      c.lineTo(bx+(shot.x-bx)*end,by+(shot.y-by)*end)
      c.lineWidth=14;c.strokeStyle=color+'55';c.stroke()
      c.lineWidth=4;c.strokeStyle=color;c.stroke()
     }
    }
    if(t>.23){
     const g=(t-.23)/.77
     c.globalAlpha=1-g;c.strokeStyle='#ffcf89';c.lineWidth=3;c.beginPath()
     for(let j=0;j<10;j++){
      const a=j*tau/10,dist=g*(37+(j%3)*17)
      c.moveTo(shot.x+Math.cos(a)*dist*.54,shot.y+Math.sin(a)*dist*.54)
      c.lineTo(shot.x+Math.cos(a)*dist,shot.y+Math.sin(a)*dist)
     }
     c.stroke()
    }
    c.restore()
   }
  }
  if(s.hit&&m.time-s.hit.start<.8){
   c.save();c.globalAlpha=Math.min(1,(.8-m.time+s.hit.start)*3)
   bubble(c,px,py,s.r,{time:m.time,hit:s.hit});c.restore()
  }
  const img=shipImages[s.mark-1]
  if(img.naturalWidth){
   c.save();c.translate(px,py);c.rotate(s.bank-s.side*(1-progress)*(joined?.55:-.55))
   engines(c,0,0,w,h,s.mark,0,(1-progress)*.8);c.drawImage(img,-w/2,-h/2,w,h);c.restore()
  }
 }
}

function escort(m,dt,W,top,span){
 const a=m.time*.64+.22*Math.sin(m.time*.93)
 const x=W*(.5+.132*Math.sin(a)),y=top+span*(.53+.215*Math.cos(m.time*.84))
 const r=Math.min(W*.192,Math.max(115,Math.min(204,W*.205)),span*.31)
 const near=Math.hypot(G.targetX-x,G.targetY-y)<=r
 const field=m.field??={sparks:[],nextRain:.32,burst:0}
 Object.assign(field,{x,y,r,active:near})
 if(dt>0){
  if(m.time>=field.nextRain){
   spawnEscortWave(field.burst++,m.score/m.total)
   field.nextRain=m.time+(m.score<5?1.56:m.score<11?1.32:1.12)
  }
  if(near){
   const last=Math.floor(m.score/4),before=m.score
   m.score=Math.min(m.total,m.score+dt)
   if(before<10&&m.score>=10){G.tip={text:'Escort fire boosted',until:performance.now()+1750};chime('shield')}
   m.streak=(m.streak||0)+dt
   if(Math.floor(m.score/4)>last){
    addScore(m.streak>=3.95?200:100,x,y-r)
    chime('rapid');m.flash=.32
   }
  }else m.streak=0
 }
 c.save()
 bubble(c,x,y,r,{time:m.time,hit:field.hit})
 c.save();c.translate(x,y)
 c.strokeStyle=near?'#66ffbe':'#ffd27f';c.lineWidth=near?5:3
 c.beginPath();c.arc(0,0,r+7,-Math.PI/2,-Math.PI/2+tau*m.score/m.total);c.stroke()
 if(near){
  const rim=c.createRadialGradient(0,0,r*.52,0,0,r)
  rim.addColorStop(0,'#43ffaf00');rim.addColorStop(1,'#34ff9e54')
  circle(0,0,r,rim,'#88ffca',2)
 }
 if(!near)label('JOIN',0,0,24,'#abffdd')
 c.restore()
 wingmen(m,field,dt,W)
 if(!near){
  const d=Math.atan2(G.targetY-y,G.targetX-x),t=m.time
  const offset=r+14+5*Math.sin(4*t)
  c.save();c.translate(x+offset*Math.cos(d),y+offset*Math.sin(d));c.rotate(d)
  c.lineWidth=5;c.strokeStyle='#8affe0';c.lineCap='round'
  c.beginPath();c.moveTo(17,-14);c.lineTo(1,0);c.lineTo(17,14);c.stroke();c.restore()
 }
 for(const p of field.sparks){
  p.age+=dt
  const f=Math.min(1,p.age/.42)
  c.globalAlpha=(1-f)**2;c.strokeStyle=p.col;c.lineWidth=3
  c.beginPath();c.moveTo(p.x+p.dx*f*.55,p.y+p.dy*f*.55);c.lineTo(p.x+p.dx*f,p.y+p.dy*f);c.stroke()
 }
 field.sparks=field.sparks.filter(p=>p.age<.42)
 c.restore()
}
export function runMission(dt){
 const m=G.mission
 if(!m||G.levelAdvancing||G.wreck||G.storyActive)return
 const W=canvas.width,H=canvas.height,k=m.world,top=Math.min(240,H*.3)
 // The station sits above the ability dial, so the two never overlap.
 const floor=k===3?Math.min(H-112,dialTop()-70):H-112,span=floor-top
 const dist=(x,y)=>Math.hypot(G.targetX-x,G.targetY-y)
 m.time+=dt;m.wait-=dt;m.flash=Math.max(0,(m.flash||0)-dt)
 c.save()
 if(k===5){
  escort(m,dt,W,top,span)
 }else{
  if(m.wait<=0&&dt>0){
   const fraction=.15+.7*((.22+m.serial++*.618)%1)
   const o={x:W*fraction,y:top,t:0,seed:m.serial}
   if(k===3){o.dest=W*(.5+.29*Math.sin(m.serial*2.4));o.x0=o.x}
   if(k===6){o.angle=m.serial*2.4}
   m.objects.push(o);m.wait=[0,2.6,3,2.4,2,0,2.8][k]
  }
  if(k===3)station(W*.5,floor,m)
  for(const o of m.objects){
   o.t+=dt
   if(k===1||k===4){
    if(o.lost){lostCrew(m,o,dt);continue}
    if(o.saved){savedCrew(m,o,dt);continue}
    o.y=top+o.t*span/6
    if(k===1){
     o.origin??=o.x
     const phase=o.seed*2.37
     o.x=Math.max(55,Math.min(W-55,o.origin+Math.min(72,W*.095)*(Math.sin(o.t*.92+phase)-Math.sin(phase))))
    }
    pickup(m,o)
    if(k===1){
     const shot=dt?G.laserPositions.findIndex(l=>!l.rocket&&Math.hypot(l.x-o.x,l.y-o.y)<40):-1
     if(shot>=0){const l=G.laserPositions.splice(shot,1)[0];crewHit(m,o,l);continue}
    }
    if(dt&&dist(o.x,o.y)<99)pass(m,o)
    if(o.y>H+45){
     o.done=true
     // An astronaut that drifts away is lost too: no points, the streak ends.
     if(k===1&&!o.lost){m.crewMissed=(m.crewMissed||0)+1;m.streak=0;G.popups.push({x:o.x,y:H-150,text:'MISSED',t:1.2,size:26,color:'#b9c6da',glow:'#5b6b88'})}
    }
   }else if(k===2){
    o.y=-30+(floor+30)*o.t/4.1
    const half=Math.max(98,W*.145)
    const end=G.targetY,prev=o.lastY??end
    const crossed=(o.prevRow??o.y)-prev<=0&&o.y>=end
    let impact=null
    for(let x=18;x<W;x+=47)if(Math.abs(x-o.x)>half+18){
     const y=o.y+6*Math.sin(x)
     circle(x,y,22,'#be411c','#ffb145',2)
     if(art.molten.naturalWidth)c.drawImage(art.molten,x-22,y-22,44,44)
     if(Math.hypot(x-G.targetX,y-end)<42)impact={x,y,radius:22,kind:'rock'}
    }
    o.lastY=end;o.prevRow=o.y
    const inside=Math.abs(G.targetX-o.x)<half
    c.save();c.lineJoin='round';c.lineCap='round'
    for(const s of [-1,1]){
     const x=o.x+s*(half-24)
     c.beginPath();c.moveTo(x+s*16,o.y-17);c.lineTo(x,o.y);c.lineTo(x+s*16,o.y+17)
     for(const [col,width] of [['#042318',11],['#53ee92',6],['#d4ffdf',2]]){
      c.strokeStyle=col;c.lineWidth=width;c.stroke()
     }
    }
    c.restore()
    if(dt&&(impact||(!inside&&crossed))){
      o.done=true;hurtRocket(25,impact||{x:G.targetX,y:o.y,radius:22,kind:"rock"})
    }else if(dt&&inside&&(crossed||Math.abs(o.y-end)<23))pass(m,o)
    if(o.y>H+32)o.done=true
   }else if(k===3){
    const f=o.t/4.8;o.x=o.x0*(1-f)+W*.5*f;o.y=top+span*f
    threat(o,W*.5,floor)
    const ix=G.laserPositions.findIndex(l=>Math.hypot(l.x-o.x,l.y-o.y)<55)
    if(dt&&ix>=0){G.laserPositions.splice(ix,1);pass(m,o)}
    else if(f>=1){o.done=true;m.integrity--;m.hurtAt=m.time;G.shake=Math.max(G.shake||0,12);createExplosion(W*.5,floor-10,60,22,60)
     G.popups.push({x:W*.5,y:floor-90,text:'STATION HIT',t:1.3,size:28,color:'#ff8a96',glow:'#ff2840'});if(m.integrity<=0){reset(m,'Station lost · Retry');break}}
   }else{
    // Falling in: slow at first, faster and smaller near the black hole.
    const center=G.well||{x:W/2,y:H*.4},f=Math.min(1,o.t/5.6),e=Math.pow(f,2.2)
    const a=o.angle+e*3.2
    o.x=center.x*e+(1-e)*W*(.5+.39*Math.cos(a));o.y=center.y*e+(1-e)*(top+span*(.5+.41*Math.sin(a)))
    beacon(o.x,o.y,o.t,Math.max(.15,1-.85*e))
    if(dt&&e<.9&&dist(o.x,o.y)<98)pass(m,o)
    if(e>=.97)o.done=true
   }
  }
  m.objects=m.objects.filter(o=>!o.done)
  if(k===4&&(m.remaining-=dt)<=0&&m.score<m.total)reset(m,'Time up · Retry')
 }
 c.restore()
 feedback(m,dt)
 if(m.score>=m.total&&!G.levelDone){
   G.levelDone=true
   // Every astronaut rescued without hitting any: a bonus.
   if(m.world===1&&!m.crewHits&&!m.crewMissed){addScore(750);unlock('careful');G.popups.push({x:canvas.width/2,y:canvas.height*.7,text:'CAREFUL PILOT  +750',t:2.6,size:38,color:'#b6fff6',glow:'#3fd8ff'})}
   const first=saveArtifact(m.world)
   if(first)G.artifactToast={text:m.artifact+' recovered',until:performance.now()+3500}
 }
}
// Mission goal, top right: the count you're working toward (or the escort
// time), plus a small line for what can make you fail (hull, time left).
export function missionHUD(){
 const m=G.mission,n=Math.floor(m.score)+'/'+m.total
 if(m.world===5){drawGoal('Escort: '+Math.ceil(Math.max(0,m.total-m.score)),'',!!m.flash);return}
 const sub=m.world===4?'TIME '+Math.ceil(m.remaining):''   // (Station hull: the bar under the station.)
 const warn=m.world===4&&m.remaining<=10
 drawGoal(m.unit+': '+n,sub,!!m.flash,warn)
}

// Things drawn after the rocks, so pickups are never hidden behind one.
export function drawLate(){
 const q=G.lateDraw;if(!q||!q.length)return
 G.lateDraw=[];c.save();for(const f of q)f();c.restore()
}
