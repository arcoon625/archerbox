import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRoom,publicRoom,tickRoom,encodeRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';
import {sceneFromRoom,smooth} from '../public/games/megacolor-hider/party.js';
import {buildMap} from '../public/games/megacolor-hider/rules.js';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import worker from '../worker/index.js';
const game='megacolor-hider';
function setup(n=4,track=6){
 let now=Date.now(),seq=1;
 const players=Array.from({length:n},(_,i)=>({id:crypto.randomUUID(),name:'Test'+i,clientId:crypto.randomUUID()}));
 const room=makeRoom(crypto.randomUUID(),players[0],players[1],track,now,game,'versus',players.slice(2));
 const cmd=(seat,event,args={},input={})=>{
  const p=players[seat];
  applyRoomCommand(room,p.id,{clientId:p.clientId,action:event==='leave'?'leave':event?'event':'input',event,seq:++seq,eventSeq:seq,args:{round:room.match.round,revision:room.match.revision,...args},input},now);
 };
 const advance=ms=>{while(ms>0){const dt=Math.min(ms,50);now+=dt;ms-=dt;tickRoom(room,now)}};
 const vote=event=>{players.forEach((p,i)=>cmd(i,event,{value:true}));advance(50)};
 const view=i=>publicRoom(room,players[i].id,players[i].clientId);
 players.forEach((_,i)=>cmd(i));
 return {room,cmd,advance,vote,view,players};
}
test('the host chooses any map and two seekers, all four must ready and early release needs every player',()=>{
 const {room,cmd,advance,vote,view}=setup();
 cmd(2,'configure',{track:7,pair:[2,3]});assert.equal(room.track,6);
 cmd(0,'configure',{track:7,pair:[2,2]});assert.equal(room.track,6);
 cmd(0,'configure',{track:8,pair:[0,3]});assert.equal(room.track,8);
 for(let i=0;i<3;i++)cmd(i,'ready',{value:true});
 cmd(3,'ready',{value:true,revision:0});advance(100);assert.equal(room.match.phase,'lobby');
 cmd(3,'ready',{value:true});advance(100);
 const before=view(0).match;
 assert.equal(before.phase,'hide');assert.equal(before.actors.length,10);
 assert.equal(before.actors.filter(a=>a.human).length,4);
 assert.equal(before.actors.filter(a=>a.seek).length,2);
 assert.equal(before.actors[1].x,undefined);assert.equal(before.actors[1].color,undefined);
 assert.equal(view(2).match.actors[0].x,undefined);
 cmd(0,'paint',{color:2});cmd(1,'paint',{color:4});cmd(1,'pose',{pose:3});
 cmd(2,'pose',{pose:999});cmd(2,'paint',{color:-2});
 assert.equal(view(0).match.actors[0].color,-1);
 const other=view(2).match.actors[1];assert.equal(other.color,4);assert.equal(other.pose,3);
 assert.equal(view(2).match.actors[2].color,-1);
 cmd(1,'early',{value:true});advance(100);assert.equal(room.match.phase,'hide');
 const prior=sceneFromRoom(view(1),buildMap(8));
 cmd(1,null,{}, {x:10,z:0});advance(150);
 const next=sceneFromRoom(view(1),prior.m,prior);smooth(next,.06);
 assert.equal(next.me.pose,0);assert.ok(next.me.x>prior.me.x&&next.me.x-prior.me.x<1);
 vote('early');assert.equal(room.match.phase,'seek');
 cmd(1,'paint',{color:5});assert.equal(room.match.players[1].color,4);
 assert.equal(view(1).match.time,view(2).match.time);
});
test('being tagged does not end everyone’s game, scoring survives reload and rematch',()=>{
 const {room,cmd,advance,vote,view}=setup();
 cmd(0,'configure',{track:6,pair:[2,3]});vote('ready');vote('early');
 Object.assign(room,JSON.parse(encodeRoom(room)));
 const actors=room.match.players;
 for(const p of actors)Object.assign(p,{x:0,z:0});
 cmd(2,'tag');advance(50);
 assert.equal(view(2).match.score.find,1);assert.equal(room.match.phase,'seek');
 assert.equal(sceneFromRoom(view(0),buildMap(6)).watching.id,2);
 cmd(0,'tag');assert.equal(view(0).match.score.find,0);
 room.match.time=.04;advance(50);
 assert.equal(view(1).match.score.survive,1);assert.equal(view(0).match.score.survive,0);
 advance(500);assert.equal(view(1).match.score.survive,1);
 vote('ready');assert.equal(room.match.round,2);assert.equal(view(2).match.tags,0);
 cmd(0,'paint',{round:1,color:2});assert.equal(view(0).match.actors[0].color,-1);
 assert.equal(view(2).match.score.find,1);
});
test('groups of two to four keep ten players on all maps, and the host can leave',()=>{
 for(let i=0;i<9;i++){
  const n=2+i%3,{room,cmd,advance,vote,view}=setup(n,i);
  vote('ready');vote('early');advance(300);
  assert.equal(view(1).match.actors.length,10);
  assert.equal(view(1).match.actors.filter(a=>a.human).length,n);
  cmd(0,'leave');advance(100);
  assert.equal(room.match.host,1);assert.equal(room.match.players[0].human,false);
 }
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
 await request('social/invite',host,{game,friends:[friends[0].id],track:8});
 const {incoming}=await request('social/state',guest);
 const {roomId}=await request('social/respond',guest,{invite:incoming[0].id,accept:true});
 assert.ok(roomId);
 const path='social/room/'+roomId;
 const cmd=()=>({action:'input',clientId:crypto.randomUUID(),seq:1,input:{}});
 for(const p of [host,guest]){
  const result=await request(path,p,cmd());
  assert.equal(result.game,game);assert.equal(result.match.members.length,2);
  assert.equal(result.players[result.seat].you,true);
 }
 await request(path,other,cmd(),403);
});
test('a disconnected friend must confirm ready again on return',()=>{
 const {room,cmd,advance}=setup(3);
 cmd(1,'ready',{value:true});
 for(let i=0;i<13;i++){cmd(0);cmd(2);advance(1000)}
 assert.equal(room.players[1].ready,false);
 cmd(1);cmd(0,'ready',{value:true});cmd(2,'ready',{value:true});advance(50);
 assert.equal(room.match.phase,'lobby');
 cmd(1,'ready',{value:true});advance(50);
 assert.equal(room.match.phase,'hide');
});
