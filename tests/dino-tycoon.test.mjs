import assert from 'node:assert/strict';
import {test} from 'node:test';
import {park,act,fresh,count,cost,income,shopCost} from '../public/games/jurassic-island/park.js';
test('free first hatch, no repeat digs, full park and max attractions',()=>{
 let g=fresh();
 assert.equal(income(g),0);
 for(const [i,d] of park.entries()){
  assert(!act(g,'hatch',i));
  for(let k=0;k<12&&g.fossils<d.need;k++){
   assert(act(g,'dig',k));
   const saved=JSON.stringify(g);
   g=JSON.parse(saved);
   assert(!act(g,'dig',k));
   assert.equal(JSON.stringify(g),saved);
  }
  assert.equal(g.fossils,d.need);
  assert(!act(g,'hatch',i+1));
  if(g.cash<d.price){
   assert(!act(g,'hatch',i));
   assert(income(g)>0);
   g.cash+=Math.ceil((d.price-g.cash)/income(g))*income(g);
  }
  const before=income(g);
  assert(act(g,'hatch',i));assert.equal(count(g),i+1);
  assert(income(g)>before);
  for(let n=1;n<4;n++){g.cash=cost(g,i);assert(act(g,'upgrade',i));assert.equal(g.cash,0)}
  assert(!act(g,'upgrade',i));
 }
 assert(!act(g,'dig',0));
 assert(!act(g,'shop'));
 for(let i=0;i<4;i++){const old=income(g);g.cash=shopCost(g);assert(act(g,'shop'));assert(income(g)>old)}
 assert(!act(g,'shop'));
 assert.equal(count(g),6);
});
