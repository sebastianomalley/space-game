import {slotOpen} from './collection.js'
import {atlas} from './atlas.js'
const $=s=>document.querySelector(s)
const positions=[[16,24],[48,20],[83,28],[77,76],[43,71],[12,78]]
const roman=['I','II','III','IV','V','VI']
let save={},selected=0
const medals=['#39435e','#ee975f','#dee6f3','#ffda66']
const nodes=atlas.map((d,i)=>{
 const btn=document.createElement('button')
 btn.className='planet';btn.style.cssText='--accent:'+d.color+';left:'+positions[i][0]+'%;top:'+positions[i][1]+'%'
 btn.innerHTML='<img alt="" src="/space-game/beta/artwork/'+(5*i+1)+'.webp"><span>'+d.name+'</span><b></b>'
 btn.onclick=()=>select(i);$('#chart').appendChild(btn);return btn
})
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
 $('#chartDetail').innerHTML='<small>WORLD 0'+(i+1)+' &nbsp; / &nbsp; '+(open?save.medals?.[5*i+5]?'CLEARED':'OPEN':'LOCKED')+'</small><h2>'+d.name+'</h2><p>'+d.fact+'</p><div class="marks">'+marks+'</div><p>Boss · '+d.boss+'</p><strong>Level '+d.level+' · '+d.mission+'</strong><p>'+d.goal+'</p><strong>Mark '+roman[mark-1]+' · '+craft.ability+'</strong><p>'+craft.detail+' Earn 20 marks. Each destroyed target or second of boss hits counts once. Tap anywhere or press Shift. The scout mission jams lasers and stores your charge.</p><div class="treasure">'+(save.artifacts?.[i+1]?'◆ '+d.artifact+' recovered':'◇ Earn the '+d.artifact+' on Level '+d.level)+'</div>'
 $('#routeAction').textContent=open?'Fly World '+(i+1)+' · Mark '+roman[mark-1]:'Defeat '+atlas[i-1].boss+' to unlock'
 $('#routeAction').disabled=!open
}
export function showRoute(){
 try{save=JSON.parse(localStorage.getItem('starhalt-campaign-v6'))||{}}catch{save={}}
 save.world=Math.min(6,Math.max(1,Number(save.world)||1))
 $('#fleet').src='/space-game/assets/images/art/ships/mk'+save.world+'.png'
 $('#fleet').style.left=positions[save.world-1][0]+'%';$('#fleet').style.top=positions[save.world-1][1]+'%'
 $('#line').style.strokeDasharray=((save.world-1)*20)+' 100'
 nodes.forEach((n,i)=>{
  n.classList.toggle('locked',i>=save.world)
  n.querySelector('b').textContent=save.medals?.[(i+1)*5]?'✓':i>=save.world?'›':''
 })
 $('#vault').innerHTML=atlas.map((d,i)=>'<button style="--accent:'+d.color+'" aria-label="'+d.artifact+'" class="'+(save.artifacts?.[i+1]?'found':'')+'">'+['✧','✥','ϟ','❖','✺','◉'][i]+'</button>').join('')
 $('#vault').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>select(i))
 $('#total').textContent=atlas.filter(d=>save.artifacts?.[d.world]).length+' / 6 ARTIFACTS'
 select(save.world-1)
 $('#route').showModal();$('#route').scrollTop=0
}
$('#routeAction').onclick=()=>{if(selected<save.world)location.href='/space-game/beta/index.html?debug&full&campaign&world='+(selected+1)}
$('#closeMap').onclick=()=>$('#route').close()
$('#mapBtn').onclick=showRoute
if(location.hash==='#map')showRoute()
