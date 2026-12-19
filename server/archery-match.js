import {shot,windFor,outcome} from '../public/games/alpine-archery/rules.js';

export const ARCHERY='alpine-archery';

export function createDuel(track){
 return {wind:windFor(track+1),rounds:[],pending:[null,null],winner:null};
}

export function advanceDuel(room,now){
 if(now-room.created>25*60_000||room.players.some(p=>now-p.seen>90000)){
  room.status='left';
  room.message='This archery match expired. Invite your friend again.';
 }else if(room.status==='countdown'&&now>=room.startAt)room.status='playing';
 room.updatedAt=now;
}

export function submitArrow(room,seat,{round,x,y}){
 const m=room.match;
 if(round!==m.rounds.length||m.pending[seat]||![x,y].every(n=>Number.isFinite(n)&&Math.abs(n)<=100))return;
 m.pending[seat]=shot(x,y,m.wind);
 if(!m.pending.every(Boolean))return;
 m.rounds.push(m.pending);
 m.pending=[null,null];
 const result=outcome(m.rounds);
 if(result){
  m.winner=result>0?0:1;
  room.status='finished';
 }else m.wind=windFor(room.track+1);
}

// Keep the first archer's landing spot private until both arrows are locked in.
export function duelView(match,seat){
 return {...match,pending:match.pending.map((hit,i)=>i===seat?hit:Boolean(hit))};
}
