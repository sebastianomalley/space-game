import {atlas} from '/space-game/beta/atlas.js'
import {names,art} from '/space-game/beta/collection.js'
import {mountGalaxy} from '/space-game/beta/galaxy.js'
import {openGallery} from './galleryOverlay.js?v=202612191000'

// Reuse one dialog and galaxy texture across the whole campaign.
let panel
export function showGalleryReward(last,done){
 const world=last/5,first=last-4,d=atlas[world-1]
 if(!panel){
  panel=document.createElement('dialog')
  panel.className='sky-reward'
  panel.setAttribute('aria-labelledby','sky-title')
  panel.setAttribute('aria-describedby','sky-help')
  panel.innerHTML='<div class="sky-inner"><div class="sky-emblem" aria-hidden="true"></div><small></small><h2 id="sky-title">5 backgrounds<br>unlocked</h2><div class="sky-set"></div><p id="sky-help"></p><button class="sky-open">Open Space Gallery</button><button class="sky-next" autofocus>Continue</button></div>'
  document.body.append(panel)
  mountGalaxy(panel.querySelector('.sky-emblem'))
  panel.onkeydown=e=>e.stopPropagation()
 }
 panel.style.setProperty('--accent',d.color)
 panel.querySelector('small').textContent='World '+world+'  /  '+d.name
 const strip=panel.querySelector('.sky-set')
 strip.replaceChildren()
 for(let n=first;n<=last;n++){
  const tile=document.createElement('img')
  tile.src=art(n);tile.alt=names[n-1]
  tile.style.setProperty('--i',n-first)
  strip.append(tile)
 }
 panel.querySelector('p').textContent='Customize Levels '+first+'–'+last+' now, or visit Space Gallery from the main menu anytime.'
 const next=panel.querySelector('.sky-next')
 const resume=()=>{if(panel.open){panel.close();done()}}
 panel.oncancel=e=>{e.preventDefault();resume()}
 next.onclick=resume
 panel.querySelector('.sky-open').onclick=()=>{
  panel.close()
  openGallery(first,false,()=>{panel.showModal();next.focus()})
 }
 panel.showModal()
}
