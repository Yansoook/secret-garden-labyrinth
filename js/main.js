import{GardenGame,createWorld,DIRECTIONS}from'./world.js';
import{loadAssets,Renderer}from'./renderer.js';
import{Platform}from'./platform.js';
import{GardenAudio}from'./audio.js';
import{t,setLanguage,getLanguage}from'./i18n.js';
import{paintZoomButton,isZoomShortcut}from'./zoom-control.js';
import{startingLeaves,finalPortalReady}from'./garden.js';
import{ChapterMenu}from'./chapter-menu.js';
let chapterMenu=null;
const $=id=>document.getElementById(id),audio=new GardenAudio(),pauseReasons=new Set();
let settings={music:true,effects:true,volume:.45,language:'auto'},world=null,game=null,renderer=null,save=null,state='home',modalKind=null,modalHistory=[],sdkLanguage='ru',held=null,lastFrame=0,lastStep=0,messageKey='welcome',messageValues={},modalData=null;
const platform=new Platform(reason=>{pauseReasons.add(reason||'sdk');held=null;syncActivity();saveNow(true);},reason=>{pauseReasons.delete(reason||'sdk');syncActivity();});
function active(){return state==='playing'&&(!modalKind||modalKind==='boss')&&!pauseReasons.size;}
function syncActivity(){const on=active();audio.setActive(on);platform.gameplay(on);}
function applyLanguage(){setLanguage(settings.language==='auto'?sdkLanguage:settings.language);$('pauseButton').ariaLabel=t('menu');$('closeModal').ariaLabel=t('close');updateZoomUI();$('board').ariaLabel=t('board');$('health').ariaLabel=t('health');document.querySelectorAll('[data-dir]').forEach(b=>b.ariaLabel=t(b.dataset.dir));updateHUD();updateHome();if(modalKind)renderModal();}
function updateZoomUI(){if(renderer)paintZoomButton($('zoomButton'),renderer.zoom,t);}
function toggleZoom(){if(!active()||modalKind)return;renderer.zoom=!renderer.zoom;updateZoomUI();renderer.draw();}
function saveNow(important=false){save=platform.save({world,settings},important);$('saveIndicator').textContent=t(platform.cloudStatus==='cloud'?'cloudSave':platform.cloudStatus==='failed'?'saveFail':'saved');updateHome();}
function updateHome(){chapterMenu?.update(world,settings);}
function updateHUD(){if(!world)return;$('health').replaceChildren(...Array.from({length:3},(_,i)=>{const el=document.createElement('span');el.textContent='♥';if(i>=world.hearts)el.className='heart-empty';return el;}));$('levelLabel').textContent=t('level',{n:world.level});$('powerLabel').textContent=`${world.power}/${world.required}`;$('relicLabel').textContent=`${world.relics}/20`;$('goalLabel').textContent=t(world.epilogue||finalPortalReady(world)?'goalTreePortal':world.garden&&!world.leafPlanted?(world.leafFound?'goalPlant':'goalLeaf'):!world.key?'goalKey':world.power<world.required?'goalApples':world.level===20&&world.relics<20?'needLeaves':'goalExit',{p:world.power,need:world.required});$('regionLabel').textContent=t('regions')[Math.min(3,Math.floor((world.level-1)/5))];$('message').textContent=t(messageKey,messageValues);}
function toast(key,values={}){messageKey=key;messageValues=values;updateHUD();}
function button(label,handler,primary=false){const b=document.createElement('button');b.textContent=t(label);b.classList.toggle('primary',primary);b.onclick=()=>{audio.unlock();handler();};return b;}
function paragraph(text,className=''){const p=document.createElement('p');p.textContent=text;p.className=className;return p;}
function openModal(kind,data=null,push=false){held=null;if(push&&modalKind)modalHistory.push({kind:modalKind,data:modalData});modalKind=kind;modalData=data;renderModal();syncActivity();}
function hideModal(){modalKind=null;modalHistory=[];modalData=null;$('modal').hidden=true;syncActivity();(state==='home'?$('continueGame').disabled?$('chapterPrev'):$('continueGame'):$('board')).focus({preventScroll:true});}
function closeModal(){if(['lost','completed','final','confirm','comingSoon'].includes(modalKind))return;if(modalHistory.length){const back=modalHistory.pop();modalKind=back.kind;modalData=back.data;renderModal();syncActivity();}else hideModal();}
function restorePrevious(){if(modalHistory.length){const back=modalHistory.pop();modalKind=back.kind;modalData=back.data;renderModal();syncActivity();}else hideModal();}
function renderModal(){const kind=modalKind,content=$('modalContent'),actions=$('modalActions');$('modal').hidden=!kind;if(!kind)return;content.replaceChildren();actions.replaceChildren();$('closeModal').hidden=['lost','completed','final','confirm','boss'].includes(kind);$('modalTitle').textContent=t(kind==='dialog'?(modalData?.title||'introName'):kind==='help'?'how':kind==='confirm'?modalData.title:kind==='boss'?'boss':kind);
 if(kind==='pause'){actions.append(button('continue',()=>closeModal(),true),button('restart',()=>confirmRestart()),button('save',()=>{saveNow(true);toast('saved');}),button('settings',()=>openModal('settings',null,true)),button('exit',()=>goHome()));if(platform.sdk)actions.append(button('reward',()=>rewardPower()));}
 if(kind==='settings'){
  for(const [name,key]of[['music','music'],['effects','effects']]){const row=document.createElement('label');row.className='setting-row';const text=document.createElement('span');text.textContent=t(key);const input=document.createElement('input');input.type='checkbox';input.checked=settings[name];input.onchange=()=>{settings[name]=input.checked;audio.configure(settings);saveNow();};row.append(text,input);content.append(row);}
  const volume=document.createElement('label');volume.className='setting-row';volume.append(document.createTextNode(getLanguage()==='ru'?'Громкость':'Volume'));const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='1';slider.step='.05';slider.value=settings.volume;slider.oninput=()=>{settings.volume=Number(slider.value);audio.configure(settings);};slider.onchange=()=>saveNow();volume.append(slider);content.append(volume);
  const row=document.createElement('label');row.className='setting-row';row.append(document.createTextNode(t('language')));const select=document.createElement('select');for(const [value,label]of[['auto',t('auto')],['ru','Русский'],['en','English']]){const opt=document.createElement('option');opt.value=value;opt.textContent=label;select.append(opt);}select.value=settings.language;select.onchange=()=>{settings.language=select.value;applyLanguage();saveNow();};row.append(select);content.append(row);actions.append(button('close',()=>closeModal(),true));
 }
 if(kind==='help'){content.append(paragraph(t('help'),'help-copy'));actions.append(button('close',()=>closeModal(),true));}
 if(kind==='dialog'){content.append(paragraph(modalData.text));actions.append(button('next',()=>hideModal(),true));}
 if(kind==='confirm'){content.append(paragraph(t(modalData.text)));actions.append(button('continue',()=>modalData.action(),true),button('cancel',()=>restorePrevious()));}
 if(kind==='lost'){content.append(paragraph(t('lostText')));actions.append(button('restart',()=>restart(),true));if(platform.sdk)actions.append(button('rewardHeal',()=>rewardHearts()));actions.append(button('exit',()=>goHome()));}
 if(kind==='completed'){content.append(paragraph(t('completedText')));actions.append(button('nextLevel',()=>nextLevel(),true),button('exit',()=>goHome()));}
 if(kind==='final'){content.append(paragraph(t(world.garden?'treeFinal':'finalText')));actions.append(button('visitTree',()=>{if(game.visitGarden()){hideModal();toast('goalTreePortal');saveNow(true);}else openModal('comingSoon');},true),button('replay',()=>newJourney()),button('exit',()=>goHome()));}
 if(kind==='comingSoon'){$('modalTitle').textContent=t('chapterVictory');$('closeModal').hidden=true;content.append(paragraph(t('chapterVictoryText')));const img=document.createElement('img');img.src='assets/castle-teaser-v6.jpg';img.alt=t('castleImage');img.className='chapter-poster';content.append(img,paragraph(t('castleStory')),paragraph(t('castleNotice'),'muted'));actions.append(button('exit',()=>goHome(),true));}
 if(kind==='boss'){
  const b=world.boss;if(!b){hideModal();return;}const portrait=document.createElement('div');portrait.className='boss-portrait';content.append(portrait,paragraph(t('bossHp',{hp:b.hp,max:b.max,p:world.power})));const bar=document.createElement('div');bar.className='boss-bar';const fill=document.createElement('i');fill.style.width=`${b.hp/b.max*100}%`;bar.append(fill);content.append(bar,paragraph(t('bossTurn',{n:b.turn+1,intent:t((b.turn+1)%3===0?'bossAttack':'bossRest')})));if(!b.turn)content.append(paragraph(t('bossIntro'),'muted'));
  const cards=document.createElement('div');cards.className='cards';for(const key of['strike','protect','heal','focus']){const btn=button(key,()=>{if(!active())return;game.card(key);if(modalKind==='boss')renderModal();});const small=document.createElement('small');small.textContent=t(key+'Hint');btn.append(small);cards.append(btn);}actions.append(cards,button('menu',()=>openModal('pause',null,true)));
 }
 requestAnimationFrame(()=>{const target=$('modalActions').querySelector('button')||$('closeModal');target?.focus({preventScroll:true});});
}
function event(e){if(e.type==='changed'){saveNow();updateHUD();return;}if(['apple','key','chest','trap','shield'].includes(e.type))audio.effect(e.type);if(['candleHit','guardHit'].includes(e.type))audio.effect('trap');
 if(e.type==='comingSoon'){openModal('comingSoon');saveNow(true);return;}
 if(e.type==='goldLeaf'||e.type==='treeGrown')audio.effect('key');
 if(e.type==='boss'){openModal('boss');saveNow(true);return;}
 if(['lost','completed','final'].includes(e.type)){modalHistory=[];openModal(e.type);saveNow(true);return;}
 if(e.type==='note'){toast('gardenNote',{text:t('notes')[e.index]});return;}
 if(e.type.startsWith('quest')){toast(e.type,{n:e.n});return;}
 toast(e.type,e);
}
function attachWorld(w){world=w;game=new GardenGame(world,event);renderer.setWorld(world);lastStatus=-1;toast(w.epilogue?'goalTreePortal':w.garden?w.leafPlanted?'treeGrown':w.leafFound?'goldLeaf':'welcome':'legacyWelcome',{n:w.relics});updateHome();}
function enter(){if(!world)return;audio.unlock();platform.fullscreen();state='playing';$('home').hidden=true;$('play').hidden=false;hideModal();updateHUD();renderer.draw();if(world.defeated)openModal('lost');else if(world.finished)openModal(world.level===20?'comingSoon':'completed');else if(world.boss)openModal('boss');}
 function newJourney(){modalHistory=[];attachWorld(createWorld());enter();saveNow(true);toast('intro');}
function askNew(){if(world){openModal('confirm',{title:'newConfirm',text:'newConfirmText',action:newJourney});}else newJourney();}
function confirmRestart(){openModal('confirm',{title:'restartConfirm',text:'restartConfirmText',action:restart},true);}
function restart(){const seed=world.seed,level=world.level,relics=startingLeaves(world);attachWorld(createWorld(level,seed,{relics}));modalHistory=[];hideModal();saveNow(true);}
async function nextLevel(){if(!world.finished||world.level===20)return;const level=world.level+1,relics=world.relics,charms=world.charms;saveNow(true);$('modalActions').querySelectorAll('button').forEach(b=>b.disabled=true);if(world.level%3===0)await platform.ad(false);attachWorld(createWorld(level,Date.now()>>>0,{relics,charms}));modalHistory=[];hideModal();saveNow(true);}
function goHome(){saveNow(true);state='home';held=null;$('play').hidden=true;$('home').hidden=false;hideModal();updateHome();syncActivity();}
async function rewardPower(){const shown=await platform.ad(true,()=>{world.power+=2;saveNow(true);toast('adReward');});if(!shown)toast('adUnavailable');if(modalKind==='pause')renderModal();}
async function rewardHearts(){const shown=await platform.ad(true,()=>{world.hearts=3;world.defeated=false;if(world.boss)world.boss.turn=0;saveNow(true);});if(!shown){toast('adUnavailable');return;}if(!world.defeated){hideModal();if(world.boss)openModal('boss');toast('adReward');}}
function move(dir){if(!active()||modalKind||world.boss)return;game.move(dir);}
function bindInput(){
 $('pauseButton').onclick=()=>{if(state==='playing'&&!modalKind){saveNow(true);openModal('pause');}};$('closeModal').onclick=closeModal;
 $('zoomButton').onclick=toggleZoom;updateZoomUI();
 document.addEventListener('keydown',e=>{if(isZoomShortcut(e)&&active()&&!modalKind){e.preventDefault();toggleZoom();}});
 const keys={ArrowUp:'up',KeyW:'up',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left'};
 document.addEventListener('keydown',e=>{if(e.code==='Escape'){e.preventDefault();if(platform.adRunning)return;if(modalKind==='boss')openModal('pause',null,true);else if(modalKind)closeModal();else if(state==='playing'){saveNow(true);openModal('pause');}return;}if(e.code==='Tab'&&modalKind){const list=[...$('modal').querySelectorAll('button:not([hidden]):not(:disabled),input,select')];const first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;}if(keys[e.code]&&state==='playing'){if(modalKind)return;e.preventDefault();held=keys[e.code];if(!e.repeat){move(held);lastStep=world.time;}}});
 document.addEventListener('keyup',e=>{if(keys[e.code]===held)held=null;});
 document.querySelectorAll('[data-dir]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();audio.unlock();held=b.dataset.dir;move(held);lastStep=world.time;b.setPointerCapture(e.pointerId);});for(const name of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>held=null);});
 let start=null;$('board').addEventListener('pointerdown',e=>{e.preventDefault();if(!active())return;audio.unlock();start={x:e.clientX,y:e.clientY};$('board').setPointerCapture(e.pointerId);});$('board').addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;const dir=Math.hypot(dx,dy)>18?Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up':renderer.directionAt(e.clientX,e.clientY);start=null;move(dir);});$('board').addEventListener('pointercancel',()=>start=null);
 document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('dragstart',e=>e.preventDefault());
 const visibility=()=>{if(document.hidden){pauseReasons.add('hidden');held=null;saveNow(true);}else {pauseReasons.delete('hidden');platform.flush();}syncActivity();};document.addEventListener('visibilitychange',visibility);
 window.addEventListener('online',()=>platform.flush());
 window.addEventListener('blur',()=>{pauseReasons.add('blur');held=null;syncActivity();saveNow(true);});window.addEventListener('focus',()=>{pauseReasons.delete('blur');syncActivity();});window.addEventListener('pagehide',()=>saveNow(true));window.addEventListener('resize',()=>renderer?.draw());
}
let lastDraw=0,lastStatus=-1;
function frame(timestamp){const delta=lastFrame?Math.min(100,timestamp-lastFrame):0;lastFrame=timestamp;if(active()){game.tick(delta);if(held&&!modalKind&&world.time-lastStep>=170){move(held);lastStep=world.time;}}if(state==='home'&&timestamp-lastDraw>=1000/30){chapterMenu?.draw(timestamp);lastDraw=timestamp;}if(state==='playing'&&timestamp-lastDraw>=1000/30){renderer.draw();lastDraw=timestamp;const status=Math.max(0,Math.ceil((world.wetUntil-world.time)/1000));if(status!==lastStatus){lastStatus=status;$('regionLabel').textContent=t('regions')[Math.min(3,Math.floor((world.level-1)/5))]+(status?t('wetStatus',{n:status}):'');}}requestAnimationFrame(frame);}
async function boot(){try{const [assets,language]=await Promise.all([loadAssets(p=>$('loadProgress').value=p*100),platform.init()]);sdkLanguage=language;save=await platform.load();if(save){settings={...settings,...save.settings};world=save.world;}audio.configure(settings);renderer=new Renderer($('board'),assets);chapterMenu=new ChapterMenu({root:$('home'),assets,t,onPlay:()=>world?enter():newJourney(),onRestart:askNew,onSettings:()=>{audio.unlock();openModal('settings');},onSound:()=>{const enabled=!(settings.music||settings.effects);settings.music=enabled;settings.effects=enabled;audio.configure(settings);saveNow();}});applyLanguage();if(world)attachWorld(world);updateHome();bindInput();$('loading').hidden=true;$('home').hidden=false;platform.ready();requestAnimationFrame(frame);}catch(e){console.error('Game loading failed',e);$('loadingText').textContent=t('loadError');$('retryLoad').hidden=false;$('retryLoad').onclick=()=>location.reload();}}
boot();
