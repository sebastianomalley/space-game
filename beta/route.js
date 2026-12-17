import {slotOpen} from './collection.js'
import {atlas} from './atlas.js'
import {loadPlanet} from './planets.js'
const $=s=>document.querySelector(s)
const positions=[[16,24],[48,20],[83,28],[77,76],[43,71],[12,78]]
const roman=['I','II','III','IV','V','VI']
let save={},selected=0
const medals=['#39435e','#ee975f','#dee6f3','#ffda66']
const nodes=atlas.map((d,i)=>{
 const btn=document.createElement('button')
 btn.className='planet';btn.style.cssText='--accent:'+d.color+';left:'+positions[i][0]+'%;top:'+positions[i][1]+'%'
 btn.innerHTML='<img alt=""><span>'+d.name+'</span><b></b><i class="lock" aria-label="Locked"><svg viewBox="0 0 16 20"><path d="M4 9V6a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="1.5" y="8.5" width="13" height="10.5" rx="2.2" fill="currentColor"/></svg></i>'
 loadPlanet(i).then(t=>{if(t)btn.querySelector('img').src=t.open.toDataURL()})
 btn.onclick=()=>select(i);$('#chart').appendChild(btn);return btn
})
// Where each planet sits along the drawn course (as a share of its length).
const course=document.getElementById('course')
let marks=null
function courseMarks(){
 if(marks)return marks
 const total=course.getTotalLength()
 marks=positions.map(([x,y])=>{
  let best=0,dist=Infinity
  for(let s=0;s<=400;s++){const q=course.getPointAtLength(total*s/400),d=Math.hypot(q.x-x,q.y-y);if(d<dist){dist=d;best=s/400}}
  return best
 })
 return marks
}
// Put the ship at a point along the course, nose pointing along it.
function shipAt(share,flying){
 const total=course.getTotalLength(),a=course.getPointAtLength(total*share),b=course.getPointAtLength(Math.min(total,total*share+.6))
 const ship=$('#fleet')
 ship.style.left=a.x+'%';ship.style.top=a.y+'%'
 // On the course while flying; parked beside the planet otherwise.
 ship.style.transform=flying?'translate(-50%,-50%) rotate('+(Math.atan2((b.y-a.y)/1.58,b.x-a.x)*180/Math.PI+90)+'deg)':''
}
const lineTo=share=>$('#line').style.strokeDasharray=(share*100)+' 100'
// A small picture for each world's artifact (24x24, drawn in the world's color).
const relicArt=[
 // Crew beacon: a signal mast sending out waves.
 '<path d="M12 21V10M8.5 21h7M12 10l-2.6 4M12 10l2.6 4"/><circle cx="12" cy="8" r="1.8" fill="currentColor"/><path d="M8.2 4.6a5.4 5.4 0 000 6.8M15.8 4.6a5.4 5.4 0 010 6.8M5.6 2.6a8.8 8.8 0 000 10.8M18.4 2.6a8.8 8.8 0 010 10.8"/>',
 // Iron compass.
 '<circle cx="12" cy="12" r="9"/><path d="M12 4.6l2.4 7.4H9.6z" fill="currentColor"/><path d="M12 19.4L9.6 12h4.8z"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/>',
 // Storm coil: a spring with a spark.
 '<path d="M6 6.5c0-1.6 12-1.6 12 0s-12 1.6-12 3.2 12 1.6 12 3.2-12 1.6-12 3.2 12 1.6 12 3.2"/><path d="M13.5 1.5l-3 4.2h3l-2.5 4" stroke-width="1.6"/>',
 // Ice prism: a faceted crystal.
 '<path d="M12 2l5 5.5-5 14.5-5-14.5z"/><path d="M7 7.5h10M12 2v20M9.5 7.5L12 22l2.5-14.5"/>',
 // Stellar seed: a newborn star inside its cloud.
 '<path d="M12 6.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke-dasharray="2.2 2.6"/>',
 // Horizon core: a dark core inside a glowing ring.
 '<ellipse cx="12" cy="12" rx="10" ry="3.6"/><circle cx="12" cy="12" r="4.6" fill="currentColor"/><circle cx="12" cy="12" r="2.6" fill="#060a19"/>'
]
const relic=(i,cls='')=>'<svg class="relic '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+relicArt[i]+'</svg>'
const SEEN='starhalt-map-seen'
function seenWorld(){try{return Number(localStorage.getItem(SEEN))||1}catch{return 99}}
function markSeen(n){try{localStorage.setItem(SEEN,n)}catch{}}
// A newly opened world: the ship flies the course to it, then it lights up.
function arrive(n){
 const m=courseMarks(),from=m[n-2],to=m[n-1],node=nodes[n-1],start=performance.now(),dur=1900
 const ease=f=>f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2
 function step(now){
  const f=Math.min(1,(now-start-350)/dur)
  if(f<0){requestAnimationFrame(step);return}
  const at=from+(to-from)*ease(f)
  shipAt(at,f<1);lineTo(at)
  if(f<1){requestAnimationFrame(step);return}
  node.classList.remove('locked');node.classList.add('unlocking')
  node.querySelector('b').textContent=''
  const note=document.createElement('div');note.className='unlock-note';note.style.cssText='--accent:'+atlas[n-1].color+';left:'+Math.min(74,Math.max(26,positions[n-1][0]))+'%;top:'+positions[n-1][1]+'%'
  note.textContent='World '+n+' unlocked';$('#chart').appendChild(note)
  setTimeout(()=>{node.classList.remove('unlocking');note.remove()},2600)
  select(n-1)
 }
 requestAnimationFrame(step)
}
function select(i){
 selected=i
 const d=atlas[i],open=i<save.world
 nodes.forEach((n,j)=>n.setAttribute('aria-pressed',i===j))
 $('#chartDetail').style.setProperty('--accent',d.color)
 const mark=slotOpen(i*5+1,save)&&save.equipped>0&&save.equipped<=save.world?save.equipped:i+1
 const craft=atlas[mark-1]
 const marks=Array.from({length:5},(_,j)=>{
  const id=i*5+j+1,v=save.medals?.[id]||0
  return '<span title="Level '+id+' · '+['Unplayed','Bronze','Silver','Gold'][v]+'" style="border-color:'+medals[v]+'">'+id+'</span>'
 }).join('')
 $('#chartDetail').innerHTML='<small>WORLD 0'+(i+1)+' &nbsp; / &nbsp; '+(open?save.medals?.[5*i+5]?'CLEARED':'OPEN':'LOCKED')+'</small><h2>'+d.name+'</h2><p>'+d.fact+'</p><div class="marks">'+marks+'</div><p>Boss · '+d.boss+'</p><strong>Level '+d.level+' · '+d.mission+'</strong><p>'+d.goal+'</p><strong>Mark '+roman[mark-1]+' · '+craft.ability+'</strong><p>'+craft.detail+' Earn 20 marks. Each destroyed target or second of boss hits counts once. Tap anywhere or press Shift. The scout mission jams lasers and stores your charge.</p><div class="treasure'+(save.artifacts?.[i+1]?' found':'')+'">'+relic(i)+'<span><b>'+d.artifact+'</b>'+(save.artifacts?.[i+1]?'Recovered':'Earn it on Level '+d.level+' · '+d.mission)+'</span></div>'
 $('#routeAction').textContent=open?'Fly World '+(i+1)+' · Mark '+roman[mark-1]:'Defeat '+atlas[i-1].boss+' to unlock'
 $('#routeAction').disabled=!open
}
export function showRoute(){
 try{save=JSON.parse(localStorage.getItem('starhalt-campaign-v6'))||{}}catch{save={}}
 save.world=Math.min(6,Math.max(1,Number(save.world)||1))
 const arriving=save.world>1&&save.world>seenWorld()&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const shown=arriving?save.world-1:save.world
 $('#fleet').src='/space-game/assets/images/art/ships/mk'+save.world+'.png'
 $('#fleet').style.left=positions[shown-1][0]+'%';$('#fleet').style.top=positions[shown-1][1]+'%';$('#fleet').style.transform=''
 nodes.forEach((n,i)=>{
  n.classList.toggle('locked',i>=shown)
  n.querySelector('b').textContent=save.medals?.[(i+1)*5]?'✓':''
 })
 // Artifacts collected so far (just a display: tap a world to see its card).
 $('#vault').innerHTML=atlas.map((d,i)=>{const got=save.artifacts?.[i+1];return '<span style="--accent:'+d.color+'" class="'+(got?'found':'')+'" title="'+d.artifact+(got?' · recovered':' · not found yet')+'">'+relic(i)+'</span>'}).join('')
 $('#total').textContent=atlas.filter(d=>save.artifacts?.[d.world]).length+' / 6 ARTIFACTS'
 select(shown-1)
 $('#route').showModal();$('#route').scrollTop=0
 lineTo(courseMarks()[shown-1])
 markSeen(save.world)
 if(arriving)arrive(save.world)
}
$('#routeAction').onclick=()=>{if(selected<save.world)location.href='/space-game/beta/index.html?debug&full&campaign&world='+(selected+1)}
$('#closeMap').onclick=()=>$('#route').close()
$('#mapBtn').onclick=showRoute
if(location.hash==='#map')showRoute()
