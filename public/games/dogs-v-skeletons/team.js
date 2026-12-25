import {matchClientId} from '../../multiplayer/client.js?v=dogpack1';
import {createMatchTransport} from '../../multiplayer/transport.js?v=gameemotes1';
import {spawn} from './rules.js?v=pack1';

// Credit the server's cumulative counters, including any drops missed on reconnect.
export function collect(save,id,g){
 const records=save.rooms??={};
 const before=records[id]||{cash:0,kills:0};
 const cash=Math.max(0,g.cash-before.cash),kills=Math.max(0,g.kills-before.kills);
 if(!cash&&!kills&&save.best>=g.best)return false;
 save.cash+=cash;save.kills+=kills;save.best=Math.max(save.best,g.best);
 records[id]={cash:before.cash+cash,kills:before.kills+kills};
 if(Object.keys(records).length>100)delete records[Object.keys(records)[0]];
 return true;
}
function updatePosition(obj,next){
 const previous=obj.target;
 const x=obj.x,z=obj.z;
 Object.assign(obj,next);
 if(previous&&Math.hypot(x-next.x,z-next.z)<5){obj.x=x;obj.z=z}
 obj.target=next;return obj;
}
function smooth(obj,weight){
 if(!obj.target)return;
 obj.x+=(obj.target.x-obj.x)*weight;obj.z+=(obj.target.z-obj.z)*weight;
}
function syncList(list,next,make){
 const old=new Map(list.map(n=>[n.id,n]));
 return next.map(n=>updatePosition(old.get(n.id)||make(n),n));
}
export function connectTeam(id,{input,change,event,credit,notice,exit}){
 let last=null,world=null,serial=0,turn=-1,phase='',seen=0,issues=0;
 let team=[];
 const clientId=matchClientId(id,true);
 let eventSeq=Date.now()*1000;
 const transport=createMatchTransport({id,clientId,input:()=>last?.controlling===false?{}:input(),onRoom:receive,
  onError:message=>{if(++issues>1)notice(message+' Reconnecting…',3000)}});
 function receive(data){
  if(data.game!=='dogs-v-skeletons'||data.status==='left'||data.match?.team?.[data.seat]?.left){
   transport.stop();exit();return;
  }
  const g=data.match;if(!g)return;
  if(g.round<turn||g.round===turn&&g.serial<serial)return;
  const changed=g.round!==turn||g.phase!==phase,first=!last;
  if(!first&&data.controlling!==last.controlling&&!data.controlling)notice('Playing in another tab');
  last=data;seen=performance.now();issues=0;turn=g.round;phase=g.phase;
  if(changed){team=[];world=null}
  for(const a of g.team){
   const member=team[a.seat]??={hero:{},pet:{},...data.players[a.seat]};
   member.online=a.online;member.left=a.left;member.dog=a.dog;
   member.ready=data.players[a.seat].ready;
   updatePosition(member.hero,a.hero);updatePosition(member.pet,a.pet);
  }
  if(phase==='fight'){
   const incoming=g.battle;
   world??={foes:[],shots:[]};
   const foes=syncList(world.foes,incoming.foes,n=>spawn(n.kind,g.wave,n.x,n.z));
   const shots=syncList(world.shots,incoming.shots,()=>({}));
   const me=team[data.seat];
   Object.assign(world,incoming,{foes,shots,hero:me.hero,pet:me.pet,index:me.dog});
  }
  if(data.controlling)credit(g);
  change(g,team,world,changed,data.controlling);
  if(!first&&phase==='fight'){
   for(const e of g.events)if(e.id>serial)event(e,team[e.seat],world);
  }
  serial=g.serial;
 }
 return {
  vote(value){
   if(!last)return;
   if(!last.controlling){transport.command({action:'claim'});return}
   transport.command({action:'event',event:'ready',eventSeq:++eventSeq,args:{round:turn,value}});
  },
  frame(dt){
   if((seen&&performance.now()-seen>4500)||(!seen&&performance.now()>9000)){
    if(!issues){notice('Reconnecting to the arena…',4500);issues=1}
   }
   const w=1-Math.exp(-dt*22);
   for(const a of team){smooth(a.hero,w);smooth(a.pet,w)}
   if(world){for(const n of world.foes)smooth(n,w);for(const n of world.shots)smooth(n,w)}
  },
  leave(){transport.stop();exit()}
 };
}
