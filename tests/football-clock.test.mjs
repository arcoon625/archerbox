import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createGame,endPlay,lineup,snap,step,throwPass} from '../public/games/touchdown-rush/rules.js';
import {gameClockLabel,gameClockRunning} from '../public/games/touchdown-rush/clock.js';
import {scoreboardState} from '../public/games/touchdown-rush/scoreboard.js';
import {event,makeRoom,publicRoom,readyPlayer,tickRoom} from '../server/matches.js';

test('the clock starts at 15 minutes and keeps counting after an in-bounds run',()=>{
 const game=createGame('rookie');
 assert.equal(gameClockLabel(game),'15:00');
 assert(!gameClockRunning(game));
 step(game,{},8);
 assert.equal(game.clock,900);
 snap(game,'run');
 step(game,{},.2);
 endPlay(game,'tackle');
 assert(gameClockRunning(game));
 step(game,{},2.6);
 assert.equal(game.phase,'ready');
 const before=game.clock;
 step(game,{},3);
 assert.equal(game.clock,before-3);
 assert.equal(scoreboardState(game).running,true);
});

for(const complete of [false,true]){
 test(`a real ${complete?'completed':'incomplete'} pass ${complete?'keeps':'stops'} the clock between plays`,()=>{
  const game=createGame('rookie',{playerTraits:false,injuries:false});
  game.line=0;game.goal=-10;lineup(game);
  assert(snap(game,'deep'));
  assert(throwPass(game,1));
  for(const player of game.actors){player.x=24;player.z=45;}
  Object.assign(game.ball,{from:{x:0,z:0},to:{x:0,z:-18},duration:1,elapsed:0,arc:1.7,x:0,y:1.65,z:0,pressure:0,spread:0});
  if(complete)Object.assign(game.actors[1],{x:0,z:-18});
  for(let i=0;game.phase==='flight'&&i<120;i++)step(game,{},1/60);
  assert.equal(game.passResult.kind,complete?'complete':'incomplete');
  if(complete)endPlay(game,'tackle');
  const before=game.clock;
  assert.equal(gameClockRunning(game),complete);
  step(game,{},2.6);step(game,{},2);
  assert.equal(game.phase,'ready');
  assert.equal(game.clock,complete?(before-2.6)-2:before);
  assert(snap(game,'run'));
  assert(gameClockRunning(game));
 });
}

test('out of bounds and changes of possession stop the clock',()=>{
 for(const [reason,down,nextOffense] of [['bounds',1,0],['interception',1,1],['tackle',4,1]]){
  const game=createGame();
  game.down=down;
  snap(game,'run');
  endPlay(game,reason);
  const before=game.clock;
  assert(!gameClockRunning(game));
  step(game,{},2.6);
  assert.equal(game.clock,before);
  assert.equal(game.offense,nextOffense);
 }
});

test('expiration between plays decides the result, and a tie enters overtime',()=>{
 for(const points of [0,7]){
  const game=createGame();
  game.scores[0]=points;game.clock=1.5;
  snap(game,'run');endPlay(game,'tackle');
  step(game,{},1.6);
  assert.equal(game.clock,0);
  assert.equal(game.ended,points>0);
  assert.equal(gameClockLabel(game),points?'FINAL':'OT');
  if(!points){step(game,{},2.6);assert(snap(game,'run'));assert.equal(gameClockLabel(game),'OT');}
 }
 const game=createGame();
 game.clock=.005;game.scores[1]=3;
 snap(game,'run');step(game,{},.01);
 assert.equal(gameClockLabel(game),'0:00');
 assert(!game.ended);
 endPlay(game,'tackle');assert(game.ended);
});

test('friend matches share the new clock and stay open past 15 wall-clock minutes',()=>{
 const created=10000,room=makeRoom(crypto.randomUUID(),{id:'a',name:'Archer'},{id:'b',name:'Nova'},0,created,'touchdown-rush');
 readyPlayer(room,'a',{},created);readyPlayer(room,'b',{},created);
 const now=created+16*60000;
 room.players.forEach(player=>{player.seen=now;});
 tickRoom(room,now);
 assert.equal(room.status,'playing');
 assert.equal(room.match.clock,900);
 event(room,0,'play',{play:'run'},now);
 endPlay(room.match,'tackle');
 room.players.forEach(player=>{player.seen=now+200;});
 tickRoom(room,now+200);
 const views=['a','b'].map(id=>publicRoom(room,id).match);
 assert(views[0].clock<900);
 assert.equal(views[0].clock,views[1].clock);
 assert(views.every(gameClockRunning));
});
