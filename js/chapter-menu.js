import {drawGardenTree} from './tree-renderer.js';
export function chapterInfo(index,world){
 const leaves=Math.max(0,Math.min(20,world?.relics||0));
 const completed=world?.finished?Math.min(20,world.level):Math.max(0,(world?.level||1)-1);
 return {index:Math.max(0,Math.min(1,index)),leaves,completed,level:world?.level||1,hasSave:!!world};
}
export class ChapterMenu{
 constructor({root,assets,t,onPlay,onRestart,onSettings,onSound}){
  Object.assign(this,{root,assets,t,onPlay,onRestart,onSettings,onSound});this.index=0;this.world=null;this.settings={};
  const el=id=>root.querySelector('#'+id);this.el=el;
  el('chapterPrev').onclick=()=>this.select(this.index-1);el('chapterNext').onclick=()=>this.select(this.index+1);
  root.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>this.select(Number(b.dataset.chapter)));
  el('continueGame').onclick=()=>{if(this.index===0)this.onPlay();else this.select(0);};el('newGame').onclick=onRestart;
  el('settingsHome').onclick=onSettings;el('menuSound').onclick=onSound;
  let start=null;const stage=el('chapterStage');stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;start={x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)this.select(this.index+(dx<0?1:-1));});stage.addEventListener('pointercancel',()=>start=null);
  root.addEventListener('keydown',e=>{if(root.hidden||document.querySelector('#modal:not([hidden])'))return;if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();this.select(this.index+(e.code==='ArrowRight'?1:-1));}});
 }
 select(index){this.index=Math.max(0,Math.min(1,index));this.update(this.world,this.settings);}
 update(world,settings){
  this.world=world;this.settings=settings;const m=chapterInfo(this.index,world),castle=m.index===1,t=this.t,e=this.el;
  this.root.dataset.chapter=castle?'castle':'garden';e('chapterNumber').textContent=t('chapterNumber',{n:m.index+1});e('chapterName').textContent=t(castle?'castleName':'gardenName');
  e('chapterStatus').textContent=t(castle?'chapterPreview':'availableChapter');e('chapterDescription').textContent=t(castle?'castleMenuDescription':'gardenMenuDescription');
  const image=castle?'assets/menu-castle-v8.png':'assets/menu-garden-v8.png';if(e('chapterImage').getAttribute('src')!==image)e('chapterImage').src=image;e('chapterImage').alt=t(castle?'castleDiorama':'gardenDiorama');
  e('chapterPrev').disabled=!castle;e('chapterNext').disabled=castle;e('chapterPrev').ariaLabel=t('previousChapter');e('chapterNext').ariaLabel=t('nextChapter');
  this.root.querySelectorAll('[data-chapter]').forEach(b=>{const selected=Number(b.dataset.chapter)===m.index;b.setAttribute('aria-pressed',String(selected));b.ariaLabel=t('chapterNumber',{n:Number(b.dataset.chapter)+1});});
  e('chapterTree').hidden=castle;e('chapterProgress').hidden=castle;e('chapterNotice').hidden=!castle;e('chapterNotice').textContent=t('castleNotice');
  e('homeProgress').textContent=t('chapterAreas',{n:m.completed});e('leafProgress').textContent=t('chapterLeaves',{n:m.leaves});e('leafBar').style.width=`${m.leaves*5}%`;
  e('leafTrack').setAttribute('aria-valuenow',String(m.leaves));e('leafTrack').ariaLabel=t('chapterLeaves',{n:m.leaves});
  e('continueGame').disabled=false;e('continueGame').textContent=t(castle?'backToGarden':m.hasSave?'continueArea':'startChapter',{n:m.level});
  e('newGame').hidden=castle||!m.hasSave;e('menuSound').textContent=settings.music||settings.effects?'♪':'♫';e('menuSound').ariaLabel=t(settings.music||settings.effects?'muteSound':'enableSound');e('menuSound').setAttribute('aria-pressed',String(!!(settings.music||settings.effects)));
  e('settingsHome').ariaLabel=t('settings');
  e('chapterStage').ariaLabel=t('chapterSelect');this.root.querySelector('.chapter-dots').ariaLabel=t('chapters');
 }
 draw(time){if(this.root.hidden||document.hidden||this.index!==0)return;const c=this.el('chapterTree'),ctx=c.getContext('2d');ctx.clearRect(0,0,128,128);ctx.imageSmoothingEnabled=false;drawGardenTree(ctx,this.assets,{...this.world,time},64,122,128,matchMedia('(prefers-reduced-motion: reduce)').matches);}
}
