// One stable silhouette per stage; wind is a tiny continuous root-pivot sway.
export function treeFrame(leaves){return Math.max(0,Math.min(19,Math.floor(leaves||0)));}
export function treeSway(time,reduced=false){return reduced?0:Math.sin(Math.max(0,time)*Math.PI*2/7000)*.003;}
export function finalPortalReady(w){return !!w&&w.level===20&&w.relics>=20&&w.leafPlanted===true&&w.key===true&&Number.isFinite(w.required)&&w.power>=w.required;}
export function startingLeaves(w){return w.relicsAtStart??Math.max(0,w.relics-(w.leafPlanted?1:0));}
