import test from 'node:test';
import assert from 'node:assert/strict';
import {crops,fresh,restore,unlock,companion,buy,plant,harvest,water,progress,total,sell,order,deliver,cycle,weather} from '../public/games/bloom-valley/rules.js';

test('Planting, one watering, saving and offline growth',()=>{
 const g=fresh(0);
 assert(!plant(g,0,0));assert(!plant(g,1,0));assert.equal(g.seeds[0],5);
 assert(plant(g,5,0,()=>.9));assert.equal(g.seeds[0],4);
 assert(!harvest(g,5,1000));assert(water(g,5,2000));assert.equal(g.beds[5].ready,8000);
 assert(!water(g,5,2500));assert.equal(progress(g.beds[5],8000),1);
 const back=restore(JSON.stringify(g),86400000);
 assert.deepEqual(harvest(back,5,86400000),{id:0,kind:0});
 assert(!harvest(back,5,86400000));assert.equal(total(back),9);
 assert.equal(sell(back),9);assert.equal(sell(back),0);assert.equal(back.gold,41)
});
test('All 48 discoveries and weather perks are reachable',()=>{
 const g=fresh(0);g.gold=1000000;
 for(let id=0;id<12;id++){
  for(const [kind,roll] of [.95,.2,.05,0].entries()){
   assert(buy(g,id));assert(plant(g,5,0,()=>roll));
   assert.equal(harvest(g,5,700000).kind,kind);
  }
  assert.equal(g.book[id],15)
 }
 assert.equal(g.basket.length,48);
 assert.equal(sell(g),crops.reduce((sum,c)=>sum+c.value*15,0));
 assert.equal(weather(cycle*4).phase,0);
 g.selected=0;assert(plant(g,5,cycle,()=>.5));assert.equal(g.beds[5].ready-cycle,8400);
 assert(plant(g,10,2*cycle,()=>.11));assert.equal(g.beds[10].kind,2);
 assert(unlock(g,3));assert(plant(g,3,3*cycle,()=>.05));assert.equal(g.beds[3].kind,3)
});
test('Orders preserve rarer items first and beds cannot be unlocked twice',()=>{
 const g=fresh(0);
 assert(!unlock(g,11));assert(!buy(g,11));
 assert.equal(deliver(g),0);assert.equal(order(g).qty,2);
 for(const roll of [0,.99,.99]){
  assert(plant(g,5,0,()=>roll));harvest(g,5,20000)
 }
 assert.equal(deliver(g),36);assert.equal(total(g),72);assert.equal(sell(g,0),72);
 assert(unlock(g,11));assert.equal(g.gold,40);assert(!unlock(g,11));
 g.beds=Array(12).fill(null);g.beds[4]={id:1};
 assert(!companion(g,3,0));assert(companion(g,5,0));assert(!companion(g,5,1));
});
