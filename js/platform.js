import{validWorld}from'./world.js';
export function withTimeout(task,ms=12000){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Platform request timed out')),ms);Promise.resolve().then(task).then(resolve,reject).finally(()=>clearTimeout(timer));});}
const SAVE_KEY='secret_garden_labyrinth_v1';
export class Platform{
 constructor(onPause=()=>{},onResume=()=>{}){this.sdk=null;this.player=null;this.onPause=onPause;this.onResume=onResume;this.sdkPause=()=>this.onPause('sdk');this.sdkResume=()=>this.onResume('sdk');this.playing=false;this.readySent=false;this.adRunning=false;this.pending=null;this.timer=null;this.lastCloud=0;this.cloudStatus='local';this.flushing=false;this.disposed=false;this.retryDelay=5000;}
 async init(){
  // The SDK path is supplied by Yandex Games when an archive is hosted there.
  if(!['localhost','127.0.0.1',''].includes(location.hostname)&&!location.hostname.endsWith('.github.io')){
   await withTimeout(()=>new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/sdk.js';script.async=true;script.onload=resolve;script.onerror=()=>reject(new Error('SDK download failed'));document.head.append(script);}));
   if(!window.YaGames)throw new Error('SDK unavailable');this.sdk=await withTimeout(()=>window.YaGames.init());
  }
  if(this.sdk){this.sdk.on?.('game_api_pause',this.sdkPause);this.sdk.on?.('game_api_resume',this.sdkResume);try{this.player=await withTimeout(()=>this.sdk.getPlayer());}catch(e){console.warn('Cloud player unavailable.',e);}}
  return this.sdk?.environment?.i18n?.lang||(navigator.language||'ru').split('-')[0];
 }
 local(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return this.valid(s)?s:null;}catch{return null;}}
 valid(s){return s&&s.schema===1&&Number.isFinite(s.updatedAt)&&s.settings&&(!s.world||validWorld(s.world));}
 async load(){let s=this.local();if(this.player){try{const data=await withTimeout(()=>this.player.getData(['secretGarden']));const remote=data.secretGarden;if(this.valid(remote)&&(!s||remote.updatedAt>s.updatedAt)){s=remote;localStorage.setItem(SAVE_KEY,JSON.stringify(s));this.cloudStatus='cloud';}}catch(e){console.warn('Using local save.',e);}}return s;}
 save(snapshot,important=false){const data=JSON.parse(JSON.stringify({...snapshot,schema:1,updatedAt:Date.now()}));try{localStorage.setItem(SAVE_KEY,JSON.stringify(data));this.cloudStatus='local';}catch{this.cloudStatus='failed';}if(this.player){this.pending=data;if(important&&Date.now()-this.lastCloud>5000)this.flush();else if(!this.timer)this.timer=setTimeout(()=>this.flush(),Math.max(5000,10000-(Date.now()-this.lastCloud)));}return data;}
 scheduleFlush(delay){if(this.disposed||this.timer)return;this.timer=setTimeout(()=>this.flush(),delay);}
 async flush(){
  clearTimeout(this.timer);this.timer=null;
  if(this.disposed||this.flushing||!this.player||!this.pending)return;
  this.flushing=true;const data=this.pending;this.pending=null;this.lastCloud=Date.now();
  try{await this.player.setData({secretGarden:data},true);this.retryDelay=5000;if(!this.pending)this.cloudStatus='cloud';}
  catch(e){if(!this.pending)this.pending=data;this.cloudStatus='pending';console.warn('Cloud save pending; local save retained.',e);this.retryDelay=Math.min(60000,this.retryDelay*2);}
  finally{this.flushing=false;if(this.pending)this.scheduleFlush(Math.max(5000,this.retryDelay));}
 }
 ready(){if(this.readySent)return;this.readySent=true;this.sdk?.features?.LoadingAPI?.ready?.();}
 gameplay(active){if(active===this.playing)return;this.playing=active;if(active)this.sdk?.features?.GameplayAPI?.start?.();else this.sdk?.features?.GameplayAPI?.stop?.();}
 fullscreen(){if(this.sdk?.deviceInfo?.isMobile?.()&&!document.fullscreenElement){document.documentElement.requestFullscreen?.().catch(()=>{});}}
 ad(rewarded,onReward=()=>{}){return new Promise(resolve=>{if(this.adRunning||!this.sdk?.adv){resolve(false);return;}this.adRunning=true;this.onPause('ad');let rewardedOnce=false,done=false;const finish=shown=>{if(done)return;done=true;this.adRunning=false;this.onResume('ad');resolve(rewarded?rewardedOnce:!!shown);};const callbacks={onOpen:()=>this.onPause('ad'),onClose:shown=>finish(shown),onError:()=>finish(false),onOffline:()=>finish(false),onRewarded:()=>{if(!done&&!rewardedOnce){rewardedOnce=true;onReward();}}};try{if(rewarded)this.sdk.adv.showRewardedVideo({callbacks});else this.sdk.adv.showFullscreenAdv({callbacks});}catch{finish(false);}});}
 dispose(){this.disposed=true;clearTimeout(this.timer);this.sdk?.off?.('game_api_pause',this.sdkPause);this.sdk?.off?.('game_api_resume',this.sdkResume);}
}
