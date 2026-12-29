import {treeFrame,treeSway} from './garden.js';
import {treePortalFrame} from './sprite-animation.js';

// Shared by the menu and gameplay. Coordinates use a fixed root baseline.
export function drawGardenTree(ctx,assets,world,rootX,rootY,size,reduced=false){
 const stage=treeFrame(world?.relics),time=world?.time||0;
 ctx.save();ctx.translate(rootX,rootY);ctx.rotate(treeSway(time,reduced));
 const left=-size*.5,top=-size*122/128;
 ctx.drawImage(assets.tree,stage%4*128,Math.floor(stage/4)*128,128,128,left,top,size,size);
 const frame=treePortalFrame(world,reduced);
 if(frame>=0){
  // The vortex is clipped INSIDE the opaque wooden hollow, not around the tree.
  const unit=size/128,cx=left+64*unit,cy=top+94*unit,rx=4*unit,ry=7.5*unit;
  ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.clip();
  ctx.drawImage(assets.treePortal,frame%4*64,Math.floor(frame/4)*96,64,96,cx-rx*1.25,cy-ry*1.15,rx*2.5,ry*2.3);
  ctx.restore();
 }
 ctx.restore();
}
