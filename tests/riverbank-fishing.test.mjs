import test from 'node:test';
import assert from 'node:assert/strict';
import {ZONES,STATIONS,RODS,WEIGHTS,SPECIES,CAPACITY,freshSave,restoreSave,bankIncome,collectIncome,canCast,
 rollFish,startCast,castPhase,buyRod,buyWeight,lift,landFish,sellFish,saleValue} from '../public/games/riverbank-fishing/rules.js';
import {riverWallet} from '../public/games/riverbank-fishing/save.js';
import {makeFish} from '../public/games/riverbank-fishing/fish.js';
import {riverBounds,RIVER_END} from '../public/games/riverbank-fishing/river.js';

test('the map extends past Legendary with the shop, training yard and base in place',()=>{
 const [dock,rods,training,base]=STATIONS;
 assert.equal(dock.x,0);
 assert(rods.x>dock.x&&training.x<dock.x&&base.z>dock.z);
 assert.deepEqual(ZONES.map(zone=>zone.name),['Common','Uncommon','Rare','Mythical','Legendary','Ancient','Celestial','Abyssal']);
 let previous=0;
 for(const zone of ZONES){
  assert(zone.center<previous);assert(zone.start>zone.center&&zone.end<zone.center);
  const {left,right}=riverBounds(zone.center);
  assert(left< -3&&right>3,'every section contains the cast area');
  previous=zone.center;
 }
 assert.equal(RIVER_END,ZONES.at(-1).end);
 assert.equal(SPECIES.length,24);
});

test('every species builds a complete, animated model with finite mesh data',()=>{
 const prior=globalThis.document;
 const context=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  for(const species of SPECIES){
   const fish=makeFish(species);
   assert.equal(fish.root.name,species.name);
   let meshes=0;
   fish.root.traverse(({geometry})=>{
    if(!geometry)return;
    meshes++;
    assert(geometry.getAttribute('position').array.every(Number.isFinite));
   });
   assert(meshes>10);
   fish.swim(.6);
   assert(fish.root.getObjectByName('Left fin').rotation.x!==0);
   fish.dispose();
  }
 }finally{globalThis.document=prior;}
});

test('training and successive dumbbells make every river zone reachable',()=>{
 const s=freshSave(0);s.coins=4000000;
 assert(canCast(s,0,STATIONS[0].z).ok);
 assert(!canCast(s,1,STATIONS[0].z).ok);
 assert(!buyWeight(s,2).ok);
 assert(!lift(s,1000).ok);
 let now=1000;
 for(let i=0;i<WEIGHTS.length;i++){
  assert(buyWeight(s,i).ok);
  while(s.reach<WEIGHTS[i].limit){
   assert(lift(s,now).ok);
   assert(!lift(s,now+100).ok);
   now+=700;
  }
  assert(canCast(s,i+1,STATIONS[0].z).ok);
  if(i<WEIGHTS.length-1)assert(!canCast(s,i+2,STATIONS[0].z).ok);
 }
});

test('rods improve luck and trophies within reach, and casting has a catch window',()=>{
 const s=freshSave(0);s.coins=4000000;
 assert(!buyRod(s,3).ok);
 for(let i=1;i<RODS.length;i++)assert(buyRod(s,i).ok);
 function draw(rolls){let i=0;return ()=>rolls[i++];}
 const weak=rollFish(4,0,draw([.56,.4,.23]));
 const strong=rollFish(4,s.rod,draw([.56,.4,.23]));
 assert.equal(SPECIES[weak.species].tier,3);
 assert.equal(SPECIES[strong.species].tier,4);
 assert(!weak.trophy&&strong.trophy);
 for(let index=0;index<ZONES.length;index++)assert(SPECIES[rollFish(index,s.rod,()=>.1).species].tier===index);
 const oldRod=rollFish(7,4,draw([.66,.5,.15]));
 const abyssRod=rollFish(7,s.rod,draw([.66,.5,.15]));
 assert.equal(SPECIES[oldRod.species].tier,6);
 assert.equal(SPECIES[abyssRod.species].tier,7);
 const cast=startCast(0,0,0,1000,()=>.2);
 assert.equal(castPhase(cast,1400),'waiting');
 assert.equal(castPhase(cast,cast.hook),'bite');
 assert.equal(castPhase(cast,cast.hook+4000),'missed');
});

test('the ten-fish base pays income, restores saves, and individual sales free a slot',()=>{
 const s=freshSave(0);
 for(let i=0;i<CAPACITY;i++)assert(landFish(s,{species:i%3,trophy:i===1}).ok);
 assert.equal(s.fish.length,10);
 assert(!landFish(s,{species:0}).ok);
 assert(!canCast(s,0,0).ok);
 assert(bankIncome(s)>0);
 const initial=s.coins,rate=bankIncome(s);
 collectIncome(s,30000);collectIncome(s,60000);
 assert.equal(s.coins,initial+100*rate);
 const away=s.coins;
 collectIncome(s,60000+7200000);
 assert.equal(s.coins,away+60*100*rate);
 const next=restoreSave(JSON.parse(JSON.stringify(s)),s.lastIncome);
 const [first]=next.fish,payout=saleValue(first)*100;
 assert(sellFish(next,first.id).ok);
 assert.equal(next.coins,s.coins+payout);
 assert(!sellFish(next,first.id).ok);
 assert.equal(next.fish.length,9);
 assert(landFish(next,{species:0}).ok);
 assert.equal(next.fish.length,10);
 assert.equal(new Set(next.fish.map(f=>f.id)).size,10);
});

test('older saves keep their fish IDs and gear as the river expands',()=>{
 const old={...freshSave(5000),rod:4,weight:3,reach:74,coins:150000,fish:[{id:91,species:14,trophy:true}],catches:93,serial:93};
 const restored=restoreSave(JSON.parse(JSON.stringify(old)),5000);
 assert.deepEqual(restored,old);
 assert.equal(SPECIES[restored.fish[0].species].name,'Prismfin');
 assert(canCast(restored,4,STATIONS[0].z).ok);
 assert(!canCast(restored,5,STATIONS[0].z).ok);
 assert(buyWeight(restored,4).ok);
 assert(lift(restored,6000).ok);
 assert.equal(restored.reach,80);
 assert.deepEqual(restored.fish,old.fish);
});

test('two open games share a single balance and cannot get an eleventh tank slot',async()=>{
 const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 let queue=Promise.resolve();
 const locks={request(_name,work){const result=queue.then(work);queue=result.catch(()=>{});return result;}};
 const a=riverWallet({storage,locks}),b=riverWallet({storage,locks});
 await a.update(state=>{for(let i=0;i<9;i++)landFish(state,{species:0});state.coins=3900;});
 const [left,right]=await Promise.all([a.update(state=>landFish(state,{species:1})),b.update(state=>landFish(state,{species:2}))]);
 assert.equal(Number(left.result.ok)+Number(right.result.ok),1);
 const [paid,duplicate]=await Promise.all([a.update(state=>buyWeight(state,0)),b.update(state=>buyWeight(state,0))]);
 assert(paid.result.ok);assert(!duplicate.result.ok);assert.equal(b.state.fish.length,10);assert.equal(b.state.weight,0);
 assert(b.state.coins>=100&&b.state.coins<3900);
});
