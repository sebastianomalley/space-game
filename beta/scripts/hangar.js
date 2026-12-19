import {hasIconPicker,iconPicker} from './appicon.js?v=202612200400'
import {selectCraft} from './launchCue.js'
import {records,equipped,challenges} from './progress.js?v=202612200400'
import {atlas} from '/space-game/beta/atlas.js'
import {G} from './state.js?v=202612200400'
import {savedWorld,levelReached,medals,campaignMedals,packWon,collectedArtifacts,knowsFlight,finishGuide,gameBeaten} from './progress.js?v=202612200400'
import {markDef} from './signatures.js'
import {ownsPack} from './packplay.js?v=202612200400'
import {packWorlds,packLastLevel} from './levels/index.js?v=202612200400'
import {MARK_NAMES,MARK_PERKS} from './ship.js?v=202612200400'

function panel(title){
  const box=document.createElement('dialog')
  box.className='hangar'
  box.setAttribute('aria-label',title)
  document.body.append(box)
  G.modesOpen=true
  box.onclose=()=>{box.remove();G.modesOpen=false}
  box.onkeydown=e=>e.stopPropagation()
  return box
}
// World Packs' ships: Marks VII and up, each earned from its pack's boss.
const packs=()=>packWorlds.map(w=>({n:w.world,name:w.name,boss:w.levels[4].bossName,won:packWon(w.world),mine:ownsPack(w.world)}))
const packArt=n=>'/space-game/beta/artwork/w'+n+'/mk'+n+'.webp'
const pill=(action,label)=>'<button data-tab="'+action+'">'+label+'</button>'
function guide(box,done){
  const cards=[
    ['Fly your ship',G.touchMode?'Drag from the middle to steer. Lift and retouch to recenter. Your ship fires automatically. Dodge debris and collect shield pickups.':'Steer with the arrow keys. Hold Space to fire. Dodge debris and collect shield pickups.',1],
    ['Charge your ability','Earn 20 marks by destroying targets or hitting a boss. Boss hits count once per second. Keep your charge across levels. '+(G.touchMode?'Tap anywhere when ready, or tap with a second finger as you steer.':'Press Shift when ready.'),1],
    ['Earn your next ship','Rescue six astronauts on Level 3 to earn the Crew beacon. Beat The Storm on Level 5 to unlock Mark II. See all six ships in Ship Hangar.',2]
  ]
  function step(i){
    const [name,description,mark]=cards[i]
    box.innerHTML='<div class="hg-guide"><small>FIRST FLIGHT &nbsp; '+(i+1)+' / 3</small><img alt="" src="/space-game/assets/images/art/ships/mk'+mark+'.png"><h2>'+name+'</h2><p>'+description+'</p><footer>'+pill('skip',done?'Skip guide':'Hangar')+pill('next',i<2?'Next':done?'Start flight':'Done')+'</footer></div>'
    box.querySelector('[data-tab=next]').focus()
    box.onclick=e=>{
      const action=e.target.closest('button')?.dataset.tab
      if(!action)return
      if(action==='next'&&i<2)return step(i+1)
      if(!done)return fleet(box,savedWorld())
      finishGuide();box.close();done()
    }
  }
  step(0)
}
export function offerGuide(done){
  if(knowsFlight()||levelReached()>1||Object.keys(medals()).length)return false
  const box=panel('First flight')
  guide(box,done);box.showModal();return true
}
export function openHangar(){
  const box=panel('Ship Hangar')
  fleet(box,equipped()||savedWorld());box.showModal()
}
function fleet(box,mark){
  const unlocked=savedWorld(),found=collectedArtifacts(),awards=medals(),pack=mark>6?packs().find(p=>p.n===mark):null,d=pack?{...markDef(mark),name:pack.name}:atlas[mark-1]
  const total=atlas.filter(a=>found[a.world]).length
  const choice=equipped(),stats=records(mark)
  const next=unlocked<6?'Beat '+atlas[unlocked-1].boss+' on Level '+(unlocked*5)+' for '+MARK_NAMES[unlocked+1]:gameBeaten()?'Hard Mode unlocked':'Defeat Dark Star to unlock Hard Mode'
  box.style.setProperty('--tint',d.color)
  box.innerHTML='<header><h2>Ship Hangar</h2>'+pill('close','Back')+'</header>'+
    '<small>'+unlocked+'/6 SHIPS &nbsp; · &nbsp; '+total+'/6 ARTIFACTS &nbsp; · &nbsp; '+campaignMedals()+'/30 MEDALS</small>'+
    '<div class="hg-grid">'+atlas.map(({world:n})=>'<button data-ship="'+n+'" aria-pressed="'+(n===mark)+'" class="'+(n>unlocked?'sealed':'')+'"><img alt="" src="/space-game/assets/images/art/ships/mk'+n+'.png">'+MARK_NAMES[n]+'<span>'+(n>unlocked?'Locked':choice===n?'✓ Equipped':'Tap to equip')+'</span></button>').join('')+'</div>'+
    '<small>WORLD PACK SHIPS &nbsp; · &nbsp; '+packs().filter(p=>p.won).length+'/'+packs().length+'</small>'+
    '<div class="hg-grid hg-packs">'+packs().map(p=>'<button data-ship="'+p.n+'" aria-pressed="'+(p.n===mark)+'" class="'+(p.won?'':'sealed')+'"><img alt="" loading="lazy" src="'+packArt(p.n)+'">'+MARK_NAMES[p.n]+'<span>'+(p.won?(choice===p.n?'✓ Equipped':'Ready'):'World '+p.n)+'</span></button>').join('')+'</div>'+
    '<section aria-live="polite"><small>'+MARK_NAMES[mark]+' &nbsp; / &nbsp; '+d.name+'</small>'+
    '<h3>'+d.ability+'</h3><p>'+MARK_PERKS[mark]+'. '+d.detail+'</p><p>'+(pack?(pack.won?'Yours in Replays, Hard Mode and Endless.':'Beat '+pack.boss+' on Level '+packLastLevel(mark)+' to unlock.'+(pack.mine?'':' World '+mark+' is in the Store.')):mark>unlocked?'Beat '+atlas[mark-2].boss+' on Level '+((mark-1)*5)+' to unlock.':'New worlds use their campaign ship.')+'</p>'+
    (pack?'':'<p class="hg-relic">'+(found[mark]?'◆ '+d.artifact+' recovered':'◇ '+d.artifact+' · Level '+d.level+' · '+d.goal)+'</p>')+'</section>'+
    ((pack?pack.won:mark<=unlocked)?'<div class="hg-choice">'+pill('equip',choice===mark?'Use default ships':'Equip '+MARK_NAMES[mark])+'</div>':'')+
    '<p role="status" class="hg-caption">'+(choice?'✓ '+MARK_NAMES[choice]+' equipped':'Default ships')+' · Replays, Hard and Endless</p>'+
    '<footer>'+pill('goals','Challenges')+pill('records','Records')+'</footer>'+
    '<p class="hg-next">'+next+'</p><footer>'+pill('store','Upgrades & Store')+pill('guide','How to play')+(new URLSearchParams(location.search).has('campaign')?pill('map','World map'):'')+(hasIconPicker()?pill('icon','App icon'):'')+'</footer>'
  box.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.ship){
      const n=Number(b.dataset.ship)
      const ok=n>6?packWon(n):n<=unlocked
      if(ok&&!selectCraft(n)){b.querySelector('span').textContent='Save failed';return}
      fleet(box,n)
      if(ok)box.querySelector('[data-ship="'+n+'"]').classList.add('igniting')
      return
    }
    if(b.dataset.tab==='equip'){
      if(selectCraft(choice===mark?0:mark))fleet(box,mark)
      else b.textContent='Could not save'
      return
    }
    if(b.dataset.tab==='goals'||b.dataset.tab==='records'){
      const goals=b.dataset.tab==='goals'
      const rows=challenges().map(([name,desc,n,max])=>'<section><small>'+(n===max?'✓ COMPLETE':n+' / '+max)+'</small><h3>'+name+'</h3><p>'+desc+'</p><progress value="'+n+'" max="'+max+'"></progress></section>').join('')
      const fleetProgress=atlas.map(({world:n})=>'<p>'+MARK_NAMES[n]+' · '+Object.keys(records(n).levels).length+'/30</p>').join('')
      const scores=Object.entries(stats.replays).map(([k,v])=>'<p>Level '+k+' · '+v+'</p>').join('')
      box.innerHTML='<header><h2>'+(goals?'Challenges':MARK_NAMES[mark]+' records')+'</h2>'+pill('return','Back')+'</header>'+
        (goals?rows+'<small>LEVELS CLEARED BY SHIP</small>'+fleetProgress+'<p>Ship and damage tracking begins with this update.</p>':
          '<section><h3>Endless</h3><p>Best score · '+stats.endless.score+'</p><p>Waves cleared · '+stats.endless.wave+'</p></section><section><h3>Hard Mode</h3><p>Ship best · '+stats.hard+'</p><p>Default fleet best · '+records(0).hard+'</p></section><section><h3>Replay bests</h3>'+(scores||'<p>Clear a level in Level Select to record a score.</p>')+'</section>')
      box.scrollTop=0
      box.onclick=e=>{if(e.target.closest('button'))fleet(box,mark)}
      box.querySelector('button').focus()
      return
    }
    if(b.dataset.tab==='store'){box.close();import('./store.js').then(({openStore})=>openStore('upgrades',openHangar));return}
    if(b.dataset.tab==='icon'){iconPicker(box,pill,()=>fleet(box,mark));return}
    if(b.dataset.tab==='close')box.close()
    if(b.dataset.tab==='guide')guide(box)
    if(b.dataset.tab==='map')location.href='/space-game/beta/deck.html#map'
  }
  box.scrollTop=0
  box.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
