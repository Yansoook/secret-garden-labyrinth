const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export function actorPosition(actor,time,duration,reduced=false){const t=reduced?1:clamp((time-actor.step)/duration,0,1),from=actor.from||actor;return{x:from.x+(actor.x-from.x)*t,y:from.y+(actor.y-from.y)*t};}
export class SmoothCamera{
 constructor(){this.reset();}
 reset(){this.cell=null;this.x=0;this.y=0;this.time=null;this.viewport=null;}
 update({width,height,mapWidth,mapHeight,player,time,zoom,reduced=false}){
  const cols=Math.min(width>=700?19:11,mapWidth),targetCell=zoom?width/cols:Math.min(width/mapWidth,height/mapHeight),resized=this.viewport!==`${width}x${height}`;
  const dt=this.time===null?0:clamp((time-this.time)/1000,0,.1),snap=this.cell===null||resized||reduced;
  this.time=time;this.viewport=`${width}x${height}`;
  this.cell=snap?targetCell:this.cell+(targetCell-this.cell)*(1-Math.exp(-14*dt));
  const cell=this.cell,visibleX=width/cell,visibleY=height/cell,targetX=zoom?clamp(player.x+.5-visibleX/2,0,Math.max(0,mapWidth-visibleX)):0,targetY=zoom?clamp(player.y+.5-visibleY/2,0,Math.max(0,mapHeight-visibleY)):0;
  const ease=1-Math.exp(-10*dt);this.x=snap?targetX:this.x+(targetX-this.x)*ease;this.y=snap?targetY:this.y+(targetY-this.y)*ease;
  this.x=clamp(this.x,0,Math.max(0,mapWidth-visibleX));this.y=clamp(this.y,0,Math.max(0,mapHeight-visibleY));
  return{x:this.x,y:this.y,cell,ox:Math.max(0,(width-mapWidth*cell)/2),oy:Math.max(0,(height-mapHeight*cell)/2)};
 }
}
