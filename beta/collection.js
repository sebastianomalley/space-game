import {atlas} from './atlas.js'
export function slotOpen(n,p=read()){
 if(!Number.isInteger(n)||n<1||n>30)return false
 const w=Math.ceil(n/5)
 // A test jump or a later world alone must never unlock a skipped boss.
 return !!p.medals?.[w*5]
}
export const names='Nightfall|First Light|Polar Veil|Stormfront|Eye of the Storm|Outer Belt|Sun Break|Monolith|Ion Trail|Cometfall|Great Red Spot|Volcanic Dawn|Jet Stream|Conjunction|Twin Tempest|Ice Rings|Prism Light|Ice Plumes|Ring Passage|Shattered Halo|Orchid Rift|Stellar Nursery|Dust Pillars|Collapse|Supernova|Gravity Well|Bent Light|Einstein Ring|Accretion|Event Horizon|Blood Moon|Solar Eclipse|Cosmic Ocean|Binary Suns|Birth of a Galaxy|Edge of the Universe|Rose Moon|Emerald Crown|Jewel Box|Silver Wings|Ember Spires|Crystal Halo'.split('|')
export const key=new URLSearchParams(location.search).has('campaign')?'starhalt-campaign-v6':'defender-progress'
export const pickKey=key+'-skies'
export function read(k=key){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
export function collection(p=read()){
 const won=n=>!!p.medals?.[n],all=(n,fn)=>Array.from({length:n},(_,j)=>fn(j+1)).every(Boolean)
 const gold=Object.values(p.medals||{}).filter(x=>x===3).length
 const special=[
 ['Defeat The Storm',won(5)],['Clear a world without losing a life',p.flawlessWorld],['Survive 6 Endless waves',Object.values(p.wavesByShip||{}).some(x=>x.wave>=6)],['Unlock all six ships',p.world>=6],['Finish the campaign',p.beaten],['Finish Hard Mode',p.hardFinish],
 ['Defeat The Comet',won(10)],['Defeat The Twins',won(15)],['Defeat the Ring Guardian',won(20)],['Defeat the Swarm Queen',won(25)],['Earn 10 gold medals',gold>=10],['Clear all 30 levels',all(30,won)]]
 return names.map((name,i)=>({name,id:i+1,hint:i<30?'Defeat '+atlas[Math.floor(i/5)].boss+' on Level '+(Math.floor(i/5)*5+5):special[i-30][0],open:i<30?slotOpen(i+1,p):!!special[i-30][1]}))
}
export const art=n=>'/space-game/beta/artwork/'+n+'.webp'+(n<=5?'?v=2':'')   // (v: raised when a painting is replaced, so phones fetch the new one.)
