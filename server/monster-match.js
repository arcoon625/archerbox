import {start,moveHero,tickMonsters,upgrade,clamp,wrap} from '../public/games/monster-world/rules.js';
import {validateLook} from '../public/avatar/catalog.js';

export const MONSTER='monster-world';
const present=(p,now)=>!!p.connection&&!p.away&&now-p.seen<12000;
const axis=x=>Number.isFinite(x)?clamp(x,-1,1):0;

function hero(seat,run){
 const h=start({run});
 // The team shares a town. Only individual movement, health and blade stats persist here.
 delete h.foes;delete h.kills;delete h.effects;
 h.p.x-=seat*1.05;
 h.p.yaw=Math.atan2(-h.p.x,33.75);
 return {...h,seat,launched:false,credit:0,revive:0,life:0};
}
function configure(room,player,profile){
 let look;
 try{look=validateLook(JSON.parse(profile.avatar_look))}catch{}
 player.config={look:look||null};
 room.match.team.push(hero(room.match.team.length,room.id));
}
export function openMonster(room,profiles,now){
 room.variant='coop';room.status='playing';room.updatedAt=now;
 room.match={foes:start().foes,team:[],kills:[],effects:[],time:0};
 room.players.forEach((p,i)=>configure(room,p,profiles[i]));
}
export function joinMonster(room,profile,now){
 if(room.game!==MONSTER||room.status!=='playing'||room.players.length>=4)return false;
 const {id,name,color}=profile;
 const p={id,name,color,ready:false,seen:now,seq:-1,eventSeq:-1,input:{}};
 room.players.push(p);
 configure(room,p,profile);
 return true;
}
export function monsterInput(room,player,body,now){
 if(room.status!=='playing')return;
 const m=room.match,h=m.team[room.players.indexOf(player)];
 if(Number.isSafeInteger(body.seq)&&body.seq>player.seq&&body.input){
  player.seq=body.seq;player.away=false;
  const v=body.input;
  player.input={at:now,x:axis(v.x),forward:axis(v.forward),sprint:v.sprint===true,
   attack:v.attack===true,yaw:Number.isFinite(v.yaw)?wrap(v.yaw):h.p.yaw};
 }
 if(body.action!=='event'||!Number.isSafeInteger(body.eventSeq)||body.eventSeq<=player.eventSeq)return;
 player.eventSeq=body.eventSeq;
 if(body.event==='escape'&&!h.launched){h.launched=true;player.ready=true;player.input={};return}
 if(!h.launched||!h.hp)return;
 if(body.event==='upgrade')upgrade({...h,kills:m.kills},body.args?.stat);
 if(body.event==='swing')player.swing=true;
}
function step(room,now,dt){
 const m=room.match,active=[];
 m.time+=dt;
 for(const h of m.team){
  const p=room.players[h.seat];
  if(!h.launched||!present(p,now))continue;
  if(h.hp<=0){
   h.revive-=dt;
   if(h.revive>0)continue;
   const {armed,stats,credit,life,seat}=h;
   delete h['field0.65'];delete h['field1.3'];
   Object.assign(h,hero(seat,room.id),{armed,stats,credit,launched:true,life:life+1});
   if(armed){h.p={x:(seat-1.5)*1.2,z:-40,yaw:Math.PI};h.escape=0}
   p.input={};p.swing=false;
  }
  const input=now-p.input.at<400?p.input:{};
  if(input.yaw!=null)h.p.yaw=input.yaw;
  // Ephemeral shared references avoid duplicating monsters in saved room data.
  h.foes=m.foes;h.kills=m.kills;
  moveHero(h,dt,{...input,attack:p.swing||input.attack});
  p.swing=false;
  for(const e of h.events)if(e.type==='kill'||e.type==='win')h.credit++;
  h.events.length=0;
  delete h.foes;delete h.kills;delete h.effects;
  if(h.mode==='win'){room.status='finished';return}
  active.push(h);
 }
 tickMonsters(m.foes,active,dt,m.effects);
 for(const h of active){
  if(!h.hp)h.revive=4;
  h.events.length=0;
 }
}
// Existing rooms retain their original zombies, rexes, kills and upgrades.
function expand(m){
 if(m.effects)return;
 m.effects=[];
 m.foes=m.foes.filter(a=>a.kind!=='titan').concat(start().foes.slice(17));
}
export function advanceMonster(room,now){
 expand(room.match);
 let dt=clamp((now-room.updatedAt)/1000,0,.3);
 room.updatedAt=now;
 if(room.players.every(p=>now-p.seen>900000)){room.status='left';return}
 if(!room.players.some((p,i)=>present(p,now)&&room.match.team[i].launched))return;
 while(dt>0&&room.status==='playing'){
  const slice=Math.min(dt,1/45);
  step(room,now,slice);dt-=slice;
 }
}
const round=n=>Math.round(n*1000)/1000;
export function monsterView(room,seat,now){
 expand(room.match);
 const {team,foes,kills,effects}=room.match;
 return {kills,effects,team:team.map((h,i)=>({
  seat:i,online:present(room.players[i],now),launched:h.launched,hp:Math.ceil(h.hp),armed:h.armed,
  p:{x:round(h.p.x),z:round(h.p.z),yaw:round(h.p.yaw)},walking:h.walking,swing:round(h.swing),stats:h.stats,
  revive:Math.ceil(h.revive),...(i===seat?{web:h.web||0,coil:h.coil||0,energy:Math.ceil(h.energy),bob:round(h.bob),hit:round(h.hit),
   flinch:round(h.flinch),sprinting:!!h.sprinting,credit:h.credit,life:h.life}:{})
 })),foes:foes.map(a=>({id:a.id,kind:a.kind,alt:round(a.alt||0),hidden:!!a.hidden,frozen:!!a.frozen,x:round(a.x),z:round(a.z),hp:a.hp,yaw:round(a.yaw),
   walk:round(a.walk),charge:round(a.charge),flash:round(a.flash)}))};
}
