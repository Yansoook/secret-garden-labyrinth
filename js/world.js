import {finalPortalReady} from './garden.js';
export const DIRECTIONS={up:{x:0,y:-1},right:{x:1,y:0},down:{x:0,y:1},left:{x:-1,y:0}};
const dirs=Object.values(DIRECTIONS);export const cellKey=p=>`${p.x},${p.y}`;export const same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;
function random(seed){let v=seed>>>0;return()=>{v+=0x6D2B79F5;let t=v;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export const worldSize=w=>({width:w.width??w.n,height:w.height??w.n});
export const inGarden=(w,p)=>!!w.garden&&Math.abs(p.x-w.garden.x)<=3&&Math.abs(p.y-w.garden.y)<=3;
export function walkable(w,p){const {width,height}=worldSize(w);return p.y>=0&&p.x>=0&&p.y<height&&p.x<width&&w.grid[p.y]?.[p.x]===0&&!same(p,w.garden?.tree)&&!same(p,w.garden?.bench);}
export function distances(w,start){const q=[{...start}],distance=new Map([[cellKey(start),0]]),prev=new Map();for(let i=0;i<q.length;i++){for(const d of dirs){const p={x:q[i].x+d.x,y:q[i].y+d.y},k=cellKey(p);if(walkable(w,p)&&!distance.has(k)){distance.set(k,distance.get(cellKey(q[i]))+1);prev.set(k,q[i]);q.push(p);}}}return{cells:q,distance,prev};}
export function route(w,a,b){const {prev,distance}=distances(w,a);if(!distance.has(cellKey(b)))return[];let p=b,result=[];while(!same(p,a)){result.push({...p});p=prev.get(cellKey(p));}return result.reverse();}
export function createWorld(level=1,seed=Date.now()>>>0,inventory={}){
 const rng=random(seed),width=level<5?32:level<13?48:64,height=width*9/16,n=width,grid=Array.from({length:height},()=>Array(width).fill(1));
 const stack=[{x:1,y:1}];grid[1][1]=0;while(stack.length){const p=stack.at(-1),candidates=shuffle(dirs.map(d=>({x:p.x+d.x*2,y:p.y+d.y*2})).filter(q=>q.x>0&&q.y>0&&q.x<width-1&&q.y<height-1&&grid[q.y][q.x]===1),rng);if(!candidates.length){stack.pop();continue;}const q=candidates[0];grid[(q.y+p.y)/2][(q.x+p.x)/2]=0;grid[q.y][q.x]=0;stack.push(q);}
 for(let i=0;i<level+12;i++){const x=1+Math.floor(rng()*(width-2)),y=1+Math.floor(rng()*(height-2));if(grid[y][x]===1&&((grid[y][x-1]===0&&grid[y][x+1]===0)||(grid[y-1][x]===0&&grid[y+1][x]===0)))grid[y][x]=0;}
 const cx=Math.floor(width/2),cy=Math.floor(height/2),garden={x:cx,y:cy,tree:{x:cx,y:cy+1},bench:{x:cx+2,y:cy-1},arrival:{x:cx,y:cy+2}};
 for(let y=cy-3;y<=cy+3;y++)for(let x=cx-3;x<=cx+3;x++)grid[y][x]=0;
 const w={version:1,level,seed,n,width,height,grid,garden,leafFound:false,leafPlanted:false,player:{x:1,y:1,dir:'down',from:{x:1,y:1},step:0},items:[],time:0,hearts:3,power:0,key:false,collected:0,required:3+Math.floor((level-1)/3),charms:Math.min(3,inventory.charms||0),relics:inventory.relics||0,quest:{started:false,done:false},patrol:null,boss:null,finished:false,defeated:false,invulnerableUntil:0,moves:0};
 w.relicsAtStart=w.relics;
 const reach=distances(w,w.player),sorted=reach.cells.filter(p=>!inGarden(w,p)).sort((a,b)=>reach.distance.get(cellKey(b))-reach.distance.get(cellKey(a)));w.exit={...(level===20?garden.arrival:sorted[0])};
 const occupied=new Set([cellKey(w.player),cellKey(w.exit)]),available=shuffle(reach.cells.filter(p=>reach.distance.get(cellKey(p))>3&&!occupied.has(cellKey(p))&&!inGarden(w,p)),rng);
 const place=(type,filter=()=>true)=>{const i=available.findIndex(p=>!occupied.has(cellKey(p))&&filter(p));if(i<0)return;const p=available[i];occupied.add(cellKey(p));w.items.push({type,...p,done:false});return p;};
 place('key',p=>reach.distance.get(cellKey(p))>6);
 place('goldLeaf',p=>reach.distance.get(cellKey(p))>12);
 const fruit=[];for(let i=0;i<w.required+12;i++){const p=place('apple',p=>fruit.every(a=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)>=4));if(p)fruit.push(p);}if(level%5===0)place('chest');
 // NPC is near the entrance so the optional quest can be discovered early.
 const near=reach.cells.filter(p=>reach.distance.get(cellKey(p))>=2&&reach.distance.get(cellKey(p))<=5&&!occupied.has(cellKey(p)));if(near.length){const p=near[0];occupied.add(cellKey(p));w.items.push({type:'npc',...p,done:false});}
 place('note');
 if(level>=3){const main=new Set(route(w,w.player,w.exit).map(cellKey));for(let i=0;i<Math.min(7,1+Math.floor(level/3));i++)place('trap',p=>!main.has(cellKey(p)));}
 {const p=available.find(p=>reach.distance.get(cellKey(p))>9&&!same(p,w.exit));if(p)w.patrol={...p,from:{...p},step:0,dir:'down',next:1200,route:[],visits:{},ghostUntil:0};}
 // Functional hazards replace the old decorative balls and sticks.
 const hazards=[],mainPath=new Set(route(w,w.player,w.exit).map(cellKey));
 const spaced=p=>hazards.every(a=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)>=6);
 for(let i=0;i<2+Math.floor(level/6);i++){const p=place('puddle',spaced);if(p)hazards.push(p);}
 for(let i=0;i<2+Math.floor(level/7);i++){const p=place('candle',p=>spaced(p)&&!mainPath.has(cellKey(p)));if(p)hazards.push(p);}
 w.decorations=[];w.wetUntil=0;w.slowUntil=0;
 return w;
}
export function spikesRaised(w){return w.time%4000<2000;}
export class GardenGame{
 constructor(world,onEvent=()=>{}){this.w=world;this.onEvent=onEvent;world.decorations=[];world.wetUntil??=0;world.slowUntil??=0;
  // Upgrade the old front-left bench without moving the player or resetting progress.
  const g=world.garden;if(g&&g.bench.y>g.y){let p={x:g.x+2,y:g.y-1};if(same(p,world.player))p={x:g.x-2,y:g.y-1};g.bench=p;if(world.patrol)world.patrol.route=[];}
  if(g&&world.level===20){world.exit={...g.arrival};world.boss=null;}
 }
 emit(type,detail={}){this.onEvent({type,...detail});}
 hurt(cause='trap'){const w=this.w;if(w.time<w.invulnerableUntil)return;if(w.charms>0){w.charms--;w.invulnerableUntil=w.time+1800;this.emit('shield');this.emit('changed');return;}w.hearts=Math.max(0,w.hearts-1);w.invulnerableUntil=w.time+1800;if(!w.hearts){w.defeated=true;this.emit('lost');}else this.emit(cause);this.emit('changed');}
 contactGuard(){const w=this.w,m=w.patrol;if(!inGarden(w,w.player)&&m&&same(m,w.player)&&w.time>=(m.ghostUntil||0)){this.hurt('guardHit');m.ghostUntil=w.time+2400;}}
 plantLeaf(){const w=this.w;if(!w.garden||!w.leafFound||w.leafPlanted)return false;w.leafPlanted=true;w.relics=Math.min(20,w.relics+1);w.grownAt=w.time;this.emit('treeGrown',{n:w.relics});this.emit('changed');return true;}
 visitGarden(){const w=this.w;if(!w.finished||w.level!==20||!w.garden)return false;w.epilogue=true;const p={x:w.garden.x,y:w.garden.y+3};Object.assign(w.player,p,{from:{...p},step:w.time-350,dir:'up'});this.emit('changed');return true;}
 touchCandle(item){const w=this.w;if(item.extinguished)return;if(w.time<w.wetUntil){item.extinguished=true;item.extinguishedAt=w.time;w.wetUntil=0;this.emit('candleOut');this.emit('changed');}else this.hurt('candleHit');}
 triggerTrap(item){const cycle=Math.floor(this.w.time/4000);if(spikesRaised(this.w)&&item.lastHit!==cycle){item.lastHit=cycle;const w=this.w;w.hearts=Math.max(0,w.hearts-1);w.invulnerableUntil=w.time+700;if(!w.hearts){w.defeated=true;this.emit('lost');}else this.emit('trap');this.emit('changed');}}
 move(direction){const w=this.w,d=DIRECTIONS[direction];if(!d||(w.finished&&!w.epilogue)||w.defeated||w.boss||w.time-w.player.step<(w.time<w.slowUntil?350:145))return false;const p={x:w.player.x+d.x,y:w.player.y+d.y};w.player.dir=direction;if(!walkable(w,p))return false;w.player.from={x:w.player.x,y:w.player.y};Object.assign(w.player,p,{step:w.time});w.moves++;
  if(w.epilogue){if(same(p,w.garden.arrival)&&finalPortalReady(w))this.emit('comingSoon');this.emit('changed');return true;}
  w.player.duration=w.time<w.slowUntil?350:145;
  for(const item of w.items.filter(o=>same(o,p)&&!o.done)){
   if(item.type==='apple'){item.done=true;w.power++;w.collected++;this.emit('apple');}
   if(item.type==='key'){item.done=true;w.key=true;this.emit('key');}
   if(item.type==='goldLeaf'){item.done=true;w.leafFound=true;this.emit('goldLeaf');}
   if(item.type==='chest'){item.done=true;w.power+=2;w.hearts=Math.min(3,w.hearts+1);w.charms=Math.min(3,w.charms+1);this.emit('chest');}
   if(item.type==='trap')this.triggerTrap(item);
   if(item.type==='puddle'){w.wetUntil=w.time+20000;w.slowUntil=w.time+2000;this.emit('wet');}
   if(item.type==='candle')this.touchCandle(item);
   if(item.type==='npc'&&(!w.quest.started||(!w.quest.done&&w.collected>=3)))this.talk();
   if(item.type==='note'){item.done=true;this.emit('note',{index:(w.level-1)%5});}
  }
  this.contactGuard();
  const plantedNow=w.garden&&same(p,w.garden.arrival)&&this.plantLeaf();
  // Let the player SEE the newly lit hollow before a separate entrance opens the teaser.
  if(!w.defeated&&same(p,w.exit)){if(w.garden&&!w.leafPlanted)this.emit(w.leafFound?'needPlant':'needLeaf');else if(!w.key)this.emit('needKey');else if(w.power<w.required)this.emit('needApples',{n:w.required-w.power});else if(w.level===20&&!finalPortalReady(w))this.emit('needLeaves');else if(w.level===20&&plantedNow)this.emit('treePortalReady');else if(w.level===10){w.boss={hp:15,max:15,turn:0};this.emit('boss');}else this.complete();}
  this.emit('changed');return true;
 }
 talk(){const w=this.w;if(w.quest.done){this.emit('questAlready');return;}if(!w.quest.started){w.quest.started=true;this.emit('questAsk');}else if(w.collected>=3){w.quest.done=true;w.charms=Math.min(3,w.charms+1);w.power+=2;this.emit('questDone');}else this.emit('questPending',{n:w.collected});}
 complete(){const w=this.w;if(w.finished||(w.level===20&&!finalPortalReady(w)))return;w.finished=true;w.boss=null;if(!w.garden)w.relics=Math.max(w.relics,w.level);this.emit(w.level===20?'comingSoon':'completed');this.emit('changed');}
 card(kind){const w=this.w,b=w.boss;if(!b||w.defeated)return false;const cost={strike:1,protect:0,heal:2,focus:0}[kind];if(cost===undefined)return false;if(w.power<cost){this.emit('notEnough');return false;}w.power-=cost;if(kind==='strike')b.hp=Math.max(0,b.hp-3);if(kind==='heal')w.hearts=Math.min(3,w.hearts+1);if(kind==='focus')w.power+=2;b.turn++;if(!b.hp){this.complete();return true;}if(b.turn%3===0&&kind!=='protect'){w.hearts--;if(!w.hearts){w.defeated=true;this.emit('lost');}}this.emit('changed');return true;}
 tick(delta){const w=this.w;if((w.finished&&!w.epilogue)||w.defeated||w.boss)return;w.time+=Math.min(100,Math.max(0,delta));if(w.epilogue)return;for(const item of w.items)if(same(item,w.player)){if(item.type==='trap')this.triggerTrap(item);if(item.type==='puddle'){w.wetUntil=w.time+20000;w.slowUntil=w.time+2000;}if(item.type==='candle')this.touchCandle(item);}const m=w.patrol;if(!m||w.defeated)return;this.contactGuard();
  if(w.time<m.next)return;
  if(!m.route.length){const {cells,distance}=distances(w,m);const targets=cells.filter(p=>distance.get(cellKey(p))>5&&!same(p,w.exit)).sort((a,b)=>(m.visits[cellKey(a)]||0)-(m.visits[cellKey(b)]||0)||distance.get(cellKey(b))-distance.get(cellKey(a)));m.route=targets[0]?route(w,m,targets[0]):[];}
  const p=m.route.shift();m.from={x:m.x,y:m.y};m.step=w.time;if(p){const dx=p.x-m.x,dy=p.y-m.y;m.dir=dx>0?'right':dx<0?'left':dy>0?'down':'up';m.x=p.x;m.y=p.y;m.visits[cellKey(p)]=(m.visits[cellKey(p)]||0)+1;}m.next=w.time+1100;
  this.contactGuard();
 }
}
export function validWorld(w){if(!w||w.version!==1||!Number.isInteger(w.level)||w.level<1||w.level>20)return false;const {width,height}=worldSize(w),legacy=w.width===undefined&&w.height===undefined;if(legacy?![15,19,23,27,31].includes(w.n):![[32,18],[48,27],[64,36]].some(([x,y])=>width===x&&height===y))return false;if(!Array.isArray(w.grid)||w.grid.length!==height||!w.grid.every(row=>Array.isArray(row)&&row.length===width&&row.every(v=>v===0||v===1)))return false;const coord=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&walkable(w,p);
 if(w.garden){const g=w.garden,ground=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&w.grid[p.y][p.x]===0;
  if(!ground(g)||!ground(g.tree)||!ground(g.bench)||!coord(g.arrival)||g.x<3||g.y<3||g.x+3>=width||g.y+3>=height||typeof w.leafFound!=='boolean'||typeof w.leafPlanted!=='boolean'||(w.leafPlanted&&!w.leafFound)||!Number.isInteger(w.relics)||w.relics<0||w.relics>20)return false;
 }
 if(w.epilogue&&(!w.garden||!w.finished||w.level!==20||w.relics!==20))return false;
 return coord(w.player)&&coord(w.exit)&&Array.isArray(w.items)&&w.items.length<100&&w.items.every(coord)&&Number.isFinite(w.time)&&w.time>=0&&Number.isFinite(w.power)&&w.power>=0&&w.hearts>=0&&w.hearts<=3&&w.quest&&Number.isFinite(w.relics);}
