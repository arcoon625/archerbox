import assert from 'node:assert/strict';
import test from 'node:test';
import {SAFE_Z,makeMatch,surface,tick} from '../public/games/skyline-chase/rules.js';

const dt=1/60;
function advance(game,seconds,input={}){
 for(let frame=0;frame<Math.round(seconds/dt);frame++)tick(game,input,dt);
}
function crossing(options={}){
 const g=makeMatch(options);
 advance(g,2.3);
 assert.equal(g.phase,'crossing');
 return g;
}

test('either role starts with two hunters and twelve runners',()=>{
 for(const role of ['runner','hunter']){
  const game=makeMatch({role});
  assert.equal(game.actors[0].role,role);
  assert.equal(game.actors.filter(p=>p.role==='hunter').length,2);
  assert.equal(game.actors.filter(p=>p.role==='runner').length,12);
 }
 assert.equal(crossing({fast:true}).timer<crossing().timer,true);
});

test('street to roof transitions, vaults, wall-running and ziplines use the city layout',()=>{
 for(let district=0;district<2;district++){
  const game=crossing({district}),p=game.actors[0],roof=game.map.theme.roof;
  Object.assign(p,{x:roof,z:39});
  advance(game,1.85,{z:-1,sprint:true});
  assert(p.y>=3.1&&p.y<=3.25,'ramp climbs onto the roof');
  for(let turn=0;turn<2;turn++){
   game.dir=turn===0?-1:1;
   const {zip}=game.map;
   Object.assign(p,{x:zip.x,y:zip.y,z:-game.dir*zip.z,grounded:true,zip:0});
   tick(game,{zip:true},dt);
   assert(p.zip>0);
   advance(game,.94,{});
   assert(Math.abs(p.z-game.dir*zip.z)<.2,'zipline works in both crossing directions');
   assert.equal(p.y,surface(game.map,p.x,p.z));
  }
 }
 const g=crossing({trait:1}),p=g.actors[0];
 const deck=g.map.decks[1];
 Object.assign(p,{x:deck.x+deck.w/2+.45,z:0,y:1.3,grounded:false,vy:0});
 tick(g,{z:-1,jump:true},dt);
 assert(p.wall>.8&&p.vy>0,'jump beside a wall starts a wall run');
 const low=g.map.barriers[0];
 Object.assign(p,{x:low.x,y:0,z:low.z+low.d/2+.32,grounded:true,vy:0,wall:0,vz:0});
 advance(g,.22,{z:-1});
 assert(p.y>low.h,'low barriers automatically vault');
});

test('tagging requires range and height; tag converts a runner for the return crossing',()=>{
 const g=crossing({role:'hunter'}),h=g.actors[0],runner=g.actors[1];
 Object.assign(h,{x:0,z:0,y:0});
 Object.assign(runner,{x:.8,z:0,y:4,grounded:false,vy:0});
 tick(g,{tag:true},dt);
 assert.equal(runner.state,'running');
 Object.assign(runner,{x:.8,z:0,y:0,grounded:true});
 h.tag=0;
 tick(g,{tag:true},dt);
 assert.equal(runner.state,'caught');assert.equal(h.tags,1);
 for(const p of g.actors)if(p.state==='running')Object.assign(p,{z:-SAFE_Z-1});
 advance(g,.05);
 assert.equal(g.phase,'break');
 advance(g,2.5);
 assert.equal(g.round,2);assert.equal(g.dir,1);assert.equal(runner.role,'hunter');
});

test('pulse tags travel in the aimed direction and reward the right hunter',()=>{
 const g=crossing({role:'hunter'}),h=g.actors[0],runner=g.actors[1];
 Object.assign(h,{x:0,z:0,dx:1,dz:0,y:0});
 Object.assign(runner,{x:5,z:0,y:0,grounded:true});
 tick(g,{pulse:true},dt);
 for(let i=0;i<14&&runner.state==='running';i++){
  Object.assign(runner,{x:5,z:0,y:0,grounded:true});
  tick(g,{},dt);
 }
 assert.equal(runner.state,'caught');assert.equal(h.tags,1);
});

test('the only runner to reach the far station wins',()=>{
 const g=crossing(),p=g.actors[0];
 for(const other of g.actors.slice(1))if(other.state==='running')other.state='caught';
 Object.assign(p,{x:0,z:-SAFE_Z+.3,y:0,grounded:true});
 advance(g,.24,{z:-1});
 assert.equal(g.phase,'finished');assert.equal(g.winner,0);assert.equal(p.crossings,1);
});
