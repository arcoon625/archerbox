import {park} from '../public/games/jurassic-island/park.js';
import {validateLook} from '../public/avatar/catalog.js';
export const DINO='jurassic-island';
export function openParks(room,profiles,now){
 room.status='playing';room.match={};room.startAt=now;
 room.players.forEach((p,i)=>{
  p.ready=true;
  const saved=profiles[i].avatar_look;
  p.config={look:validateLook(saved?JSON.parse(saved):null)};
 });
}
// A visitor can publish only their own exhibition and position, never a
// target player's balance, inventory, saves or award progress.
export function parkInput(player,raw,size,now){
 if(!Array.isArray(raw.levels)||raw.levels.length!==park.length||
    !raw.levels.every(n=>Number.isInteger(n)&&n>=0&&n<=4)||
    !Number.isInteger(raw.host)||raw.host<0||raw.host>=size||
    ![raw.x,raw.z,raw.yaw].every(Number.isFinite))return;
 player.visit={levels:raw.levels.slice(),host:raw.host,walking:raw.walking===true,
  x:Math.min(24,Math.max(-24,raw.x)),z:Math.min(14,Math.max(-110,raw.z)),
  yaw:Math.atan2(Math.sin(raw.yaw),Math.cos(raw.yaw))};
 player.visitAt=now;player.away=false;
}
export function parksView(room,now){
 return {actors:room.players.map((p,id)=>({id,...p.visit,online:!!p.visit&&!p.away&&now-p.visitAt<7500}))};
}
