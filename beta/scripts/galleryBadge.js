import {mountGalaxy} from '/space-game/beta/galaxy.js'
const still=window.matchMedia('(prefers-reduced-motion: reduce)')
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function layer(w,h){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el.getContext('2d')
}
function paint(){
  let seed=3872
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const sky=layer(880,168)
  sky.scale(2,2)
  sky.fillStyle='#060b21';sky.fillRect(0,0,440,84)
  for(const [x,y,col] of [[42,65,'#3262dc'],[118,0,'#692bd1'],[300,84,'#3e42ca'],[414,18,'#9031d5']]){
    for(let j=0;j<40;j++)glow(sky,x+rand()*94-47,y+rand()*38-19,10+rand()*40,col+'0c')
  }
  for(let j=0;j<128;j++){
    sky.fillStyle=j%6?'#98bfff66':'#f2fdffcc'
    const r=rand()*1.45
    sky.fillRect(rand()*440,rand()*84,r,r)
  }
  return sky.canvas
}
let layers
export function galleryBadge(c,x,y,w,label,now,opacity){
  const sky=layers??=paint()
  const t=still.matches?0:now/1000
  c.save();c.globalAlpha=opacity;c.translate(x-w/2,y);c.scale(w/440,w/440)
  c.beginPath()
  for(const [a,b] of [[0,-27],[15,-42],[425,-42],[440,-27],[440,27],[425,42],[15,42],[0,27]])c.lineTo(a,b)
  c.closePath()
  c.save();c.clip();c.drawImage(sky,0,-42,440,84)
  for(let j=0;j<12;j++){
    const sx=14+((j*133+t*1.7)%410),sy=29*Math.sin(13*j+1)
    glow(c,sx,sy,2.6+Math.sin(t+j),'#c9bfffbc')
  }

  c.font='22px "Arcade",monospace';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#fffaff';c.fillText(label,268,1,301)
  c.restore()
  const rim=c.createLinearGradient(0,0,440,0)
  rim.addColorStop(0,'#56ecff');rim.addColorStop(.52,'#93adff');rim.addColorStop(1,'#ed94ff')
  c.strokeStyle=rim;c.lineWidth=2.2;c.stroke()
  const glint=360+36*Math.sin(t*.65)
  glow(c,glint,-42,11,'#edacffad');glow(c,glint,-42,4,'#ffffff')
  c.restore()
}

let icon,lastBounds
export function placeGalaxy(canvas,rect,alpha){
  if(!rect||alpha<=0){if(icon)icon.hidden=true;return}
  if(!icon){
    icon=document.createElement('span')
    icon.setAttribute('aria-hidden','true')
    icon.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);aspect-ratio:1;z-index:1'
    canvas.parentNode.append(icon);mountGalaxy(icon)
  }
  const bounds=[rect.x,rect.y,rect.width,canvas.width,canvas.height].join(',')
  if(bounds!==lastBounds){
    icon.style.left=100*(rect.x-rect.width*152/440)/canvas.width+'%'
    icon.style.top=100*rect.y/canvas.height+'%'
    icon.style.width=100*rect.width/4.4/canvas.width+'%'
    lastBounds=bounds
  }
  icon.hidden=false
  if(icon.style.opacity!==String(alpha))icon.style.opacity=String(alpha)
}
