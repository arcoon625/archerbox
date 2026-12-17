import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker/index.js';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import {makeRoom,encodeRoom} from '../server/matches.js';
import {clearPlayerTrades} from '../server/river-trades.js';
import {CAPACITY,SAVE_KEY,LEGACY_SAVE_KEY,freshSave,landFish,sellFish} from '../public/games/riverbank-fishing/rules.js';
import {riverWallet} from '../public/games/riverbank-fishing/save.js';
import {reserveFish,settleFish} from '../public/games/riverbank-fishing/trade-save.js';

const origin='https://arcade.test';
async function riverFixture(){
 const {db,sqlite}=fantasyDatabase(),env={DB:db};
 const request=(path,cookie,body,extra={})=>worker.fetch(new Request(origin+path,{
  method:body?'POST':'GET',headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...extra},
  ...(body?{body:JSON.stringify(body)}:{})
 }),env);
 const players=[];
 for(const username of ['RiverHost','RiverGuest','AnotherAngler','Outsider']){
  const response=await request('/api/session',null,{username});
  assert.equal(response.status,200);
  players.push({cookie:response.headers.get('Set-Cookie').split(';')[0],...sqlite.prepare('SELECT id,name,color FROM social_profiles WHERE name=?').get(username)});
 }
 const [host,guest,other]=players,roomId=crypto.randomUUID(),now=Date.now();
 sqlite.prepare('INSERT INTO social_rooms (id,host,guest,data,version,updated) VALUES (?,?,?,?,0,?)')
  .run(roomId,host.id,guest.id,encodeRoom(makeRoom(roomId,host,guest,0,now,'riverbank-fishing','coop',[other])),now);
 for(const friend of [guest,other])sqlite.prepare('INSERT INTO social_friends (a,b,created) VALUES (?,?,?)').run(...[host.id,friend.id].sort(),now);
 const call=async(player,body,tradeId)=>{
  const response=await request('/api/river-trade'+(body?'':'?room='+roomId+(tradeId?'&trade='+tradeId:'')),player?.cookie,body);
  return {status:response.status,...await response.json()};
 };
 return {db,sqlite,players,roomId,call};
}

test('private river trade offers exchange exact fish after the recipient and sender agree',async()=>{
 const {sqlite,players:[host,guest,other,outside],roomId,call}=await riverFixture();
 try{
  assert.equal((await call(null)).status,401);
  assert.deepEqual((await call(host)).friends.map(p=>p.seat),[1,2]);
  assert.deepEqual((await call(guest)).friends.map(p=>p.seat),[0]);
  assert.equal((await call(guest,{action:'start',room:roomId,seat:2})).status,403);
  assert.equal((await call(outside,{action:'start',room:roomId,seat:0})).status,403);
  const {trade:draft}=await call(host,{action:'start',room:roomId,seat:1});
  const {id}=draft;
  assert.equal(draft.status,'draft');
  assert.equal((await call(guest,null,id)).trade,null);
  assert.equal((await call(host,{action:'publish',id,fish:{species:900}})).status,400);
  assert.equal((await call(host,{action:'publish',id,fish:{species:4,trophy:true}})).trade.status,'offered');
  assert.equal((await call(other,null,id)).trade,null);
  assert.equal((await call(other,{action:'cancel',id})).status,404);
  assert.equal((await call(host,{action:'confirm',id})).trade.status,'offered');
  const received=(await call(guest)).trade;
  assert.deepEqual(received.offered,{species:4,trophy:true});
  assert.equal(received.partner,host.name);
  assert.equal((await call(guest,{action:'confirm',id})).status,403);
  assert.equal((await call(guest,{action:'reply',id,fish:{species:6,trophy:false}})).trade.status,'review');
  assert.deepEqual((await call(guest,{action:'reply',id,fish:{species:9,trophy:true}})).trade.returned,{species:6,trophy:false});
  assert.deepEqual((await call(host,{action:'publish',id,fish:{species:8}})).trade.offered,{species:4,trophy:true});
  assert.equal((await call(host,{action:'confirm',id})).trade.status,'complete');
  assert.equal((await call(guest,{action:'cancel',id})).trade.status,'complete');
  assert.equal((await call(host,null,id)).trade.status,'complete');
  assert.equal((await call(guest,null,id)).trade.status,'complete');
 }finally{sqlite.close();}
});

test('declined, expired, and overlapping offers cannot take a reserved fish',async()=>{
 const {db,sqlite,players:[host,guest,other],roomId,call}=await riverFixture();
 try{
  const start=async(sender,seat)=>(await call(sender,{action:'start',room:roomId,seat})).trade.id;
  const publish=async(sender,id)=>(await call(sender,{action:'publish',id,fish:{species:1}})).trade.status;
  const a=await start(host,1),b=await start(other,0);
  assert.equal(await publish(host,a),'offered');
  assert.equal(await publish(other,b),'closed');
  assert.equal((await call(guest,{action:'cancel',id:a})).trade.status,'closed');
  assert.equal((await call(host,{action:'confirm',id:a})).trade.status,'closed');
  const waiting=await start(host,1);
  assert.equal(await publish(host,waiting),'offered');
  sqlite.prepare('UPDATE river_fish_trades SET expires=0 WHERE id=?').run(waiting);
  assert.equal((await call(guest,{action:'reply',id:waiting,fish:{species:2}})).trade.status,'closed');
  const active=await start(host,1);
  assert.equal(await publish(host,active),'offered');
  await db.batch(clearPlayerTrades(db,guest.id));
  assert.equal((await call(host,null,active)).trade.status,'closed');
  assert.equal((await call(guest,null,active)).trade,null);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM river_fish_trades WHERE recipient=?').get(guest.id).n,0);
 }finally{sqlite.close();}
});

test('a full base replaces one fish once, preserves trophy status, and keeps legacy progress',async()=>{
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 let next=Promise.resolve();
 const locks={request(_key,action){const run=next.then(action);next=run.catch(()=>{});return run;}};
 const original=freshSave();
 for(let i=0;i<CAPACITY;i++)landFish(original,{species:i});
 original.coins=27700;original.rod=2;
 data.set(LEGACY_SAVE_KEY,JSON.stringify(original));
 const [wallet,otherTab]=[riverWallet({storage,locks}),riverWallet({storage,locks})];
 const received={id:crypto.randomUUID(),role:'sender',status:'complete',returned:{species:19,trophy:true}};
 const reserve=await wallet.update(state=>reserveFish(state,received,1),{durable:true});
 assert.equal(reserve.state.fish.length,CAPACITY);
 assert.equal(reserve.state.rod,2);
 assert.equal(reserve.state.coins,original.coins+reserve.earned);
 assert(data.has(SAVE_KEY));
 assert(!(await otherTab.update(state=>sellFish(state,1))).result.ok);
 assert.equal(JSON.parse(data.get(SAVE_KEY)).tradeHold.fishId,1);
 const settled=await Promise.all([wallet,otherTab].map(save=>save.update(state=>settleFish(state,received),{durable:true})));
 assert.equal(settled.filter(({result})=>result.ok).length,1);
 const state=(await wallet.update()).state;
 assert.deepEqual(state.fish[0],{id:CAPACITY+1,species:19,trophy:true});
 assert.equal(state.fish.length,CAPACITY);
 assert.equal(state.catches,original.catches);
 assert.equal(state.tradeHold,undefined);
 const refused={id:crypto.randomUUID(),role:'recipient',status:'closed'};
 await wallet.update(save=>reserveFish(save,refused,2),{durable:true});
 assert((await otherTab.update(save=>settleFish(save,refused),{durable:true})).result.ok);
 assert.equal(otherTab.state.fish[1].id,2);
});
