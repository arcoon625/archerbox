import assert from 'node:assert/strict';
import test from 'node:test';

import {DIFFICULTIES,createGame,snap,step} from '../public/games/touchdown-rush/rules.js';
import {TEAMS} from '../public/games/touchdown-rush/teams.js';
import {createSeason,currentFixture,restoreSeason} from '../public/games/touchdown-rush/seasons.js';
import {makeRoom,readyPlayer,tickRoom,encodeRoom,publicRoom} from '../server/matches.js';

test('all six football difficulties change the actual time to sack a stationary quarterback',()=>{
 const levels=Object.keys(DIFFICULTIES);
 assert.deepEqual(levels,['beginner','rookie','varsity','pro','allstar','legend']);
 const sackTimes=levels.map(difficulty=>{
  const g=createGame(difficulty,{playerTraits:false,injuries:false,weather:{kind:'clear'}});
  assert.equal(g.difficulty,difficulty);
  assert(snap(g,'deep'));
  while(g.phase==='live'&&g.playTime<8)step(g,{},1/120);
  assert.equal(g.event,'SACKED!',difficulty);
  return g.playTime;
 });
 for(let i=1;i<sackTimes.length;i++)assert(sackTimes[i]<sackTimes[i-1],levels[i]);
 assert.equal(createGame('__proto__').difficulty,'pro');
});

test('each new difficulty survives saving a season and resuming a fixture',()=>{
 for(const level of Object.keys(DIFFICULTIES)){
  const season=createSeason(TEAMS,'dallas-cowboys',{seed:21,difficulty:level});
  const fixture=currentFixture(season);
  const match=createGame(level);
  snap(match,'run');step(match,{z:-1},1/120);
  season.inProgress={fixtureId:fixture.id,game:match};
  const restored=restoreSeason(JSON.parse(JSON.stringify(season)),TEAMS);
  assert.equal(restored.difficulty,level);
  assert.equal(restored.inProgress.game.difficulty,level);
  assert.equal(currentFixture(restored).id,fixture.id);
 }
});

test('friend matches use the inviting player’s difficulty on both views',()=>{
 for(const level of ['beginner','varsity','legend','constructor']){
  const now=10000;
  const room=makeRoom(crypto.randomUUID(),{id:'a',name:'Archer'},{id:'b',name:'Nova'},0,now,'touchdown-rush');
  readyPlayer(room,'a',{difficulty:level},now);
  readyPlayer(room,'b',{difficulty:'rookie'},now);
  room.players.forEach(p=>p.seen=room.startAt);
  tickRoom(room,room.startAt);
  const restored=JSON.parse(encodeRoom(room));
  const expected=Object.hasOwn(DIFFICULTIES,level)?level:'pro';
  assert.equal(publicRoom(restored,'a').match.difficulty,expected);
  assert.equal(publicRoom(restored,'b').match.difficulty,expected);
 }
});
