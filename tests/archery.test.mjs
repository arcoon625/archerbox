import test from 'node:test';
import assert from 'node:assert/strict';
import {rivals,windFor,shot,botShot,outcome} from '../public/games/alpine-archery/rules.js';
test('Wind shifts impact one ring every 2 m/s in either direction',()=>{
 assert.equal(shot(0,0,4).points,9);
 assert.equal(shot(.4,0,-8).points,10);
 assert.equal(shot(.9,0,2).points,1);
 assert.equal(shot(.91,0,2).points,0);
});
test('All ten levels increase maximum crosswind and tighten bot grouping',()=>{
 assert.equal(rivals.length,10);
 let last=Infinity;
 for(let level=1;level<=10;level++){
  const wind=windFor(level,()=>.999);
  assert.equal(wind,level+2);
  const hit=botShot(level,wind,()=>.999);
  assert(hit.distance<last);last=hit.distance;
 }
});
test('Six arrows, then closest to center for ties',()=>{
 const a=shot(0,0,0),b=shot(.09,0,0),c=shot(.4,0,0);
 const rounds=Array(5).fill([a,b]);
 assert.equal(outcome(rounds),0);
 assert.equal(outcome([...rounds,[a,c]]),1);
 assert.equal(outcome([...rounds,[c,a]]),-1);
 rounds.push([a,b]);
 assert.equal(outcome(rounds),0);
 assert.equal(outcome([...rounds,[b,a]]),-1);
});

import {makeRoom,readyPlayer,tickRoom,event,publicRoom,encodeRoom} from '../server/matches.js';
test('Friend duel shares wind, locks private shots, reloads, and resolves a shoot-off',()=>{
 let room=makeRoom('test',{id:'a',name:'A'},{id:'b',name:'B'},9,1000,'alpine-archery');
 readyPlayer(room,'a',{},1000);
 assert.equal(room.status,'waiting');
 readyPlayer(room,'b',{},1000);
 tickRoom(room,room.startAt);
 const view=id=>publicRoom(room,id,id).match;
 const fire=(seat,round,y)=>event(room,seat,'shoot',{round,x:-room.match.wind*.05,y,points:100});
 for(let i=0;i<7;i++){
  assert.equal(view('a').wind,view('b').wind);
  fire(0,i,NaN);fire(0,i-1,0);
  assert.equal(view('a').pending[0],null);
  fire(0,i,.08);fire(0,i,1);
  room=JSON.parse(encodeRoom(room));
  assert.equal(view('a').pending[0].points,10);
  assert.equal(view('b').pending[0],true);
  fire(1,i,0);
  assert.equal(room.match.rounds.length,i+1);
 }
 assert.equal(room.status,'finished');
 assert.equal(view('a').winner,1);
 assert.deepEqual(view('a').rounds,view('b').rounds);
});
