import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,tick,free,dist,blade,points,upgrade,checkpoint,safe,nearForge,total} from '../public/games/monster-world/rules.js';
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
 assert.equal(g.foes.length,17);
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
test('Every fight earns one point, forging is limited to home, and only beating the giant wins',()=>{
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
 frames(restored,1000,{attack:true});
 assert.equal(restored.mode,'win');
 assert.equal(restored.foes.length,0);
});
test('Resuming a run cannot earn the same monster credit twice',()=>{
 const g=escape(),wallet=restoreWallet(null);
 const reward=(game,progress)=>award(wallet,{game:'monster-world',run:game.run,event:'elimination',progress});
 assert(reward(g,5).ok);
 const earned=structuredClone(wallet);
 assert(reward(start(checkpoint(g)),5).ok);
 assert.deepEqual(wallet,earned);
});
