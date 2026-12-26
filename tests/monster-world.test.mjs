import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,tick,free,dist,blade,points,upgrade,checkpoint,safe,nearForge,total,angle,spawn,tickMonsters} from '../public/games/monster-world/rules.js';
import {award,restoreWallet} from '../public/economy/rules.js';

function frames(g,n,keys={}){
 for(let i=0;i<n;i++)tick(g,1/60,keys);
}
function escape(){
 const g=start();
 frames(g,270,{forward:1});
 assert(safe(g.p)&&nearForge(g)&&g.armed);
 assert.equal(g.hp,100);
 return g;
}
test('The bus escape starts at full stamina with a clear sprint north and three western rexes',()=>{
 const g=start();
 assert.equal(g.energy,100);
 assert.equal(g.armed,false);
 assert.equal(g.foes.length,34);
 const rexes=g.foes.filter(a=>a.kind==='rex');
 assert.equal(rexes.length,3);
 assert(rexes.every(a=>a.x< -20));
 assert(g.foes.every(a=>free(a,a.r,true)));
 frames(g,60,{forward:1});
 assert(g.sprinting&&g.energy<100&&g.p.z< -12);
 frames(g,120);
 assert.equal(g.energy,100);
 frames(g,3600);
 assert.equal(g.mode,'dead');
 assert(!start(checkpoint(g)).armed);
 const home=escape();
 assert.equal(home.energy,100);
 assert(!upgrade(home,'speed'));
});
test('The safe house keeps enemies out and restores health',()=>{
 const g=escape(),a=g.foes[0];
 Object.assign(g.p,{x:0,z:-36.2});
 Object.assign(a,{x:0,z:-35.4,wake:5,charge:.1});
 g.hp=28;
 frames(g,240,{attack:true});
 assert.equal(g.hp,100);
 assert.equal(a.hp,a.max);
 assert(!free({x:0,z:-36.1},.4,true));
 assert(g.foes.every(f=>!safe(f)));
});
test('Every fight earns one point, forging is limited to home, and only beating the second boss wins',()=>{
 const g=escape();
 const foes=g.foes.slice();
 // Place one opponent on the same open street per duel. Use normal damage and timing.
 for(const [i,a] of foes.entries()){
  Object.assign(g.p,{x:0,z:-29,yaw:0});
  Object.assign(a,{x:0,z:-31});
  assert(!upgrade(g,'damage'));
  for(let j=0;j<300&&a.hp>0;j++)tick(g,1/60,{attack:true});
  assert.equal(g.kills.length,i+1);
  assert.equal(points(g),1);
  assert(!upgrade(g,'damage'));
  Object.assign(g.p,{x:0,z:-42});
  assert(upgrade(g,['damage','reach','speed'][i%3]));
  assert(!upgrade(g,'speed'));
  assert.equal(points(g),0);
  if(i===11)assert.equal(blade(g).name,'Rift longsword');
  if(i<total-1)assert(!g.foes.some(f=>f.kind==='titan'));
 }
 assert.equal(g.mode,'play');
 assert.equal(g.foes.length,1);
 assert.equal(g.foes[0].kind,'titan');
 const restored=start(checkpoint(g));
 assert.equal(restored.run,g.run);
 assert.deepEqual(restored.stats,g.stats);
 assert.equal(points(restored),0);
 const boss=restored.foes[0];
 frames(restored,120);
 assert(!safe(boss));
 Object.assign(restored.p,{x:0,z:-29,yaw:Math.PI});
 const d=dist(restored.p,boss);
 frames(restored,60);
 assert(dist(restored.p,boss)<d);
 for(let i=0;i<900&&restored.foes[0]===boss;i++)frames(restored,1,{attack:true});
 assert.equal(restored.mode,'play');
 assert.equal(restored.foes[0].kind,'eater');
 const last=start(checkpoint(restored));
 assert.equal(last.foes[0].hp,3000);
 assert.equal(points(last),1);
 Object.assign(last.p,{x:4,z:-21,yaw:Math.PI});
 let sawLightning=false,sawSummon=false,sawCrack=false;
 for(let i=0;i<1200&&last.mode==='play';i++){
  last.p.yaw=angle(last.p,last.foes[0]);
  frames(last,1,{attack:true,x:1});
  sawLightning||=last.effects.some(e=>e.type==='bolt');
  sawCrack||=last.effects.some(e=>e.type==='crack'&&e.age>=0);
  sawSummon||=last.foes.length>1;
 }
 assert(sawLightning&&sawSummon&&sawCrack);
 assert.equal(last.mode,'win');
 assert.equal(last.foes.length,0);
});
test('Resuming a run cannot earn the same monster credit twice',()=>{
 const g=escape(),wallet=restoreWallet(null);
 const reward=(game,progress)=>award(wallet,{game:'monster-world',run:game.run,event:'elimination',progress});
 assert(reward(g,5).ok);
 const earned=structuredClone(wallet);
 assert(reward(start(checkpoint(g)),5).ok);
 assert.deepEqual(wallet,earned);
});
test('all spawns have a walkable route from the bus and existing saves retain progress',()=>{
 const g=start();
 const key=(x,z)=>x+','+z;
 const queue=[[-3,-3]],visited=new Set(['-3,-3']);
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i];
  for(const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
   if(visited.has(key(u,v))||!free({x:u,z:v}))continue;
   visited.add(key(u,v));queue.push([u,v]);
  }
 }
 for(const a of g.foes)assert(visited.has(key(Math.round(a.x),Math.round(a.z))),a.name);
 assert(visited.has('0,-42'));
 assert.equal(g.foes.filter(a=>a.kind==='raptor').length,3);
 assert.equal(new Set(g.foes.slice(17).map(a=>a.kind)).size,15);
 const old=start({armed:true,kills:Array.from({length:17},(_,i)=>i),stats:{damage:6,speed:6,reach:5}});
 assert.equal(old.foes.length,17);
 assert.equal(blade(old).n,17);
});
test('the Watcher freezes in sight and the python releases after three swings',()=>{
 const g=escape();
 g.p={x:0,z:-24,yaw:0};
 const a=spawn('watcher',0,-29,1);
 tickMonsters([a],[g],.1);assert(a.frozen);assert.equal(a.z,-29);
 g.p.yaw=Math.PI;tickMonsters([a],[g],.1);
 assert(!a.frozen&&a.z>-29);
 const snake=spawn('python',0,-26,2);
 g.foes=[snake];snake.charge=.01;
 frames(g,1);assert.equal(g.coil,3);
 frames(g,10,{forward:1});assert.equal(g.p.z,-24);
 frames(g,73,{attack:true});assert.equal(g.coil,0);
});
test('ranged monsters telegraph different hazards and airborne monsters dive',()=>{
 for(const [kind,expected] of Object.entries({archer:'arrow',giant:'car',spider:'web',toxic:'acid',lava:'flame',wolf:'impact',dragon:'impact'})){
  const g=escape();
  g.p={x:0,z:-24,yaw:0};g.foes=[spawn(kind,0,-34,1)];
  frames(g,48);
  assert(g.effects.some(e=>e.type===expected),kind);
 }
});
