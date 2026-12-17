// Smooth light distribution across a pair of logarithmic spiral arms.
// Build once. The inclined disc turns around a stationary luminous nucleus.
let texture
function build(){
  const surface=document.createElement('canvas')
  surface.width=surface.height=160
  const c=surface.getContext('2d'),pixels=c.createImageData(160,160)
  for(let i=0;i<160*160;i++){
    const x=(i%160-79.5)/80,y=(Math.floor(i/160)-79.5)/80
    const r=Math.hypot(x,y),theta=Math.atan2(y,x)
    const phase=2*(theta-3.65*Math.log(1+5*r))
    const arm=Math.pow(.5+.5*Math.cos(phase),3.2)
    const dust=Math.pow(.5+.5*Math.cos(phase-.96),6)
    const fade=Math.min(1,Math.max(0,(1-r)/.29))
    const blue=Math.min(1,Math.max(0,(r-.24)*1.7))
    const core=Math.exp(-32*r*r)
    const light=arm*(.92+.08*Math.cos(5*theta+17*r))
    pixels.data.set([102+light*150-blue*141+core*110,
      59+light*89+blue*32+core*131,201+light*47+blue*35+core*45,
      255*fade*fade*(.23+.69*light+.18*dust+core)],i*4)
  }
  c.putImageData(pixels,0,0)
  return surface
}
// A separate composited layer keeps the arms moving between game frames.
export function mountGalaxy(host){
  texture??=build()
  const tilt=document.createElement('span'),arms=document.createElement('img')
  tilt.style.cssText='position:absolute;inset:0;transform:rotate(-26deg) scaleY(.57);pointer-events:none'
  arms.alt=''
  arms.src=texture.toDataURL()
  arms.style.cssText='display:block;width:100%;height:100%;will-change:transform;transform-origin:50% 50%'
  tilt.append(arms)
  const core=document.createElement('span')
  core.style.cssText='position:absolute;inset:0;background:radial-gradient(circle closest-side,#fff 0%,#fff4de 6%,#ffb5cbd9 16%,#ff89c400 42%);pointer-events:none'
  host.append(tilt,core)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const spin=arms.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:32000,iterations:Infinity,easing:'linear'})
  function sync(){if(motion.matches)spin.pause();else spin.play()}
  motion.addEventListener('change',sync);sync()
}
