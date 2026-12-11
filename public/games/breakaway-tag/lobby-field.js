import {advanceMotion,createPracticeRunner,move,nextJuke,runnerSpeed} from './rules.js?v=tagfriends1';

export const STATIONS=[
 {id:'shop',title:'Ability Shop',action:'Browse abilities',x:7.5,z:-11.5,reach:3.5},
 {id:'chests',title:'Chests',action:'View chests',x:-7.5,z:-11.5,reach:3.5},
 {id:'play',title:'Play Match',action:'Choose a match',x:0,z:-7,reach:3.2}
];

const [shop,chests,play]=STATIONS;
const obstacles=[
 {x:shop.x,z:shop.z,width:4.2,depth:1.9},
 {x:chests.x,z:chests.z,width:4.75,depth:1.7},
 ...[-2.15,2.15].map(offset=>({x:play.x+offset,z:play.z,width:.45,depth:.52}))
];
const hits=(x,z)=>obstacles.some(o=>Math.abs(o.x-x)<o.width/2+.29&&Math.abs(o.z-z)<o.depth/2+.29);

export function createTrainingField(names=['You']){
 const actors=names.map((name,id)=>createPracticeRunner((id-(names.length-1)/2)*2.1,-20,id,name));
 return {actors,direction:1,phase:'training',called:null,lead:null};
}

export function walkTrainingField(field,input,dt,seat=0){
 if(dt<=0)return;
 const p=field.actors[seat];
 advanceMotion(p,dt);
 nextJuke(p,input.juke);
 const {x,z,stride}=p;
 move(p,-(input.x||0),-(input.z||0),runnerSpeed(p),dt);
 // Resolve each axis separately so the runner slides along a booth instead of getting stuck.
 if(hits(p.x,z))p.x=x;
 if(hits(p.x,p.z))p.z=z;
 const traveled=Math.hypot(p.x-x,p.z-z);
 p.stride=stride+traveled;
 p.moving=traveled/dt;
}

export function stationNear({x,z}){
 let nearest=null,closest=Infinity;
 for(const station of STATIONS){
  const distance=Math.hypot(station.x-x,station.z-z);
  if(distance<=station.reach&&distance<closest){nearest=station;closest=distance;}
 }
 return nearest;
}
