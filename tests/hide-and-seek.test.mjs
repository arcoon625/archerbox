import assert from 'node:assert/strict';
import {MAPS,createGame,free,move,route,visible,tick,interact,ping,startSeeking,distance} from '../public/games/hide-and-seek/rules.js';
import {actorHeight,floorOf,FLOOR_RISE,STAIR_FLOOR} from '../public/games/hide-and-seek/house-plan.js';
const originalMaps=MAPS.filter(map=>!map.stairs);
for(const m of originalMaps){assert.equal(m.spots.length,12);assert(free(m,m.spawn.x,m.spawn.z));for(const s of m.spots){assert(free(m,s.x,s.z),`${m.id} spot ${s.id} is blocked`);const path=route(m,m.spawn,s);assert(path.length>0,`${m.id} spot ${s.id} is unreachable`);const a={...m.spawn};for(const p of path){const d=distance(a,p);move(m,a,p.x-a.x,p.z-a.z);assert(distance(a,p)<.02,`${m.id} CPU route ${s.id} collides`);assert(d<=1.5||p===path[0])}assert(distance(a,s)<.1)}}
for(const map of originalMaps)for(const role of ['hider','seeker']){const g=createGame({map:map.id,role,seed:42});assert.equal(g.actors.filter(a=>a.role==='hider').length,5);assert.equal(g.actors.filter(a=>a.role==='seeker').length,1);assert.equal(new Set(g.actors.filter(a=>a.target).map(a=>a.target.id)).size,5);startSeeking(g);assert.equal(g.phase,'seek');if(role==='seeker'){for(const a of g.actors.slice(1)){g.actors[0].x=a.x;g.actors[0].z=a.z;assert(interact(g));}assert.equal(g.phase,'finished');assert.equal(g.result.win,true);assert.equal(g.found,5)}else{const s=map.spots.find(s=>!g.actors.some(a=>a.hidden===s.id));g.actors[0].x=s.x;g.actors[0].z=s.z;assert(interact(g));assert.equal(g.actors[0].hidden,s.id);assert(interact(g));assert.equal(g.actors[0].hidden,null);g.time=.01;tick(g,.02);assert.equal(g.result.win,true)}}
const blocker={size:42,obstacles:[{x:0,z:0,w:.5,d:12}]};assert(!visible(blocker,{x:-1,z:0},{x:1,z:0}));assert(visible(blocker,{x:-1,z:7},{x:1,z:7}));const a={x:-1,z:0};move(blocker,a,3,2);assert(a.x<-.5);assert(a.z>1.9);assert(!free(blocker,22,0));
const tag=createGame({role:'seeker',seed:6});startSeeking(tag);tag.map=blocker;const victim=tag.actors[1];victim.hidden=null;victim.x=1;victim.z=0;tag.actors[0].x=-1;tag.actors[0].z=0;blocker.spots=[];assert(!interact(tag),'no tags through walls');victim.x=-1;victim.z=1;assert(interact(tag));assert(victim.found);
const radar=createGame({role:'seeker'});assert(!ping(radar));startSeeking(radar);assert(ping(radar));assert(!ping(radar));assert.equal(radar.pingTime,3);for(let i=0;i<150;i++)tick(radar,.1);assert(ping(radar));
for(const map of originalMaps){const g=createGame({map:map.id,role:'hider',seed:812});startSeeking(g);const cpu=g.actors[1];g.actors[0].x=map.spawn.x;g.actors[0].z=map.spawn.z-5;let traveled=0;for(let i=0;i<1000&&g.phase!=='finished';i++){const old={x:cpu.x,z:cpu.z};tick(g,.1);traveled+=distance(old,cpu);assert(free(map,cpu.x,cpu.z),'CPU remains outside walls')}assert(traveled>1,'seeker moves');assert.equal(g.phase,'finished');assert.equal(g.result.win,false,'CPU catches an exposed player')}
console.log('3 reachable maps, 36 spots, collision/visibility, both roles, searching, radar and CPU pursuit passed.');

const sharing=createGame({role:'hider',seed:42}),reserved=sharing.actors[2].target;sharing.actors[0].x=reserved.x;sharing.actors[0].z=reserved.z;assert(interact(sharing));startSeeking(sharing);assert.equal(new Set(sharing.actors.filter(a=>a.hidden!==null).map(a=>a.hidden)).size,5,'CPU does not occupy the user hiding spot');

const pro=createGame({role:'seeker',difficulty:'pro'});startSeeking(pro);assert.equal(pro.time,75);

const caught=createGame({role:'hider',seed:132}),spot=caught.map.spots.find(s=>!caught.actors.slice(1).some(a=>a.target?.id===s.id));caught.actors[0].x=spot.x;caught.actors[0].z=spot.z;assert(interact(caught));startSeeking(caught);const seeker=caught.actors[1];seeker.x=spot.x;seeker.z=spot.z+.6;seeker.target=spot;seeker.path=[];for(let i=0;i<30&&caught.phase!=='finished';i++)tick(caught,.1);assert.equal(caught.phase,'finished');assert.equal(caught.result.win,false,'CPU searching the user hiding spot ends the round');


const house=MAPS.find(map=>map.id==='house');
assert.equal(house.spots.length,32);
assert.equal(new Set(house.spots.map(spot=>spot.id)).size,32);
const newHouseSpots=house.spots.slice(22);
for(const room of house.rooms){
 assert(newHouseSpots.some(spot=>spot.floor===room.floor&&
  Math.abs(spot.x-room.x)<room.w/2&&Math.abs(spot.z-room.z)<room.d/2),room.label+' has a new hiding place');
}
for(const spot of house.spots){
 assert(free(house,spot.x,spot.z,.34,spot.floor),spot.label+' is walkable');
 const actor={...house.spawn};
 const path=route(house,actor,spot);
 assert(path.length>0,spot.label+' has a route');
 for(const goal of path)move(house,actor,goal.x-actor.x,goal.z-actor.z);
 assert.equal(actor.floor,spot.floor,spot.label+' can be reached on its floor');
 assert(distance(actor,spot)<.08,spot.label+' can be reached by walking');
 if(spot.floor===1){
  assert(path.some(p=>p.floor===STAIR_FLOOR));
  const back=route(house,actor,house.spawn);
  for(const goal of back)move(house,actor,goal.x-actor.x,goal.z-actor.z);
  assert.equal(actor.floor,0);
  assert(distance(actor,house.spawn)<.08);
 }
 const round=createGame({map:'house',role:'hider',seed:62});
 const user=round.actors[0];
 Object.assign(user,{x:spot.x,z:spot.z,floor:spot.floor});
 assert(interact(round),spot.label+' works as a hiding spot');
 assert.equal(user.hidden,spot.id);
 if(spot.floor===1)assert.equal(actorHeight(user),FLOOR_RISE);
 assert(interact(round),spot.label+' can be left');
}
assert(!visible(house,{x:-1,z:11,floor:0},{x:-1,z:11,floor:1}));
const upstairs=createGame({map:'house',role:'hider',difficulty:'pro',seed:812});
startSeeking(upstairs);
const [player,cpu]=upstairs.actors,goal=house.spots.find(spot=>spot.label.includes('stuffed-animal'));
Object.assign(player,{x:goal.x,z:goal.z,floor:goal.floor,hidden:goal.id});
Object.assign(cpu,{target:goal,repath:0,search:0,path:[]});
let usedStairs=false;
for(let frame=0;frame<1200&&!player.found;frame++){
 tick(upstairs,.05);
 usedStairs||=floorOf(cpu)===STAIR_FLOOR;
}
assert(usedStairs,'The seeker climbs the stairs to a hiding spot');
assert(player.found,'The seeker searches an upstairs hiding spot');
console.log('Oakwood House has 32 usable hiding places, working stairs in both directions, and floor-aware CPU searches.');
