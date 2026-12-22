import {botNames} from '../../avatar/bot-names.js'
import {MAPS,mapById} from './maps.js?v=house2';
import {floorOf,STAIR_FLOOR} from './house-plan.js?v=house2';
export {MAPS};
export const NAMES=botNames(5,3);
export const RADIUS=.34,ROUND_TIME=100;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function free(map,x,z,r=RADIUS,floor=0){
 const b=map.size/2-.7;
 if(floor===STAIR_FLOOR&&map.stairs){
  const {x:center,width,top,bottom}=map.stairs;
  return Math.abs(x-center)<=width/2-r&&z>=top-r-.2&&z<=bottom+r+.2;
 }
 if(Math.abs(x)>(map.limits?.x??b)-r||Math.abs(z)>(map.limits?.z??b)-r)return false;
 return !map.obstacles.some(o=>floorOf(o)===floor&&Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
}
function step(map,actor,x,z){
 const floor=floorOf(actor),stairs=map.stairs;
 if(stairs){
  const low=stairs.bottom+RADIUS+.02,high=stairs.top-RADIUS-.02;
  const aligned=Math.abs(x-stairs.x)<=stairs.width/2-RADIUS;
  if(floor===STAIR_FLOOR){
   const destination=z>=low?0:z<=high?1:STAIR_FLOOR;
   if(free(map,x,z,RADIUS,destination)){Object.assign(actor,{x,z,floor:destination});}
   return;
  }
  const enters=floor===0?actor.z>=low&&z<low:actor.z<=high&&z>high;
  if(aligned&&enters){Object.assign(actor,{x,z,floor:STAIR_FLOOR});return;}
 }
 if(free(map,x,z,RADIUS,floor)){actor.x=x;actor.z=z;}
}
export function move(map,actor,dx,dz){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));
 for(let i=0;i<steps;i++){
  if(dx)step(map,actor,actor.x+dx/steps,actor.z);
  if(dz)step(map,actor,actor.x,actor.z+dz/steps);
 }
 if(Math.abs(dx)+Math.abs(dz)>.001)actor.yaw=Math.atan2(dx,dz);
}

// Segment/rectangle slab intersection avoids seeing or tagging through furniture and walls.
export function visible(map,a,b){
 const floor=floorOf(a);
 if(floor!==floorOf(b))return false;
 if(map.stairs&&floor===STAIR_FLOOR)return true;
 return !map.obstacles.some(o=>{
  if(floorOf(o)!==floor)return false;
  let lo=0,hi=1;
  for(const axis of ['x','z']){
   const d=b[axis]-a[axis],half=(axis==='x'?o.w:o.d)/2+.025,min=o[axis]-half,max=o[axis]+half;
   if(Math.abs(d)<1e-8){if(a[axis]<min||a[axis]>max)return false;}
   else{let p=(min-a[axis])/d,q=(max-a[axis])/d;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>hi)return false;}
  }
  return hi>.001&&lo<.999;
 });
}

const COUNT=41,key=(x,z)=>(z+20)*COUNT+x+20;
const NEIGHBORS=[[1,0],[-1,0],[0,1],[0,-1]];
function cell(map,a){
 const floor=floorOf(a),x=Math.round(a.x),z=Math.round(a.z);
 const candidate={x,z,floor};
 if(free(map,x,z,.43,floor)&&visible(map,a,candidate))return candidate;
 let best=null,score=Infinity;
 for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
  const p={x:x+dx,z:z+dz,floor},gap=distance(p,a);
  if(gap<score&&free(map,p.x,p.z,.43,floor)&&visible(map,p,a)){score=gap;best=p;}
 }
 return best;
}
function planarRoute(map,start,goal){
 const floor=floorOf(start),s=cell(map,start),t=cell(map,goal);
 if(!s||!t)return [];
 const sk=key(s.x,s.z),tk=key(t.x,t.z),queue=[s],prev=new Map([[sk,null]]);
 for(let head=0;head<queue.length&&!prev.has(tk);head++){
  const p=queue[head];
  for(const [dx,dz] of NEIGHBORS){
   const n={x:p.x+dx,z:p.z+dz,floor},nk=key(n.x,n.z);
   if(Math.abs(n.x)>20||Math.abs(n.z)>20||prev.has(nk)||!free(map,n.x,n.z,.43,floor))continue;
   prev.set(nk,p);queue.push(n);
  }
 }
 if(!prev.has(tk))return [];
 // Walk to the first grid cell before turning, so the corner of a wall cannot snag the route.
 const result=[];
 for(let p=t;p;p=prev.get(key(p.x,p.z)))result.push(p);
 result.reverse();
 if(distance(start,result[0])<.01)result.shift();
 if(free(map,goal.x,goal.z,RADIUS,floor)&&visible(map,t,goal))result.push({x:goal.x,z:goal.z,floor});
 return result;
}
export function route(map,start,goal){
 const from=floorOf(start),to=floorOf(goal);
 if(from===to)return from===STAIR_FLOOR?[{x:goal.x,z:goal.z,floor:to}]:planarRoute(map,start,goal);
 if(!map.stairs)return [];
 const {x,bottom,top}=map.stairs;
 const landing=floor=>({x,z:floor===0?bottom+.76:top-.76,floor});
 const slope=floor=>({x,z:floor===0?bottom-.12:top+.12,floor:STAIR_FLOOR});
 if(from===STAIR_FLOOR)return [slope(to),landing(to),...planarRoute(map,landing(to),goal)];
 const before=planarRoute(map,start,landing(from));
 if(!before.length)return [];
 if(to===STAIR_FLOOR)return [...before,slope(from),{x:goal.x,z:goal.z,floor:to}];
 return [...before,slope(from),slope(to),landing(to),...planarRoute(map,landing(to),goal)];
}
function random(seed){return()=>{seed|=0;seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function createGame({map='school',role='hider',difficulty='easy',seed=Date.now()}={}){const m=mapById(map),rand=random(seed),spots=[...m.spots],actors=[];for(let i=spots.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]]};for(let i=0;i<6;i++){const seeker=role==='seeker'?i===0:i===1;actors.push({id:i,name:i===0?'YOU':NAMES[i-1],role:seeker?'seeker':'hider',x:m.spawn.x+(i%3-1)*1.2,z:m.spawn.z-Math.floor(i/3)*1.5,floor:floorOf(m.spawn),yaw:Math.PI,hidden:null,found:false,target:!seeker?spots.pop():null,path:[],repath:0,search:0,visited:new Set(),moving:false,sprint:false})}const g={map:m,role,difficulty,actors,phase:'hide',time:role==='hider'?m.hideTime??18:6,elapsed:0,found:0,pingCooldown:0,pingTime:0,noiseTime:0,notice:'',noticeTime:0,rng:rand,result:null};if(role==='seeker')for(const a of actors.slice(1)){a.x=a.target.x;a.z=a.target.z;a.floor=floorOf(a.target);a.hidden=a.target.id}return g}
export function nearestSpot(g,a=g.actors[0]){return g.map.spots.filter(s=>distance(s,a)<(g.map.stairs?1.76:2.4)&&visible(g.map,a,s)).sort((s,t)=>distance(s,a)-distance(t,a))[0]||null}
function say(g,text){g.notice=text;g.noticeTime=2.8}
function found(g,a){if(a.found||a.role==='seeker')return;a.found=true;a.hidden=null;a.moving=false;g.found++;say(g,a.id===0?'YOU WERE FOUND!':a.name+' FOUND!');if(a.id===0&&g.role==='hider'&&!g.multiplayer)finish(g,false);else if(g.found===5)finish(g,g.role==='seeker')}
function finish(g,win){g.phase='finished';g.result={win,found:g.found,seconds:g.elapsed};g.time=0}
function reserveSpot(g,a){if(g.actors.some(b=>b!==a&&!b.found&&b.hidden===a.target.id)){a.target=g.map.spots.find(s=>!g.actors.some(b=>b!==a&&!b.found&&(b.hidden===s.id||b.target?.id===s.id)));a.path=[];a.repath=0}}
export function startSeeking(g){if(g.phase!=='hide')return;g.phase='seek';g.time=g.role==='seeker'&&g.difficulty==='pro'?(g.map.seekTime?105:75):g.map.seekTime??ROUND_TIME;for(const a of g.actors)if(a.id!==0&&!a.human&&a.role==='hider'){reserveSpot(g,a);a.x=a.target.x;a.z=a.target.z;a.floor=floorOf(a.target);a.hidden=a.target.id;a.path=[]}say(g,g.role==='hider'?'READY OR NOT, HERE I COME!':'FIND ALL FIVE HIDERS!')}
export function interact(g,actorId=0){const a=g.actors.find(a=>a.id===actorId);if(g.phase==='finished'||a.found||(g.phase==='hide'&&a.role==='seeker'))return false;if(a.role==='hider'){if(a.hidden!==null){a.hidden=null;say(g,'YOU LEFT YOUR HIDING SPOT');return true}const s=nearestSpot(g,a);if(!s){say(g,'GET CLOSE TO A HIDING SPOT');return false}if(g.actors.some(b=>b!==a&&!b.found&&b.hidden===s.id)){say(g,'SOMEONE IS ALREADY HIDING HERE');return false}a.hidden=s.id;a.x=s.x;a.z=s.z;a.floor=floorOf(s);a.moving=false;const seeker=g.actors.find(b=>b.role==='seeker');if(g.phase==='seek'&&distance(a,seeker)<14&&visible(g.map,seeker,a)){seeker.target=s;seeker.path=[];seeker.repath=0;say(g,'THE SEEKER SAW YOU HIDE!')}else say(g,'HIDDEN IN '+s.label.toUpperCase());return true}
 const candidates=g.actors.filter(b=>b.role==='hider'&&!b.found&&b.hidden===null&&distance(a,b)<2.7&&visible(g.map,a,b));if(candidates.length){found(g,candidates.sort((b,c)=>distance(a,b)-distance(a,c))[0]);return true}const s=nearestSpot(g,a);if(!s){say(g,'GET CLOSE TO A HIDING SPOT TO SEARCH');return false}const h=g.actors.find(b=>b.role==='hider'&&!b.found&&b.hidden===s.id);if(h)found(g,h);else say(g,s.label.toUpperCase()+' IS EMPTY');a.visited.add(s.id);return !!h}
export function ping(g,actorId=0){if(g.actors.find(a=>a.id===actorId)?.role!=='seeker'||g.phase!=='seek'||g.pingCooldown>0)return false;g.pingCooldown=14;g.pingTime=3;say(g,'RADAR PING — CHECK THE MAP!');return true}
function walk(g,a,target,dt,speed){if(!target)return;a.repath-=dt;if(a.repath<=0||!a.path.length){a.path=route(g.map,a,target);a.repath=1.1}while(a.path.length&&floorOf(a)===floorOf(a.path[0])&&distance(a,a.path[0])<.17)a.path.shift();const p=a.path[0];if(!p){a.moving=false;return}const d=distance(a,p);if(d<1e-5){a.path.shift();return;}const step=Math.min(speed*dt,d);move(g.map,a,(p.x-a.x)/d*step,(p.z-a.z)/d*step);a.moving=true}
export function tick(g,dt,input={}){dt=Math.max(0,Math.min(dt,.1));if(g.phase==='finished')return;g.time-=dt;g.noticeTime=Math.max(0,g.noticeTime-dt);g.pingTime=Math.max(0,g.pingTime-dt);g.pingCooldown=Math.max(0,g.pingCooldown-dt);g.noiseTime=Math.max(0,g.noiseTime-dt);if(g.phase==='seek')g.elapsed+=dt;for(const user of g.actors.filter(a=>g.multiplayer?a.human:a.id===0)){const controls=typeof input==='function'?input(user):input;user.moving=false;user.sprint=!!controls.sprint;if(!user.found&&user.hidden===null&&!(user.role==='seeker'&&g.phase==='hide')){const x=controls.x||0,z=controls.z||0,n=Math.hypot(x,z);if(n>.01){const speed=controls.sprint?7.2:4.7;move(g.map,user,x/n*speed*dt,z/n*speed*dt);user.moving=true;if(controls.sprint&&g.phase==='seek')g.noiseTime=.8}}}
 if(g.phase==='hide'){for(const a of g.actors.slice(1))if(!a.human&&a.role==='hider'&&a.hidden===null){reserveSpot(g,a);walk(g,a,a.target,dt,6);if(floorOf(a)===floorOf(a.target)&&distance(a,a.target)<.45){a.hidden=a.target.id;a.moving=false}}if(g.time<=0)startSeeking(g);return}
 const seeker=g.actors.find(a=>a.role==='seeker');if(seeker.id!==0&&!seeker.human){seeker.moving=false;const sight=g.difficulty==='pro'?15:11,speed=g.difficulty==='pro'?5.3:3.9,exposed=g.actors.filter(a=>a.role==='hider'&&!a.found&&a.hidden===null&&distance(a,seeker)<(a.sprint&&a.moving?18:sight)&&visible(g.map,seeker,a));if(exposed.length){const target=exposed.sort((a,b)=>distance(a,seeker)-distance(b,seeker))[0];walk(g,seeker,target,dt,speed);if(distance(seeker,target)<1.8&&visible(g.map,seeker,target))found(g,target)}else{if(!seeker.target||seeker.visited.has(seeker.target.id)){let choices=g.map.spots.filter(s=>!seeker.visited.has(s.id));if(!choices.length){seeker.visited.clear();choices=g.map.spots}seeker.target=choices[Math.floor(g.rng()*choices.length)];seeker.repath=0;seeker.search=0}walk(g,seeker,seeker.target,dt,speed*.86);if(floorOf(seeker)===floorOf(seeker.target)&&distance(seeker,seeker.target)<1){seeker.moving=false;seeker.search+=dt;if(seeker.search>(g.difficulty==='pro'?.65:1.5)){const h=g.actors.find(a=>a.role==='hider'&&!a.found&&a.hidden===seeker.target.id);if(h)found(g,h);seeker.visited.add(seeker.target.id);seeker.target=null;seeker.search=0}}}}
 if(g.phase!=='finished'&&g.time<=0)finish(g,g.role==='hider');}
