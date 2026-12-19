import {collection,art,pickKey,read,slotOpen} from '/space-game/beta/collection.js'
import {G} from './state.js?v=202612200800'
import {testSky} from './skymotion.js?v=202612200800'
import {prepareNear} from './nearEarth.js?v=202612200800'
import {MODE} from './mode.js?v=202612200800'
import {endlessSky,skyById} from './skies.js?v=202612200800'
import {checkAllImagesLoaded} from './assets.js?v=202612200800'
export async function resolveBackground(id){
 if(typeof id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(id)){
   const {fromArchive}=await import('/space-game/beta/gallery/scripts/archive.js')
   const photo=await fromArchive(id)
   if(!photo)return null
   const {raceImage}=await import('/space-game/beta/gallery/scripts/sources.js')
   return raceImage(photo.url).catch(()=>null)
 }
 if(id==='title')return '/space-game/beta/artwork/title.png'
 if(typeof id==='string'&&/^(alt|pack)-/.test(id))return skyById(id)?.src||null   // New skies and Sky Packs (skies.js).
 if(typeof id==='string'&&/^w\d+-sky-\d+$/.test(id)){const [w,n]=id.match(/\d+/g);return `/space-game/beta/artwork/w${w}/sky-${n}.webp`}   // World Pack levels.
 return Number.isInteger(id)&&id>=1&&id<=42?art(id):null
}
export function levelBackgroundDate(index){
 if(testSky!==null&&index<30)return testSky   // Test links: this sky on every level (skymotion.js).
 const n=index+1,id=read(pickKey)[n]
 // Endless: some waves show an extra sky, unless the player chose one for this level.
 if(MODE.kind==='endless'&&n<=30&&!id){const sky=endlessSky(n===G.currentLevel||!G.gameStarted?MODE.wave:MODE.wave+1);if(sky)return sky.id}
 if(n>30)return `w${Math.ceil(n/5)}-sky-${n}`   // World Packs: their own skies.
 if(typeof id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(id)&&slotOpen(n))return id
 if(typeof id==='string'&&/^(alt|pack|w\d+)-/.test(id)&&slotOpen(n)&&skyById(id)?.open)return id
 return Number.isInteger(id)&&slotOpen(n)&&collection()[id-1]?.open?id:n
}
export function customPhotoCount(){return Array.from({length:30},(_,i)=>levelBackgroundDate(i)!==i+1).filter(Boolean).length}
export function restoreOriginalPhotos(){try{localStorage.removeItem(pickKey)}catch{}}
export async function fetchImage(dateInput, imgElement, imgKey, small = false) {
  const finish = () => { G.imagesLoaded[imgKey] = true; checkAllImagesLoaded(); };
  let src;
  if (imgKey==='background' && typeof dateInput==='string' && dateInput!=='title') {
    const current=G.currentLevel;
    const n=levelBackgroundDate(current-1)===dateInput?current:current+1;
    const photo=resolveBackground(dateInput).then(async url=>{
      if(!url)return null;
      const img=new Image();img.src=url;await img.decode();return url;
    }).catch(()=>null);
    src=await Promise.race([photo,new Promise(resolve=>setTimeout(()=>resolve(null),4000))])||art(n);
    if(dateInput===n&&n<=5)await Promise.race([prepareNear(n),new Promise(resolve=>setTimeout(resolve,2500))])   // World 1's moving sky, ready with its level.
    if((G.currentLevel!==current && G.currentLevel!==n) || levelBackgroundDate(n-1)!==dateInput)return;
  } else src=await resolveBackground(dateInput, small);
  if (!src) { console.error(`No background image for ${dateInput}`); finish(); return; }
  if (imgElement.src === new URL(src,location.href).href && imgElement.complete && imgElement.naturalWidth) { finish(); return; }
  // Decode the photo fully before it's used, so it appears all at once.
  const ready = new Image();
  ready.src = src;
  try { await ready.decode(); } catch (e) { /* drawn anyway when it loads */ }
  // Level backgrounds swap in whole (no blank frame between the old photo and the new one).
  if (imgKey === 'background' && ready.naturalWidth) G.bgImg = ready;
  return new Promise((resolve) => {
    const done = () => { finish(); resolve(); };
    imgElement.onload = done;
    imgElement.onerror = done;
    imgElement.src = src;   // already downloaded and decoded above, so this is instant
  });
}
