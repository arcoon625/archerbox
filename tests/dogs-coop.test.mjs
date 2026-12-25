import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRoom,tickRoom,publicRoom,encodeRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';
import {collect} from '../public/games/dogs-v-skeletons/team.js';
import {fresh,restore} from '../public/games/dogs-v-skeletons/rules.js';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import worker from '../worker/index.js';
const game='dogs-v-skeletons';
function setup(count=2){
 const players=Array.from({length:count},(_,i)=>({id:crypto.randomUUID(),name:'Ranger'+i,clientId:crypto.randomUUID()}));
 let now=Date.now(),seq=0;
 const room=makeRoom(crypto.randomUUID(),players[0],players[1],0,now,game,'coop',players.slice(2));
 const send=(i,input={},action='input',value=true,round=room.match.round)=>{
  const {id,clientId}=players[i];
  applyRoomCommand(room,id,{clientId,action,seq:++seq,input:{dog:i,...input},event:'ready',eventSeq:seq,args:{round,value}},now);
 };
 function advance(ms){
  while(ms>0){const dt=Math.min(50,ms);ms-=dt;now+=dt;tickRoom(room,now)}
 }
 const view=i=>publicRoom(room,players[i].id,players[i].clientId).match;
 const ready=()=>{players.forEach((_,i)=>send(i,{},'event'));advance(50)};
 players.forEach((_,i)=>send(i));
 return {room,send,advance,view,ready,players};
}
test('four friends move in the same lobby, ready together, earn equal cash and cannot repeat a payout',()=>{
 const {room,send,advance,view}=setup(4);
 assert.equal(room.status,'playing');assert.equal(room.variant,'coop');
 assert.equal(view(0).team.length,4);
 send(1,{x:1,z:1});advance(200);
 assert.deepEqual(view(0).team,view(1).team);
 assert.ok(view(0).team[1].hero.x>-1.15);
 for(let i=0;i<3;i++)send(i,{},'event');
 advance(100);assert.equal(view(0).phase,'camp');
 send(3,{},'event');advance(100);
 assert.equal(view(0).battle.foes.length,1);
 assert.equal(view(0).battle.foes[0].name,undefined);
 assert.equal(view(0).battle.foes[0].kind,0);
 assert.deepEqual(view(0).team.map(x=>x.dog),[0,1,2,3]);
 for(let j=0;j<10&&view(0).phase==='fight';j++){
  for(let i=0;i<4;i++)send(i,{fire:true,dog:9});advance(200);
 }
 const g=view(0);
 assert.equal(g.phase,'won');assert.equal(g.battle.kills,1);
 assert.deepEqual(g.team.map(x=>x.dog),[0,1,2,3]);
 assert.equal(room.match.team.reduce((n,a)=>n+a.kills,0),1);
 for(let i=0;i<4;i++){
  const v=view(i);assert.equal(v.cash,10);assert.equal(v.best,1);
  const s=fresh();assert.equal(collect(s,room.id,v),true);
  const loaded=restore(JSON.parse(JSON.stringify(s)));
  assert.equal(collect(loaded,room.id,v),false);assert.equal(loaded.cash,22.5);
  send(i,{},'event',true,0);
 }
 advance(100);assert.equal(view(0).phase,'won');
 for(let i=0;i<4;i++)send(i,{},'event');
 advance(100);assert.equal(view(0).wave,2);
 assert.equal(JSON.parse(encodeRoom(room)).match.round,2);
});
test('the four added breeds stay equipped in the same co-op battle',()=>{
 const {send,advance,view}=setup(4);
 for(let i=0;i<4;i++)send(i,{dog:10+i},'event');
 advance(100);
 assert.equal(view(0).phase,'fight');
 assert.deepEqual(view(3).team.map(a=>a.dog),[10,11,12,13]);
 advance(4000);
 assert.equal(view(0).phase,'won');
});
test('defeated teammates revive only when a friend stays close, a team wipe retries the wave',()=>{
 const {room,advance,ready,view}=setup();ready();
 const [a,b]=room.match.team;
 a.hero.hp=0;advance(500);assert.equal(a.hero.revive,0);
 b.hero.x=a.hero.x;advance(1200);assert.equal(a.hero.hp,0);
 advance(900);assert.equal(a.hero.hp,55);
 a.hero.hp=b.hero.hp=0;advance(50);assert.equal(view(0).phase,'lost');
 ready();assert.equal(view(1).wave,1);assert.equal(view(1).team[1].hero.hp,100);
});
test('limits movement, rejects invalid dog indices and removes players who leave',()=>{
 const {room,advance,send,view,players}=setup(3);
 send(1,{x:400,z:NaN,dog:235});advance(100);
 assert.equal(view(1).team[1].dog,-1);
 assert.equal(room.players[1].input.x,1);
 assert.throws(()=>applyRoomCommand(room,'outside',{},Date.now()));
 applyRoomCommand(room,players[0].id,{action:'input',seq:100,clientId:crypto.randomUUID(),input:{dog:9}},Date.now());
 assert.equal(room.match.team[0].dog,0);
 send(2,{},'leave');send(1,{},'event');send(0,{},'event');advance(50);
 assert.equal(view(0).phase,'fight');assert.equal(view(0).team[2].left,true);
 send(1,{},'leave');send(0,{},'leave');assert.equal(room.status,'left');
});
test('an Archerbox friend invitation opens the same private room for both users',async t=>{
 const {db,sqlite}=fantasyDatabase();t.after(()=>sqlite.close());
 async function request(path,p,body,expected=200){
  const headers={Origin:'https://arcade.test','Content-Type':'application/json'};
  if(p.cookie)headers.Cookie=p.cookie;
  const r=await worker.fetch(new Request('https://arcade.test/api/'+path,{method:body?'POST':'GET',headers,body:JSON.stringify(body)}),{DB:db});
  const data=await r.json();
  assert.equal(r.status,expected,data.error);
  if(!p.cookie)p.cookie=r.headers.get('set-cookie').split(';')[0];
  return data;
 }
 const host={},guest={},other={};
 await request('session',host,{username:'HostRanger'});
 await request('session',other,{username:'OtherRanger'});
 const {profile}=await request('session',guest,{username:'GuestRanger'});
 const {friends}=await request('social/add',host,{code:profile.code});
 await request('social/invite',host,{game,friends:[friends[0].id],track:0});
 const {incoming}=await request('social/state',guest);
 const {roomId}=await request('social/respond',guest,{invite:incoming[0].id,accept:true});
 assert.ok(roomId);
 const path='social/room/'+roomId;
 const cmd=()=>({action:'input',clientId:crypto.randomUUID(),seq:1,input:{dog:0}});
 for(const p of [host,guest]){
  const result=await request(path,p,cmd());
  assert.equal(result.game,game);assert.equal(result.match.team.length,2);
  assert.equal(result.players[result.seat].you,true);
 }
 await request(path,other,cmd(),403);
});
