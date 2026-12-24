import assert from 'node:assert/strict';
import test from 'node:test';
import {makeRoom,tickRoom,publicRoom,encodeRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';
import {spot,exit,guards} from '../public/games/school-trouble/rules.js';
function setup(count=2){
 const players=Array.from({length:count},(_,id)=>({id:String(id),name:'Student '+id,clientId:crypto.randomUUID()}));
 let now=Date.now(),seq=0;
 const room=makeRoom('school',players[0],players[1],0,now,'school-trouble','coop',players.slice(2));
 function send(i,event,args={},input={}){
  const {id,clientId}=players[i];
  applyRoomCommand(room,id,{clientId,action:event==='leave'?'leave':event?'event':'input',event,args,input,seq:++seq,eventSeq:seq},now);
 }
 function advance(ms){
  while(ms>0){const dt=Math.min(50,ms);ms-=dt;now+=dt;tickRoom(room,now)}
 }
 function view(i){return publicRoom(room,players[i].id,players[i].clientId).match}
 const answer=i=>{const q=room.match.actors[i].quiz;send(i,'answer',{id:q.id,index:q.choices.indexOf(q.answer)})};
 players.forEach((_,i)=>send(i));advance(100);
 return {room,send,advance,view,answer,actors:room.match.actors}
}
test('Four students share patrols, keys and bell, with private questions and one award per room',()=>{
 const {room,send,advance,view,actors,answer}=setup(4);
 assert.equal(room.variant,'coop');
 assert.equal(view(3).actors.length,4);
 send(0,'walk',spot(0));send(1,'walk',spot(0));advance(800);
 assert(actors[0].quiz&&actors[1].quiz);
 assert(!('answer' in view(0).quiz));assert.equal(view(3).quiz,null);
 assert.equal(view(3).actors[1].busy,true);
 const q=actors[0].quiz;
 send(0,'answer',{id:q.id,index:q.choices.findIndex(v=>v!==q.answer)});
 assert(actors[0].quiz.wrong);
 send(0,'answer',{id:q.id,index:q.choices.indexOf(q.answer)});
 assert.deepEqual(view(2).keys,[]);
 answer(1);assert.deepEqual(view(2).keys,[0]);assert.equal(actors[0].quiz,null);
 send(3,'bell');const t=view(0).t;advance(1000);send(2,'bell');
 assert.equal(view(1).t,t);assert(view(0).freeze<3.1);assert(view(0).cool>13);
 assert.deepEqual(JSON.parse(encodeRoom(room)).match.keys,[0]);
});
test('Two students can split the six puzzles and must both reach the door',()=>{
 const {room,actors,send,advance,answer,view}=setup();
 for(const pair of [[0,3],[1,4],[2,5]]){
  send(0,'bell');
  pair.forEach((i,k)=>send(k,'walk',spot(i)));
  advance(3800);
  pair.forEach((i,k)=>{assert.equal(actors[k].quiz.i,i);answer(k)});
  advance(11500);send(0);send(1)
 }
 assert.equal(view(0).keys.length,6);
 send(1,'bell');send(0,'walk',exit);advance(1800);
 assert(actors[0].won);assert.equal(room.status,'playing');
 send(1,'walk',exit);advance(1800);assert.equal(room.status,'finished');
});
test('Detention releases a caught student without resetting team progress',()=>{
 const {actors,room,advance,send}=setup();
 room.match.keys.push(3);Object.assign(actors[0],guards(room.match)[0],{lives:1});advance(50);
 assert(actors[0].detention>0);advance(8100);
 assert.equal(actors[0].lives,3);assert.deepEqual(room.match.keys,[3]);
 send(1,'leave');actors[0].won=true;advance(50);assert.equal(room.status,'finished')
});
