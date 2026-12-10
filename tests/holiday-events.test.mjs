import {test} from 'node:test';
import assert from 'node:assert/strict';
import {purchase,priceOf,restoreWallet,canWear} from '../public/economy/rules.js';
import {itemById} from '../public/avatar/catalog.js';
import {arcadeEvents} from '../server/arcade-events.js';
import {handleCharts} from '../server/charts.js';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';

test('holiday purchases follow Pacific dates and stay in the wardrobe after the event',()=>{
 const windows=[
  ['pet-52',60,Date.UTC(2026,11,20,8),Date.UTC(2026,11,26,8)],
  ['head-51',40,Date.UTC(2027,9,31,7),Date.UTC(2027,10,1,7)],
  ['head-52',25,Date.UTC(2027,5,25,7),Date.UTC(2027,5,26,7)],
  ['head-53',30,Date.UTC(2027,0,1,8),Date.UTC(2027,0,2,8)],
  ['head-54',30,Date.UTC(2027,3,10,7),Date.UTC(2027,3,13,7)],
  ['back-11',45,Date.UTC(2027,0,16,8),Date.UTC(2027,0,19,8)],
  ['face-53',30,Date.UTC(2027,1,14,8),Date.UTC(2027,1,15,8)],
  ['head-56',35,Date.UTC(2027,2,17,7),Date.UTC(2027,2,18,7)],
  ['back-12',45,Date.UTC(2027,6,10,7),Date.UTC(2027,6,13,7)],
  ['pet-54',50,Date.UTC(2027,8,22,7),Date.UTC(2027,8,25,7)]
 ];
 for(const [id,price,start,end] of windows){
  assert(itemById(id));
  assert.equal(priceOf(id),price);
  const wallet=restoreWallet({version:1,balance:100,earned:100,spent:0,owned:[]});
  assert(!canWear(wallet,id));
  assert.equal(purchase(wallet,id,start-1).reason,'event-closed');
  assert.equal(purchase(wallet,id,end).reason,'event-closed');
  assert.equal(wallet.balance,100);
  assert.equal(purchase(wallet,id,end-1).amount,price);
  assert.equal(wallet.balance,100-price);
  const restored=restoreWallet(JSON.parse(JSON.stringify(wallet)));
  assert(canWear(restored,id));
  assert.equal(purchase(restored,id,end).alreadyOwned,true);
 }
 const next=arcadeEvents(Date.UTC(2026,11,9,18));
 assert.equal(next[0].item.name,'Santa Polar Bear');
 assert(next.some(event=>event.name==='Pull Day'));
});

test('Trending deduplicates live tabs, ignores stale heartbeats and counts only existing profiles',async()=>{
 const {sqlite,db}=fantasyDatabase();
 try{
  let now=Date.UTC(2026,11,9,18);
  for(const [id,code] of [['a','abcdefgh12'],['b','1234567890']]){
   sqlite.prepare('INSERT INTO social_profiles (id,code,name,color,seen,created) VALUES (?,?,?,?,?,?)').run(id,code,id,'#c0f16b',now,now);
  }
  const game='breakaway-tag';
  async function api(path,user,body){
   const res=await handleCharts(new Request('https://arcade.test/api/charts/'+path,{
    method:body?'POST':'GET',
    headers:{Origin:'https://arcade.test','Content-Type':'application/json',...(user?{'oai-authenticated-user-id':user}:{})},
    ...(body?{body:JSON.stringify(body)}:{})
   }),db,{now:()=>now});
   assert.equal(res.status,200);
   return res.json();
  }
  const first=crypto.randomUUID(),second=crypto.randomUUID(),third=crypto.randomUUID();
  const ping=(user,tab,seq,current=game)=>api('presence',user,{tab,seq,game:current});
  const stats=async()=>(await api('trending')).games.find(entry=>entry.game===game);
  await api('play','a',{game});
  await api('play','a',{game});
  const day=Math.floor(now/86400000)*86400000;
  sqlite.prepare('INSERT INTO chart_plays (user_id,game,day,created) VALUES (?,?,?,?)').run('gone',game,day,now);
  assert.equal((await stats()).players,1);
  assert.equal((await stats()).playingNow,0);
  await ping('a',first,1);
  await ping('a',second,1);
  await ping('b',third,1);
  assert.equal((await stats()).playingNow,2);
  await ping('a',first,2,null);
  await ping('a',first,1);
  await ping('a',second,2,null);
  assert.equal((await stats()).playingNow,1);
  now+=75000;
  assert.equal((await stats()).playingNow,0);
  assert.equal((await stats()).players,1);
 }finally{sqlite.close();}
});
