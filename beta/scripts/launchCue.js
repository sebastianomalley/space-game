import {Sfx} from './sfx.js?v=202612191600'
import {MARK_NAMES} from './ship.js?v=202612191600'
import {equip} from './progress.js?v=202612191600'
const ignition=new Sfx('/space-game/assets/sound_fx/ignition.wav')
export function selectCraft(n,control){
 if(!equip(n))return false
 if(n)ignition.play().catch(()=>{})
 else ignition.pause()
 if(control){
  const el=control.closest('label')
  if(el){
   el.parentElement.querySelector('.craft-ready')?.remove()
   const badge=document.createElement('div')
   badge.className='craft-ready';badge.role='status'
   badge.textContent=n?'✓ '+MARK_NAMES[n]+' equipped':'Default ships restored'
   el.after(badge)
  }
 }
 return true
}
