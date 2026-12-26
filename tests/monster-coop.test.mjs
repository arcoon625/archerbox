import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRoom,tickRoom,publicRoom,encodeRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';
import {nearForge,total,points,safe} from '../public/games/monster-world/rules.js';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import worker from '../worker/index.js';

const game='monster-world';
function team(count=2){
 const profiles=Array.from({length:count},(_,i)=>({id:crypto.randomUUID(),name:'Scout'+i,clientId:crypto.randomUUID()}));
 let now=Date.now(),seq=0;
 const room=makeRoom(crypto.randomUUID(),profiles[0],profiles[1],0,now,game,'coop',profiles.slice(2));
 function send(i,input={},event,stat){
  const {id,clientId}=profiles[i];
  applyRoomCommand(room,id,{clientId,action:event?'event':'input',seq:++seq,input,event,eventSeq:seq,args:{stat}},now);
 }
 function advance(ms){
  for(let t=0;t<ms;t+=50)tickRoom(room,now+=50);
 }
 const view=i=>publicRoom(room,profiles[i].id,profiles[i].clientId);
 profiles.forEach((p,i)=>send(i,{},'escape'));
 return {room,heroes:room.match.team,send,advance,view,profiles};
}

test('all four players can sprint home, see the same town and leave independently',()=>{
 const {room,heroes,send,advance,view,profiles}=team(4);
 assert.equal(room.variant,'coop');
 assert.equal(new Set(heroes.map(h=>h.p.x)).size,4);
 for(let t=0;t<45;t++){
  heroes.forEach((h,i)=>send(i,{forward:1,yaw:h.p.yaw}));
  advance(100);
 }
 assert(heroes.every(h=>nearForge(h)&&h.hp===100));
 assert.deepEqual(view(3).match.foes,view(0).match.foes);
 assert.equal(view(2).match.team[0].credit,undefined);
 const json=encodeRoom(room);
 assert(json.length<18000);
 assert(!json.includes('field0.'));
 tickRoom(JSON.parse(json),room.updatedAt+100);
 applyRoomCommand(room,profiles[1].id,{action:'leave',clientId:profiles[1].clientId},Date.now());
 assert.equal(room.status,'playing');
 assert.equal(view(0).match.team[1].online,false);
 assert.throws(()=>applyRoomCommand(room,'unknown',{action:'claim'},Date.now()));
});

test('a shared kill unlocks independent upgrades and counts just once on the leaderboard',()=>{
 const {room,heroes,send,advance,view}=team();
 for(const h of heroes){h.armed=true;h.p={x:0,z:-29,yaw:0}}
 const victim=room.match.foes[0];
 Object.assign(victim,{x:0,z:-31,hp:20});
 for(let i=0;i<2;i++)send(i,{attack:true,yaw:0});
 advance(50);
 assert.deepEqual(view(0).match.kills,[0]);
 assert.equal(heroes[0].credit+heroes[1].credit,1);
 send(0,{},'upgrade','damage');assert.equal(heroes[0].stats.damage,0);
 for(const h of heroes)Object.assign(h.p,{x:0,z:-42});
 send(0,{},'upgrade','damage');send(0,{},'upgrade','damage');
 assert.equal(heroes[0].stats.damage,1);
 assert.equal(points({...heroes[1],kills:room.match.kills}),1);
 send(1,{},'upgrade','speed');
 assert.deepEqual(heroes[1].stats,{damage:0,reach:0,speed:1});
});
test('a teammate respawns without resetting the hunt and both see the same two bosses',()=>{
 const {room,heroes,send,advance,view}=team();
 const [a,b]=heroes,m=room.match;
 a.armed=b.armed=true;
 a.p={x:0,z:-29,yaw:0};b.p={x:0,z:-42,yaw:0};
 a.hp=1;
 const enemy=m.foes[0];
 Object.assign(enemy,{x:0,z:-30,yaw:Math.PI,charge:.01});
 advance(50);
 assert.equal(a.hp,0);assert.equal(b.hp,100);
 advance(4200);
 assert(safe(a.p)&&a.hp===100&&a.armed);
 m.kills=m.foes.slice(1).map(f=>f.id);m.foes=[enemy];
 Object.assign(enemy,{hp:1,x:0,z:-30});
 b.p={x:0,z:-29,yaw:0};send(1,{attack:true,yaw:0});advance(100);
 assert.equal(m.kills.length,total);assert.equal(m.foes.length,1);
 assert.equal(m.foes[0].kind,'titan');
 assert.equal(room.status,'playing');
 Object.assign(m.foes[0],{hp:1,x:0,z:-30});
 advance(500);send(1,{attack:true,yaw:0});advance(100);
 assert.equal(room.status,'playing');
 assert.equal(view(1).match.foes[0].kind,'eater');
 assert.equal(view(0).match.foes[0].hp,3000);
 Object.assign(m.foes[0],{hp:1,x:0,z:-30});
 advance(500);send(1,{attack:true,yaw:0});advance(100);
 assert.equal(view(0).status,'finished');assert.equal(view(1).status,'finished');
 assert.equal(b.credit,3);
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
 await request('session',host,{username:'HostHunt'});
 await request('session',other,{username:'OtherHunt'});
 const {profile}=await request('session',guest,{username:'GuestHunt'});
 const {friends}=await request('social/add',host,{code:profile.code});
 await request('social/invite',host,{game,friends:[friends[0].id],track:0});
 const {incoming}=await request('social/state?invites=1',guest);
 assert.equal(incoming[0].game,game);
 const {roomId}=await request('social/respond',guest,{invite:incoming[0].id,accept:true});
 assert.ok(roomId);
 const path='social/room/'+roomId;
 const cmd=()=>({action:'input',clientId:crypto.randomUUID(),seq:1,input:{}});
 for(const p of [host,guest]){
  const result=await request(path,p,cmd());
  assert.equal(result.game,game);assert.equal(result.match.team.length,2);
  assert.equal(result.players[result.seat].you,true);
 }
 await request(path,other,cmd(),403);
});
