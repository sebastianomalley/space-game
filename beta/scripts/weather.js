// Atmospheric motion belongs to the equipped artwork, independent of level hazards.
import {fxImages,drawFx} from './art.js?v=202612200100'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const tau=2*Math.PI
const storms={
 4:[.43,.173,.26],5:[.748,.19,.285],11:[.63,.22,.15],13:[.41,.196,.2],15:[.57,.197,.23],
 21:[.29,.19,.18],22:[.64,.148,.19],23:[.38,.235,.17],24:[.48,.215,.23],25:[.52,.17,.25],
 33:[.47,.19,.23],35:[.54,.29,.23],38:[.47,.19,.21],40:[.51,.19,.23],41:[.53,.18,.22]
}
// Cache luminous pixels in each cloud bank, in artwork coordinates.
// The same pan and zoom as the background keep the glow locked to its branches.
const banks={
 15:[[.17,.193,.146,.04],[.46,.27,.119,.044],[.717,.323,.125,.052],[.839,.29,.123,.067]],
 21:[[.242,.093,.19,.046],[.55,.072,.176,.051],[.692,.14,.129,.082],[.875,.2,.143,.042]],
 22:[[.06,.139,.059,.062],[.192,.214,.105,.05],[.422,.27,.047,.042],[.758,.132,.148,.037],[.935,.168,.063,.076]],
 24:[[.34,.248,.121,.045],[.465,.306,.152,.045],[.768,.224,.081,.106],[.67,.092,.201,.038]],
 25:[[.193,.194,.151,.097],[.37,.102,.125,.083],[.741,.076,.184,.073],[.822,.193,.153,.104],[.558,.293,.189,.067],[.221,.315,.116,.077]],
 33:[[.233,.172,.195,.052],[.44,.222,.131,.069],[.75,.202,.164,.074],[.833,.306,.119,.047]],
 34:[[.448,.231,.099,.052],[.545,.25,.094,.053],[.46,.168,.107,.062],[.61,.29,.075,.046]],
 38:[[.243,.189,.131,.072],[.466,.153,.108,.096],[.633,.22,.147,.053],[.795,.179,.12,.061]],
 40:[[.21,.143,.132,.071],[.321,.273,.195,.07],[.682,.287,.155,.072],[.812,.182,.18,.093]],
 5:[[.22,.205,.16,.071],[.415,.293,.265,.087],[.525,.393,.147,.089],[.81,.423,.141,.09],[.933,.544,.089,.076]],
 4:[[.225,.18,.147,.063],[.555,.193,.22,.093],[.821,.24,.195,.079]]
}
const masks=new Map()
function buildMasks(img,id){
 const W=img.naturalWidth,H=img.naturalHeight
 const surface=(w,h)=>{
  const el=document.createElement('canvas');el.width=w;el.height=h
  return el.getContext('2d')
 }
 const src=surface(W,H)
 src.drawImage(img,0,0)
 const native=id>5
 const palette={15:'#ff630f',21:'#ff3283',22:'#ff669a',24:'#bf65ff',25:'#ff9252',33:'#45e7ff',34:'#ffc380',38:'#ffcd39',40:'#718cff'}
 const clamp=x=>Math.min(1,Math.max(0,x))
 return banks[id].map(([u,v,a,b])=>{
  const x=Math.floor((u-a)*W),y=Math.floor((v-b)*H)
  const w=Math.ceil(2*a*W),h=Math.ceil(2*b*H)
  const pixels=src.getImageData(x,y,w,h),d=pixels.data
  // Isolate bright ridges from smooth clouds and dark gaps.
  const lum=n=>.3*d[n]+.45*d[n+1]+.25*d[n+2]
  const luma=native?Float32Array.from({length:w*h},(_,i)=>lum(i*4)):null
  for(let i=0;i<d.length;i+=4){
   const n=i/4,r=d[i],g=d[i+1],blue=d[i+2]
   const edge=clamp((1-Math.hypot(2*(n%w)/w-1,2*Math.floor(n/w)/h-1))*3.6)
   if(native){
    const base=(luma[n-4]+luma[n+4]+luma[n-w*4]+luma[n+w*4])*.25
    const strength=clamp((luma[n]-base+5)/55)*clamp((luma[n]-38)/98)
    const peak=Math.max(1,r,g,blue)
    d[i]=255*r/peak;d[i+1]=255*g/peak;d[i+2]=255*blue/peak
    d[i+3]=255*edge*strength*(id===25?.82:.68)
    continue
   }
   const violet=clamp((r-g+3)/31)*clamp((blue-g-6)/52)
   const light=clamp((r-54)/135)*clamp((blue-90)/105)
   d[i]=182;d[i+1]=69;d[i+2]=254;d[i+3]=255*edge*violet*light
  }
  const core=surface(w,h),glow=surface(w,h)
  core.putImageData(pixels,0,0)
  glow.shadowColor=palette[id]||'#ab36ff';glow.shadowBlur=21
  glow.drawImage(core.canvas,0,0)
  glow.shadowBlur=7;glow.globalAlpha=.66;glow.drawImage(core.canvas,0,0)
  core.globalCompositeOperation='source-in'
  core.fillStyle='#140b32';core.fillRect(0,0,w,h)
  return {dim:core.canvas,img:glow.canvas,x:x/W,y:y/H,w:w/W,h:h/H}
 })
}
function illuminate(c,img,id,x,y,w,h,t){
 if(!masks.has(id))masks.set(id,buildMasks(img,id))
 c.save();c.globalCompositeOperation='lighter'
 masks.get(id).forEach((m,i)=>{
  // A continuous swell with two smaller ripples. Offset adjacent banks
  // and keep each one moving through the troughs without a frame-random flash.
  const phase=t*tau/1.85-i*1.29
  const energy=.5+.335*Math.sin(phase)+.105*Math.sin(phase*3+.6)+.06*Math.sin(phase*4+i)
  const left=x+m.x*w,top=y+m.y*h,width=m.w*w,height=m.h*h
  c.globalCompositeOperation='source-over'
  c.globalAlpha=.78*(1-energy)**2
  c.drawImage(m.dim,left,top,width,height)
  c.globalCompositeOperation='lighter'
  c.globalAlpha=.94*energy**1.6
  c.drawImage(m.img,left,top,width,height)
 })
 c.restore()
}
function spiral(c,t,r,warm){
 c.save();c.scale(1,.58)
 for(let i=0;i<36;i++){
  const a=t*(.39+.055*(i%5))+i*2.399,rad=r*(.16+.77*((i*17)%37)/37)
  const alpha=.19+.11*Math.sin(i*4.1+t*.7)
  const x=rad*Math.cos(a),y=rad*Math.sin(a)
  const g=c.createLinearGradient(x,y,rad*Math.cos(a+.81),rad*Math.sin(a+.81))
  const rgb=warm?'255,166,72':'137,209,255'
  for(let [s,f] of [[0,0],[.48,alpha],[1,0]])g.addColorStop(s,'rgba('+rgb+','+f+')')
  c.strokeStyle=g;c.lineWidth=(.008+.007*(i%4))*r;c.beginPath()
  for(let k=0;k<=16;k++){
   const b=a+k*.051,d=rad*(1-k*.009)
   c.lineTo(d*Math.cos(b),d*Math.sin(b))
  }
  c.stroke()
 }
 c.restore()
}
export function atmosphere(c,img,x,y,w,h,t){
 if(reduce.matches)return
 const id=Number(img.src?.match(/artwork\/(\d+)\.webp/)?.[1])
 if(id<=5)return   // World 1: the new paintings move in nearEarth.js, and are plain stills without it.
 const config=storms[id];if(!config){if(banks[id])illuminate(c,img,id,x,y,w,h,t);return}
 const [u,v,size]=config,r=w*size
 c.save();c.translate(x+w*u,y+h*v);c.globalCompositeOperation='lighter'
 const electric=id===4||id===5||id===15,nebula=id>=21
 if(nebula||electric){
  for(let j=0;j<3;j++){
   const a=t*.215+j*tau/3
   drawFx(c,nebula?fxImages.gas:fxImages.storm,r*Math.cos(a)*.83,r*.45*Math.sin(a),r*2.45,a*.62,.163+.063*Math.cos(a*3+j))
  }
 }
 if([5,11,13,15,24,35].includes(id))spiral(c,t,r,id===11||id===13||id===15||id===24)
 c.restore()
 if(banks[id])illuminate(c,img,id,x,y,w,h,t)
}
