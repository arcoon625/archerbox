import {battle,stepTeam,clamp,dogs,stats} from '../public/games/dogs-v-skeletons/rules.js';
import {validateLook} from '../public/avatar/catalog.js';

export const DOGS='dogs-v-skeletons';
const present=(p,now)=>!!p.connection&&!p.away&&now-p.seen<12000;
const axis=n=>Number.isFinite(n)?clamp(n,-1,1):0;
const idle={x:0,z:0};
export function openDogs(room,profiles,now){
 room.variant='coop';room.status='playing';room.updatedAt=now;
 const team=room.players.map((p,seat)=>{
  let look=null;
  try{if(profiles[seat].avatar_look)look=validateLook(JSON.parse(profiles[seat].avatar_look))}catch{}
  p.config={look};p.ready=false;
  const x=(seat-(room.players.length-1)/2)*2.3;
  return {seat,dog:-1,hero:{x,z:1.2,angle:Math.PI,hp:100},pet:{x:x+.91,z:1.63,angle:Math.PI},cash:0,kills:0,best:0};
 });
 room.match={phase:'camp',round:0,wave:1,team,events:[],serial:0};
}
export function dogsInput(room,p,body,now){
 if(room.status!=='playing'||p.away)return;
 const g=room.match,a=g.team[room.players.indexOf(p)];
 if(Number.isSafeInteger(body.seq)&&body.seq>p.seq&&body.input){
  const v=body.input,x=axis(v.x),z=axis(v.z),len=Math.max(1,Math.hypot(x,z));
  p.seq=body.seq;
  p.input={at:now,x:x/len,z:z/len,fire:v.fire===true,dash:v.dash===true||!!p.input?.dash};
  if(g.phase!=='fight'&&!p.ready)a.dog=Number.isInteger(v.dog)&&dogs[v.dog]?v.dog:-1;
 }
 if(body.action!=='event'||!Number.isSafeInteger(body.eventSeq)||body.eventSeq<=p.eventSeq)return;
 p.eventSeq=body.eventSeq;
 if(g.phase!=='fight'&&body.args?.round===g.round&&body.event==='ready')p.ready=body.args.value===true;
}
function nextWave(room,now){
 const g=room.match;
 if(g.phase==='won')g.wave++;
 const b=battle(g.wave);
 delete b.hero;delete b.pet;
 g.round++;g.phase='fight';g.events=[];g.battle=b;
 room.startAt=now;
 const live=g.team.filter(a=>present(room.players[a.seat],now));
 b.multiplier=1+.65*(live.length-1);
 for(const a of g.team){
  const p=room.players[a.seat];
  const x=(a.seat-(g.team.length-1)/2)*3;
  a.hero={x,z:3.5,angle:Math.PI,hp:100,inv:0,dash:0,cd:0};
  a.pet={x:x+1.15,z:3.91,angle:Math.PI,cd:0};
  p.ready=false;p.input={};
 }
}
export function advanceDogs(room,now){
 const g=room.match;
 let left=clamp((now-room.updatedAt)/1000,0,.3);
 room.updatedAt=now;
 const active=g.team.filter(a=>present(room.players[a.seat],now));
 if(!active.length){
  if(room.players.every(p=>p.away||now-p.seen>900000)){room.status='left';room.message='The arena has closed.'}
  return;
 }
 if(g.phase!=='fight'){
  const expected=room.players.filter(p=>!p.away&&(now-p.seen<12000||(!g.round&&!p.connection&&now-p.seen<45000)));
  if(expected.length>=2&&expected.every(p=>p.ready&&present(p,now))){nextWave(room,now);return}
  for(const a of active){
   const input=room.players[a.seat].input,v=now-input.at<350?input:idle;
   const h=a.hero,rate=stats(a.dog).speed*left;
   h.x=clamp(h.x+rate*v.x,-5.57,5.57);h.z=clamp(h.z+rate*v.z,-.75,3.3);
   h.running=!!(v.x||v.z);if(h.running)h.angle=Math.atan2(v.x,v.z);
   a.pet={x:h.x+(h.x>4?-.97:.97),z:h.z+.26,angle:h.angle,running:h.running};
  }
  return;
 }
 const crew=active.map(a=>{
  const v=room.players[a.seat].input;
  return {...a,input:now-v.at<400?v:idle};
 });
 const emit=(kind,n,info,owner)=>{
  if(kind==='kill'){
   for(const a of active)a.cash+=n.reward;
   g.team[owner.seat].kills++;
  }
  if(kind==='swing')return;
  const e={id:++g.serial,kind,x:n.x,z:n.z,seat:owner?.seat??active.find(a=>a.hero===n)?.seat};
  if(kind==='strike'){
   e.fromPet=info.from===owner.pet;e.damage=info.damage;e.hp=n.hp;e.size=n.size;
  }
  if(kind==='kill')e.reward=n.reward;
  if(kind==='hurt')e.damage=info;
  g.events.push(e);
 };
 while(left>0){
  const dt=Math.min(1/60,left);left-=dt;
  const phase=stepTeam(g.battle,crew,dt,emit);
  for(const a of crew)if(a.input!==idle)a.input.dash=false;
  if(phase!=='fight'){
   g.phase=phase;
   for(const a of g.team){
    const x=(a.seat-(g.team.length-1)/2)*2.3;
    a.hero={x,z:1.2,angle:Math.PI,hp:100};
    a.pet={x:x+.91,z:1.48,angle:Math.PI};
    const p=room.players[a.seat];p.ready=false;p.input={};
   }
   for(const a of active)if(phase==='won')a.best=Math.max(a.best,g.wave);
   break;
  }
 }
 if(g.events.length>36)g.events.splice(0,g.events.length-36);
}
const round=v=>Math.round(v*100)/100;
function pose(o){
 return {x:round(o.x),z:round(o.z),angle:round(o.angle),running:o.running};
}
export function dogsView(room,seat,now){
 const {team,phase,wave,round:turn,battle:b,events,serial}=room.match;
 const serverTeam=team.map(({hero,pet,dog,seat:i})=>({
  seat:i,dog,online:present(room.players[i],now),left:!!room.players[i].away,
  hero:{...pose(hero),hp:hero.hp,inv:hero.inv||0,dash:hero.dash||0,revive:hero.revive||0},pet:pose(pet)
 }));
 const {cash,kills,best}=team[seat];
 return {phase,wave,round:turn,team:serverTeam,cash,kills,best,serial,events:events.slice(-13),
  battle:b&&{wave,total:b.total,kills:b.kills,earned:b.earned,clock:b.clock,
   foes:b.foes.map(n=>({...pose(n),id:n.id,kind:n.kind,hp:round(n.hp),max:n.max,step:round(n.step),attack:n.attack,wind:n.wind,hitFlash:n.hitFlash})),
   shots:b.shots.map(s=>({id:s.id,x:round(s.x),z:round(s.z)}))}};
}
