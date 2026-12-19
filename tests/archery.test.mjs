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
