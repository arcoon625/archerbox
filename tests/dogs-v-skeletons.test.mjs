import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,equip,stats,dogs,shopDogs,enemies,battle,step,wavePlan,spawn,checkpoint} from '../public/games/dogs-v-skeletons/rules.js';
import {dogModel,skeleton} from '../public/games/dogs-v-skeletons/models.js';
import {metricFor} from '../public/charts/rules.js';
import {XP_REWARDS} from '../public/progression/rules.js';
import {REWARDS} from '../public/economy/rules.js';
const idle={x:0,z:0},noop=()=>{};
function run(b,save,controls,emit=noop,limit=5400){
 for(let i=0;i<limit;i++){
  const state=step(b,save,controls(i/60),1/60,emit);
  if(state!=='fight')return state;
 }
 return 'fight';
}
test('starting cash buys a Beagle and saves cash, purchases and the selected dog',()=>{
 const s=fresh();
 assert.equal(s.cash,12.5);assert.equal(s.dog,-1);
 assert.equal(equip(s,1),false);
 assert.ok(equip(s,0));assert.equal(s.cash,0);
 assert.equal(stats(0).damage,stats(-1).damage*1.04);
 assert.ok(stats(0).speed>stats(-1).speed);
 assert.equal(equip(s,1),false);
 s.cash=50;assert.ok(equip(s,1));assert.ok(equip(s,0));assert.equal(s.cash,0);
 assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s);
 assert.deepEqual(restore(null),fresh());
 assert.equal(restore({owned:[0],dog:9}).dog,0);
});
test('shop prices rise by a quarter, original saves still work and all new dogs can be purchased',()=>{
 const oldPrices=[10,40,90,170,285,425,615,870,1200,1700];
 assert.deepEqual(dogs.slice(0,10).map(d=>d.price),oldPrices.map(n=>n*1.25));
 const saved=restore({owned:[0,4,5,9],dog:9,cash:3093,best:18,kills:200});
 assert.equal(dogs[saved.dog].name,'French Bulldog');
 assert.equal(saved.cash,3093);assert.equal(saved.best,18);
 assert.deepEqual(saved.owned,[0,4,5,9]);
 assert.deepEqual(shopDogs.slice(4,10).map(d=>d.name),['Shiba Inu','Border Collie','Samoyed','Saint Bernard','Rottweiler','Pug']);
 for(const d of shopDogs.slice(4,8)){
  const before=saved.cash;
  assert.ok(equip(saved,d.index));assert.equal(saved.cash,before-d.price);
  assert.equal(restore(saved).dog,d.index);assert.ok(equip(saved,9));
  assert.equal(saved.cash,before-d.price);
 }
 const s=fresh();s.cash=357;assert.ok(equip(s,4));assert.equal(restore(s).cash,.75);
 assert.equal(restore({cash:10,owned:[],dog:-1,best:0,kills:0}).cash,12.5);
});
test('the top five hold guns and each upgrade boosts strength, speed and companion damage per second',()=>{
 assert.equal(dogs.filter(d=>d.armed).length,5);
 for(const [rank,d] of shopDogs.entries()){
  const model=dogModel(d.index);
  assert.equal(!!model.children[0].userData.gun,rank>=shopDogs.length-5);
  model.userData.tick(1,true,.5);
  if(!rank)continue;
  const prev=shopDogs[rank-1];
  assert.ok(d.strength>prev.strength&&d.price>prev.price&&d.speed>prev.speed);
  assert.ok(d.power/d.delay>prev.power/prev.delay);
 }
 assert.equal(shopDogs.at(-1).name,'French Bulldog');assert.equal(shopDogs.at(-1).weapon,'Minigun');
});
test('first wave, player and companion attacks, cash and new enemies',()=>{
 assert.deepEqual(wavePlan(1),[0]);
 const seen=new Set();
 for(let w=1;w<=10;w++)for(const n of wavePlan(w))seen.add(n);
 assert.equal(seen.size,enemies.length);
 for(const n of seen){
  assert.ok(spawn(n,9,0,0).hp>spawn(n,8,0,0).hp);
  skeleton(n).userData.tick(1,spawn(n,1,0,0));
 }
 for(const dog of [-1,0,10,11,12,13,9]){
  const save=fresh(),b=battle(1);
  if(dog>=0){save.cash=dogs[dog].price;equip(save,dog)}
  const cash=save.cash;
  assert.equal(run(b,save,()=>({...idle,fire:dog<0})),'won');
  assert.equal(save.cash,cash+10);assert.equal(save.best,1);assert.equal(b.kills,1);
 }
 assert.equal(checkpoint(4),1);assert.equal(checkpoint(5),6);assert.equal(checkpoint(10),11);
});
test('Blood Howler hits for exactly 50, has a dodge window, and can be beaten while moving',()=>{
 const boss=enemies.at(-1);
 assert.equal(boss.name,'Blood Howler');assert.equal(boss.hit,50);
 assert.ok(enemies.slice(0,-1).every(n=>n.hit<boss.hit));
 assert.equal(wavePlan(9).includes(5),false);assert.equal(wavePlan(10)[0],5);
 const b=battle(10),damage=[];b.queue=[5];b.total=1;
 assert.equal(run(b,fresh(),()=>idle,(ev,n,info)=>{if(ev==='hurt')damage.push(info)}),'lost');
 assert.deepEqual(damage,[50,50]);
 const dodge=battle(10),n=spawn(5,10,0,3);
 dodge.queue=[];dodge.foes.push(n);n.wind=.05;
 run(dodge,fresh(),()=>({x:1,z:0,dash:true}),noop,10);
 assert.equal(dodge.hero.hp,100);assert.ok(dodge.hero.dash>0);
 const fight=battle(10),save=fresh();save.cash=dogs[9].price;equip(save,9);
 assert.equal(run(fight,save,t=>({x:Math.cos(t),z:-Math.sin(t),fire:true})),'won');
 assert.equal(fight.kills,wavePlan(10).length);assert.equal(save.best,10);
});
test('skeleton eliminations count toward XP, rare Archcoins and the four leaderboard periods',()=>{
 const game='dogs-v-skeletons';
 assert.equal(metricFor(game).events.elimination,1);
 for(const list of [XP_REWARDS,REWARDS])assert.ok(list.some(r=>r.game===game&&r.event==='elimination'));
});

test('the Glitch Mask handles first frames before the clock starts, then cycles normally',async()=>{
 const {makeGlitchMask}=await import('../public/avatar/glitch-mask.js');
 const mask=makeGlitchMask({id:'mask',name:'Glitch Mask',color:'#151b27',accent:'#71fbd4'});
 const displays=mask.children.filter(m=>m.isInstancedMesh);
 for(const [time,index] of [[-.009,0],[0,0],[2.5,1],[5,2],[7.3,0],[NaN,0],[3,1]]){
  mask.userData.animate(time);
  assert.deepEqual(displays.map(m=>m.visible),[0,1,2].map(i=>i===index));
 }
});

test('the complete ranger and saved avatar can walk, fire and animate a Glitch Mask',async t=>{
 const {makePlayer}=await import('../public/games/dogs-v-skeletons/player.js');
 const {DEFAULT_LOOK,ALL_ITEMS}=await import('../public/avatar/catalog.js');
 const mask=ALL_ITEMS.find(a=>a.kind==='glitchmask');
 assert.ok(mask);
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx})};
 t.after(()=>{delete globalThis.document});
 for(const look of [null,DEFAULT_LOOK,{...DEFAULT_LOOK,face:mask.id}]){
  const {hero,animate}=makePlayer(look);
  const model=hero.getObjectByName('Archerbox avatar');
  assert.equal(!!model,!!look);
  for(const time of [0,.16,2.6,5.1,7.4]){
   animate(time,time>0,1);
   if(model)for(const arm of model.userData.arms)assert.ok(Math.abs(arm.rotation.x+.98)<1e-6);
   animate(time,false,0);
   hero.updateMatrixWorld(true);
   hero.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
 }
});
