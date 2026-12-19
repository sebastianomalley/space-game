// Engine style chosen in the Store (null = each ship's own color).
export let engineColor=null
export const setEngineColor=c=>{engineColor=c||null}
const tau=2*Math.PI,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const colors=['#46dfff','#ff9326','#3c92ff','#49ffe5','#be60ff','#ffc453','#82e6cd','#ffc45a','#c98cff','#ff8a45','#ff8f70','#6fa6ff']
let events=[],lastDamage=-10
const clock=()=>performance.now()/1000
function light(c,x,y,r,color){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
export function nozzle(w,h,m,tilt,side){
 const a=Math.min(1,Math.abs(tilt)/.32)
 const off=[.136,.116,.091,.113,.109,.105,.12,.147,.142,.14,.125,.14][m-1],end=[.465,.47,.425,.412,.428,.37,.455,.475,.475,.48,.47,.475][m-1]
 return [side*w*off*(1-a*(tilt*side>0?.5:.06)),h*end]
}
export function engines(c,x,y,w,h,m,tilt=0,boost=0,fault=null){
 const t=clock(),color=engineColor||colors[m-1]
 for(const side of [-1,1]){
  const [ox,oy]=nozzle(w,h,m,tilt,side)
  const power=fault?.side===side?fault.scale:1
  c.save();c.translate(x+ox,y+oy)
  c.globalAlpha*=Math.sqrt(power)
  let L=power*h*(.32+boost*.44)*(1+(reduce?0:.075*Math.sin(44*t+side)+.05*Math.sin(t*67)))
  c.globalCompositeOperation='lighter';light(c,0,3,h*.14,color)
  for(let [k,col] of [[.062,color],[.028,'#ffffff']]){
   let d=h*k,g=c.createLinearGradient(0,0,0,L);g.addColorStop(0,col);g.addColorStop(.42,col+'ae');g.addColorStop(1,color+'00')
   c.fillStyle=g;c.beginPath();c.moveTo(-d,-2);c.quadraticCurveTo(-d*.8,L*.38,-tilt*L*.45,L);c.quadraticCurveTo(d*.8,L*.38,d,-2);c.fill();L*=.75
  }
  c.restore()
 }
}
export function collision(x,y,obj,protectedHit,kind='rock'){
 const angle=obj?Math.atan2(obj.y-y,obj.x-x):-Math.PI/2
 events.push({start:clock(),angle,kind,protectedHit,x:obj?.x??x,y:obj?.y??y})
 events=events.slice(-9)
 if(!protectedHit&&kind!=='boss')lastDamage=clock()
}
export function bursts(c,x,y,r,active){
 const t=clock();events=events.filter(e=>t-e.start<1.1)
 for(const e of events){
  const age=t-e.start,boss=e.kind==='boss',s=e.protectedHit
  if(s&&!active&&age<.83){c.save();c.globalAlpha=Math.min(1,(.83-age)/.42);bubble(c,x,y,r);c.restore()}
  const X=s?x+r*Math.cos(e.angle):e.x,Y=s?y+r*Math.sin(e.angle):e.y
  c.save();c.translate(X,Y)
  if(s){
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.max(0,1-age/.38);
   light(c,0,0,68+age*175,'#ff8a20');light(c,0,0,34,'#fff5ce');c.restore()
  }
  if(boss){
   for(let j=0;j<6;j++){let u=age-j*.09;if(u>=0&&u<.52){c.globalAlpha=1-u/.52;light(c,Math.cos(j*4)*j*16,Math.sin(j*4)*j*14,95+u*185,'#ff8a28')}}
  }
  c.globalAlpha=Math.max(0,1-age/.72)
  if(s||boss){c.strokeStyle=s?'#abffff':'#ffc566';c.lineWidth=3;c.beginPath();c.arc(0,0,5+age*(boss?450:90),0,tau);c.stroke();light(c,0,0,60,s?'#56ffff':'#fff3ba')}
  if(!s&&!boss){c.restore();continue}
  for(let k=0;k<(reduce?4:boss?42:28);k++){
   let a=k*2.4,d=age*(65+(k*71)%204)*(boss?2:1)
   c.save();c.translate(d*Math.cos(a),d*Math.sin(a));c.rotate(k+age*7);if(s)c.scale(2,2)
   c.fillStyle=k%3===0?'#ffcb67':e.kind==='metal'?'#c8d8f2':e.kind==='ice'?'#77eaff':'#ae897a'
   c.beginPath();c.moveTo(-4,-2);c.lineTo(k%6+2,-4);c.lineTo(3,3);c.lineTo(-2,4);c.fill();c.restore()
  }c.restore()
 }
 if(t-lastDamage<1&&!reduce){c.save();for(let j=0;j<8;j++){let f=(t*1.7+j/8)%1;c.globalAlpha=(1-f)*(1-t+lastDamage);light(c,x+12+Math.sin(j*5)*f*22,y+r*.6+f*104,14+f*26,'#b9a8a3')}c.restore()}
}
export function bubble(c,cx,y,radius,field){const time=field?.time??clock(),hit=field?field.hit:events.filter(e=>e.protectedHit).at(-1),h=time-(hit?.start??-10),glow=(...args)=>light(c,...args),disk=(x,y,r,g)=>{c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 const r=245+2*Math.sin(time*3), pulse=.5+.5*Math.sin(time*2.7), flash=Math.max(0,1-h/.85),angle=hit?.angle??-.85
 c.save();c.translate(cx,y);c.scale(radius/245,radius/245)
 function arc(rad,a,b,width,color){c.beginPath();c.arc(0,0,rad,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 const film=c.createRadialGradient(0,0,0,0,0,r+17)
 ;[[0,'#80dfff09'],[.58,'#99cbff10'],[.76,'#b49bff20'],[.86,'#4188ff46'],[.91,'#48eaff59'],[.93,'#bafcff99'],[.946,'#33baff32'],[1,'#108aff00']].forEach(([x,col])=>film.addColorStop(x,col))
 disk(0,0,r+17,film)
 c.save();c.beginPath();c.arc(0,0,r-1,0,tau);c.clip()
 const x=r*Math.cos(angle),z=r*Math.sin(angle)
 for(let j=-11;j<=11;j++)for(let k=-12;k<=12;k++){
 let u=j*24,v=(k+(j%2)*.5)*27.713,d=Math.hypot(u,v)
 if(d>r+16)continue
 let energy=flash*Math.max(0,1-Math.hypot(u-x,v-z)/250)
 let edge=Math.max(0,(d-r+47)/60)*(.15+.85*Math.pow(Math.cos(Math.atan2(v,u)+2.35),6))
 if(edge+energy<.025)continue
 c.beginPath();for(let m=0;m<6;m++)c.lineTo(u+16*Math.cos(m*tau/6),v+16*Math.sin(m*tau/6))
 c.closePath();c.lineWidth=1.3+energy*8;c.strokeStyle='rgba(153,252,255,'+Math.min(1,edge*.55+energy)+')';c.stroke()
 if(energy){c.fillStyle='rgba(72,225,255,'+energy*.65+')';c.fill()}
 }
 c.rotate(.045*Math.sin(time*1.6));c.globalAlpha=.35+.12*pulse
 c.beginPath();c.moveTo(-215,-34);c.bezierCurveTo(-196,-171,-60,-231,61,-209);c.bezierCurveTo(-55,-218,-175,-146,-215,-34);c.fillStyle='#d7ffff';c.fill()
 c.restore()
 arc(r,0,tau,5,'#15cbff80');arc(r,0,tau,1.9,'#b7ffff')
 for(let a of [-2.32,.82]){let b=a+.18*Math.sin(time*1.4);arc(r-3,b-.24,b+.24,2,'#ffffffbb');c.globalAlpha=.53+.25*pulse;glow(Math.cos(b)*(r-4),Math.sin(b)*(r-4),42,'#c8ffff')}
 if(flash){c.globalAlpha=flash;glow(x,z,115,'#aaffff');arc(r,angle-h,angle+h,6,'white');c.translate(x,z);arc(12+h*150,0,tau,3,'#aeffff')}
 c.restore()
}

let relic=Number(new URLSearchParams(location.search).get('relic'))
export function trial(g,drop,width){
 if(!relic)return
 let now=performance.now()
 if([1,4,6].includes(relic))drop(width*(relic===4 ? .76 : .24),Math.max(0,g.targetY-210),'shield')
 if([2,5,6].includes(relic))g.rapidUntil=now+10000
 if([3,5].includes(relic))g.spreadUntil=now+10000
 relic=0
}

const tunnel=Array.from({length:320},(_,i)=>[i*2.39996,(i*.41421356+i*i*.01337)%1,.7+(i%9)*.06])
export function jump(c,W,H,img,mark,endHeight,t){
 const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
 const up=smooth(t/.32),down=smooth((t-.59)/.41),speed=up*(1-down),exit=smooth((t-.61)/.36)
 const x=W/2,y=H*(.42-.13*up+.26*down)
 c.save()
 c.fillStyle='rgba(1,3,18,'+(1-exit)+')';c.fillRect(0,0,W,H)
 if(!reduce){
  c.globalCompositeOperation='lighter'
  c.globalAlpha=(1-exit)*(.24+.7*speed)
  light(c,x,H*.29,W*.55,'#143c99')
  for(let [a,start,k] of tunnel){
   const z=(start+k*(t*.25+2.3*(t*t*(3-2*t))))%1
   const d=.04+z*z,tail=d*(1+.84*speed)+.004
   let dx=Math.cos(a)*W*.77,dy=Math.sin(a)*H*.88
   c.globalAlpha=(1-exit)*z;c.strokeStyle=k>1.09?'#ba97ff':k>.88?'#97faff':'#fff'
   c.lineWidth=1+3*z*speed;c.beginPath();c.moveTo(x+dx*d,H*.29+dy*d);c.lineTo(x+dx*tail,H*.29+dy*tail);c.stroke()
  }
  c.globalAlpha=.68*Math.exp(-(((t-.65)/.047)**2));light(c,x,H*.29,Math.max(W,H),'#cfffff')
 }
 c.restore()
 const big=Math.min(H*.26,300),h=big*(1-up)+endHeight*(.61*up+.39*down),w=h*img.naturalWidth/img.naturalHeight
 // The ship tips its nose forward as it punches into the jump, and levels
 // back out as it arrives in the new level (the same foreshortening as the
 // ending's victory lap, without the roll).
 const tip=reduce?0:smooth(t/.3)*(1-smooth((t-.62)/.34))
 if(w){
  const dh=h*Math.cos(tip*.82),dw=w*(1+.22*tip)
  engines(c,x,y,dw,dh,mark,0,speed*1.8)
  if(tip<.01)c.drawImage(img,x-w/2,y-h/2,w,h)
  else c.drawImage(pitched(img,tip),0,0,DECK,Math.round(DECK*Math.cos(tip*.82)),x-dw/2,y-dh/2,dw,dh)
 }
}

// The ship drawn tipped forward by p (0 = flat, 1 = fully tipped): each row
// of the picture is narrowed toward the nose and squeezed in height, so the
// nose seems to drop away and the tail to come toward you.
const DECK=640
let deck=null
function pitched(img,p){
 p=Math.round(p*50)/50
 if(!deck){deck=document.createElement('canvas');deck.width=deck.height=DECK}
 if(deck.img===img&&deck.p===p)return deck
 deck.img=img;deck.p=p
 const g=deck.getContext('2d'),depth=.248*p,height=Math.round(DECK*Math.cos(p*.82)),step=2
 g.clearRect(0,0,DECK,DECK)
 for(let row=0;row<height;row+=step){
  const v=row/height,scale=(1-depth+2*depth*v)/(1+depth)
  const src=v*(1+depth)/(1-depth+2*depth*v)
  g.drawImage(img,0,src*img.naturalHeight,img.naturalWidth,img.naturalHeight/height*step*1.3,
   DECK/2*(1-scale),row,DECK*scale,step)
 }
 return deck
}

// The player's ship tipped forward by p over horizon skies (its own cache,
// apart from the warp's): a canvas holding just the tipped picture.
let shipDeck=null
export function tippedShip(img,p){
 p=Math.round(p*50)/50
 if(shipDeck&&shipDeck.img===img&&shipDeck.p===p)return shipDeck
 const src=pitched(img,p),height=Math.round(DECK*Math.cos(p*.82))
 shipDeck??=document.createElement('canvas');shipDeck.width=DECK;shipDeck.height=height
 shipDeck.getContext('2d').clearRect(0,0,DECK,height);shipDeck.getContext('2d').drawImage(src,0,0,DECK,height,0,0,DECK,height)
 shipDeck.img=img;shipDeck.p=p;deck.img=null   // (The warp's cache is reused, so mark it stale.)
 return shipDeck
}

// Each clear emits from the ship's position at that instant.
let clearPulse
const timings={level:1,boss:1.22,final:1.68}
export function launchSpiral(x,y,mark,kind='level'){
 clearPulse={x,y,mark,kind,start:clock()}
 // Native feedback is optional. Unsupported web views remain silent.
 if(reduce)return
 try{
  const h=globalThis.Capacitor?.Plugins?.Haptics
  if(h?.impact)Promise.resolve(h.impact({style:kind==='level'?'LIGHT':'MEDIUM'})).catch(()=>{})
  else globalThis.navigator?.vibrate?.(kind==='level'?12:20)
 }catch{}
}

// Draw each curved ribbon once per layer, then rotate it around the launch point.
function ribbons(c,t,range,color,count,direction,weight){
 if(t<=0||t>=1)return
 const head=range*t,tail=Math.max(0,t-.32),angle=direction*3.55
 const opacity=Math.min(1,t*12,(1-t)*3)
 const steps=24
 c.save()
 for(const [scale,alpha,ink] of [[2.6,.14,color],[1,.78,color],[.31,.96,'#ffffff']]){
  c.beginPath()
  for(let arm=0;arm<count;arm++){
   for(let i=0;i<=2*steps+1;i++){
    const side=i<=steps?1:-1
    const f=(side===1?i:2*steps+1-i)/steps
    const u=tail+(t-tail)*f,a=u*angle,r=range*u
    const width=side*scale*weight*f*f*Math.min(1,r/50)
    const x=r*Math.cos(a)-width*Math.sin(a),y=r*Math.sin(a)+width*Math.cos(a)
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y)
   }
   c.closePath();c.rotate(tau/count)
  }
  c.fillStyle=ink;c.globalAlpha=alpha*opacity;c.fill()
 }
 c.globalAlpha=opacity
 for(let k=0;k<count;k++){
  const a=t*angle
  light(c,head*Math.cos(a),head*Math.sin(a),weight*3,color)
  c.rotate(tau/count)
 }
 c.restore()
}
export function drawSpiral(c){
 if(!clearPulse)return
 const {x,y,mark,kind,start}=clearPulse,age=clock()-start
 if(age>=timings[kind]){clearPulse=null;return}
 const boss=kind!=='level',final=kind==='final',color=colors[mark-1]
 const edge=Math.hypot(Math.max(x,c.canvas.width-x),Math.max(y,c.canvas.height-y))
 const unit=Math.min(c.canvas.width,c.canvas.height),size=Math.max(.65,Math.min(1.45,unit/720))
 const charge=boss?.15:.105,t=Math.max(0,(age-charge)/(timings[kind]-charge))
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
 c.globalAlpha=reduce?.45*(1-t):Math.min(1,age/charge)*Math.exp(-t*7)
 light(c,0,0,(boss?245:172)*size,color)
 if(!reduce&&t>0){
  const radius=(boss?.86:.63)*unit
  for(let i=0;i<(final?3:boss?2:1);i++){
   const u=(t-i*.105)*1.55
   if(u<=0||u>=1)continue
   const r=radius*u*(2-u)
   c.beginPath();c.arc(0,0,r,0,tau)
   c.strokeStyle=i===1?'#fff5c0':color;c.lineWidth=14*size;c.globalAlpha=.14*(1-u)**2;c.stroke()
   c.lineWidth=2.2*size;c.globalAlpha=.76*(1-u)**2;c.stroke()
  }
  ribbons(c,t*(final?1.65:1.2),edge,color,boss?10:8,1,(boss?7:5)*size)
  if(final)ribbons(c,(t-.23)*1.5,edge,'#fff0ab',8,-1,5*size)
  for(let i=0;i<(final?72:boss?44:24);i++){
   const u=(t-(i%7)*.029)*1.25
   if(u<=0||u>=1)continue
   const r=unit*(.11+.36*((i*37)%53)/53)*u*(2-u)
   const a=i*2.39996+u*.68
   c.globalAlpha=Math.sin(Math.PI*u)*(1-u)
   light(c,r*Math.cos(a),r*Math.sin(a),size*(4+i%6),i%3===0?'#ffffff':color)
  }
 }
 c.restore()
}

// Image fragments are clipped from the active Mark, retaining its paint and silhouette.
export function wreck(c,d,t){
 const {img,x,y,w,h,mark,final}=d, color=colors[mark-1]
 const u=Math.max(0,t-.075),duration=final?1.38:.70
 const fade=Math.max(0,1-u/(duration-.075))
 c.save();c.translate(x,y)
 if(t<.075&&img.naturalWidth){
  c.drawImage(img,-w/2,-h/2,w,h)
  c.globalCompositeOperation='lighter';c.globalAlpha=reduce?.24:.87
  light(c,0,0,h*.84,'#ffffff')
  c.restore();return
 }
 const size=h*(final?1.28:.88)
 // Cut along the wing roots and engine mounts of each hull.
 if(!reduce&&img.naturalWidth){
  const root=[.285,.30,.344,.33,.333,.338,.333,.31,.32,.31][mark-1]   // (7 and 8: the World Packs' ships.)
  const shoulder=[.49,.44,.40,.33,.39,.32,.36,.40,.38,.40][mark-1]
  const seam=[[root,shoulder],[root+.051,.57],[root+.014,.61],[root,.73],[root-.012,1]]
  const mirror=pts=>pts.map(([a,b])=>[1-a,b])
  const wing=[[0,0],[root,0],...seam,[0,1]]
  const engine=[[root+.014,.61],[.463,.655],[.5,.79],[.5,1],[root-.012,1],[root,.73]]
  const core=[[root,0],[1-root,0],...mirror(seam.slice(0,3)),[.537,.655],[.5,.79],[.463,.655],...seam.slice(0,3).reverse()]
  const drift=(1-Math.exp(-u*3.6))*(final?1.25:1)
  const opacity=Math.min(1,fade*3.4)
  function part(points,px,py,vx,vy,spin,roll){
   c.save()
   c.translate((px-.5)*w+h*vx*drift,(py-.5)*h+h*vy*drift)
   c.rotate(spin*u)
   // Keep a broad face visible through the flash, then roll into a silver edge.
   c.scale(1,.72+.28*Math.cos(roll*u))
   c.translate(-px*w,-py*h)
   c.beginPath()
   for(const [a,b] of points)c.lineTo(a*w,b*h)
   c.closePath();c.clip()
   c.globalAlpha=opacity
   c.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,0,0,w,h)
   c.restore()
  }
  part(wing,.19,.62,-1.05,-.30,-2.6,6)
  part(mirror(wing),.81,.62,1.04,-.13,2.1,5)
  part(engine,.39,.80,-.52,.85,4.1,8)
  part(mirror(engine),.61,.80,.63,.75,-3.25,6)
  part(core,.50,.38,.12,-1.04,1.85,4)
  // Thin torn strips of hull with a dark underside, paint and a polished lip.
  for(let i=0;i<10;i++){
   const angle=i*2.4+.29,r=h*(.58+(i%4)*.31)*drift
   c.save();c.translate(Math.cos(angle)*r,Math.sin(angle)*r)
   c.rotate(angle+u*(i%2?5:-6));c.scale(h/140,h/140)
   const l=9+i%5*2,b=1+2*Math.abs(Math.cos(11*u+i))
   c.globalAlpha=opacity
   c.beginPath();c.moveTo(-l/2,-b);c.lineTo(l*.55,-b*.65);c.lineTo(l*.25,b);c.lineTo(-l*.6,b*.5);c.closePath()
   const metal=c.createLinearGradient(0,-b,0,b)
   for(const [stop,ink] of [[0,'#f6ffff'],[.25,'#adc2d6'],[.4,color],[.64,'#455268'],[1,'#151b28']])metal.addColorStop(stop,ink)
   c.fillStyle=metal;c.fill();c.restore()
  }
 }
 c.globalCompositeOperation='lighter'
 c.globalAlpha=fade*(reduce?.4:Math.exp(-u*7))
 light(c,0,0,size*(.55+u),color)
 if(!reduce){
  for(let i=0;i<(final?9:5);i++){
   const f=(u-i*.029)/.33
   if(f<0||f>=1)continue
   const r=i===0?0:size*(.13+.25*f),a=i*2.4
   c.globalAlpha=(1-f)**1.4
   light(c,Math.cos(a)*r,Math.sin(a)*r,size*(.36+.32*f),'#ff631d')
   light(c,Math.cos(a)*r,Math.sin(a)*r,size*.26,'#fff4c9')
  }
  c.globalAlpha=fade**3;c.strokeStyle=color;c.lineWidth=h*.023
  c.beginPath();c.arc(0,0,size*(.1+1.6*(1-fade)),0,tau);c.stroke()
  for(let i=0;i<(final?48:24);i++){
   let a=i*2.39996,r=size*(.4+(i*37%51)/22)*(1-Math.exp(-u*3))
   c.globalAlpha=fade*(.65+.35*Math.sin(i+t*31))
   c.strokeStyle=[color,'#ff9b45','#fff4cc'][i%3];c.lineWidth=h*.014
   const dx=Math.cos(a),dy=Math.sin(a)
   c.beginPath();c.moveTo(dx*r,dy*r);c.lineTo(dx*(r+h*.12*fade),dy*(r+h*.12*fade));c.stroke()
  }
 }
 c.restore()
}
export function shimmer(c,x,y,h,t,mark){
 if(t>=1.5)return
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
 c.globalAlpha=Math.min(.75,(1.5-t)*2)*(reduce?.3:1)
 light(c,0,0,h*.82,colors[mark-1])
 if(!reduce){
  const r=h*(.64+.05*Math.sin(12*t))
  c.strokeStyle='#bafaff';c.lineWidth=h*.016
  for(let j=0;j<4;j++){const a=j*tau/4+t*4;c.beginPath();c.arc(0,0,r,a,a+.72);c.stroke()}
 }
 c.restore()
}
export function lossCue(final){
 try{
  if(!reduce){
   const h=globalThis.Capacitor?.Plugins?.Haptics
   if(h?.impact)Promise.resolve(h.impact({style:final?'HEAVY':'MEDIUM'})).catch(()=>{})
   else globalThis.navigator?.vibrate?.(final?42:24)
  }
 }catch{}
}
