// N/E/S/W occupancy selects connected quadrants instead of rectangular borders.
export function wallMask(w,x,y){const wall=(x,y)=>w.grid[y]?.[x]===1;return(wall(x,y-1)?1:0)|(wall(x+1,y)?2:0)|(wall(x,y+1)?4:0)|(wall(x-1,y)?8:0);}
export function buildWallTiles(atlas){
 const tiles=[],s=atlas.width/3,q=s/2;
 for(let mask=0;mask<16;mask++){
  const tile=document.createElement('canvas');tile.width=tile.height=s;const ctx=tile.getContext('2d');ctx.imageSmoothingEnabled=false;
  for(let row=0;row<2;row++)for(let col=0;col<2;col++){
   const horizontal=mask&(col?2:8),vertical=mask&(row?4:1),sourceCol=horizontal?1:col?2:0,sourceRow=vertical?1:row?2:0;
   ctx.drawImage(atlas,sourceCol*s+col*q,sourceRow*s+row*q,q,q,col*q,row*q,q,q);
  }
  tiles.push(tile);
 }
 return tiles;
}
