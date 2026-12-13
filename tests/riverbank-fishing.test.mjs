import test from 'node:test';
import assert from 'node:assert/strict';
import {ZONES,STATIONS,RODS,WEIGHTS,SPECIES,CAPACITY,freshSave,restoreSave,bankIncome,collectIncome,canCast,
 rollFish,startCast,castPhase,buyRod,buyWeight,lift,landFish,sellFish,saleValue} from '../public/games/riverbank-fishing/rules.js';
import {riverWallet} from '../public/games/riverbank-fishing/save.js';
import {makeFish} from '../public/games/riverbank-fishing/fish.js';
import {riverBounds,RIVER_END} from '../public/games/riverbank-fishing/river.js';

import {RIVER_GAME,RIVER_BOUNDS,riverStations} from '../public/games/riverbank-fishing/shared-river.js';
import {RIVER_IDLE_MS} from '../server/riverbank-match.js';
import {makeRoom,publicRoom,tickRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';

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

test('four friends get their own docks and bases, and only their public fishing activity is shared',()=>{
 const now=Date.now(),profiles=['Archer','Rin','Tess','Nova'].map((name,i)=>({id:'private-'+i,name,color:'#c0f16b'}));
 const room=makeRoom('river',profiles[0],profiles[1],0,now,RIVER_GAME,'coop',profiles.slice(2));
 const tabs=profiles.map(()=>crypto.randomUUID());
 const send=(seat,action,input,seq=1,at=now)=>applyRoomCommand(room,profiles[seat].id,{action,clientId:tabs[seat],input,seq},at);
 assert.equal(room.status,'playing');
 const stations=profiles.map((_,seat)=>riverStations(seat,profiles.length));
 assert.equal(new Set(stations.map(s=>s[0].x)).size,4);
 assert.equal(new Set(stations.map(s=>s[3].x)).size,4);
 for(const [i,places] of stations.entries())send(i,'input',{x:places[0].x,z:4.6,heading:0});
 send(1,'input',{x:1,z:-90,heading:2,rod:3,coins:9900,reach:150,moving:true,
  cast:{zone:1,x:1,age:700,phase:'bite',fish:{id:77}},
  tanks:[{id:30,species:0,trophy:true,price:600},null,{species:-1},...Array(15).fill({species:1})]},2);
 send(1,'input',{x:-1,z:8,heading:0},1);

 const view=publicRoom(room,profiles[0].id,tabs[0]),guest=view.match.actors[1];
 assert.equal(view.seat,0);
 assert.deepEqual(view.players.map(p=>p.name),profiles.map(p=>p.name));
 assert.deepEqual(view.match.actors.map(a=>a.alive),[true,true,true,true]);
 assert.equal(guest.z,RIVER_BOUNDS.minZ);
 assert.equal(guest.x,1);
 assert.deepEqual(guest.tanks[0],{species:0,trophy:true});
 assert.equal(guest.tanks.length,8);
 assert.equal(guest.cast.zone,1);
 assert.equal(guest.cast.phase,'bite');
 assert.equal(guest.cast.fish,undefined);
 assert.equal(guest.coins,undefined);
 assert.equal(guest.reach,undefined);
 assert(!JSON.stringify(view).includes('private-'));
 for(const seat of [0,2,3])assert.deepEqual(view.match.actors[seat].tanks,[]);
 assert.throws(()=>applyRoomCommand(room,'outsider',{action:'input'},now),{status:403});

 send(1,'leave');
 const left=publicRoom(room,profiles[0].id,tabs[0]);
 assert.equal(left.status,'playing');
 assert.equal(left.match.actors[1].alive,false);
 assert.equal(left.match.actors[1].cast,null);
 assert.deepEqual(left.match.actors[1].tanks,guest.tanks,'leaving preserves the public display');
 send(1,'input',{x:1,z:3,heading:0},3);
 assert.equal(publicRoom(room,profiles[0].id,tabs[0]).match.actors[1].alive,true);
 tickRoom(room,now+RIVER_IDLE_MS+1);
 assert.equal(room.status,'left');
});
