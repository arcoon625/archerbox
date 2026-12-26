import {start,maps,buildMap,names,poses,paint,tick,tag,clear,release,clamp} from '../public/games/megacolor-hider/rules.js';
import {validateLook} from '../public/avatar/catalog.js';

export const MEGA='megacolor-hider';
const worlds=new Map();
const present=(p,now)=>!!p.connection&&!p.away&&now-p.seen<12000;
const available=(room,now)=>room.players.flatMap((p,i)=>present(p,now)?[i]:[]);
const botName=i=>i?names[i]:'DriftKid7';
const coord=n=>Number.isFinite(n)?clamp(n,-1,1):0;
function world(id){
 if(!worlds.has(id))worlds.set(id,buildMap(id));
 return worlds.get(id);
}
export function openMega(room,profiles,track,now){
 room.track=maps[track]?track:6;
 room.updatedAt=now;room.status='playing';
 room.players.forEach((p,i)=>{
  let look=null;
  try{if(profiles[i].avatar_look)look=validateLook(JSON.parse(profiles[i].avatar_look))}catch{}
  p.config={look};p.ready=false;p.early=false;p.score={find:0,survive:0};
 });
 room.match={host:0,round:0,phase:'lobby',pair:[room.players.length,room.players.length+1],revision:0,serial:0};
}
function resetVotes(room){
 for(const p of room.players){p.ready=false;p.early=false;p.input={}}
}
// Keep one copy of every actor in storage. Rebuild all references after a room reload.
function game(room){
 const g=room.match;
 return {...g,shared:true,m:world(room.track),rand:Math.random,events:[],me:g.players[0],
  hiders:g.players.filter(p=>!p.seek),seekers:g.players.filter(p=>p.seek)};
}
function commit(room,sim,now){
 const g=room.match;
 g.phase=sim.phase;g.time=sim.time;
 for(const message of sim.events){g.message=message;g.serial++}
 if(sim.phase!=='over')return;
 for(const p of sim.hiders)if(p.human&&!p.found&&present(room.players[p.id],now))room.players[p.id].score.survive++;
 resetVotes(room);
}
function begin(room,now,seats){
 const g=room.match;
 const sim=start(world(room.track),g.pair,Math.random,seats);
 for(const p of sim.players)p.name=p.human?room.players[p.id].name:botName(p.id);
 room.startAt=now;
 Object.assign(g,{round:g.round+1,players:sim.players,phase:'hide',time:60,message:'',revision:0});
 resetVotes(room);
}
export function megaInput(room,p,body,now){
 if(room.status!=='playing'||p.away)return;
 const g=room.match,id=room.players.indexOf(p);
 if(Number.isSafeInteger(body.seq)&&body.seq>p.seq&&body.input){
  const x=coord(body.input.x),z=coord(body.input.z),length=Math.max(1,Math.hypot(x,z));
  p.input={x:x/length,z:z/length,at:now};p.seq=body.seq;
 }
 if(body.action!=='event'||!Number.isSafeInteger(body.eventSeq)||body.eventSeq<=p.eventSeq)return;
 p.eventSeq=body.eventSeq;
 const {event,args}=body;
 if(!args||args.round!==g.round)return;
 if(g.phase==='lobby'||g.phase==='over'){
  if(event==='configure'&&id===g.host){
   const {track,pair}=args;
   if(!Number.isInteger(track)||!maps[track]||!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||pair.some(i=>!Number.isInteger(i)||!names[i]))return;
   room.track=track;g.pair=pair;g.revision++;resetVotes(room);
  }
  if(event==='ready'&&args.revision===g.revision)p.ready=args.value===true;
  return;
 }
 const sim=game(room),a=g.players[id];
 if(!a.human||a.found)return;
 if(event==='early'&&g.phase==='hide')p.early=args.value===true;
 if(event==='paint')paint(sim,args.color,a);
 if(event==='pose'&&!a.seek&&Number.isInteger(args.pose)&&poses[args.pose]){
  a.pose=args.pose;a.walk=false;p.input={};
 }
 if(event==='tag'){
  if(tag(sim,a)){p.score.find++;commit(room,sim,now)}
  else p.miss=body.eventSeq;
 }
}
export function advanceMega(room,now){
 const g=room.match,seats=available(room,now);
 let left=clamp((now-room.updatedAt)/1000,0,.5);room.updatedAt=now;
 for(const [i,p] of room.players.entries()){
  if(!seats.includes(i)){p.ready=false;p.early=false}
 }
 if(!seats.length){
  if(room.players.every(p=>p.away||now-p.seen>=900000))room.status='left';
  return;
 }
 const host=room.players[g.host];
 if(host.away||now-host.seen>20000&&!seats.includes(g.host))g.host=seats[0];
 if(g.phase==='lobby'||g.phase==='over'){
  const waiting=room.players.some(p=>!p.away&&!p.connection&&now-p.seen<45000);
  if(!waiting&&seats.includes(g.host)&&seats.length>=2&&seats.every(i=>room.players[i].ready))begin(room,now,seats);
  return;
 }
 const sim=game(room);
 const inputs=room.players.map((p,i)=>{
  const a=g.players[i];
  if(!seats.includes(i)&&a.human){
   a.human=false;a.name=botName(i);a.walk=false;
   if(!a.seek&&a.color<0)a.color=0;
  }
  if(!p.away&&seats.includes(i)&&!a.human){
   a.human=true;a.name=p.name;a.path=[];
  }
  return !p.away&&now-p.input.at<380?p.input:null;
 });
 if(g.phase==='hide'&&seats.length>=2&&seats.every(i=>room.players[i].early))release(sim);
 while(left>0&&sim.phase!=='over'){
  const dt=Math.min(left,1/30);
  tick(sim,dt,0,0,inputs);left-=dt;
 }
 commit(room,sim,now);
}
const round=n=>Math.round(n*100)/100;
export function megaView(room,seat,now){
 const g=room.match,me=g.players?.[seat];
 const base={host:g.host,round:g.round,revision:g.revision,phase:g.phase,pair:g.pair,serial:g.serial,
  score:room.players[seat].score,miss:room.players[seat].miss||0,
  members:room.players.map(p=>({online:present(p,now),early:p.early,left:!!p.away}))};
 if(!me)return base;
 const camera=me.found?g.players[g.pair[0]]:me;
 const actors=g.players.map(a=>{
  const record={id:a.id,human:a.human,seek:a.seek,found:a.found};
  if(g.phase!=='over'&&a!==me){
   if(g.phase==='hide'&&a.seek!==me.seek)return record;
   if(camera.seek&&!a.seek&&(a.found||!clear(world(room.track),camera,a)))return record;
  }
  return {...record,x:round(a.x),z:round(a.z),angle:round(a.angle),color:a.color,pose:a.pose,walk:a.walk};
 });
 return {...base,actors,time:g.time,tags:me.tags,risk:round(me.risk),message:g.message};
}
