const ROW={down:0,left:1,right:2,up:3};
// Four actual walk poses and two quiet poses in each directional row.
export function characterPose(time,direction,moving,reduced=false,walkTime=time){
 const row=ROW[direction]??0;
 return row*6+(reduced?4:moving?Math.floor(Math.max(0,walkTime)/110)%4:4+Math.floor(Math.max(0,time)/800)%2);
}
export function itemPose(time,row,reduced=false,offset=0){return row*4+(reduced?0:Math.floor(Math.max(0,time+offset)/220)%4);}
export function spikePose(time,reduced=false){
 const phase=Math.max(0,time)%4000;
 if(reduced)return phase<2000?3:0;
 if(phase<2000)return 3;
 if(phase<2150)return 3-Math.min(3,Math.floor((phase-2000)/50));
 if(phase>=3850)return Math.min(2,Math.floor((phase-3850)/50));
 return 0;
}
