import {characterPose,itemPose,spikePose} from './visual-motion.js';
import {spikesRaised,worldSize} from './world.js';
import {buildWallTiles,wallMask} from './walls.js';
import {SmoothCamera,actorPosition} from './camera.js';
import {drawGardenTree} from './tree-renderer.js';
import {portalFrame,orderScene} from './sprite-animation.js';
export async function loadAssets(onProgress=()=>{},base='assets'){
 const files={tiles:'tiles.png',walls:'walls-v3.png',candle:'candle-v3.png',puddle:'puddle-v3.png',props:'hazards-notes-v3.png',hero:'hero.png',patrol:'patrol.png',npc:'mira-v2.png',items:'items.png',background:'garden-bg.jpg'},assets={};let loaded=0;
 Object.assign(files,{floor:'floor-v12.png',details:'details-v12.png',items:'items-v12.png',walls:'hedge-v12.png',menuGarden:'menu-garden-v8.png',menuCastle:'menu-castle-v8.png',hero:'hero-v12.png',patrol:'patrol-v12.png',npc:'npc-v12.png',portal:'portal-v7.png',treePortal:'tree-vortex-v9.png',tree:'tree-growth-v9.png',gardenProps:'garden-props-v6_1.png',teaser:'castle-teaser-v6.jpg'});
 await Promise.all(Object.entries(files).map(async([key,file])=>{const image=new Image();image.src=`${base}/${file}`;await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error(file));if(image.complete&&image.naturalWidth)resolve();});assets[key]=image;onProgress(++loaded/Object.keys(files).length);}));return assets;
}
export class Renderer{
 constructor(canvas,assets){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.assets=assets;this.frames={};for(const [name,cols,rows]of[['candle',2,2],['puddle',2,2],['props',4,2]])this.frames[name]=Array.from({length:cols*rows},(_,i)=>({sx:i%cols*128,sy:Math.floor(i/cols)*128,sw:128,sh:128}));for(const name of ['hero','patrol','npc'])this.frames[name]=Array.from({length:24},(_,i)=>({sx:i%6*96,sy:Math.floor(i/6)*96,sw:96,sh:96}));for(const name of ['items','details'])this.frames[name]=Array.from({length:16},(_,i)=>({sx:i%4*128,sy:Math.floor(i/4)*128,sw:128,sh:128}));this.wallTiles=buildWallTiles(assets.walls);this.static=document.createElement('canvas');this.staticCtx=this.static.getContext('2d',{alpha:false});this.world=null;this.view={x:0,y:0,cell:48,ox:0,oy:0};this.zoom=true;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;}
 setWorld(w){
  this.world=w;this.heroWalkTime=0;this.heroWalkLastTime=w.time;this.frames.portal=Array.from({length:12},(_,i)=>({sx:i%4*128,sy:Math.floor(i/4)*128,sw:128,sh:128}));this.camera=new SmoothCamera();const c=48,{width,height}=worldSize(w);this.static.width=width*c;this.static.height=height*c;const ctx=this.staticCtx;ctx.imageSmoothingEnabled=false;
  this.heroLastMotionTime=-Infinity;
  const tint=['#ead59a18','#adc68a22','#99c9c122','#b8a5d322'][Math.floor((w.level-1)/5)];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){ctx.drawImage(this.assets.floor,0,0,128,128,x*c,y*c,c,c);ctx.fillStyle=tint;ctx.fillRect(x*c,y*c,c,c);}
  if(w.garden){const g=w.garden;
   // A continuous, softly edged garden clearing, not a checkerboard of cells.
   ctx.fillStyle='#c3b78330';ctx.beginPath();ctx.ellipse((g.x+.5)*c,(g.y+.8)*c,c*3.05,c*2.7,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#efe0b655';ctx.beginPath();ctx.ellipse((g.x+.5)*c,(g.y+.65)*c,c*2.9,c*2.55,0,0,Math.PI*2);ctx.fill();
   // Sparse irregular stepping stones behind the tree lead to the side bench.
   for(const [dx,dy,s]of[[.9,-.7,.28],[1.45,-.6,.34],[1.9,-.45,.26]]){ctx.fillStyle='#b5a47a55';ctx.fillRect((g.x+dx)*c,(g.y+dy+.06)*c,c*s,c*.16);ctx.fillStyle='#e5d6ad';ctx.fillRect((g.x+dx)*c,(g.y+dy)*c,c*s,c*.16);}
  }
  ctx.save();ctx.filter='drop-shadow(3px 5px 1px #263e2f70)';for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(w.grid[y][x])ctx.drawImage(this.wallTiles[wallMask(w,x,y)],x*c,y*c,c,c);ctx.restore();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(w.grid[y][x])ctx.drawImage(this.wallTiles[wallMask(w,x,y)],x*c,y*c,c,c);
 }
 sprite(sheet,index,x,y,size,alpha=1){const f=this.frames[sheet][index],ctx=this.ctx,ratio=Math.min(size/f.sw,size/f.sh),dw=f.sw*ratio,dh=f.sh*ratio;ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(this.assets[sheet],f.sx,f.sy,f.sw,f.sh,Math.round(x+(size-dw)/2),Math.round(y+(size-dh)/2),Math.round(dw),Math.round(dh));ctx.restore();}
 shadow(x,y,cell,alpha=.18){const ctx=this.ctx;ctx.save();const g=ctx.createRadialGradient(x,y,0,x,y,cell*.3);g.addColorStop(0,`rgba(44,55,33,${alpha})`);g.addColorStop(1,'rgba(44,55,33,0)');ctx.translate(x,y);ctx.scale(1,.32);ctx.fillStyle=g;ctx.translate(-x,-y);ctx.fillRect(x-cell*.32,y-cell*.32,cell*.64,cell*.64);ctx.restore();}
 light(x,y,radius,color,strength){const ctx=this.ctx;ctx.save();ctx.globalCompositeOperation='screen';const g=ctx.createRadialGradient(x,y,0,x,y,radius);g.addColorStop(0,`rgba(${color},${strength})`);g.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);ctx.restore();}
 draw(){
  const w=this.world;if(!w)return;const canvas=this.canvas,ctx=this.ctx,rect=canvas.getBoundingClientRect(),width=Math.max(1,Math.round(rect.width)),height=Math.max(1,Math.round(rect.height));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}ctx.imageSmoothingEnabled=false;ctx.fillStyle='#e8d6ae';ctx.fillRect(0,0,width,height);
  const size=worldSize(w),player=actorPosition(w.player,w.time,w.player.duration||145,this.reduced),view=this.camera.update({width,height,mapWidth:size.width,mapHeight:size.height,player,time:w.time,zoom:this.zoom,reduced:this.reduced}),{x:vx,y:vy,cell,ox,oy}=view;this.view=view;ctx.drawImage(this.static,ox-vx*cell,oy-vy*cell,size.width*cell,size.height*cell);
  const pos=p=>({x:ox+(p.x-vx)*cell,y:oy+(p.y-vy)*cell}),phase=this.reduced?0:w.time/1000,scene=[];
  // Old placeholder decorations are intentionally not rendered.
  const prop=(index,p,size)=>ctx.drawImage(this.assets.gardenProps,index%2*128,Math.floor(index/2)*128,128,128,p.x,p.y,size,size);
  if(w.garden){const g=w.garden,root=pos(g.tree),bench=pos(g.bench);
   // Larger flower beds frame the foreground, leaving the tree approach open.
   for(const dx of[-2.1,2.1]){const p=pos({x:g.x+dx,y:g.y+1.8});scene.push({depth:g.y+2.7,draw:()=>prop(3,{x:p.x-cell*.4,y:p.y-cell*.5},cell*1.9)});}
   scene.push({depth:g.bench.y+.9,draw:()=>prop(2,{x:bench.x-cell*.45,y:bench.y-cell*.65},cell*1.9)});
   scene.push({depth:g.tree.y+.95,draw:()=>drawGardenTree(ctx,this.assets,w,root.x+cell*.5,root.y+cell,cell*4,this.reduced)});
  }
  const portal=pos(w.exit),open=w.level!==20&&w.key&&w.power>=w.required&&(!w.garden||w.leafPlanted);if(w.level!==20)scene.push({depth:w.exit.y+.95,draw:()=>{ctx.save();ctx.filter=open?'none':'grayscale(1) brightness(.65)';this.sprite('portal',open?portalFrame(w.time,this.reduced):0,portal.x-cell*.1,portal.y-cell*.2,cell*1.2);ctx.restore();}});
  for(const item of w.items){if(item.done)continue;const p=pos(item);if(p.x<-cell||p.y<-cell||p.x>width||p.y>height)continue;
   if(item.type==='goldLeaf'){ctx.save();ctx.fillStyle='#77502322';ctx.beginPath();ctx.ellipse(p.x+cell*.5,p.y+cell*.79,cell*.23,cell*.065,0,0,Math.PI*2);ctx.fill();ctx.restore();this.sprite('items',itemPose(w.time,3,this.reduced,item.x*70),p.x,p.y+Math.sin(phase*2)*cell*.025,cell);this.light(p.x+cell*.5,p.y+cell*.45,cell*.7,'255,199,62',.08); continue;}
   if(item.type==='note'){this.sprite('details',12+(this.reduced?0:Math.floor(w.time/250)%4),p.x,p.y,cell);continue;}
   if(item.type==='trap'){this.sprite('details',4+spikePose(w.time,this.reduced),p.x,p.y,cell);continue;}
   if(item.type==='puddle'){this.sprite('details',8+(this.reduced?0:Math.floor(w.time/230)%4),p.x,p.y,cell);continue;}
   if(item.type==='candle'){if(!item.extinguished){const glow=.12+Math.sin(phase*9+item.x)*.025;ctx.save();ctx.fillStyle=`rgba(255,167,41,${glow})`;ctx.beginPath();ctx.ellipse(p.x+cell*.5,p.y+cell*.7,cell*.55,cell*.24,0,0,7);ctx.fill();ctx.restore();}if(item.extinguished)this.sprite('candle',3,p.x,p.y,cell);else{this.sprite('details',this.reduced?0:Math.floor(w.time/140)%4,p.x,p.y,cell);this.light(p.x+cell*.5,p.y+cell*.4,cell*.9,'255,170,54',this.reduced?.12:.12+Math.sin(phase*7)*.02);}continue;}
   if(item.type==='npc'){const dx=w.player.x-item.x,dy=w.player.y-item.y,row=Math.abs(dx)>Math.abs(dy)?dx>0?2:1:dy<0?3:0;scene.push({depth:item.y+.9,draw:()=>{this.shadow(p.x+cell*.5,p.y+cell*.85,cell);this.sprite('npc',characterPose(w.time,['down','left','right','up'][row],false,this.reduced),p.x,p.y-cell*.05,cell*1.08);}});continue;}
   ctx.save();ctx.fillStyle='#59452326';ctx.beginPath();ctx.ellipse(p.x+cell*.5,p.y+cell*.84,cell*.23,cell*.065,0,0,Math.PI*2);ctx.fill();ctx.restore();const bob=item.type==='apple'?Math.sin(phase*3+item.x+item.y)*cell*.025:0;this.sprite('items',itemPose(w.time,{apple:0,key:1,chest:2}[item.type],this.reduced,item.x*70+item.y*110),p.x+cell*.08,p.y+cell*.08+bob,cell*.84);if(item.type==='apple'&&Math.floor(phase*3+item.x)%5===0){ctx.fillStyle='#fff4c1';ctx.fillRect(p.x+cell*.63,p.y+cell*.23+bob,cell*.06,cell*.06);}
  }
  const actor=(a,sheet,duration,alpha)=>{const progress=this.reduced?1:Math.min(1,Math.max(0,(w.time-a.step)/duration)),moving=progress<1&&(a.x!==a.from.x||a.y!==a.from.y),p=pos(actorPosition(a,w.time,duration,this.reduced));this.shadow(p.x+cell*.5,p.y+cell*.85,cell,alpha*.2);this.sprite(sheet,characterPose(w.time,a.dir,moving,this.reduced,w.time-a.step),p.x-cell*.04,p.y-cell*.1,cell*1.1,alpha);if(sheet==='patrol')this.light(p.x+cell*.3,p.y+cell*.58,cell*.6,'255,179,65',.08);};
  if(w.patrol){const p=actorPosition(w.patrol,w.time,420,this.reduced);scene.push({depth:p.y+.9,draw:()=>actor(w.patrol,'patrol',420,w.time<w.patrol.ghostUntil?.4:1)});}
  const moving=w.time-w.player.step<(w.player.duration||145)&& (w.player.x!==w.player.from.x||w.player.y!==w.player.from.y);if(moving)this.heroLastMotionTime=w.time;const walking=moving||w.time-this.heroLastMotionTime<90;if(walking)this.heroWalkTime+=Math.max(0,Math.min(100,w.time-this.heroWalkLastTime));this.heroWalkLastTime=w.time;
  scene.push({depth:player.y+.9,draw:()=>{const p=pos(player),alpha=w.time<w.invulnerableUntil&&Math.floor(w.time/130)%2?.5:1;this.shadow(p.x+cell*.5,p.y+cell*.85,cell,alpha*.2);this.sprite('hero',characterPose(w.time,w.player.dir,walking,this.reduced,this.heroWalkTime),p.x-cell*.1,p.y-cell*.2,cell*1.2,alpha);}});
  for(const entry of orderScene(scene))entry.draw();
  if(open)this.light(portal.x+cell*.5,portal.y+cell*.5,cell,'68,195,255',.13);
  const sunlight=ctx.createLinearGradient(0,0,width,height);sunlight.addColorStop(0,'rgba(255,235,156,.07)');sunlight.addColorStop(.6,'rgba(255,239,188,0)');sunlight.addColorStop(1,'rgba(30,65,56,.04)');ctx.fillStyle=sunlight;ctx.fillRect(0,0,width,height);
 }
 directionAt(clientX,clientY){const rect=this.canvas.getBoundingClientRect(),v=this.view,x=Math.floor((clientX-rect.left-v.ox)/v.cell+v.x),y=Math.floor((clientY-rect.top-v.oy)/v.cell+v.y),dx=x-this.world.player.x,dy=y-this.world.player.y;if(!dx&&!dy)return null;return Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';}
}
