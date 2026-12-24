export const rooms=['Math','Science','Library','Art','Gym','Music'];
export const center=i=>180+360*(i%3);
export const spot=i=>({x:center(i),y:i<3?112:485});
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const room=p=>p.y<230?Math.floor(p.x/360):p.y>370?3+Math.floor(p.x/360):-1;
export const exit={x:1030,y:300};
export function fresh(){return {x:180,y:170,t:0,keys:[],lives:3,shield:0,freeze:0,cool:0,route:[],won:false}}
export function path(p,to){
 const from=room(p),end=room(to),route=[];
 if(from!==end){
  if(from>=0)route.push({x:center(from),y:from<3?197:403},{x:center(from),y:300});
  if(end>=0)route.push({x:center(end),y:300},{x:center(end),y:end<3?197:403});
 }
 return [...route,to]
}
export function walk(p,x,y){
 const r=room(p);
 if(r>=0)x=Math.max(center(r)-156,Math.min(center(r)+156,x));
 p.x=Math.max(25,Math.min(1055,x));
 const doorway=Math.abs(p.x%360-180)<52;
 if(!doorway) y=r<0?Math.max(252,Math.min(348,y)):r<3?Math.min(y,208):Math.max(y,392);
 p.y=Math.max(44,Math.min(568,y));
}
export function guards(p){
 return [0,1].map(k=>{
  const phase=(p.t*(k?139:116)+k*880)%1840;
  return {x:80+Math.min(phase,1840-phase),y:k?328:272,dir:phase<920?1:-1}
 })
}
export function bell(p){
 if(p.cool<=0){p.freeze=4;p.cool=15;return true}
 return false
}
export function advanceClock(p,dt){
 p.cool=Math.max(0,p.cool-dt);p.freeze=Math.max(0,p.freeze-dt);
 if(!p.freeze)p.t+=dt;
}
export function tick(p,dt,dx,dy){
 if(p.won||!p.lives)return;
 advanceClock(p,dt);
 return moveStudent(p,dt,dx,dy,p);
}
export function moveStudent(p,dt,dx,dy,school){
 p.shield=Math.max(0,p.shield-dt);
 if(dx||dy)p.route=[];
 else if(p.route.length){
  dx=p.route[0].x-p.x;dy=p.route[0].y-p.y;
  if(Math.hypot(dx,dy)<6){p.route.shift();dx=dy=0}
 }
 const scale=225*dt/Math.max(1,Math.hypot(dx,dy));
 walk(p,p.x+dx*scale,p.y+dy*scale);
 if(!school.freeze&&!p.shield&&room(p)===-1)for(const g of guards(school)){
  const ahead=(p.x-g.x)*g.dir;
  if(distance(p,g)<32||ahead>=0&&ahead<117&&Math.abs(p.y-g.y)<14+ahead*.38){
   Object.assign(p,{lives:p.lives-1,x:180,y:170,route:[],shield:3});return 'caught'
  }
 }
 if(school.keys.length===6&&distance(p,exit)<37){p.won=true;return 'won'}
}
export function quiz(i,random=Math.random){
 const n=2+Math.floor(random()*8),m=3+Math.floor(random()*7);
 const questions=[
  [['What is '+n+' × '+m+'?',n*m,n*m+3,n*m-2]],
  [['Which planet is closest to the Sun?','Mercury','Venus','Mars'],['What does water become when it freezes?','Ice','Steam','Salt'],['Which gas do plants take in for photosynthesis?','Carbon dioxide','Oxygen','Helium']],
  [['Which word comes FIRST alphabetically?','Castle','Cloud','Crown'],['Which word rhymes with light?','Kite','Lift','Leaf'],['Which word is spelled correctly?','Library','Libary','Librery']],
  [['Mix blue and yellow paint. What do you get?','Green','Purple','Orange'],['Mix red and blue paint. What do you get?','Purple','Green','Yellow'],['Mix white and red paint. What do you get?','Pink','Brown','Orange']],
  [['You make '+n+' three-pointers. How many points?',n*3,n*2,n*3+1],['How many outs end a half-inning in baseball?',3,4,6]],
  [['Which instrument has black and white keys?','Piano','Trumpet','Violin'],['What comes after Do, Re, Mi?','Fa','La','Sol'],['Which instrument uses a bow?','Violin','Drums','Flute']]
 ][i];
 const [text,answer,...wrong]=questions[Math.floor(random()*questions.length)];
 wrong.splice(Math.floor(random()*3),0,answer);
 return {text,answer,choices:wrong}
}
