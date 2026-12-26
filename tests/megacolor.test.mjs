import test from 'node:test';
import assert from 'node:assert/strict';
import {maps,poses,buildMap,start,release,surface,disguise,tick,paint,pickPair,clear,dist,tag,move,boxDist} from '../public/games/megacolor-hider/rules.js';
import {scenery} from '../public/games/megacolor-hider/scenery.js';
import {scoreEvent} from '../public/charts/rules.js';
function random(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
test('all nine maps have walkable hiding spots, matched scenery, and bots that reach their spots',()=>{
 assert.equal(maps.length,9);assert.equal(poses.length,6);
 for(const {id,name} of maps){
  const m=buildMap(id),world=scenery(m);
  assert.equal(m.layout.length,25);
  assert.equal(m.colors.length,6);
  for(const [i,b] of m.blocks.entries()){
   assert.ok(world.userData.objects[i].children.length,name+' '+b.k);
   assert.ok(m.colors[b.color]);
  }
  for(const spot of m.spots){
   assert.ok(Math.max(Math.abs(spot.x),Math.abs(spot.z))<=14.56);
   assert.ok(m.blocks.every(b=>boxDist(spot,b)>.36));
  }
  for(let n=0;n<6;n++){
   const g=start(m,[1,2],random(n+1));
   assert.equal(g.hiders.length,8);
   assert.equal(g.seekers.length,2);
   for(let i=0;i<450;i++)tick(g,.05,0,0);
   for(const p of g.hiders.slice(1)){
    assert.ok(dist(p,p.dest)<.1,name+' '+p.name+' stuck at '+p.x+' '+p.z);
    assert.ok(p.color>=0);
   }
  }
 }
});
test('picking seekers allows the player to seek and locks movement and paint until the minute is up',()=>{
 const pair=pickPair([1,2],0);
 assert.deepEqual(pair,[2,0]);assert.deepEqual(pickPair(pair,2),pair);
 assert.throws(()=>start(buildMap(1),[0,0]));
 const g=start(buildMap(3),pair,random(23));
 const {x,z}=g.me;
 for(let j=0;j<239;j++)tick(g,.25,1,0);
 assert.equal(g.phase,'hide');assert.equal(g.me.x,x);assert.equal(g.me.z,z);
 paint(g,1);assert.equal(g.me.color,-1);assert.equal(tag(g),false);
 tick(g,.25,0,0);
 assert.equal(g.phase,'seek');assert.equal(g.time,75);
 for(const h of g.hiders){
  Object.assign(g.me,{x:h.x,z:h.z});assert.ok(tag(g));
 }
 assert.equal(g.tags,8);assert.equal(g.phase,'over');assert.equal(tag(g),false);
});
test('a matching paint and pose protect you, movement reveals you, paint locks when seekers start',()=>{
 const m=buildMap(6),g=start(m,[3,7],random(6)),p=g.me;
 Object.assign(p,{x:m.spots[0].x,z:m.spots[0].z});
 const target=surface(m,p);
 assert.equal(disguise(m,p),0);
 paint(g,target.color);
 const painted=disguise(m,p);
 assert.ok(painted>0);p.pose=target.pose;assert.ok(disguise(m,p)>painted);
 release(g);paint(g,(target.color+1)%6);assert.equal(p.color,target.color);
 tick(g,.02,1,0);assert.equal(p.pose,0);assert.equal(disguise(m,p),0);
 g.time=.01;tick(g,.02,0,0);assert.equal(g.phase,'over');assert.equal(p.found,false);
});
test('walls block movement and tags, and an exposed player is found in a seeker’s field of view',()=>{
 const m=buildMap(0),g=start(m,[0,1],random(22));
 release(g);
 const b=m.blocks.find(b=>b.k==='V');
 Object.assign(g.me,{x:b.x-1.02,z:b.z});
 g.hiders.forEach(h=>Object.assign(h,{x:b.x+1.02,z:b.z}));
 assert.equal(clear(m,g.me,g.hiders[0]),false);assert.equal(tag(g),false);
 const old=g.me.x;move(m,g.me,.15,0);assert.equal(g.me.x,old);
 const h=start(buildMap(6),[1,2],random(5));release(h);
 for(const s of h.seekers)Object.assign(s,{x:0,z:2,angle:0,path:[{x:0,z:3}],replan:2});
 for(let j=0;j<35;j++)tick(h,.03,0,0);
 assert.equal(h.me.found,true);assert.equal(h.phase,'over');
});
test('team scores only personal tags and successful hiding rounds',()=>{
 assert.equal(scoreEvent('megacolor-hider','find',3).weight,1);
 assert.equal(scoreEvent('megacolor-hider','survive',1).weight,5);
});
