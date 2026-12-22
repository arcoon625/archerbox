import {create,advance,act} from '../public/games/build-battle/rules.js';
export function advanceBuild(room,now){
 if(now-room.created>15*60000||room.players.every(p=>p.away||now-p.seen>90000)){
  room.status='left';room.message='This building round has closed.';return;
 }
 if(room.status==='waiting'){
  const active=room.players.filter(p=>!p.away&&now-p.seen<45000);
  if(!active.length||!active.every(p=>p.ready))return;
  room.startAt=now;
  room.match=create(room.players.map(p=>p.name),room.track,now);
  room.status='playing';
 }
 const g=room.match;
 room.players.forEach((p,i)=>{
  if(p.away||now-p.seen>45000){
   g.done[i]=true;
   if(g.phase==='vote')g.votes[i]=[1,1,1,1];
  }
 });
 advance(g,now);
 if(g.phase==='finished')room.status='finished';
}
export function buildAction(room,seat,type,args,now){
 act(room.match,seat,type,args,now);
 advanceBuild(room,now);
}
