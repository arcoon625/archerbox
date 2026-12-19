import {createBattle,validTeam,selectMove} from '../public/games/wildlife-showdown/rules.js';

export const WILDLIFE_TURN_MS=30_000;
export function readyWildlife(room,player,raw,now){
 if(player.ready||!validTeam(raw?.team))return;
 player.config={team:[...raw.team]};player.ready=true;
 if(room.players.every(p=>p.ready)){
  room.match=createBattle(room.players.map(p=>p.config.team),room.id);
  room.startAt=now+3000;
  room.match.deadline=room.startAt+WILDLIFE_TURN_MS;
  room.status='countdown';
 }
}
function updateTurn(room,now,prior){
 if(room.match.round!==prior)room.match.deadline=now+WILDLIFE_TURN_MS;
 if(room.match.winner!==null)room.status='finished';
}
export function advanceWildlife(room,now){
 if(now-room.created>25*60_000||room.players.some(p=>now-p.seen>90000)){
  room.status='left';room.message='This wildlife duel expired. Invite your friend for another match.';return;
 }
 if(room.status==='countdown'&&now>=room.startAt)room.status='playing';
 if(room.status!=='playing'||now<room.match.deadline)return;
 const {round}=room.match;
 for(const seat of [0,1])if(!room.match.picks[seat])selectMove(room.match,seat,'strike',round);
 updateTurn(room,now,round);
}
export function wildlifeMove(room,seat,type,args,now){
 if(type!=='move'||room.status!=='playing')return;
 const {round}=room.match;
 if(selectMove(room.match,seat,args.move,args.round))updateTurn(room,now,round);
}
export function wildlifeView(data,room,seat){
 return {
  ...data,
  players:data.players.map(player=>({...player,config:player.you||room.match?player.config:{}})),
  match:room.match?{...room.match,picks:room.match.picks.map((move,index)=>index===seat?move:Boolean(move))}:null
 };
}
