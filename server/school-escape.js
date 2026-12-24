import {fresh,room as classroom,spot,distance,path,quiz,bell,advanceClock,moveStudent} from '../public/games/school-trouble/rules.js';

export const SCHOOL='school-trouble';
const awayAfter=30000;
const axis=n=>Number.isFinite(n)?Math.max(-1,Math.min(1,n)):0;
function announce(g,text){
 g.notice={id:(g.notice?.id||0)+1,text};
}
export function openSchool(room,now){
 room.variant='coop';room.status='playing';room.updatedAt=now;room.startAt=0;
 room.match={t:0,cool:0,freeze:0,keys:[],elapsed:0,serial:0,actors:room.players.map((player,id)=>{
  const {x,y,route,lives,shield,won}=fresh();
  return {id,x:x+[0,78,-78,126][id],y,route,lives,shield,won,detention:0,quiz:null};
 })};
}
function present(player,now){
 return player.ready&&!player.away&&now-player.seen<awayAfter;
}
function ask(g,a,i,wrong=false){
 a.route=[];
 a.quiz={id:++g.serial,i,wrong,...quiz(i)};
}
export function schoolInput(room,player,body,now){
 if(room.status!=='playing')return;
 const g=room.match,a=g.actors[room.players.indexOf(player)];
 if(Number.isSafeInteger(body.seq)&&body.seq>player.seq&&body.input){
  player.seq=body.seq;player.away=false;player.ready=true;
  player.input={x:axis(body.input.x),y:axis(body.input.y),at:now};
 }
 if(!room.startAt||a.won||a.detention||body.action!=='event'||!Number.isSafeInteger(body.eventSeq)||body.eventSeq<=player.eventSeq)return;
 player.eventSeq=body.eventSeq;
 const args=body.args||{};
 if(a.quiz){
  const q=a.quiz;
  if(args.id!==q.id)return;
  if(body.event==='back'){
   a.y=q.i<3?180:420;a.quiz=null;
  }else if(body.event==='answer'&&Number.isInteger(args.index)&&args.index>=0&&args.index<3){
   if(q.choices[args.index]!==q.answer){ask(g,a,q.i,true);return}
   if(!g.keys.includes(q.i)){
    g.keys.push(q.i);
    announce(g,player.name+' found a key! '+g.keys.length+'/6');
   }
   for(const other of g.actors)if(other.quiz?.i===q.i)other.quiz=null;
  }
  return;
 }
 if(body.event==='bell'&&bell(g))announce(g,player.name+' rang the bell! Run!');
 if(body.event==='stop')a.route=[];
 if(body.event==='walk'&&Number.isFinite(args.x)&&Number.isFinite(args.y)){
  a.route=path(a,{x:Math.max(25,Math.min(1055,args.x)),y:Math.max(44,Math.min(568,args.y))});
 }
}
export function advanceSchool(room,now){
 const g=room.match;
 const active=g.actors.filter(a=>present(room.players[a.id],now));
 let left=Math.min(.4,Math.max(0,(now-room.updatedAt)/1000));
 room.updatedAt=now;
 if(!active.length){
  if(room.players.every(p=>now-p.seen>900000)){room.status='left';room.message='School closed. Invite your friends again.'}
  return;
 }
 if(!room.startAt){
  if(active.length>=2)room.startAt=now;
  else if(room.players.filter(p=>!p.away).length<2){room.status='left';room.message='Your friends left before the escape started.'}
  return;
 }
 while(left>0){
  const dt=Math.min(left,.02);left-=dt;g.elapsed+=dt;
  advanceClock(g,dt);
  for(const a of active){
   if(a.won||a.quiz)continue;
   if(a.detention){
    a.detention=Math.max(0,a.detention-dt);
    if(!a.detention){a.lives=3;a.shield=3}
    continue;
   }
   const player=room.players[a.id],input=player.input;
   const live=now-input.at<350;
   const result=moveStudent(a,dt,live?input.x:0,live?input.y:0,g);
   if(result==='caught'){
    player.input={};
    if(!a.lives)a.detention=8;
    announce(g,player.name+(a.detention?' is in detention for 8s.':' got caught!'));
   }else if(result==='won')announce(g,player.name+' made it outside!');
   else{
    const i=classroom(a);
    if(i>=0&&!g.keys.includes(i)&&distance(a,spot(i))<39)ask(g,a,i);
   }
  }
 }
 if(active.every(a=>a.won)&&room.players.every((p,i)=>g.actors[i].won||p.away||now-p.seen>=awayAfter)){
  room.status='finished';room.message='Team escaped!';
 }
}
export function schoolView(room,seat,now){
 const {actors,serial,...shared}=room.match;
 const q=actors[seat]?.quiz;
 return {...shared,quiz:q?{i:q.i,id:q.id,text:q.text,choices:q.choices,wrong:q.wrong}:null,
  actors:actors.map(({quiz,route,...a})=>({...a,away:!present(room.players[a.id],now),busy:!!quiz,route:a.id===seat?route:[]}))};
}
