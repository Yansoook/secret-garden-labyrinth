import {finalPortalReady} from './garden.js';
export const portalFrame=(time,reduced=false)=>reduced?0:Math.floor(Math.max(0,time)/90)%12;
export function treePortalFrame(world,reduced=false){return finalPortalReady(world)?(reduced?0:Math.floor(Math.max(0,world.time)/120)%8):-1;}
export function heroFrame(walkTime,direction,moving,reduced=false){const row={down:0,left:1,right:2,up:3}[direction]??0;return row*6+(moving&&!reduced?Math.floor(Math.max(0,walkTime)/80)%6:1);}
export function orderScene(scene){return scene.sort((a,b)=>a.depth-b.depth);}
export function heroSideFrame(walkTime,direction){return (direction==='right'?4:0)+Math.floor(Math.max(0,walkTime)/120)%4;}
