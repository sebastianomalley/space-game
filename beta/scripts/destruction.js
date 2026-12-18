import {G} from './state.js?v=202612190200'
import {canvas,ctx,pixelScale} from './canvas.js?v=202612190200'
import {shipImage,shipMark,shipSize} from './ship.js?v=202612190200'
import {playImpact} from './impact.js'
import {wreck} from '/space-game/beta/plasma.js?v=202612190200'

export function destroyShip(final){
 if(G.wreck||G.isGameOver)return
 G.wreck={x:G.targetX,y:G.targetY,img:shipImage(),mark:shipMark(),...shipSize(),final,age:0}
 G.safeUntil=Infinity
 G.respawnAt=null
 try{playImpact(final,G.gameMusic)}catch{}
}

// Hold the last frame without the ship. Simulation and control resume together.
export function drawLoss(dt,finish){
 const d=G.wreck
 if(!d.frame){
  d.frame=document.createElement('canvas')
  // Copy the screen at full sharpness (it's drawn back at game size).
  d.frame.width=Math.round(canvas.width*pixelScale());d.frame.height=Math.round(canvas.height*pixelScale())
  d.frame.getContext('2d').drawImage(canvas,0,0)
  canvas.style.transform='';G.shake=0;G.hurtFlash=0
 }else{
  ctx.drawImage(d.frame,0,0,canvas.width,canvas.height)
  d.age+=dt/60
 }
 const duration=d.final?1.38:.70
 if(d.age<duration){
  ctx.save()
  ctx.fillStyle='rgba(0,3,14,'+(d.final?Math.min(.74,d.age):.22*Math.sin(Math.PI*d.age/duration))+')'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.scale(canvas.width/d.frame.width,canvas.height/d.frame.height)
  wreck(ctx,d,d.age);ctx.restore()
  return
 }
 G.wreck=null
 if(d.final){finish();return}
 G.targetX=G.prevShipX=canvas.width/2;G.targetY=canvas.height/2
 G.shipTilt=0;G.targetVisible=true;G.rocketFrozen=false
 G.respawnAt=performance.now();G.safeUntil=G.respawnAt+1500
}
