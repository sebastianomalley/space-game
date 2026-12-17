import {shipImages,art} from './art.js?v=202612140703'
import {bubble,engines} from '/space-game/beta/plasma.js'
import {hurtRocket,spawnEscortWave} from './asteroids.js?v=202612140703'
import {atlas} from '/space-game/beta/atlas.js'
import {G} from './state.js?v=202612140703'
import {canvas,ctx as c} from './canvas.js?v=202612140703'
import {chime} from './sfx.js?v=202612140703'
import {addScore,saveArtifact} from './progress.js?v=202612140703'
const tau=2*Math.PI
export function beginMission(level,endless){
 const def=atlas.find(a=>a.level===level)
 G.mission=(!endless&&def)?{...def,score:0,time:0,wait:.8,objects:[],remaining:35,integrity:3,serial:0}:null
 if(G.mission?.world===5)G.laserPositions=[]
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
function gem(x,y,r,col,t=0){
 c.save();c.translate(x,y)
 const warm=col==='#ffda76',dark=warm?'#972346':'#17258c',mid=warm?'#ff762c':'#118ed4'
 const soft=c.createRadialGradient(0,0,0,0,0,r*1.9)
 soft.addColorStop(0,col+'aa');soft.addColorStop(.6,col+'42');soft.addColorStop(1,col+'00')
 c.fillStyle=soft;c.fillRect(-2*r,-2*r,4*r,4*r)
 c.rotate(.12*Math.sin(2.6*t));c.scale(r,r)
 const phase=Math.sin(t*2.5),w=.79+.1*Math.cos(t*2.5)
 const pts=[[0,-1],[w*.78,-.55],[w,.13],[0,1],[-w,.13],[-w*.78,-.55]]
 function facet(p,color){
  c.beginPath();for(const q of p)c.lineTo(...q);c.closePath();c.fillStyle=color;c.fill()
 }
 const center=[phase*.25,-.06]
 facet(pts,dark)
 for(let i=0;i<6;i++)facet([center,pts[i],pts[(i+1)%6]],['#fff',col,mid,dark,mid,col][i])
 facet([pts[0],pts[1],center],warm?'#fff2ba':'#aeffff')
 facet([pts[4],[0,1],center],warm?'#ffb643':'#52e9ff')
 facet([[0,-.61],[.36,-.18],[phase*.1,.55],[-.36,-.18]],'#ffffff7a')
 c.beginPath();for(const q of pts)c.lineTo(...q);c.closePath();c.strokeStyle='#f6ffff';c.lineWidth=.04;c.stroke()
 for(let i=0;i<3;i++){
  const a=t*2.1+i*tau/3
  const size=.07+.15*Math.pow(.5+.5*Math.cos(a*3.7),4)
  c.save();c.translate(Math.cos(a)*1.13,Math.sin(a)*.96)
  facet([[0,-size*1.6],[size*.24,-size*.22],[size,0],[size*.24,size*.22],[0,size*1.6],[-size*.24,size*.22],[-size,0],[-size*.24,-size*.22]],'#fff');c.restore()
 }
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
 if(m.world!==1){gem(x,y,43,m.color,o.t);return}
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
function station(x,y){
 c.fillStyle='#79cfff';c.fillRect(x-85,y-3,170,6)
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const left=x+s*(38+19*i)-8;c.fillStyle='#184591';c.fillRect(left,y-18,16,36);c.strokeStyle='#8bddff';c.lineWidth=2;c.strokeRect(left,y-18,16,36)
 }
 circle(x,y,26,'#8299bb','#fff');circle(x,y,16,'#182963','#82eaff')
}
function pass(m,o){
 if([2,4,6].includes(m.world))m.reward={x:o.x,y:o.y,age:0,color:m.world===2?'#75ffac':m.color}
 o.done=true;m.score++;m.flash=.3;chime('rapid');if(m.score<=(m.best||0))return;m.best=m.score;addScore(75,o.x,o.y)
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
 const W=canvas.width,H=canvas.height,k=m.world,top=Math.min(240,H*.3),floor=H-112,span=floor-top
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
  if(k===3)station(W*.5,floor)
  for(const o of m.objects){
   o.t+=dt
   if(k===1||k===4){
    o.y=top+o.t*span/6
    if(k===1){
     o.origin??=o.x
     const phase=o.seed*2.37
     o.x=Math.max(55,Math.min(W-55,o.origin+Math.min(48,W*.065)*(Math.sin(o.t*.92+phase)-Math.sin(phase))))
    }
    pickup(m,o)
    if(dt&&dist(o.x,o.y)<99)pass(m,o)
    if(o.y>H+45)o.done=true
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
    circle(o.x,o.y,36,'#ff392b','#fff',3)
    label('!',o.x,o.y,40)
    const ix=G.laserPositions.findIndex(l=>Math.hypot(l.x-o.x,l.y-o.y)<55)
    if(dt&&ix>=0){G.laserPositions.splice(ix,1);pass(m,o)}
    else if(f>=1){o.done=true;m.integrity--;if(m.integrity<=0){reset(m,'Station lost · Retry');break}}
   }else{
    const center=G.well||{x:W/2,y:H*.4},f=Math.min(1,o.t/5.6)
    const a=o.angle+f*1.5
    o.x=center.x*f+(1-f)*W*(.5+.39*Math.cos(a));o.y=center.y*f+(1-f)*(top+span*(.5+.41*Math.sin(a)))
    gem(o.x,o.y,43,m.color,o.t)
    if(dt&&f<.95&&dist(o.x,o.y)<98)pass(m,o)
    if(f>=.95)o.done=true
   }
  }
  m.objects=m.objects.filter(o=>!o.done)
  if(k===4&&(m.remaining-=dt)<=0&&m.score<m.total)reset(m,'Time up · Retry')
 }
 c.restore()
 feedback(m,dt)
 if(m.score>=m.total&&!G.levelDone){
   G.levelDone=true
   const first=saveArtifact(m.world)
   if(first)G.artifactToast={text:m.artifact+' recovered',until:performance.now()+3500}
 }
}
export function missionHUD(){
 const m=G.mission,W=canvas.width
 c.save()
 if(m.world===5){
  const inside=m.field?.active,color=inside?'#84ffcb':'#ffda91',n=Math.ceil(Math.max(0,m.total-m.score))
  c.fillStyle='#030d1dd9';c.beginPath();c.roundRect(W*.05,79,W*.9,59,19);c.fill()
  label((inside?'Escort ':'Hold ')+n+'s',W*.24,110,Math.min(34,W/28),color)
  label(inside?'SHIELDS ON':'JOIN SHIELD',W*.74,110,Math.min(32,W/32),color)
  c.restore();return
 }
 const right=m.world===4?Math.ceil(m.remaining)+'s':m.world===3?'Hull '+m.integrity+'/3':m.mission
 const size=Math.min(34,W/30)
 label(m.unit+' '+Math.floor(m.score)+'/'+m.total,W*.24,110,size,m.flash?'white':m.color)
 label(right,W*.75,110,Math.min(size,W*.43/(right.length*.75)),m.field?.active?'#70ffad':m.color)
 c.restore()
}
