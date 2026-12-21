import * as rescue from '../public/games/shark-attack/rules.js';
import {create,tick} from '../public/games/dodgeball-arena/rules.js';
export function advanceDodge(room,now){
 const ocean=room.game===rescue.GAME;
 const simulate=ocean?rescue.tick:tick;
 if(now-room.created>900000||room.players.every(p=>p.away||now-p.seen>60000)){
  room.status='left';room.message='This match has closed.';return;
 }
 if(room.status==='waiting'){
  const present=room.players.filter(p=>!p.away&&now-p.seen<45000);
  if(!present.length||!present.every(p=>p.ready))return;
  room.match=ocean?rescue.create(room.players,room.track):create(room.players,room.track%2===1,Math.floor(room.track/2));
  room.status='countdown';
  room.startAt=now+4000;
 }
 if(room.status==='countdown'&&now>=room.startAt){room.status='playing';room.updatedAt=now}
 if(room.status!=='playing')return;
 const elapsed=Math.max(0,Math.min(.25,(now-room.updatedAt)/1000));
 room.updatedAt=now;
 const steps=Math.ceil(elapsed*60);
 for(let i=0;i<steps;i++)simulate(room.match,seat=>{
  const p=room.players[seat];
  if(p.away||now-p.seen>5000)return null;
  return {...(now-p.seen<900?p.input:{}),...(!i?p.actions:{})};
 },elapsed/steps);
 if(steps)for(const p of room.players)p.actions={};
 if(room.match.phase==='finished')room.status='finished';
}
