import {slotOpen} from '/space-game/beta/collection.js'
import { notePoints } from './economy.js';
import { MODE } from './mode.js?v=202612200700'
// Score, high score and saved progress (which world you've reached).
import { fullGame, LAST_FREE_WORLD } from './edition.js?v=202612200700';
import { G } from './state.js?v=202612200700';
import { submitScore, unlock } from './gamecenter.js?v=202612200700';
import { bestScore } from './scoreboard.js?v=202612200700';
import { ctx } from './canvas.js?v=202612200700';
import { isBossLevel } from './levels/index.js?v=202612200700';
import { maxRocketHealth } from './config.js?v=202612200700';

// Saved under the game's old name on purpose, so players keep their progress.
const KEY = new URLSearchParams(location.search).has('campaign') ? 'starhalt-campaign-v6' : 'defender-progress';

function read() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY)) || {};
    // The friends link once saved its boss medals as words, which could never improve.
    for (const n in p.medals || {}) if (typeof p.medals[n] === 'string') p.medals[n] = { silver: 2, gold: 3 }[p.medals[n]] || 1;
    return p;
  } catch (e) { return {}; }
}
function write(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* private mode: just don't save */ }
}

// (The free version never continues past its last free world.)
export const savedWorld = () => Math.max(1, Math.min(fullGame() ? 6 : LAST_FREE_WORLD, read().world || 1));
export const highScore = () => Math.max(MODE.hard ? records(MODE.fixed||0).hard : read().highScore || 0, bestScore());

// Reaching a new world unlocks it for "Continue".
export function saveWorldReached(world) {
  const p = read();
  if (world > (p.world || 1)) { p.world = world; write(p); }
}

// The furthest level reached in a story run (for LEVEL SELECT). Older saves
// only know the world, so the start of that world counts too.
export function levelReached() {
  const p = read();
  return Math.max(p.reached || 1, ((p.world || 1) - 1) * 5 + 1);
}
export function saveLevelReached(level) {
  const p = read();
  if (level > (p.reached || 1)) { p.reached = level; write(p); }
}

// Medals, one per level, the best ever earned (1 bronze, 2 silver, 3 gold).
export const medals = () => read().medals || {};
// How many of the 30 campaign levels have a medal (World Packs keep their own).
export const campaignMedals = () => Object.entries(medals()).filter(([n, m]) => m && +n >= 1 && +n <= 30).length;
export function saveMedal(level, medal) {
  const p = read();
  p.medals = p.medals || {};
  const before = p.medals[level] || 0;
  if (medal > before) { p.medals[level] = medal; write(p); }
  return medal > before;
}

export const MEDAL_NAMES = ['', 'BRONZE', 'SILVER', 'GOLD'];

// The medal for the level just cleared.
//   Regular levels: gold with no hits, silver if you lost one life, bronze otherwise.
//   Boss levels: gold with 70% of your health left, silver with 35%, bronze otherwise.
export function levelMedal(level) {
  if (isBossLevel(level)) {
    const left = (G.rocketHealth || 0) / maxRocketHealth;
    return left >= 0.7 ? 3 : left >= 0.35 ? 2 : 1;
  }
  const lost = Math.max(0, (G.levelLivesStart ?? G.lives) - G.lives);
  return lost === 0 && G.levelHitFree ? 3 : lost <= 1 ? 2 : 1;
}

// Save the medal; returns { medal, better } (better: a new best for that level).
export function awardMedal(level) {
  const firstSky=level<=30&&level%5===0&&!slotOpen(level,read())
  const before=challenges()
  logClear(level)
  const firstWin=level>30&&level%5===0&&!read().medals?.[level]
  const medal = levelMedal(level);
  const better = saveMedal(level, medal);
  const earned=challenges().filter((a,i)=>a[2]===a[3]&&before[i][2]<a[3]).map(a=>a[0])
  if(firstSky)earned.push('Gallery · Levels '+(level-4)+'–'+level+' unlocked')
  G.lastMedal = { level, medal, better, firstWin, earned, galleryUnlocked:firstSky&&slotOpen(level,read()) };
  if(earned.length)G.artifactToast={text:earned.join(' · '),until:performance.now()+3800}
  return G.lastMedal;
}

// Beating the final boss (unlocks hard mode in the full game).
export const gameBeaten = () => !!read().beaten;
export function saveGameBeaten() { const p = read(); if (!p.beaten) { p.beaten = true; write(p); } }

// World Packs: your place in each one. A pack picks up at the level you
// reached (its boss done, it starts over); Level Select keeps the furthest.
const packFirst=w=>31+(w-7)*5
export function savePackLevel(level){
  const w=Math.ceil(level/5),p=read();p.packAt??={};p.packReached??={}
  p.packAt[w]=level;p.packReached[w]=Math.max(p.packReached[w]||0,level);write(p)
}
export function packDone(w){const p=read();p.packAt??={};delete p.packAt[w];p.packReached??={};p.packReached[w]=packFirst(w)+4;write(p)}
export function packLevel(w){const n=read().packAt?.[w]||0;return n>packFirst(w)&&n<=packFirst(w)+4?n:packFirst(w)}
export const packReached=w=>Math.max(packFirst(w),read().packReached?.[w]||0)
// A pack's ship joins the Hangar (and its five skies the gallery) when its boss is beaten.
export const packWon=w=>!!medals()[w*5]

// Endless mode's best run.
export const endlessBest = () => records(MODE.fixed||equipped()||1).endless
export function saveEndless(wave,score){
  const p=read(),m=MODE.fixed||1,b=endlessBest()
  p.wavesByShip??={}
  p.wavesByShip[m]={wave:Math.max(wave,b.wave),score:Math.max(score,b.score)}
  write(p)
  return score>b.score||(score===b.score&&wave>b.wave)
}

// Keep the best score.
export function saveScore() {
  const p = read();
  if(MODE.hard){
    p.hardScores??={}
    const key=MODE.fixed||0
    if(G.score<=(p.hardScores[key]||0))return false
    p.hardScores[key]=G.score;write(p);return true
  }
  if (new URLSearchParams(location.search).has('campaign')) submitScore('score', G.score || 0);   // Game Center (it keeps the best).
  if ((G.score || 0) > (p.highScore || 0)) { p.highScore = G.score; write(p); return true; }
  return false;
}

// Points, with a small "+50" that floats up where they were earned.
export function addScore(points, x, y) {
  G.score = (G.score || 0) + points;
  notePoints(points);   // Becomes Stardust when the level ends.
  if (x !== undefined && G.popups.length < 25) G.popups.push({ x, y, text: `+${points}`, t: 1 });
}

// Points for destroying each kind of thing.
export const POINTS = { rock: 10, shard: 5, splitter: 20, ice: 20, meteor: 10, satellite: 25, junk: 20, gunsat: 50, mine: 40, drone: 60, comet: 75, thrown: 10, kite: 60, veil: 90, clamp: 40, welder: 90, scav: 60, harpoon: 80, mite: 70, skim: 90, burrow: 90, jam: 120, mimic: 70 };

export function drawPopups(dt) {
  if (!G.popups.length) return;
  ctx.save();
  ctx.textAlign = 'center';
  G.popups = G.popups.filter((p) => {
    ctx.font = `bold ${p.size || 30}px sans-serif`;
    p.t -= dt / 60;
    p.y -= 0.8 * dt;
    // Gone once it has faded out. (Not drawn at all on its last frame: some
    // phones ignore a fully see-through setting and flashed it back in.)
    if (p.t <= 0.02) return false;
    ctx.globalAlpha = Math.min(1, p.t);
    ctx.shadowColor=p.glow||'#e9ac4d';ctx.shadowBlur=6;ctx.fillStyle=p.color||'#fff8e3';   // (Red for penalties, cyan for bonuses.)
    ctx.lineWidth=4;ctx.strokeStyle='#100c18';ctx.strokeText(p.text,p.x,p.y);
    ctx.fillText(p.text, p.x, p.y);
    return p.t > 0;
  });
  ctx.restore();
}

// Replay feats (World Packs), e.g. On Schedule.
export function saveFeat(id){const p=read();p.feats=p.feats||{};if(p.feats[id])return false;p.feats[id]=true;write(p);return true}
export function saveArtifact(world){
  const p=read();p.artifacts=p.artifacts||{}
  if(p.artifacts[world])return false
  p.artifacts[world]=true;write(p);return true
}

export function routeWorld(){
 const p=new URLSearchParams(location.search), w=Number(p.get('world'))
 return p.has('campaign')&&Number.isInteger(w)&&w>=1&&w<=savedWorld()?w:0
}

export const collectedArtifacts=()=>read().artifacts||{}
export const knowsFlight=()=>!!read().flightGuide
export function finishGuide(){const p=read();p.flightGuide=true;write(p)}

// Cleared worlds and alternate modes can use the hangar choice.
export function equipped(){
  const n=read().equipped
  return Number.isInteger(n)&&n>0&&(n<=savedWorld()||(n>=7&&n<=12&&packWon(n)))?n:0
}
export function equip(n){
  if(!Number.isInteger(n)||n<0||(n>savedWorld()&&!(n>=7&&n<=12&&packWon(n))))return false
  const p=read();p.equipped=n;write(p)
  return equipped()===n
}
export function lockLoadout(first=0){
  const replay=first>0&&slotOpen(first,read())
  MODE.fixed=MODE.kind==='story'&&!MODE.hard&&!replay?0:equipped()
  if(MODE.kind==='endless'&&!MODE.fixed)MODE.fixed=1
  if(MODE.kind==='rush'&&!MODE.fixed&&!MODE.far)MODE.fixed=6   // Boss Rush: the full-power ship unless you pick one.
  if(MODE.kind==='pack')MODE.fixed=MODE.pack||7   // World Packs: the pack's own new ship (World 7: Mark VII).
}
export function records(mark){
  const p=read(), log=p.flightLog?.[mark]||{}
  return {levels:log.levels||{},replays:log.replays||{},endless:p.wavesByShip?.[mark]||{wave:0,score:0},hard:p.hardScores?.[mark]||0}
}
function milestones(p){
  const log=p.flightLog||{}
  const gold=Array.from({length:6},(_,i)=>Array.from({length:5},(_,j)=>p.medals?.[i*5+j+1]===3).filter(Boolean).length)
  const counts=Array.from({length:6},(_,i)=>Object.keys(log[i+1]?.levels||{}).length)
  return [
    ['Against the odds','Clear Levels 11–15 with Mark I',[11,12,13,14,15].filter(n=>log[1]?.levels?.[n]).length,5],
    ['Untouchable','Beat a boss without losing hull health',Number(!!p.cleanBoss),1],
    ['Gold standard','Earn gold on all five levels of one world',Math.max(...gold),5],
    ['Fleet mastery','Clear all 30 levels with each ship, including replays',counts.filter(n=>n===30).length,6]
  ]
}
export const challenges=()=>milestones(read())
function logClear(level){
  const p=read(),m=G.shipMark
  if(MODE.kind==='story'){
    if(level%5===1)G.cleanStart=level
    if(G.lives<G.levelLivesStart)G.cleanStart=0
    if(level%5===0&&G.cleanStart===level-4)p.flawlessWorld=true
    if(level===30&&MODE.hard)p.hardFinish=true
  }
  p.flightLog??={}
  const log=p.flightLog[m]??={levels:{},replays:{}}
  log.levels[level]=true
  if(MODE.kind==='single')log.replays[level]=Math.max(log.replays[level]||0,G.score||0)
  if(isBossLevel(level)&&G.rocketHealth===maxRocketHealth&&G.levelHitFree)p.cleanBoss=true
  write(p)
}

// Boss Rush: the best (lowest) time to beat all six bosses, in seconds.
export const rushBest = () => read().rushBest || 0;
export function saveRushTime(seconds) {
  const p = read();
  const better = !p.rushBest || seconds < p.rushBest;
  if (better) { p.rushBest = Math.round(seconds * 10) / 10; write(p); }
  return better;
}

// Frontier Rush: the World Pack bosses you've beaten, back to back. Each set of
// bosses keeps its own best time, so a longer run is never compared to a shorter one.
export const farBosses = () => {
  const all = new URLSearchParams(location.search).has('debug');   // Test links: all six.
  return [7, 8, 9, 10, 11, 12].filter((w) => all || packWon(w)).map((w) => w * 5);
};
export const farBest = (list = farBosses()) => (read().farRush || {})[list.join('-')] || 0;
export function saveFarTime(seconds, list) {
  const p = read(), key = list.join('-'); p.farRush ??= {};
  const better = !p.farRush[key] || seconds < p.farRush[key];
  if (better) { p.farRush[key] = Math.round(seconds * 10) / 10; write(p); }
  return better;
}

// A score as six digits; below zero (e.g. after losing an astronaut early) it
// shows with a minus sign instead of stopping at 000000.
export const fmtScore = (n) => { n = Math.round(n || 0); return n < 0 ? '-' + String(-n).padStart(5, '0') : String(n).padStart(6, '0'); };
