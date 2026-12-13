import {CAPACITY,RODS,SPECIES,ZONES} from '../public/games/riverbank-fishing/rules.js';
import {RIVER_BOUNDS,riverStations} from '../public/games/riverbank-fishing/shared-river.js';
import {validateLook} from '../public/avatar/catalog.js';

export const RIVER_IDLE_MS=15*60*1000;
export const RIVER_PRESENCE_MS=6500;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const whole=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;

export function prepareRiverRoom(room,profiles,now){
 room.players.forEach((player,seat)=>{
  const [dock]=riverStations(seat,profiles.length);
  const saved=profiles[seat].avatar_look;
  player.config={look:saved?validateLook(JSON.parse(saved)):null};
  player.river={x:dock.x,z:4.6,heading:Math.PI,rod:0,tanks:[],cast:null};
  player.ready=true;
 });
 room.match={};room.startAt=now;room.status='playing';
}

export function riverInput(raw){
 if(!Number.isFinite(raw.x)||!Number.isFinite(raw.z)||!Number.isFinite(raw.heading))return null;
 const {minX,maxX,minZ,maxZ}=RIVER_BOUNDS;
 const cast=raw.cast,validCast=cast&&whole(cast.zone,ZONES.length)&&Number.isFinite(cast.x)&&Number.isFinite(cast.age)&&['waiting','bite'].includes(cast.phase);
 const tanks=Array.isArray(raw.tanks)?raw.tanks.slice(0,CAPACITY).filter(fish=>fish&&whole(fish.species,SPECIES.length))
  .map(fish=>({species:fish.species,trophy:fish.trophy===true})):[];
 return {
  x:clamp(raw.x,minX,maxX),z:clamp(raw.z,minZ,maxZ),heading:Math.atan2(Math.sin(raw.heading),Math.cos(raw.heading)),
  moving:raw.moving===true,lifting:raw.lifting===true,reeling:raw.reeling===true,rod:whole(raw.rod,RODS.length)?raw.rod:0,tanks,
  cast:validCast?{zone:cast.zone,x:clamp(cast.x,minX,maxX),age:clamp(cast.age,0,6500),phase:cast.phase}:null
 };
}

export function riverView(room,now){
 return {actors:room.players.map((player,id)=>{
  const active=!!player.riverAt&&!player.away&&now-player.riverAt<RIVER_PRESENCE_MS;
  const {cast,...pose}=player.river;
  return {id,alive:active,...pose,cast:active&&cast?{...cast,age:cast.age+now-player.riverAt}:null};
 })};
}

export function advanceRiver(room,now){
 if(room.players.every(player=>now-player.seen>=RIVER_IDLE_MS)){
  room.status='left';room.message='The river session ended. Invite your friends to fish again.';
 }
}
