export const GAME='dodgeball-arena';
const names='Ace Sky Max Kai Ivy Rio Jet Lee Lex Sam Joy Dev Pip Zoe Cal Ash'.split(' ');
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export function create(players,split=false){
 const actors=names.map((name,i)=>({name,number:i%8+1,team:i>>3,x:(i<8?1:-1)*(i%8<4?-340:-160),z:(i%4-1.5)*108,seat:-1,out:0,reload:.25+i%5*.23,guard:0,dash:0,cool:0,kos:0,flash:0}));
 players.forEach((p,i)=>Object.assign(actors[split?(i%2)*8+(i>>1):i],{seat:i,name:p.name}));
 return {actors,balls:[],score:[0,0],time:90,phase:'playing',serial:0};
}
export function target(g,p){
 let best,d=Infinity;
 for(const q of g.actors)if(q.team!==p.team&&!q.out){
  const cost=Math.abs(q.z-p.z)*3+Math.abs(q.x-p.x);
  if(cost<d){best=q;d=cost}
 }
 return best;
}
export function tick(g,input,dt){
 if(g.phase==='finished')return;
 g.time=Math.max(0,g.time-dt);
 for(const [i,p] of g.actors.entries()){
  for(const key of ['reload','guard','dash','cool','flash'])p[key]=Math.max(0,p[key]-dt);
  if(p.out){p.out=Math.max(0,p.out-dt);if(!p.out){p.x=p.team?410:-410;p.flash=.8}continue}
  let cmd=p.seat<0?null:input(p.seat);
  if(!cmd){
   const t=g.time+i*7;
   const danger=g.balls.find(b=>b.team!==p.team&&Math.abs(b.x-p.x)<115&&Math.abs(b.z-p.z)<36);
   cmd={x:((p.team?1:-1)*(115+256*(i%8<4?1:0)+70*Math.sin(t))-p.x)/55,z:((i%4-1.5)*108+66*Math.cos(t*1.7)-p.z)/48,fire:Math.random()<dt*.65,catch:danger&&Math.random()<dt*2};
  }
  const x=cmd.x||0,z=cmd.z||0,len=Math.max(1,Math.hypot(x,z));
  if(!p.cool&&(cmd.catch||cmd.dash)){
   if(cmd.catch)p.guard=.48;else p.dash=.28;
   p.cool=1.6;
  }
  const move=dt*(p.dash?550:196)/len;
  p.x=clamp(p.x+x*move,p.team?26:-448,p.team?448:-26);
  p.z=clamp(p.z+z*move,-190,190);
  if(cmd.fire&&!p.reload&&!p.guard&&!p.dash){
   const q=target(g,p);if(!q)continue;
   const dx=q.x-p.x,dz=q.z-p.z,k=610/Math.hypot(dx,dz);
   g.balls.push({x:p.x,z:p.z,vx:dx*k,vz:dz*k,team:p.team,from:i,id:++g.serial});
   p.reload=1.25;
  }
 }
 g.balls=g.balls.filter(b=>{
  b.x+=dt*b.vx;b.z+=dt*b.vz;
  for(const p of g.actors){
   if(p.team===b.team||p.out||p.flash||p.dash||Math.hypot(p.x-b.x,p.z-b.z)>25)continue;
   const source=g.actors[b.from],winner=p.guard?p:source,loser=p.guard?source:p;
   if(!loser.out&&!loser.flash){loser.out=3;winner.kos++;g.score[winner.team]++}
   if(p.guard){p.reload=0;p.guard=0}
   return false;
  }
  return Math.abs(b.x)<495&&Math.abs(b.z)<240;
 });
 if(!g.time&&g.score[0]!==g.score[1])g.phase='finished';
}
