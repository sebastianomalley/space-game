import {atlas} from '/space-game/beta/atlas.js'
import {canvas,ctx as c} from './canvas.js?v=202612181800'
import {G} from './state.js?v=202612181800'
import {shipImages} from './art.js?v=202612181800'
import {planet,loadPlanet} from '/space-game/beta/planets.js'
atlas.forEach((d,i)=>loadPlanet(i))
const ease=n=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n)}
function text(s,x,y,size,color,max){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
 c.font='bold '+size+'px sans-serif';c.fillText(s,x,y,max)
}
function line(points,color,width){
 c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
 c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.stroke()
}
function dot(x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()
}
export function journey(){
 const W=canvas.width,H=canvas.height,now=performance.now(),b=G.celebration
 if(b&&!b.final&&G.currentLevel%5===0&&G.currentLevel<30){
  const t=(now-b.t0)/1000-2.5
  if(t<=0)return
  const k=G.currentLevel/5,a=atlas[k],s=Math.min(W/720,H/670,1.6)
  c.save();c.globalAlpha=ease(t/.28)
  c.fillStyle='#020614f7';c.fillRect(0,0,W,H)
  c.translate(W/2,H/2);c.scale(s,s)
  const pts=[[-224,-104],[0,-132],[224,-88],[224,88],[0,132],[-224,104]]
  text(atlas[k-1].name.toUpperCase()+'  ✓',0,-237,28,'#b2e8ff',670)
  line(pts,'#233452',5)
  const f=ease((t-.3)/1.55),[x,y]=pts[k-1],[u,v]=pts[k],mx=x+(u-x)*f,my=y+(v-y)*f
  line([...pts.slice(0,k),[mx,my]],a.color,5)
  // The new world lights up when the ship arrives: a pop, a flash and two
  // rings of light.
  const reach=t-1.85,open=reach>0
  pts.forEach(([x,y],i)=>{
   const lit=i<k||(i===k&&open),pop=i===k&&open?1+.28*Math.sin(Math.min(1,reach/.55)*Math.PI):1
   const r=(i===k?48:37)*pop,tile=planet(i,!lit)
   c.save()
   if(lit){
    const glow=c.createRadialGradient(x,y,r*.6,x,y,r*1.9)
    glow.addColorStop(0,atlas[i].color+'77');glow.addColorStop(1,atlas[i].color+'00')
    c.fillStyle=glow;c.fillRect(x-r*2,y-r*2,r*4,r*4)
   }
   dot(x,y,r+3,lit?atlas[i].color:'#3a4866')
   if(tile)c.drawImage(tile,x-r,y-r,r*2,r*2);else dot(x,y,r,'#0a1731')
   if(i===k&&open&&reach<.5){c.globalAlpha*=1-reach/.5;dot(x,y,r,'#ffffff')}
   c.restore()
   // Worlds not reached yet carry a lock (the new world's lock lifts off as it opens).
   const lift=i===k?Math.min(1,Math.max(0,reach/.4)):0
   if(i>k||(i===k&&lift<1)){
    c.save();c.translate(x,y-lift*24);c.globalAlpha*=(1-lift)*.92;c.scale(r/34,r/34)
    c.strokeStyle='#d7e2f3';c.fillStyle='#d7e2f3';c.lineWidth=3.4
    c.beginPath();c.arc(0,-4,6.5,Math.PI,0);c.lineTo(6.5,2);c.moveTo(-6.5,2);c.lineTo(-6.5,-4);c.stroke()
    c.beginPath();c.roundRect(-10,0,20,15,3);c.fill();c.restore()
   }
   if(i===k&&open)for(const [delay,width] of [[0,4],[.22,2.5]]){
    const f=(reach-delay)/1.1
    if(f<=0||f>=1)continue
    c.save();c.globalAlpha*=1-f;c.strokeStyle=atlas[i].color;c.lineWidth=width
    c.beginPath();c.arc(x,y,r*(1+1.6*ease(f)),0,2*Math.PI);c.stroke();c.restore()
   }
   c.save();c.globalAlpha*=lit?1:.6
   text(atlas[i].name,x,y+(i<3?-68:68),24,lit?'white':'#9aa8c2',204);c.restore()
  })
  const img=shipImages[k-1]
  if(img.naturalWidth){
   c.translate(mx,my);c.rotate(Math.atan2(v-y,u-x)+Math.PI/2)
   c.drawImage(img,-28,-33,56,66);c.rotate(-Math.atan2(v-y,u-x)-Math.PI/2);c.translate(-mx,-my)
  }
  c.save();c.globalAlpha*=open?ease(reach/.45):0;c.translate(0,open?14*(1-ease(reach/.45)):0)
  text('UNLOCKED  ·  '+a.name.toUpperCase(),0,245,34,a.color,670)
  text('SPACE GALLERY  ·  LEVELS '+(k*5-4)+'–'+(k*5)+' OPEN',0,290,24,'#dcf6ff',660);c.restore();c.restore()
 }else if(G.routeStart&&!G.storyActive&&!b){
  const t=(now-G.routeStart)/1000
  if(t>=1.65){G.routeStart=0;return}
  const k=Math.floor((G.currentLevel-1)/5),d=atlas[k],n=(G.currentLevel-1)%5
  const s=Math.min(W/720,H/640,1.4)
  c.save();c.translate(W/2,H*.22);c.scale(s,s);c.globalAlpha=ease(t/.16)*ease((1.65-t)/.36)
  c.fillStyle='#04091beb';c.beginPath();c.roundRect(-304,-63,608,126,20);c.fill()
  text(d.name.toUpperCase()+'  ·  LEVEL '+(G.currentLevel-1)+' CLEAR',0,-29,26,d.color,564)
  const x=-232+116*(n-1+ease((t-.18)/.88))
  line([[-232,24],[232,24]],'#48536a',5);line([[-232,24],[x,24]],d.color,5)
  for(let i=0;i<5;i++){
   dot(-232+i*116,24,22,i<n?d.color:'#303f61')
   text(i<n?'✓':String(k*5+i+1),-232+i*116,24,23,i<n?'#030817':'white',39)
  }
  dot(x,51,5,'white');c.restore()
 }
}
