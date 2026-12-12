import {makeMatch,TRAITS,tick} from '../public/games/skyline-chase/rules.js';
import {validateLook} from '../public/avatar/catalog.js';

const actionNames=new Set(['jump','dash','slide','zip','tag','pulse']);
const live=(p,now)=>!p.away&&now-p.seen<12000;
const configs=players=>players.map(p=>({name:p.name,...p.config}));

export function readySkyline(room,player,config,now){
 if(player.ready)return;
 player.config={
  role:config?.role==='hunter'?'hunter':'runner',
  trait:Number.isInteger(config?.trait)&&TRAITS[config.trait]?config.trait:0,
  fast:config?.fast===true,
  look:config?.look&&typeof config.look==='object'&&!Array.isArray(config.look)?validateLook(config.look):null
 };
 player.ready=true;
 advanceSkyline(room,now);
}

export function advanceSkyline(room,now){
 if(room.players.every(p=>p.away||now-p.seen>60000)||now-room.created>=900000){
  room.status='left';
  room.message='This city match has closed. Invite your friends for another.';
  return;
 }
 if(room.status==='waiting'){
  const present=room.players.filter(p=>!p.away&&now-p.seen<45000);
  if(!present.length||!present.every(p=>p.ready)||!present.some(p=>live(p,now)))return;
  room.match=makeMatch({players:configs(room.players),district:room.track,fast:present[0].config.fast});
  room.startAt=room.updatedAt=now;
  room.status='playing';
  return;
 }
 const seconds=Math.min(.2,Math.max(0,(now-room.updatedAt)/1000));
 room.updatedAt=now;
 const count=Math.ceil(seconds*60);
 if(!count)return;
 const controls=room.players.map(p=>live(p,now)?now-p.seen<1400?p.input||{}:{}:null);
 const events=room.players.map(p=>p.actions||{});
 for(const p of room.players)p.actions={};
 for(let i=0;i<count;i++){
  tick(room.match,seat=>controls[seat]&&i===0?{...controls[seat],...events[seat]}:controls[seat],seconds/count);
  if(room.match.phase==='finished'){room.status='finished';break;}
 }
 room.time=room.match.time;
}

export function skylineAction(room,seat,action,args,now){
 if(room.status!=='playing'||room.match.phase!=='crossing'||!actionNames.has(action))return;
 const p=room.players[seat],actor=room.match.actors[seat];
 if(!live(p,now)||!['running','hunting'].includes(actor.state))return;
 p.actions??={};
 p.actions[action]=true;
 if(action==='pulse'&&Number.isFinite(args.aimX)&&Number.isFinite(args.aimZ)){
  const magnitude=Math.hypot(args.aimX,args.aimZ);
  if(magnitude>.1&&Number.isFinite(magnitude)){
   p.actions.aimX=args.aimX/magnitude;
   p.actions.aimZ=args.aimZ/magnitude;
  }
 }
}

export function skylineView(room,seat){
 const {map,actors,...match}=room.match;
 return {...match,actors:actors.map(({trait,lastZip,notice,noticeTime,...p},i)=>({
  ...p,...(i===seat?{notice,noticeTime}:{}),
  online:p.human&&live(room.players[i],Date.now())
 }))};
}

export function skylineCrossings(room,seat){
 return room.match?.actors?.[seat]?.crossings||0;
}
