import {atlas} from '/space-game/beta/atlas.js'
import {G} from './state.js?v=202612140703'
import {ctx as c,canvas} from './canvas.js?v=202612140703'
import {chime} from './sfx.js?v=202612140703'
export function charge(laser,boss=false){
 const now=performance.now()
 if(laser.special||G.charge>=1||now<(G.nextCharge||0)||G.paused||G.levelAdvancing)return
 if(boss){
  if(now<(G.nextBossMark||0))return
  G.nextBossMark=now+1000
 }
 G.charge=Math.min(20,Math.round((G.charge||0)*20)+1)/20
}
function button(){
 const w=Math.min(285,canvas.width*.35),h=Math.max(74,46*(G.viewScale||1))
 return {w,h,x:canvas.width-w-24,y:canvas.height-h-32}
}
export function activate(releaseNow,x,y){
 const b=button()
 if(x!==undefined&&(x<b.x||y<b.y||x>b.x+b.w||y>b.y+b.h))return false
 if(!G.gameStarted||G.coach||G.paused||G.storyActive||G.levelAdvancing||G.celebration||G.wreck||G.isGameOver||G.gameOverFlag||G.galleryOpen||G.victoryScreenActive||G.initials)return false
 if(!(G.charge>=1)){
  G.tip={text:'20 marks · Destroy targets or hit a boss',until:performance.now()+2300}
  return true
 }
 releaseNow()
 if(G.charge>=1)G.tip={text:'Wait for a target',until:performance.now()+1400}
 return true
}
export function release(speed,damage,hit){
 if(!(G.charge>=1))return
 const k=G.shipMark,def=atlas[k-1],x=G.targetX,y=G.targetY-40
 const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const start={x,y},rays=[]
 const visible=a=>a.y>=0&&a.y<canvas.height&&a.x>=0&&a.x<=canvas.width
 const targets=G.asteroids.filter(a=>!a.isDestroyed&&visible(a)).sort((a,b)=>near(start,a)-near(start,b))
 const boss=G.bossAsteroid?.bodies?.find(b=>b.alive&&visible(b))
 const incoming=[...(G.enemyShots||[]),...(G.bossProjectiles||[])]
 if(!targets.length&&!boss&&!incoming.length)return
 if((k===3||k===5)&&!boss&&!targets.length)return
 G.charge=0;G.nextCharge=performance.now()+3500;chime('surge')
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
export function signatureHUD(dt){
 if(G.storyActive||G.celebration||G.wreck||G.levelAdvancing)return
 const def=atlas[G.shipMark-1],W=canvas.width,H=canvas.height
 if(!def)return
 if(G.mission?.world===5){
  const {w,h,x,y}=button()
  c.save();c.fillStyle='#051429d9';c.beginPath();c.roundRect(x,y,w,h,15);c.fill()
  c.textAlign='center';c.textBaseline='middle';c.font='bold 22px sans-serif';c.fillStyle='#ffdb9a'
  c.fillText('LASERS JAMMED',x+w/2,y+h*.31,w-14)
  c.fillStyle='#e4fcff';c.fillText(G.mission.field?.active?(G.mission.score>=10?'Escort boost':'Escorts online'):'Call escorts',x+w/2,y+h*.7,w-14);c.restore()
  return
 }
 if(G.special)paint(G.special,dt,W,H)
 c.save()
 const {w,h,x,y}=button(),ready=G.charge>=1
 c.globalAlpha=ready?1:.68
 c.fillStyle=ready?'#102a40':'#030b20dd'
 c.beginPath();c.roundRect(x,y,w,h,16);c.fill()
 if(ready){c.strokeStyle=def.color;c.lineWidth=3;c.stroke()}
 c.textAlign='center';c.textBaseline='middle'
 c.font='bold 24px sans-serif';c.fillStyle=ready?def.color:'#e3ecfa'
 c.fillText(def.ability,x+w/2,y+h*.29,w-14)
 c.font='bold 22px sans-serif'
 c.fillText(ready?(G.touchMode?'TAP ANYWHERE':'USE · SHIFT'):(G.chill>0?'SLOW · '+G.chill.toFixed(1)+'s':Math.round((G.charge||0)*20)+' / 20'),x+w/2,y+h*.66,w-12)
 if(!ready){c.fillStyle='#344156';c.fillRect(x+12,y+h-10,w-24,4);c.fillStyle=def.color;c.fillRect(x+12,y+h-10,(w-24)*(G.charge||0),4)}
 c.restore()
}
