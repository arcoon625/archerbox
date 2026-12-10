import assert from 'node:assert/strict';
import {test} from 'node:test';
import {handleCharts} from '../server/charts.js';
import {createPullDayClock} from '../public/events/pack-clock.js';
import {freshClub,openPack as openNFL,claimPack,bestLineup,restoreClub,PACKS as NFL_PACKS,SLOTS} from '../public/games/gridiron-dream-team/rules.js';
import {playerById} from '../public/games/gridiron-dream-team/players.js';
import {freshCollection,openPack as openCreature,cardById,restoreCollection,PACKS as CREATURE_PACKS} from '../public/games/creature-vault/rules.js';

const start=Date.UTC(2027,9,5,7),end=Date.UTC(2027,9,6,7);
const roundTrip=value=>JSON.parse(JSON.stringify(value));

test('Pull Day follows the Pacific calendar and repeats each October 5',async()=>{
 const request=new Request('https://arcade.test/api/charts/events');
 for(const [now,active,year] of [[start-1,false,2027],[start,true,2027],[end-1,true,2027],[end,false,2028],[Date.UTC(2028,9,5,7),true,2028]]){
  const res=await handleCharts(request,{}, {now:()=>now});
  assert.equal(res.status,200);
  assert.match(res.headers.get('Cache-Control'),/no-store/);
  const data=await res.json();
  assert.equal(data.asOf,now);
  assert.deepEqual(data.pullDay,{name:'Pull Day',month:10,day:5,active,year,timeZone:'America/Los_Angeles'});
  assert(data.events.some(e=>e.id==='pull-day'&&e.active===active));
 }
});

test('the synced browser clock activates and ends Pull Day with a long-open game',async()=>{
 let clockTick=0;
 const clock=createPullDayClock({
  fetcher:async()=>Response.json({asOf:start-1}),
  localNow:()=>end+60000,
  elapsed:()=>clockTick
 });
 assert.equal((await clock.sync()).active,false);
 clockTick=1;
 assert.equal(clock.current().active,true);
 clockTick=1+end-start;
 assert.equal(clock.current().active,false);
 const offline=createPullDayClock({fetcher:async()=>{throw Error('offline');},localNow:()=>start});
 assert.equal((await offline.sync()).active,true);
});

test('every football pack gets a true 99 OVR, including the six correctly positioned free starters',()=>{
 for(const roll of [0,.5,.999]){
  const club=freshClub(),rng=()=>roll;
  assert(openNFL(club,'starter',rng,{pullDay:true}));
  const {cards}=club.opening;
  assert.equal(cards.length,6);
  assert.deepEqual(cards.map(id=>playerById.get(id).position),SLOTS);
  assert(cards.some(id=>playerById.get(id).ovr===99));
  assert.equal(club.cash,0);
  assert.equal(restoreClub(roundTrip(club)).opening.pullDay,true);
  assert(claimPack(club)&&bestLineup(club));

  for(const pack of NFL_PACKS.slice(1)){
   club.cash=pack.price;
   assert(openNFL(club,pack.id,rng,{pullDay:true}));
   assert.equal(club.opening.cards.length,pack.count);
   assert.equal(new Set(club.opening.cards).size,pack.count);
   assert.equal(playerById.get(club.opening.cards.at(-1)).ovr,99);
   assert.equal(club.cash,0);
   assert(!openNFL(club,pack.id,rng,{pullDay:true}));
   assert(claimPack(club));
  }
 }
 const ordinary=freshClub();
 openNFL(ordinary,'starter',()=>0);
 assert(ordinary.opening.cards.every(id=>playerById.get(id).ovr<99));
});

test('every Creature Vault pack has a Legendary Prism and its reveal survives reload',()=>{
 for(const {id} of CREATURE_PACKS){
  const collection=freshCollection();
  for(const rng of [()=>0,()=>.5,()=>.999]){
   const pack=openCreature(collection,id,rng,{pullDay:true});
   assert.equal(pack.cards.length,5);
   assert.equal(cardById(pack.cards.at(-1).id).rarity,'legendary');
   assert.equal(pack.cards.at(-1).finish,'prism');
   assert.equal(collection.sinceLegend,0);
   assert.equal(openCreature(collection,id,rng,{pullDay:true}),null);
   assert.deepEqual(restoreCollection(roundTrip(collection)),collection);
   collection.pending=null;
  }
  const ordinary=openCreature(freshCollection(),id,()=>0);
  assert.equal(cardById(ordinary.cards.at(-1).id).rarity,'rare');
 }
});
