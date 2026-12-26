import {createMatchTransport} from '../../multiplayer/transport.js?v=gameemotes1';
import {matchClientId} from '../../multiplayer/client.js?v=dogpack1';
import {names} from './rules.js?v=party1';

export function join(id,{input,receive,exit,status}){
 let previous,seq=Date.now()*1000,last=performance.now(),stalled=false;
 const transport=createMatchTransport({
  id,clientId:matchClientId(id,true),
  input:()=>previous?.controlling?input():{},
  onError(message){if(performance.now()-last>3000)status(message+' Reconnecting…')},
  onRoom(data){
   const {match,seat}=data;
   if(data.game!=='megacolor-hider'||data.status==='left'||match?.members[seat].left){leave();return}
   if(!match||match.round<(previous?.match.round??0))return;
   if(stalled){stalled=false;status('')}
   last=performance.now();
   const before=previous;previous=data;
   receive(data,before);
  }
 });
 function leave(){transport.stop();exit()}
 return {
  leave,
  send(event,args={}){
   if(!previous)return;
   if(!previous.controlling){transport.command({action:'claim'});return}
   const {round,revision}=previous.match;
   transport.command({action:'event',event,args:{...args,round,revision},eventSeq:++seq});
  },
  check(){
   if(performance.now()-last>4200&&!stalled){stalled=true;status('Reconnecting to friends…')}
  }
 };
}
export function sceneFromRoom(data,m,prev){
 const {match,seat,players:members}=data;
 const players=match.actors.map(a=>{
  const p={...a,name:a.human?members[a.id].name:(a.id?names[a.id]:'DriftKid7'),look:a.human?members[a.id].config?.look:null};
  const last=prev?.players[a.id];
  if(last&&Math.hypot(last.x-a.x,last.z-a.z)<2.2){
   p.tx=a.x;p.tz=a.z;
   p.x=last.x;p.z=last.z;
  }
  return p;
 });
 const me=players[seat];me.risk=match.risk;
 return {players,me,m,phase:match.phase,time:match.time,tags:match.tags,events:[],hiders:players.filter(a=>!a.seek),
  watching:me.found?players[match.pair[0]]:null};
}
export function smooth(g,dt){
 const f=1-Math.exp(-dt*28);
 for(const p of g.players)if(p.tx!==undefined){
  p.x+=(p.tx-p.x)*f;p.z+=(p.tz-p.z)*f;
 }
}
