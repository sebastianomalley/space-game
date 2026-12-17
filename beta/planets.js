// Round planet portraits for the world maps (the Flight Deck's World Map and
// the in-game map after each boss). Each one is cut from the brightest part
// of one of that world's paintings, brightened a little, shaded like a
// sphere and given a rim of light in the world's color. Locked worlds get a
// gray, dimmer copy (still clearly a planet, just not lit up yet).
import {atlas} from './atlas.js'

// [painting, center x, center y, width of the cut] (fractions of the painting's width).
const crops=[[2,.6,.3,.78],[7,.55,.3,.72],[11,.62,.3,.78],[16,.33,.38,.8],[21,.5,.42,.82],[26,.5,.42,.8]]
const SIZE=256,tau=2*Math.PI
const tiles={},waiting={}

function paint(img,i){
  const [,u,v,s]=crops[i],w=img.naturalWidth,side=w*s,S=SIZE
  const c=document.createElement('canvas');c.width=c.height=S
  const g=c.getContext('2d')
  g.save();g.beginPath();g.arc(S/2,S/2,S/2-2,0,tau);g.clip()
  g.fillStyle='#050a18';g.fillRect(0,0,S,S)
  const cut=()=>g.drawImage(img,u*w-side/2,v*w-side/2,side,side,0,0,S,S)
  cut()
  g.globalCompositeOperation='lighter';g.globalAlpha=.3;cut()   // A little brighter.
  g.globalCompositeOperation='source-over';g.globalAlpha=1
  // Sphere shading: lit from the upper left, darker toward the edge.
  const shade=g.createRadialGradient(S*.34,S*.3,S*.05,S*.5,S*.5,S*.52)
  shade.addColorStop(0,'rgba(255,255,255,.16)');shade.addColorStop(.5,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,3,14,.66)')
  g.fillStyle=shade;g.fillRect(0,0,S,S)
  g.restore()
  // Rim light in the world's color, and a thin bright edge.
  const color=atlas[i].color
  g.lineCap='round'
  g.lineWidth=S*.035;g.strokeStyle=color+'d0';g.beginPath();g.arc(S/2,S/2,S/2-S*.035,Math.PI*.95,Math.PI*1.75);g.stroke()
  g.lineWidth=S*.012;g.strokeStyle='#ffffffb0';g.beginPath();g.arc(S/2,S/2,S/2-S*.03,Math.PI*1.1,Math.PI*1.55);g.stroke()
  g.lineWidth=2;g.strokeStyle=color+'80';g.beginPath();g.arc(S/2,S/2,S/2-2,0,tau);g.stroke()
  // The locked copy: gray and dimmer.
  const l=document.createElement('canvas');l.width=l.height=S
  const lg=l.getContext('2d');lg.drawImage(c,0,0)
  const px=lg.getImageData(0,0,S,S),d=px.data
  for(let k=0;k<d.length;k+=4){
    const y=.3*d[k]+.55*d[k+1]+.15*d[k+2]
    for(let j=0;j<3;j++)d[k+j]=(y*.8+d[k+j]*.2)*.62
  }
  lg.putImageData(px,0,0)
  tiles[i]={open:c,locked:l}
}

// Ready-made portrait (or null while it's still loading).
export function planet(i,locked=false){
  if(!tiles[i])loadPlanet(i)
  return tiles[i]?(locked?tiles[i].locked:tiles[i].open):null
}
export function loadPlanet(i){
  if(tiles[i])return Promise.resolve(tiles[i])
  return waiting[i]??=new Promise(done=>{
    const img=new Image()
    img.onload=()=>{try{paint(img,i)}catch(e){}done(tiles[i])}
    img.onerror=()=>done(null)
    img.src='/space-game/beta/artwork/'+crops[i][0]+'.webp'
  })
}
