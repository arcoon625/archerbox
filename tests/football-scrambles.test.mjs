import assert from 'node:assert/strict';
import test from 'node:test';
import {action,createGame,lineup,snap,step,throwPass} from '../public/games/touchdown-rush/rules.js';
import {teamRoster} from '../public/games/touchdown-rush/rosters.js';
import {makeReplayRecorder,replayAt} from '../public/games/touchdown-rush/replay.js';
import {makeRoom,readyPlayer,publicRoom,tickRoom} from '../server/matches.js';

const dt=1/120;
function cpuDrive({team='kansas-city-chiefs',front=0,play='deep',multiplayer=false}={}){
 const game=createGame('pro',{teamRosters:[teamRoster('dallas-cowboys'),teamRoster(team)]});
 game.offense=1;game.line=-30;game.goal=-20;game.snapSerial=front;
 game.multiplayer=multiplayer;game.statsByTeam=[game.stats,{}];
 lineup(game);assert(snap(game,play));
 return game;
}
function through(game,condition,seconds=5){
 for(let i=0;i<seconds/dt;i++){
  step(game,{},dt);
  if(condition())return;
 }
 assert.fail('The expected quarterback decision did not happen');
}

test('the CPU throws from the pocket on a clean pass play',()=>{
 const game=cpuDrive();
 for(const a of game.actors.filter(a=>a.team===0)){a.x=23;a.z=42;}
 through(game,()=>game.phase==='flight');
 assert.equal(game.scramble,null);
 assert.equal(game.ball.from.x,0);
 assert.equal(game.statsByTeam[1].passAttempts,1);
});

test('a pressured CPU quarterback can roll out and throw before crossing the line',()=>{
 const game=cpuDrive();
 through(game,()=>!!game.scramble);
 assert.equal(game.event,'QB SCRAMBLE!');
 through(game,()=>game.phase==='flight');
 assert(Math.abs(game.ball.from.x)>1,'the throw comes from outside the original pocket');
 assert(game.ball.from.z<=game.line);
 assert.equal(game.scramble,null);
 assert.equal(game.statsByTeam[1].passAttempts,1);
});

test('a mobile CPU quarterback slides automatically when a defender closes in',()=>{
 const game=cpuDrive({team:'baltimore-ravens',front:1,play:'corner'});
 through(game,()=>game.scramble?.committed);
 assert.equal(game.event,'QB TAKES OFF!');
 assert.equal(throwPass(game),false);
 through(game,()=>game.phase==='dead');
 assert.equal(game.event,'QB SLIDE!');
 assert.equal(game.statsByTeam[1].passAttempts,undefined);
 assert(game.statsByTeam[1].rushingYards>=1);
 assert.equal(game.stats.tackles,0);
 assert.equal(game.tacklePose,null);
 assert.equal(game.qbSlide,true);
 through(game,()=>game.phase==='ready',3);
 assert.equal(game.scramble,null);
 assert.equal(game.qbSlide,false);
});

test('the defense can still sack a scrambling QB behind the line',()=>{
 const game=cpuDrive();
 through(game,()=>!!game.scramble);
 const qb=game.actors[game.carrier],defender=game.actors[game.control];
 Object.assign(defender,{x:qb.x,z:qb.z,blockedBy:null,cooldown:0});
 action(game,0);
 assert.equal(game.event,'SACKED!');
 assert.equal(game.stats.sacks,1);
 assert(game.nextLine<game.line);
 assert.equal(game.statsByTeam[1].rushingYards,undefined);
});

test('the auto-scramble stays off during friend matches and designed QB runs',()=>{
 const friends=cpuDrive({multiplayer:true});
 for(const a of friends.actors.filter(a=>a.team===0)){a.x=23;a.z=42;}
 for(let i=0;i<240;i++)step(friends,{},dt);
 assert.equal(friends.phase,'live');
 assert.equal(friends.scramble,null);
 assert.equal(friends.ball,null);
 assert(throwPass(friends),'the friend still controls when to pass');

 const keeper=cpuDrive({team:'baltimore-ravens',play:'qbDraw'});
 through(keeper,()=>keeper.phase==='dead');
 assert.equal(keeper.scramble,null);
 assert.equal(keeper.statsByTeam[1].passAttempts,undefined);
});

test('the player can scramble in the open and automatically slides at the recorded spot',()=>{
 const game=createGame('pro',{injuries:true,playerTraits:false});
 assert(snap(game,'deep'));
 const qb=game.actors[0];
 for(const a of game.actors.slice(1)){a.x=-23;a.z=45;}
 qb.x=14;
 const replay=makeReplayRecorder();
 let time=0;
 function run(){
  step(game,{z:-1,sprint:true},dt);
  replay.record(game,time+=dt);
 }
 for(let i=0;i<114;i++)run();
 assert.equal(game.phase,'live','open field never makes the QB slide');
 assert(game.scramble?.committed);
 assert(!throwPass(game),'crossing the line tucks away the ball');
 const chaser=game.actors[11];
 chaser.x=qb.x;chaser.z=qb.z-3;
 for(let i=0;i<120&&game.phase==='live';i++)run();
 assert.equal(game.event,'QB SLIDE!');
 assert.equal(game.nextLine,qb.z);
 assert.equal(game.nextDown,2);
 assert(game.stats.rushingYards>0);
 assert(game.clockRunsBetweenPlays);
 assert.equal(game.tacklePose,null);
 assert.equal(game.medical.events.length,0);
 const clip=replay.latest();
 assert(replayAt(clip,clip.duration).qbSlide,'instant replay retains the slide pose');
 const clock=game.clock;
 step(game,{z:-1},.5);
 assert.equal(qb.z,game.nextLine);
 assert.equal(game.clock,clock-.5);
});

test('a rusher who can reach around a blocker can trigger the slide',()=>{
 const teamIds=['cincinnati-bengals','kansas-city-chiefs'];
 for(const [x,sprint] of [[-1,true],[1,false]]){
  const game=createGame('pro',{teamIds,teamRosters:teamIds.map(teamRoster)});
  assert(snap(game,'slant'));
  for(let i=0;i<240&&game.phase==='live';i++){
   step(game,{x:i<36?x:0,z:i<36?0:-1,sprint},dt);
  }
  assert.equal(game.event,'QB SLIDE!');
  assert.equal(game.tacklePose,null);
 }
});

test('the friend match ends the slide at the same spot for both players',()=>{
 const room=makeRoom('qb-slide',{id:'a',name:'Archer'},{id:'b',name:'Echo'},0,100,'touchdown-rush');
 readyPlayer(room,'a',{team:'dallas-cowboys'},100);
 readyPlayer(room,'b',{team:'kansas-city-chiefs'},100);
 const game=room.match;
 assert(snap(game,'deep'));
 const qb=game.actors[game.carrier],defender=game.actors[game.controls[1]];
 for(const a of game.actors){a.x=-23;a.z=45;}
 Object.assign(qb,{x:14,z:game.line-10.1});
 Object.assign(defender,{x:14,z:game.line-12.9});
 room.players[0].input={z:-1};
 const now=room.startAt+300;
 for(const p of room.players)p.seen=now;
 tickRoom(room,now);
 assert(game.qbSlide);
 assert.equal(game.event,'QB SLIDE · FIRST DOWN');
 assert.equal(game.nextDown,1);
 assert.equal(game.statsByTeam[1].tackles,0);
 const guest=publicRoom(room,'b').match;
 assert.equal(guest.qbSlide,true);
 assert.equal(guest.actors[guest.carrier].z,game.nextLine);
});
