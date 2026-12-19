import {G} from './state.js?v=202612192300'
import {maxRocketHealth} from './config.js?v=202612192300'
import {engineSound} from './sfx.js?v=202612192300'
import {nozzle} from '/space-game/beta/plasma.js?v=202612192300'

const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
// Independent from combat RNG so cosmetic sparks can't alter spawning.
let seed=139
function rand(){return (seed=seed*16807%2147483647)/2147483647}
export function registerImpact(obj){
 if(G.wreck||G.rocketHealth<=0||G.rocketHealth>=maxRocketHealth)return
 const dx=(obj?.x??G.targetX)-G.targetX,now=performance.now()
 const d=G.engineDamage??={side:1,cloud:[],time:0,last:now,nextSpark:0,nextSmoke:0,nextSound:0}
 if(Math.abs(dx)>2)d.side=Math.sign(dx)
 d.burst=reduced?2:9
 if(!G.paused&&now>=(d.nextImpact||0)){engineSound('impact');d.nextImpact=now+140}
}
export function startRepair(){
 const d=G.engineDamage
 if(d){d.repair=0;d.burst=0}
}
function puff(c,x,y,r,col,alpha){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(.48,col+'aa');g.addColorStop(1,col+'00')
 c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
export function damageTrail(c,w,h,mark){
 const d=G.engineDamage
 if(!d||G.wreck||G.isGameOver)return
 const now=performance.now(),dt=G.paused?0:Math.min(.05,Math.max(0,(now-d.last)/1000))
 d.last=now;d.time+=dt
 const t=d.time,repair=d.repair!=null
 if(repair){
  if(d.repair<.65&&d.repair+dt>=.65)engineSound('repair')
  d.repair+=dt
  if(d.repair>=1.9){G.engineDamage=null;return}
 }
 const hp=G.rocketHealth/maxRocketHealth
 const stage=hp<.25?4:hp<.5?3:hp<.75?2:1
 const strength=repair?Math.max(0,1-d.repair/.95):1
 const [ox,oy]=nozzle(w,h,mark,G.shipTilt||0,d.side)
 const x=G.targetX+ox,y=G.targetY+oy
 const push=(spark)=>{
  if(d.cloud.length>=80)d.cloud.shift()
  d.cloud.push({spark,x,y,age:0,life:spark?.14+rand()*.28:.58+rand()*.51,
   vx:(rand()-.5)*(spark?236:49)+d.side*15,vy:spark?90+rand()*206:77+rand()*80,
   r:8+rand()*11,phase:rand()*6.28})
 }
 if(dt>0&&strength>0){
  while(d.burst>0){push(true);d.burst--}
  if(t>=d.nextSpark&&!repair){push(true);d.nextSpark=t+(.7+rand())*[0,.57,.32,.145,.075][stage]*(reduced?3:1)}
  if(stage>=2&&t>=d.nextSmoke){
   push(false);d.nextSmoke=t+[0,0,.13,.054,.036][stage]*(reduced?2:1)
  }
  if(stage===4&&!repair&&t>=d.nextSound){engineSound('sputter');d.cut=t+.15;d.nextSound=t+1.15+rand()*.8}
 }
 c.save()
 d.cloud=d.cloud.filter(p=>{
  p.age+=dt
  if(p.age>=p.life)return false
  const f=p.age/p.life
  p.x+=dt*(p.vx+(p.spark?0:Math.sin(f*7+p.phase)*25));p.y+=dt*p.vy
  if(p.spark){
   c.globalCompositeOperation='lighter';c.globalAlpha=1-f*f;c.strokeStyle=f<.36?'#fff4a7':'#ff7e30'
   c.lineWidth=2.6*(1-f)+.6;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);c.stroke()
  }else{
   c.globalCompositeOperation='source-over'
   const alpha=(1-f)**1.45*strength
   const r=p.r*(.52+f*1.85)
   puff(c,p.x,p.y,r*1.28,'#151923',alpha*.89)
   puff(c,p.x-r*.23,p.y-r*.15,r,p.phase>3?'#a5a6ac':'#7a8392',alpha*.69)
  }
  return true
 })
 c.globalCompositeOperation='lighter'
 const cut=d.cut>t
 if(stage>=3&&strength){
  puff(c,x,y,h*.16,'#ff5015',strength*(.58+.18*Math.sin(26*t)))
  if(stage===4&&!cut){
   const l=h*(.15+.055*Math.sin(t*38)+.03*Math.sin(t*17))
   puff(c,x,y+6,12,'#ffa639',strength)
   c.globalAlpha=.85*strength;c.fillStyle='#ff721a';c.beginPath();c.moveTo(x-6,y)
   c.quadraticCurveTo(x-4,y+l*.75,x+4*Math.sin(28*t),y+l);c.lineTo(x+6,y);c.fill()
  }
 }
 c.restore()
 const scale=cut?.025:1-[0,0,.36,.56,.72][stage]*(.8+.2*Math.sin(t*30))
 return {side:d.side,scale:1-strength*(1-scale)}
}
export function repairSweep(c,w,h){
 const t=G.engineDamage?.repair
 if(t==null||t<.34||t>1.75)return
 const f=(t-.34)/1.41,alpha=Math.sin(Math.PI*f)
 const x=G.targetX,y=G.targetY+h*(.55-f*1.1)
 c.save();c.globalCompositeOperation='lighter'
 const g=c.createLinearGradient(x-w*.62,0,x+w*.62,0)
 g.addColorStop(0,'#57ffe000');g.addColorStop(.5,'#caffff');g.addColorStop(1,'#57ffe000')
 c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(x-w*.62,y-2,w*1.24,4)
 c.globalAlpha=.22*alpha;c.fillRect(x-w*.56,y-7,w*1.12,18)
 for(let i=-3;i<=3;i++)puff(c,x+i*w*.11,y+Math.sin(i*5+f*13)*6,5,'#56ffe9',alpha)
 c.restore()
}
