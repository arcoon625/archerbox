import assert from 'node:assert/strict';
import test from 'node:test';
import {beginPlaceKick,chooseDefense,chooseTry,createGame,direction,endPlay,lineup,punt,snap,step,throwPass} from '../public/games/touchdown-rush/rules.js';
import {gameClockRunning} from '../public/games/touchdown-rush/clock.js';
import {scoreboardState} from '../public/games/touchdown-rush/scoreboard.js';
import {event,makeRoom,readyPlayer,publicRoom,encodeRoom,tickRoom} from '../server/matches.js';

const dt=1/120;
function until(g,predicate,input={}){
 for(let i=0;i<900&&!predicate();i++)step(g,input,dt);
 assert(predicate(),g.event);
}
function touchdown(g,team){
 g.offense=team;
 g.line=direction(team)*30;
 lineup(g);
 assert(snap(g,'run'));
 g.actors[g.carrier].z=direction(team)*50.5;
 step(g,{},dt);
 assert(g.pendingTry);
}
const roomOptions={playerTraits:false,injuries:false,weather:{kind:'clear'}};

test('the scoring player can take their time choosing, then run from the two',()=>{
 for(const team of [0,1]){
  const g=createGame('pro',roomOptions);
  g.multiplayer=true;g.statsByTeam=[g.stats,{touchdowns:0}];
  touchdown(g,team);
  const clock=g.clock,d=direction(team),stats=g.statsByTeam[team];
  step(g,{},30);
  assert.equal(g.clock,clock);
  assert.equal(g.scores[team],6);
  assert(!chooseTry(g,'two',1-team));
  assert(!chooseTry(g,'unsafe',team));
  assert(chooseTry(g,'two',team));
  assert.equal(g.line,d*48);
  assert.equal(g.goal,d*50);
  assert.equal(scoreboardState(g).ballOn,'OPP 2');
  assert(!chooseTry(g,'kick',team));
  assert(!snap(g,'fieldGoal'));
  assert(!beginPlaceKick(g));
  assert(!punt(g));
  assert(chooseDefense(g,'zone',1-team));
  assert(g.actors.every(a=>Math.abs(a.z)<60),'goal-line defenders are on the field');
  assert(snap(g,'qbSneak'));
  assert(!gameClockRunning(g));
  for(const a of g.actors.filter(a=>a.team!==team)){a.x=24;a.z=-d*45;}
  until(g,()=>g.phase==='dead',seat=>seat===team?{z:d}:{});
  assert.equal(g.event,'TWO-POINT CONVERSION GOOD!');
  assert.equal(g.scores[team],8);
  assert.equal(g.clock,clock);
  assert.equal(g.touchdownSerial,1);
  assert.equal(stats.touchdowns,1);
  assert.equal(stats.rushingTouchdowns,1);
  assert.equal(stats.twoPointAttempts,1);
  assert.equal(stats.twoPointConversions,1);
  assert(!g.pendingTry);
  until(g,()=>g.phase==='kick');
  assert.equal(g.ball.kind,'kickoff');
  assert.equal(g.ball.receivingTeam,1-team);
  assert.equal(g.twoPointTry,null);
 }
});

test('a catch in the end zone scores two on a pass play',()=>{
 const g=createGame('pro',roomOptions);
 touchdown(g,0);
 assert(chooseTry(g,'two'));
 assert(snap(g,'slant'));
 for(const defender of g.actors.slice(11)){defender.x=24;defender.z=44;}
 g.actors[1].z=-51;
 assert(throwPass(g,1));
 const clock=g.clock;
 until(g,()=>g.phase==='dead',{z:-1});
 assert.equal(g.passResult.kind,'complete');
 assert.equal(g.scores[0],8);
 assert.equal(g.clock,clock);
 assert.equal(g.stats.passes,0);
 assert.equal(g.stats.passingTouchdowns||0,0);
});

test('the two goal-line passes can score against Pro coverage and are reserved for conversions',()=>{
 for(const [play,wait] of [['goalLineSlants',.65],['goalLineFlat',.18]]){
  const g=createGame('pro',roomOptions);
  assert(!snap(g,play),'the regular playbook cannot call a conversion-only route');
  touchdown(g,0);
  assert(chooseTry(g,'two'));
  assert(snap(g,play));
  assert.equal(g.selected,4);
  until(g,()=>g.playTime>=wait);
  assert(throwPass(g));
  assert(g.ball.duration<1,'the ball gets out quickly on the goal line');
  assert(g.ball.idealTo.z<=-50&&g.ball.idealTo.z>-58);
  until(g,()=>g.phase==='dead',()=>{
   return g.actors[g.carrier].role==='QB'?{}:{z:-1,sprint:true};
  });
  assert.equal(g.twoPointTry,'good');
 }
});

test('a stop, pick or incomplete pass ends the attempt and leads to a kickoff',()=>{
 for(const reason of ['tackle','bounds','interception','incomplete']){
  const g=createGame('pro',roomOptions);
  touchdown(g,0);
  assert(chooseTry(g,'two'));
  assert(snap(g,'deep'));
  endPlay(g,reason);
  assert.equal(g.event,'TWO-POINT TRY FAILED');
  assert.equal(g.scores[0],6);
  assert.equal(g.stats.twoPointConversions||0,0);
  assert.equal(g.stats.twoPointAttempts,1);
  assert(!g.pendingTry);
  assert(g.pendingKickoff);
  until(g,()=>g.phase==='kick');
  assert.equal(g.ball.receivingTeam,1);
 }
});

test('an untimed try can tie or win after the regulation clock expires',()=>{
 for(const opponent of [7,8]){
  const g=createGame('pro',roomOptions);
  g.clock=0;g.scores[1]=opponent;
  touchdown(g,0);
  assert(!g.ended);
  assert(chooseTry(g,'two'));
  step(g,{},5);
  assert.equal(g.phase,'ready');
  assert(snap(g,'run'));
  g.actors[g.carrier].z=-51;
  step(g,{},dt);
  assert.deepEqual(g.scores,[8,opponent]);
  assert.equal(g.ended,opponent===7);
  assert.equal(g.overtime,opponent===8);
 }
});

test('the CPU goes for two late when the conversion can tie the game',()=>{
 const g=createGame('pro',roomOptions);
 g.clock=60;g.scores[0]=8;
 touchdown(g,1);
 step(g,{},2.6);
 assert.equal(g.twoPointTry,'active');
 assert.equal(g.phase,'ready');
 until(g,()=>g.phase==='live');
 until(g,()=>g.phase==='dead');
 assert([6,8].includes(g.scores[1]));
 assert(g.pendingKickoff);
});

test('both friend seats see the same choice, result and kickoff',()=>{
 for(const seat of [0,1]){
  let room=makeRoom(crypto.randomUUID(),{id:'a',name:'Archer'},{id:'b',name:'Nova'},0,10000,'touchdown-rush');
  readyPlayer(room,'a',{},10000);readyPlayer(room,'b',{},10000);
  const tick=(now=room.updatedAt+100)=>{
   room.players.forEach(p=>p.seen=now);
   tickRoom(room,now);
   room=JSON.parse(encodeRoom(room));
  };
  tick(room.startAt);
  const team=room.match;
  team.offense=seat;lineup(team);
  event(room,seat,'play',{play:'run'});
  team.actors[team.carrier].z=direction(seat)*51;
  tick();
  assert(room.celebration);
  event(room,seat,'tryChoice',{choice:'two'});
  assert(room.match.pendingTry,'the choice waits for the celebration');
  event(room,seat,'skipCelebration',{},room.updatedAt);
  tick();
  event(room,1-seat,'tryChoice',{choice:'two'});
  assert(room.match.pendingTry,'only the scoring team chooses');
  event(room,seat,'tryChoice',{choice:'two'});
  tick();
  const owner=seat?'b':'a',opponent=seat?'a':'b';
  assert.equal(publicRoom(room,owner).match.event,'TWO-POINT TRY');
  assert.equal(publicRoom(room,opponent).match.twoPointTry,'active');
  event(room,seat,'play',{play:'run'});
  room.match.actors[room.match.carrier].z=direction(seat)*51;
  tick();
  assert(!room.celebration);
  assert.deepEqual(publicRoom(room,owner).match.scores,[8,0]);
  assert.deepEqual(publicRoom(room,opponent).match.scores,[0,8]);
  assert.equal(publicRoom(room,owner).match.stats.twoPointConversions,1);
  for(let i=0;i<29;i++)tick();
  assert.equal(room.match.ball.kind,'kickoff');
 }
});
