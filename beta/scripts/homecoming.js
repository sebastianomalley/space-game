const smooth = (t,a,b) => {
  const v = Math.max(0, Math.min(1,(t-a)/(b-a)));
  return v*v*(3-2*v);
};
const stars = Array.from({length:490}, (_,i)=>({
  angle:i*2.399963, depth:Math.random(), size:Math.random()**3
}));
function halo(c,x,y,r,stops) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  for (const [p,color] of stops) g.addColorStop(p,color);
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
}
// Feather the black video matte before compositing, even on WebKit
// where direct video draws can bypass additive blending.
let plate, lastSource, lastFrame;
function orbitalPlate(src){
  const frame=src.decodedFrame??src.currentTime??0;
  if(src===lastSource && frame===lastFrame)return plate;
  if(!plate){
    plate=document.createElement('canvas');
    plate.width=plate.height=1200;
  }
  const g=plate.getContext('2d');
  g.globalCompositeOperation='copy';
  g.drawImage(src,0,0,1200,1200);
  const mask=g.createLinearGradient(0,0,0,336);
  mask.addColorStop(0,'transparent');
  mask.addColorStop(.45,'transparent');
  mask.addColorStop(1,'black');
  g.globalCompositeOperation='destination-in';
  g.fillStyle=mask;g.fillRect(0,0,1200,1200);
  lastSource=src;lastFrame=frame;
  return plate;
}
// Keep the sun pinned to the filmed horizon as the camera rolls.
export function paintEarth(c,t,film,still,drift=0,steering=0) {
  const {width:w,height:h}=c.canvas,m=Math.min(w,h),cx=w*.5;
  const warp=smooth(t,0,1.3)*(1-smooth(t,2.05,3.65));
  const reveal=smooth(t,2.18,3.4), entered=smooth(t,2.4,6.9);
  // Keep the apparent radius constant once we reach orbit. Pan the
  // entire projected view, including its sun and star occlusion mask.
  const end=smooth(t,8.4,11.8);
  const roll=.042*(1-entered)-.012*steering;
  const side=Math.max(h*1.12,w*1.52)*(1+.23*entered);
  const horizon=h*(.56-.255*entered+.226*end);
  const shift=w*(.034+.056*(1-entered)-.070*steering);
  c.save();
  c.fillStyle='#020717';c.fillRect(0,0,w,h);
  halo(c,cx,h*.42,w*.95,[[0,'#0c2040'],[.53,'#060e20'],[1,'#01041000']]);
  if(film&&t<2.31)passWorlds(c,t,w,h);
  const travel=.035*drift+.015*t+2.55*smooth(t,0,3.5);
  c.lineCap='round';
  for(const star of stars){
    const d=(star.depth+travel)%1,k=d*d,rad=k*Math.hypot(w,h)*.62;
    const u=Math.cos(star.angle+roll),v=Math.sin(star.angle+roll);
    const x=cx+u*rad-w*.009*steering,y=h*.43+v*rad;
    if(x<0||x>w||y<0||y>h)continue;
    const dx=(x-cx)*Math.cos(roll)+(y-horizon)*Math.sin(roll)-shift;
    const dy=(y-horizon)*Math.cos(roll)-(x-cx)*Math.sin(roll);
    c.globalAlpha=(.4+.59*star.size)*Math.min(1,d*5)*(1-reveal*smooth(dy-.86*dx*dx/side,-.06*side,0));
    c.strokeStyle=star.size>.65?'#fffbdf':'#a6dfff';
    c.lineWidth=(.65+star.size*1.65)*(1+warp*k*1.3);
    const tail=1+warp*rad*.36;
    c.beginPath();c.moveTo(x,y);c.lineTo(x-u*tail,y-v*tail);c.stroke();
  }
  c.globalAlpha=1;
  if(reveal>0){
    c.save();c.translate(cx,horizon);c.rotate(roll);
    c.globalAlpha=reveal*.86;c.globalCompositeOperation='lighter';
    const src=film.readyState>=2&&!film.paused?film:still;
    if(src===film||still.naturalWidth)c.drawImage(orbitalPlate(src),shift-side*.5,-side*.3,side,side);
    c.globalAlpha=reveal;const sx=shift+.066*side,sy=.00375*side-.014*m*smooth(t,3.4,7.1);
    c.translate(sx,sy);
    halo(c,0,0,m*.46,[[0,'#fff'],[.05,'#fff7ce'],[.14,'#ffba64dc'],[.4,'#ff762c45'],[1,'#ff721900']]);
    c.scale(1,.027);
    halo(c,0,0,m*.65,[[0,'#fff'],[.28,'#ffbd7480'],[1,'#ffce7300']]);
    c.restore();
  }
  const flash=smooth(t,2.15,2.68)*(1-smooth(t,2.68,3.65));
  if(flash>0){c.globalAlpha=.85*flash;halo(c,cx,h*.43,h*.87,[[0,'#fff'],[.22,'#c5f5ff'],[.8,'#3681e95a'],[1,'#070d3900']]);}
  c.restore();
}

// The return trip reuses the campaign skies. Feather their boundaries
// once so no rectangular image edges enter the star tunnel.
const route=[];
export function preloadRoute(){
  if(route.length)return;
  for(const id of [26,21,16,11,7]){
    const img=new Image(),i=route.push(null)-1;
    img.onload=()=>{
      const tile=document.createElement('canvas');tile.width=640;tile.height=480;
      const g=tile.getContext('2d');
      g.drawImage(img,0,0,640,640*img.height/img.width);
      g.globalCompositeOperation='destination-in';
      g.translate(320,240);g.scale(320,240);
      const mask=g.createRadialGradient(0,0,0,0,0,1);
      mask.addColorStop(0,'black');mask.addColorStop(.54,'black');mask.addColorStop(1,'transparent');
      g.fillStyle=mask;g.fillRect(-1,-1,2,2);
      route[i]=tile;
    };
    img.src='/space-game/beta/artwork/'+id+'.webp';
  }
}
function passWorlds(c,t,w,h){
  c.save();
  for(let i=0;i<route.length;i++){
    const u=(t-.385*i)/.76;
    if(!route[i]||u<0||u>1)continue;
    const sign=i%2?1:-1,depth=u*u;
    const size=Math.min(w,h*1.2)*(.4+1.85*depth);
    c.save();
    c.globalAlpha=smooth(u,0,.32)*(1-smooth(u,.61,1));
    c.translate(w*(.5+sign*(i===0?0:.08+.86*depth)),h*(.43-(i===0?.04:.38)*depth));
    c.rotate(sign*.16*depth);
    c.globalCompositeOperation='screen';
    c.drawImage(route[i],-size*.5,-size*.375,size,size*.75);
    c.restore();
  }
  c.restore();
}
