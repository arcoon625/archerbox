import assert from 'node:assert/strict';
import test from 'node:test';
import {action,attemptTackle,canBreakTackle,canHurdle,createGame,endPlay,hurdle,hurdleHeight,lineup,runnerMove,runnerMoveProgress,snap,step} from '../public/games/touchdown-rush/rules.js';
import {event,makeRoom,readyPlayer,publicRoom} from '../server/matches.js';
import {makeReplayRecorder,replayAt} from '../public/games/touchdown-rush/replay.js';

const dt=1/120;
function runGame(offense=0,multiplayer=false){
 const game=createGame('pro',{injuries:false,playerTraits:false});
 game.offense=offense;game.line=0;game.goal=offense?10:-10;game.multiplayer=multiplayer;
 game.statsByTeam=[game.stats,{tackles:0}];lineup(game);snap(game,'run');
 for(const a of game.actors.filter(a=>a.id!==game.carrier)){a.x=24;a.z=a.team===offense?42:-42;}
 return game;
}
function advance(game,seconds,input={}){
 for(let frame=0;frame<seconds/dt;frame++)step(game,input,dt);
}

test('the runner hops once, keeps steering, and recovers on the ground',()=>{
 const game=runGame(),runner=game.actors[game.carrier],start=runner.z;
 assert(!hurdle(game,1),'a defender cannot hurdle');
 assert(hurdle(game));assert.equal(game.event,'HURDLE!');
 assert(runner.stamina<100);assert(!hurdle(game),'a second press cannot stack the jump');
 advance(game,.31,{z:-1,sprint:true});
 assert(hurdleHeight(runner)>.8);
 assert(runner.z<start-1,'movement continues through the jump');
 advance(game,.34,{z:-1});
 assert.equal(hurdleHeight(runner),0);
 assert(!canHurdle(game),'the runner has a short recovery');
 advance(game,1.32);
 assert(canHurdle(game));
});

test('a well-timed hurdle clears a defender and the runner can be tackled after landing',()=>{
 const game=runGame(),runner=game.actors[game.carrier],defender=game.actors[11];
 advance(game,.4);
 assert(hurdle(game));
 advance(game,.31);
 defender.x=runner.x;defender.z=runner.z;
 step(game,{},dt);
 assert.equal(game.phase,'live','the closest AI defender misses during the top of the hurdle');
 defender.x=24;defender.z=-42;
 advance(game,.34);
 defender.x=runner.x;defender.z=runner.z;
 step(game,{},dt);
 assert.equal(game.phase,'dead','a grounded runner can be tackled again');
});

test('contact plus a tackle press works before the jump clears the defender',()=>{
 const game=runGame(0,true),runner=game.actors[game.carrier],defender=game.actors[game.controls[1]];
 assert(hurdle(game,0));runner.juke=0;
 defender.x=runner.x;defender.z=runner.z;
 action(game,1);
 assert.equal(game.phase,'dead');assert.equal(hurdleHeight(runner),0);
 assert.equal(game.statsByTeam[1].tackles,1);
});

test('friend matches accept the hurdle from the controlling runner and share the pose',()=>{
 const room=makeRoom(crypto.randomUUID(),{id:'a',name:'Archer'},{id:'b',name:'Nova'},0,10000,'touchdown-rush');
 readyPlayer(room,'a',{},10000);readyPlayer(room,'b',{},10000);room.status='playing';
 room.match.offense=1;lineup(room.match);
 event(room,1,'play',{play:'deep'});event(room,1,'hurdle');
 assert.equal(room.match.actors[11].hurdle,0,'the dropback passer cannot hurdle');
 lineup(room.match);event(room,1,'play',{play:'run'});
 const runner=room.match.actors[room.match.carrier];
 event(room,0,'hurdle');assert.equal(runner.hurdle,0);
 event(room,1,'hurdle');assert(runner.hurdle>0);
 const guest=publicRoom(room,'b').match;
 assert.equal(guest.actors[guest.carrier].hurdle,runner.hurdle);
});

for(const kind of ['spin','stiffArm']){
 test(kind+' animates and protects against the defender it was timed for',()=>{
  const game=runGame(),carrier=game.actors[game.carrier],defender=game.actors[11],other=game.actors[12];
  Object.assign(carrier,{x:0,z:-5,yaw:0});
  Object.assign(defender,kind==='spin'?{x:.3,z:-6.8}:{x:-1.7,z:-5.2});
  assert(!runnerMove(game,kind,1),'only a controlled runner can use the move');
  assert(runnerMove(game,kind));
  assert.equal(game.runnerMove.defender,defender.id);
  assert.equal(game.runnerMove.side,kind==='spin'?1:-1);
  assert.equal(runnerMoveProgress(game),0);
  assert(!runnerMove(game,kind),'the cooldown prevents repeat inputs');
  assert(!attemptTackle(game,defender));
  assert.equal(game.phase,'live');
  assert(attemptTackle(game,other),'a second defender can still stop the play');
 });
}

test('pressing Space during the grab breaks one tackle and records the escape',()=>{
 const game=runGame(),carrier=game.actors[game.carrier],defender=game.actors[11];
 Object.assign(carrier,{x:0,z:-5,yaw:0,moving:6,juke:0});
 Object.assign(defender,{x:1,z:-5});
 const replay=makeReplayRecorder();
 replay.record(game,0);
 assert(!attemptTackle(game,defender));
 assert(canBreakTackle(game));
 const spot=carrier.z;
 advance(game,.12,{z:-1});
 assert.equal(carrier.z,spot,'the defender holds even while the runner presses forward');
 replay.record(game,.12);
 action(game);
 assert.equal(game.event,'TACKLE BROKEN!');
 assert.equal(game.finishContact,null);
 assert.equal(game.statsByTeam[1].tackles,0);
 assert(!attemptTackle(game,defender),'the same defender cannot immediately attach again');
 advance(game,.18,{z:-1});
 assert(carrier.z<spot-1);
 assert.equal(game.phase,'live');
 replay.record(game,.30);
 endPlay(game,'bounds');
 replay.record(game,.34);
 const frame=replayAt(replay.latest(),.31);
 assert.equal(frame.runnerMove.kind,'breakTackle');
 assert(runnerMoveProgress(frame)>0);
});

test('a missed break-tackle window and a second tackler both end the play',()=>{
 for(const secondDefender of [false,true]){
  const game=runGame(),carrier=game.actors[game.carrier],defender=game.actors[11];
  Object.assign(carrier,{x:0,z:-5,moving:6,juke:0});
  Object.assign(defender,{x:1,z:-5});
  assert(!attemptTackle(game,defender));
  if(secondDefender)assert(attemptTackle(game,game.actors[12]));
  else advance(game,.70,{z:-1});
  assert.equal(game.phase,'dead');
  assert.equal(game.statsByTeam[1].tackles,1);
  assert.equal(game.stats.rushingYards,5);
  assert(!canBreakTackle(game));
 }
});

test('an ordinary inside run gives the player a break-tackle opportunity',()=>{
 const game=createGame('pro',{injuries:false});
 assert(snap(game,'run'));
 for(let i=0;i<240&&game.phase==='live'&&!canBreakTackle(game);i++)step(game,{z:-1},dt);
 assert.equal(game.event,'BREAK TACKLE!');
 action(game);
 assert.equal(game.event,'TACKLE BROKEN!');
 assert.equal(game.phase,'live');
});

test('friend matches share the move animation and defender from each seat',()=>{
 const room=makeRoom(crypto.randomUUID(),{id:'a',name:'Archer'},{id:'b',name:'Nova'},0,10000,'touchdown-rush');
 readyPlayer(room,'a',{},10000);readyPlayer(room,'b',{},10000);room.status='playing';
 const game=room.match;game.offense=1;lineup(game);
 event(room,1,'play',{play:'run'});
 const carrier=game.actors[game.carrier],defender=game.actors[0];
 for(const actor of game.actors)if(actor!==carrier){actor.x=-23;actor.z=-42;}
 Object.assign(carrier,{x:0,z:0,yaw:Math.PI});
 Object.assign(defender,{x:1.6,z:0});
 event(room,0,'stiffArm');
 assert.equal(game.runnerMove,null);
 event(room,1,'stiffArm');
 assert.equal(game.runnerMove.defender,defender.id);
 const guest=publicRoom(room,'b').match;
 assert.equal(guest.runnerMove.carrier,guest.carrier);
 assert.equal(guest.runnerMove.defender,11);
 assert.equal(guest.runnerMove.kind,'stiffArm');
});
