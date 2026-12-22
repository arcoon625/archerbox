import {botNames} from '../../avatar/bot-names.js'
export const GAME='shark-attack',OPEN=38,DURATION=60;
export const fleet=['Sport Runabout','Rescue RIB','Offshore Fisher','Race Catamaran'];
export const species=['Great White','Hammerhead','Tiger Shark','Shortfin Mako'];
export const validModel=id=>Number.isInteger(id)&&id>=0&&id<4?id:0;
const dist=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);
const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
export const dock={x:0,z:-10};
export function create(players,role=0){
 const actors=botNames(6,9).map((name,i)=>({
  name,model:i?(i-1)%4:Math.floor(Math.random()*4),seat:-1,x:i?(i-3)*8:0,z:i?8:-4,yaw:i?Math.atan2((i-3)*8,13):-2.45,
  hp:2,state:'active',cool:0,boost:0,shield:0,sink:0
 }));
 actors[0].x=Math.random()*6-3;
 // Slots 0 and 1 let the inviter or the first guest take the shark.
 players.forEach(({name,config},seat)=>{
  const index=role===0?seat+1:role===1?seat:seat===0?1:seat===1?0:seat;
  Object.assign(actors[index],{seat,name,model:validModel(config?.model)});
 });
 return {actors,crates:[[-16,-6],[16,-6],[-7,2],[7,2]].map(([x,z])=>({x,z,cool:0})),time:0,phase:'playing',saved:0,lost:0};
}
function brain(g,i,p){
 const shark=g.actors[0];
 if(!i){
  const prey=g.actors.slice(1).filter(q=>q.state==='active'&&!q.shield).sort((a,b)=>dist(p,a)-dist(p,b))[0];
  if(!prey)return {};
  const d=dist(p,prey);
  return {x:prey.x-p.x,z:prey.z-p.z,fire:d<3.1,boost:d>10};
 }
 const d=dist(p,shark);
 if(g.time>=OPEN-1+i*1.7)return {x:-p.x,z:-10-p.z,boost:true};
 if(d<7){
  const a=Math.atan2(p.z-shark.z,p.x-shark.x)+(i%2?1:-1)*.55;
  return {x:Math.cos(a)-p.x/25,z:Math.sin(a)-p.z/14,boost:true};
 }
 const goal=p.hp<2&&g.crates.filter(c=>!c.cool).sort((a,b)=>dist(a,p)-dist(b,p))[0];
 return {x:(goal?.x??Math.sin(g.time*.43+i*4)*16)-p.x,z:(goal?.z??Math.cos(g.time*.61+i)*8)-p.z};
}
export function tick(g,input,dt){
 if(g.phase==='finished')return;
 g.time+=dt;
 for(const c of g.crates)c.cool=Math.max(0,c.cool-dt);
 for(const [i,p] of g.actors.entries()){
  for(const k of ['shield','cool','boost','sink'])p[k]=Math.max(0,p[k]-dt);
  if(p.state!=='active')continue;
  const user=p.seat<0?null:input(p.seat);
  const cmd=user||brain(g,i,p);
  const x=cmd.x||0,z=cmd.z||0,n=Math.hypot(x,z);
  if(user?.aim)p.yaw=user.yaw;else if(n>.05)p.yaw=Math.atan2(-x,-z);
  if(!p.cool&&(cmd.boost||i&&cmd.fire)){p.boost=.6;p.cool=i?3.6:4}
  const speed=(i?(p.hp?5.3:3.4):user?8:5.8)*(p.boost?1.86:1);
  p.x=clamp(p.x+x/Math.max(1,n)*speed*dt,19);
  p.z=clamp(p.z+z/Math.max(1,n)*speed*dt,10);
  if(!i){
   p.bite=Math.max(0,(p.bite||0)-dt);
   if(cmd.fire&&!p.bite){
    p.bite=user ? .78 : 2.8;
    const q=g.actors.slice(1).filter(a=>a.state==='active'&&!a.shield&&dist(p,a)<3.8).sort((a,b)=>dist(p,a)-dist(p,b))[0];
    if(q){
     if(!user?.aim)p.yaw=Math.atan2(p.x-q.x,p.z-q.z);
     if(!q.hp){q.state='lost';g.lost++}
     else {q.hp--;q.shield=2.6;if(!q.hp)q.sink=1.5}
    }
   }
   continue;
  }
  if(p.hp<2&&!p.sink)for(const c of g.crates)if(!c.cool&&dist(p,c)<1.55){
   p.hp=2;c.cool=16;break;
  }
  if(g.time>=OPEN&&dist(p,dock)<3.3){p.state='saved';g.saved++}
 }
 if(g.lost>=3||g.saved>=3||g.time>=DURATION){
  g.phase='finished';g.sharkWon=g.saved<3;
 }
}
