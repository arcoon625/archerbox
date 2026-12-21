export const GAME='dodgeball-arena';
export const modes=['Normal','Elimination','Revenge','Over the Line','Protect the King','Infection','Hot Potato','Freeze Tag','Castle Defense','Chaos'];
export const timed=g=>!g.mode||g.mode===9;
export function tally(g,i){
 if(timed(g))return g.score[i];
 if(g.mode===8)return g.towers.filter(q=>q.team===i&&q.hp).length;
 return remaining(g,i);
}
function win(g,team){g.phase='finished';g.winner=team}
const effects=['Super speed','Rapid reload','Giant balls','Lightning throws'];
function hotReset(g){
 const live=g.actors.flatMap((p,i)=>p.out?[]:[i]);
 g.holder=live[Math.floor(Math.random()*live.length)];
 g.fuse=3+Math.random()*4;g.delay=.55;
}
function potato(g,dt){
 g.fuse-=dt;g.delay-=dt;
 if(g.fuse<=0){
  const p=g.actors[g.holder];p.out=1;g.score[1-p.team]++;
  if(!remaining(g,p.team))win(g,1-p.team);
  else hotReset(g);
 }
}
export function remaining(g,team){return g.actors.filter(p=>p.team===team&&!p.out).length}
function revive(p){
 p.out=0;p.by=null;p.x=p.team?410:-410;p.flash=.8;p.guard=p.cool=0;
}
function knockOut(g,winner,loser){
 loser.out=timed(g)||g.mode===8?3:1;
 loser.guard=loser.dash=loser.cool=0;
 winner.kos++;g.score[winner.team]++;
 if(g.mode===4&&loser.king)return win(g,winner.team);
 if(g.mode===5){
  loser.team=winner.team;revive(loser);
  if(!remaining(g,1-winner.team)){g.lastConverted=g.actors.indexOf(loser);win(g,winner.team)}
  return;
 }
 if(g.mode===2){
  loser.by=g.actors.indexOf(winner);
  const id=g.actors.indexOf(loser);
  for(const p of g.actors)if(p.out&&p.by===id)revive(p);
 }
 if(g.mode===3){
  loser.x=loser.team?-478:478;
  loser.z=(loser.number-4.5)*47;
 }
 if(!timed(g)&&g.mode!==8&&!remaining(g,loser.team)){
  g.phase='finished';g.winner=winner.team;
 }
}
function rescue(g,i){
 const p=g.actors[i];
 if(g.balls.some(b=>b.team===p.team&&b.to!=null))return;
 const waiting=g.actors.filter(q=>q.team===p.team&&q.out);
 if(!waiting.length)return;
 const q=waiting[g.passes[p.team]++%waiting.length];
 g.balls.push({x:p.x,z:p.z,team:p.team,to:g.actors.indexOf(q),from:i,id:++g.serial,eta:1.6});
 p.reload=1.25;
}
const names='Ace Sky Max Kai Ivy Rio Jet Lee Lex Sam Joy Dev Pip Zoe Cal Ash'.split(' ');
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export function create(players,split=false,mode=0){
 const actors=names.map((name,i)=>({name,number:i%8+1,team:i>>3,x:(i<8?1:-1)*(i%8<4?-340:-160),z:(i%4-1.5)*108,seat:-1,out:0,reload:.25+i%5*.23,guard:0,dash:0,cool:0,kos:0,flash:0}));
 players.forEach((p,i)=>Object.assign(actors[split?(i%2)*8+(i>>1):i],{seat:i,name:p.name}));
 const g={mode,passes:[0,0],actors,balls:[],score:[0,0],time:90,phase:'playing',serial:0};
 if(mode===4){actors[0].king=true;actors[8].king=true;actors[0].flash=actors[8].flash=3}
 if(mode===6)hotReset(g);
 if(mode===8)g.towers=Array.from({length:6},(_,i)=>({team:i<3?0:1,x:i<3?-437:437,z:(i%3-1)*142,hp:3}));
 if(mode===9){g.effect=effects[Math.floor(Math.random()*4)];g.change=15}
 return g;
}
export function target(g,p){
 if(g.mode===8&&!p.out){
  const towers=g.towers.filter(q=>q.hp&&q.team!==p.team);
  if(towers.length)return towers.sort((a,b)=>Math.abs(a.z-p.z)-Math.abs(b.z-p.z))[0];
 }
 let best,d=Infinity;
 for(const q of g.actors)if(q.team!==p.team&&!q.out){
  const cost=Math.abs(q.z-p.z)*3+Math.abs(q.x-p.x);
  if(cost<d){best=q;d=cost}
 }
 return best;
}
export function tick(g,input,dt){
 if(g.phase==='finished')return;
 g.time=timed(g)?Math.max(0,g.time-dt):g.time-dt;
 if(g.mode===6){potato(g,dt);if(g.phase==='finished')return}
 if(g.mode===9&&(g.change-=dt)<=0){
  const choices=effects.filter(e=>e!==g.effect);
  g.effect=choices[Math.floor(Math.random()*choices.length)];g.change=15;
 }
 for(const [i,p] of g.actors.entries()){
  for(const key of ['reload','guard','dash','cool','flash'])p[key]=Math.max(0,p[key]-dt);
  if(p.out&&!timed(g)&&g.mode!==8){
   if(g.mode===3){
    const incoming=g.balls.find(b=>b.to===i);
    const cmd=p.seat<0?null:input(p.seat);
    if(incoming&&incoming.eta<.8&&(cmd?cmd.catch:incoming.eta<.35&&Math.random()<dt*3))p.guard=.85;
   }
   continue;
  }
  if(p.out){p.out=Math.max(0,p.out-dt);if(!p.out){p.x=p.team?410:-410;p.flash=.8}continue}
  let cmd=p.seat<0?null:input(p.seat);
  const cpu=!cmd;
  if(cpu){
   const t=g.time+i*7;
   const danger=g.balls.find(b=>b.to==null&&b.team!==p.team&&Math.abs(b.x-p.x)<115&&Math.abs(b.z-p.z)<36);
   cmd={pass:g.mode===3&&Math.random()<dt*.18,x:((p.team?1:-1)*(115+256*(i%8<4?1:0)+70*Math.sin(t))-p.x)/55,z:((i%4-1.5)*108+66*Math.cos(t*1.7)-p.z)/48,fire:Math.random()<dt*(g.mode===6?2:timed(g)?1:.31),catch:danger&&Math.random()<dt*2};
  }
  if(g.mode===7){
   const frozen=g.actors.find(q=>q.team===p.team&&q.out);
   if(cpu&&frozen&&i%3===1&&g.time>30){cmd.x=(frozen.x-p.x)/30;cmd.z=(frozen.z-p.z)/30}
   for(const q of g.actors)if(q.team===p.team&&q.out&&Math.hypot(q.x-p.x,q.z-p.z)<38){
    q.out=0;q.flash=1;
   }
  }
  const x=cmd.x||0,z=cmd.z||0,len=Math.max(1,Math.hypot(x,z));
  if(!p.cool&&(cmd.catch||cmd.dash)){
   if(cmd.catch)p.guard=.48;else p.dash=.28;
   p.cool=1.6;
  }
  const move=dt*(g.effect==='Super speed'?1.75:1)*(p.dash?550:196)/len;
  p.x=clamp(p.x+x*move,p.team?26:-448,p.team?448:-26);
  p.z=clamp(p.z+z*move,-190,190);
  if(g.mode===6){
   if(i===g.holder&&g.delay<=0&&cmd.fire){
    const q=target(g,p);if(q){g.holder=g.actors.indexOf(q);g.delay=.43}
   }
   continue;
  }
  if(cmd.pass&&g.mode===3&&!p.reload&&!p.guard&&!p.dash)rescue(g,i);
  if(cmd.fire&&!p.reload&&!p.guard&&!p.dash){
   const q=target(g,p);if(!q)continue;
   const dx=q.x-p.x,dz=q.z-p.z,k=(cpu?790:610)*(g.effect==='Lightning throws'?1.55:1)/Math.hypot(dx,dz);
   g.balls.push({x:p.x,z:p.z,vx:dx*k,vz:dz*k,team:p.team,from:i,id:++g.serial});
   p.reload=g.effect==='Rapid reload' ? .36 : cpu ? .94 : 1.25;
  }
 }
 g.balls=g.balls.filter(b=>{
  if(g.phase==='finished')return false;
  if(b.to!=null){
   const q=g.actors[b.to];
   const step=Math.min(1,dt/b.eta);
   b.x+=(q.x-b.x)*step;b.z+=(q.z-b.z)*step;
   b.eta-=dt;
   if(b.eta>0)return true;
   if(q.guard)revive(q);
   return false;
  }
  // A Revenge hit must always have a live player to knock out.
  if((g.mode===2&&g.actors[b.from].out)||(g.mode===5&&g.actors[b.from].team!==b.team))return false;
  b.x+=dt*b.vx;b.z+=dt*b.vz;
  if(g.mode===8)for(const q of g.towers)if(q.team!==b.team&&q.hp&&Math.hypot(q.x-b.x,q.z-b.z)<31){
   if(!--q.hp&&!tally(g,q.team))win(g,b.team);
   return false;
  }
  for(const p of g.actors){
   if(p.team===b.team||p.out||p.flash||p.dash||Math.hypot(p.x-b.x,p.z-b.z)>(g.effect==='Giant balls'?43:25))continue;
   const source=g.actors[b.from],winner=p.guard?p:source,loser=p.guard?source:p;
   if(!loser.out&&!loser.flash)knockOut(g,winner,loser);
   if(p.guard){p.reload=0;p.guard=0}
   return false;
  }
  return Math.abs(b.x)<495&&Math.abs(b.z)<240;
 });
 if(timed(g)&&!g.time&&g.score[0]!==g.score[1])g.phase='finished';
}
