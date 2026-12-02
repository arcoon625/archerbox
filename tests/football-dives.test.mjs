import assert from 'node:assert/strict';
import test from 'node:test';
import {action,createGame,direction,lineup,runnerMove,snap,step,throwPass} from '../public/games/touchdown-rush/rules.js';
import {catchPresentation} from '../public/games/touchdown-rush/catch-motion.js';
import {makeRoom,readyPlayer,tickRoom,event,encodeRoom,publicRoom} from '../server/matches.js';

function setup(team,play,game=createGame('pro',{playerTraits:false,injuries:false,weather:{kind:'clear'}})){
 game.multiplayer=true;
 game.statsByTeam??=[game.stats,{passes:0,touchdowns:0,tackles:0}];
 game.offense=team;game.line=0;game.goal=direction(team)*10;lineup(game);
 assert(snap(game,play));
 game.playTime=1;
 for(const a of game.actors){a.x=24;a.z=-direction(team)*45;}
 return game;
}

test('the runner dives in their facing direction and lands at the actual spot',()=>{
 for(const team of [0,1])for(const dt of [1/120,1/30,.2]){
  const g=setup(team,'qbSneak'),d=direction(team),runner=g.actors[g.carrier];
  Object.assign(runner,{x:0,z:d*8.3});
  assert(!runnerMove(g,'dive',1-team));
  assert(runnerMove(g,'dive',team));
  assert.equal(runner.stamina,81);
  assert(!runnerMove(g,'dive',team),'the button cannot be used twice in one lunge');
  for(let i=0;i<60&&g.phase==='live';i++)step(g,{x:1,z:-d},dt);
  assert.equal(g.event,'DIVE · FIRST DOWN!');
  assert.equal(g.nextDown,1);
  assert(Math.abs(g.nextLine*d-10.45)<.001);
  assert(Math.abs(runner.x)<.001);
  assert(g.clockRunsBetweenPlays);
 }
});

test('a runner must cross the goal line and remains open to a contact tackle',()=>{
 for(const [start,score] of [[48,6],[47,0]]){
  const g=setup(0,'qbSneak'),runner=g.actors[g.carrier];
  Object.assign(runner,{x:0,z:-start});
  assert(runnerMove(g,'dive'));
  for(let i=0;i<60&&g.phase==='live';i++)step(g,{},1/120);
  assert.equal(g.scores[0],score);
  assert.equal(Boolean(g.pendingTry),score>0);
 }
 const g=setup(0,'qbSneak'),runner=g.actors[g.carrier],defender=g.actors[g.controls[1]];
 Object.assign(runner,{x:0,z:-6});
 Object.assign(defender,{x:1.6,z:-6});
 assert(runnerMove(g,'dive'));
 action(g,1);
 assert.equal(g.phase,'live','the defense has to get into contact');
 defender.x=.82;
 action(g,1);
 assert.equal(g.phase,'dead');
 assert.equal(g.tacklePose.tackler,defender.id);
 assert.equal(g.nextLine,-6);
});

test('a low pass just beyond normal reach can be caught on a dive',()=>{
 for(const team of [0,1])for(const [gap,expected] of [[0,'normal'],[1.8,'dive'],[2.5,'miss']]){
  const g=setup(team,'deep'),d=direction(team),receiver=g.actors[team*11+1];
  assert(!runnerMove(g,'dive',team),'a quarterback with a live passing option cannot dive');
  assert(throwPass(g,receiver.id));
  Object.assign(g.ball,{from:{x:0,z:0},to:{x:0,z:d*18},arc:1.7,targetHeight:1.4,elapsed:0,duration:1,spread:0});
  Object.assign(receiver,{x:gap,z:d*18});
  g.controls[team]=receiver.id;
  for(let i=0;i<240&&g.phase==='flight';i++)step(g,{},1/120);
  assert.equal(g.passResult.kind,expected==='miss'?'incomplete':'complete');
  assert.equal(g.passResult.diving===true,expected==='dive');
  if(expected==='dive'){
   assert.equal(g.event,'DIVING CATCH!');
   assert.equal(g.carrier,receiver.id);
   assert.equal(catchPresentation(g).dive,1);
   const before=receiver.x;
   for(let i=0;i<60;i++)step(g,{},1/120);
   assert(receiver.x<before-.6,'the receiver lands toward the catch');
   assert.equal(g.phase,'live','a receiver can get back up if untouched');
  }
 }
});

test('a friend match authorizes the ball carrier’s dive and shows it from both seats',()=>{
 const now=10000,room=makeRoom(crypto.randomUUID(),{id:'a',name:'Archer'},{id:'b',name:'Nova'},0,now,'touchdown-rush');
 readyPlayer(room,'a',{difficulty:'pro'},now);readyPlayer(room,'b',{},now);
 room.players.forEach(p=>p.seen=room.startAt);
 tickRoom(room,room.startAt);
 const g=setup(1,'qbSneak',room.match),runner=g.actors[g.carrier];
 Object.assign(runner,{x:0,z:8.3});
 event(room,0,'dive',{},room.updatedAt);
 assert.equal(g.runnerMove,null);
 event(room,1,'dive',{},room.updatedAt);
 const saved=JSON.parse(encodeRoom(room));
 const own=publicRoom(saved,'b').match,other=publicRoom(saved,'a').match;
 assert.equal(own.runnerMove.kind,'dive');
 assert.equal(own.runnerMove.carrier,own.control);
 assert.equal(other.runnerMove.carrier,other.carrier);
 assert.equal(own.runnerMove.dz,other.runnerMove.dz);
});
