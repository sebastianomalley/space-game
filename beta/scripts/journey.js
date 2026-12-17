import {atlas} from '/space-game/beta/atlas.js'
import {canvas,ctx as c} from './canvas.js?v=202612140703'
import {G} from './state.js?v=202612140703'
import {shipImages} from './art.js?v=202612140703'
const photos=atlas.map((d,i)=>{const img=new Image();img.src='/space-game/beta/artwork/'+(5*i+1)+'.webp';return img})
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
  pts.forEach(([x,y],i)=>{
   const r=i===k?46:35,img=photos[i]
   c.save();c.globalAlpha*=i>k?.46:1
   dot(x,y,r+4,i<=k?atlas[i].color:'#465475')
   dot(x,y,r,'#0a1731')
   if(img.naturalWidth){
    const d=Math.min(img.naturalHeight,img.naturalWidth)
    c.save();c.clip();c.drawImage(img,(img.naturalWidth-d)/2,(img.naturalHeight-d)/2,d,d,x-r,y-r,r*2,r*2);c.restore()
   }
   text(atlas[i].name,x,y+(i<3?-65:65),24,'white',204);c.restore()
  })
  const img=shipImages[k-1]
  if(img.naturalWidth){
   c.translate(mx,my);c.rotate(Math.atan2(v-y,u-x)+Math.PI/2)
   c.drawImage(img,-28,-33,56,66);c.rotate(-Math.atan2(v-y,u-x)-Math.PI/2);c.translate(-mx,-my)
  }
  text('UNLOCKED  ·  '+a.name.toUpperCase(),0,245,34,a.color,670)
  text('SPACE GALLERY  ·  LEVELS '+(k*5-4)+'–'+k+' OPEN',0,290,24,'#dcf6ff',660);c.restore()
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
