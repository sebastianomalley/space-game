const archiveCache = {};
// Days whose photo has labels, charts or text on it; browsing skips them.
// Built by tools/find-text-days.py.
// Also skips photos with big black gaps along the edges (ragged mosaics).
async function archiveFile(name) {
  // Retain the original daily feed. A filtered snapshot covers offline requests.
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),3500);
  try {
    const r=await fetch('https://sebastianomalley.github.io/apod-viewer/data/'+name+'.json',{signal:controller.signal});
    if(r.ok)return await r.json();
  }catch{}finally{clearTimeout(timer)}
  const local=await fetch('/space-game/beta/gallery/data/'+name+'.json');
  if(!local.ok)throw Error('Archive unavailable');
  return local.json();
}
// Reviewed exceptions survive daily refreshes of the automated lists.
const reviewedText = ['2026-11-25']; // SPHEREx wavelength scale and attribution embedded in image
export const textDays=Promise.all([archiveFile('text-days'),archiveFile('gap-days')]).then(([a,b])=>new Set([...reviewedText,...a,...b]));
export async function archiveEntry(dateStr){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))return null;
  const year=dateStr.slice(0,4);
  if(+year<2007||+year>new Date().getFullYear())return null;
  archiveCache[year]??=archiveFile('apod-'+year).catch(()=>({}));
  return (await archiveCache[year])[dateStr]||null;
}
const localCopies={"https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2007/january/ngc602_hst_large.jpg?w=1280": "/space-game/beta/gallery/data/2007-01-10.jpg", "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/november/a17anaglyph_vanMeijgaarden_f.jpg?w=1280": "/space-game/beta/gallery/data/2026-11-28.jpg", "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/december/mercuryMonoColorMap_messenger.jpg?w=1280": "/space-game/beta/gallery/data/2026-12-05.jpg", "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/december/2000x1321NGRST_Fornax.jpg?w=1280": "/space-game/beta/gallery/data/2026-12-11.jpg", "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/november/JupiterSwirls_JunoBrealey_3709.jpg?w=1280": "/space-game/beta/gallery/data/2026-11-22.jpg", "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/november/PIA17144EnceladusPandora.png?w=1280": "/space-game/beta/gallery/data/2026-11-05.png", "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/november/GerlacheKocherMassif_Sans.jpg?w=1280": "/space-game/beta/gallery/data/2026-11-07.jpg", "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/october/trebleclef.jpg?w=1280": "/space-game/beta/gallery/data/2026-10-19.jpg"};
function freeToUse(entry) {
  return !!entry && entry.m === 'image' && entry.c === 'NA' && entry.p === 0 && entry.x === 0;
}
export async function fromArchive(dateStr) {
  const entry = await archiveEntry(dateStr);
  if (!freeToUse(entry) || (await textDays).has(dateStr) || !/^https:\/\/(assets\.science|apod)\.nasa\.gov\//.test(entry.u)) return null;
  return { title: entry.t, explanation: entry.e, url: localCopies[entry.u] || entry.u, hdurl: entry.h, media_type: entry.m, copyright: entry.c, date: dateStr };
}
