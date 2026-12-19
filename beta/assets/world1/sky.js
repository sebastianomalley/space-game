// Canvas 2D. No timers, DOM writes or game-state changes.
(function(root){
const {sin,cos,exp,PI}=Math, bell=x=>exp(-x*x)
const frames=[null,[1.84,-.125,.49],[1.59,.06,.65],[1.49,.125,.71],[1.64,.14,.52],[1.47,.071,.86]]
async function load(level,folder='art/',loader=async path=>{let img=new Image();img.src=path;await img.decode();return img}){
 const [zoom,top,focus]=frames[level], lamps=[1,4,5].includes(level)
 let keys=[level,'cloud0','cloud1']
 if(lamps)for(let k=0;k<4;k++)keys.push('light'+level+'-'+k)
 if(level===1)keys.push('veil0')
 if(level===2)keys.push('sun')
 if(level===3)keys.push('moon','veil0','veil1','veil2')
 if(level===5)keys.push('storm')
 const tex={}
 await Promise.all(keys.map(async key=>tex[key]=await loader(folder+key+(key===level?'.webp':'.png'))))
 const stars=Array.from({length:86},(_,i)=>[(i*.618034)%1,(i*.73123%1)*[0,.15,.136,.22,.156,.102][level],.36+.56*(i*.412%1)])
 return function draw(c,w,h,seconds,{quality=2,steer=0}={}){
 let t=quality?seconds:0, drift=.007*sin(.19*t)-.009*Math.max(-1,Math.min(1,quality?steer:0))
 // All motion in a 540 x 960 display coordinate system. Preserve circular details.
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip()
 let scale=Math.max(w/540,h/960)
 c.translate((w-540*scale)/2,(h-960*scale)*.21);c.scale(scale,scale)
 c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle='#000000';c.fillRect(0,0,540,960)
 let X=540*((1-zoom)*focus+drift),Y=960*(top+.009*sin(t*.24))
 let px=x=>X+540*zoom*x,py=y=>Y+960*zoom*y
 function put(key,x,y,w,h,a=1,angle=0){c.save();c.globalAlpha=Math.min(1,Math.max(0,a));c.translate(x,y);if(angle)c.rotate(angle);c.drawImage(tex[key],-w/2,-h/2,w,h);c.restore()}
 put(level,px(.5),py(.5),540*zoom,960*zoom)
 c.globalCompositeOperation='lighter'
 c.fillStyle='#bddeff'
 for(let [x,y,r] of stars){c.globalAlpha=(.27+.13*sin(t*.71+60*x))*r;c.beginPath();c.arc((x+drift*.16)*540,y*960,r,0,2*PI);c.fill()}
 c.globalAlpha=1
 if(level===3)put('moon',415+3*sin(t*.11),120+2*sin(t*.18),38,38,.93)
 if(level===1||level===3){
 const polar=level===3
 for(let k=0;k<(polar&&quality===2?3:1);k++){
 let u=t*(.52+k*.14)+2*k
 put('veil'+k,polar?252+63*sin(u):254+12*sin(u),polar?292+22*k+16*cos(u):447+6*cos(u)+Y,polar?750:536,polar?293:109,(polar?.37:.39)+.105*sin(u*2),polar?-.29+.05*sin(u):.34)
 }}
 if(level===2){
 let x=px(.676),y=py(.18)
 put('sun',x,y,354,354,.56+.24*sin(t*1.12),t*.055)
 put('sun',x,y,640,22,.38+.17*sin(t*1.12))
 }
 if(level===5){
 c.save();c.translate(px(.734),py(.195));c.rotate(.18);c.scale(1,.54)
 c.globalCompositeOperation='source-over'
 put('storm',0,0,585,585,.44,-.17*t)
 c.globalCompositeOperation='lighter'
 if(quality===2)put('storm',0,0,348,348,.15,-.29*t)
 c.restore()
 }
 let flash=0
 if(lamps)for(let k=0;k<4;k++){
 let dt=(t+1.74*k)%5.7-.94
 let amount=level===1?.29+.22*sin(t*(1.18+.32*k)+k*4):.04+.54*bell(dt*6)+.29*bell((dt-.24)*9)+.04*sin(3*t+k)
 flash=Math.max(flash,amount)
 put('light'+level+'-'+k,px(.5),py(.5*800/1251),540*zoom,960*zoom*800/1251,amount)
 }
 let storm=level>=4
 for(let k=0;k<(quality===2?2:1);k++){
 let u=t*(.23+.08*k)+3*k
 put(storm?'cloud1':'cloud0',256+104*sin(u),[0,518,456,641,372,552][level]+83*k+24*cos(u),886,282+43*k,(storm?.115+.12*flash:.105)+.04*sin(2*u),level===3?-.31:.19)
 }
 c.globalCompositeOperation='source-over'
 const shade=c.createRadialGradient(level===3?474:165,250,196,level===3?474:165,250,766)
 shade.addColorStop(0,'rgba(0,3,11,0)');shade.addColorStop(.49,'rgba(0,3,11,.28)');shade.addColorStop(1,'rgba(0,3,11,.93)')
 c.fillStyle=shade;c.fillRect(0,0,540,960)
 const hud=c.createLinearGradient(0,0,0,121);hud.addColorStop(0,'rgba(0,2,9,.51)');hud.addColorStop(1,'rgba(0,2,9,0)')
 c.fillStyle=hud;c.fillRect(0,0,540,121);c.restore()
 }
}
root.StarhaltSky={load}
})(globalThis)
