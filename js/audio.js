// Original procedural garden melody: no external audio downloads or licensed tracks.
export class GardenAudio{
 constructor(){this.ctx=null;this.active=false;this.music=true;this.effects=true;this.volume=.45;this.timer=null;this.index=0;this.userUnlocked=false;}
 unlock(){this.userUnlocked=true;this.ctx??=new (window.AudioContext||window.webkitAudioContext)();this.sync();}
 configure(settings){this.music=settings.music;this.effects=settings.effects;this.volume=settings.volume??.45;this.sync();}
 note(frequency,duration=.16,gain=.035,type='sine'){if(!this.ctx||this.ctx.state!=='running'||!this.active)return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=frequency;g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(gain*this.volume,c.currentTime+.015);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+duration);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+duration+.03);}
 sync(){if(this.timer){clearInterval(this.timer);this.timer=null;}if(!this.ctx||!this.userUnlocked)return;if(!this.active||(!this.music&&!this.effects)){if(this.ctx.state==='running')this.ctx.suspend().catch(()=>{});return;}this.ctx.resume().then(()=>{if(!this.active||!this.music||this.timer)return;const melody=[523,659,784,659,587,698,880,698,523,659,784,1047,880,784,659,587];this.timer=setInterval(()=>{if(!this.active||!this.music)return;this.note(melody[this.index++%melody.length],.38,.025,'triangle');if(this.index%4===0)this.note(131,.8,.02);},350);}).catch(()=>{});}
 setActive(active){if(active===this.active)return;this.active=active;this.sync();}
 effect(kind){if(!this.effects)return;this.note(kind==='trap'?165:kind==='key'?880:kind==='chest'?784:659,.13,.06,'triangle');}
}
