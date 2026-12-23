import assert from 'node:assert/strict';
import {fresh,spot,exit,guards,quiz,bell,path,tick,distance} from '../public/games/school-trouble/rules.js';
const p=fresh();
function go(target){
 p.route=path(p,target);
 for(let n=0;n<450&&p.route.length&&!p.won;n++)tick(p,1/60,0,0);
 assert.ok(distance(p,target)<(p.won?37:7))
}
for(const i of [0,3,4,1,2,5]){
 while(p.cool>0)tick(p,1/60,0,0);
 assert(bell(p));assert(!bell(p));
 go(spot(i));
 for(let j=0;j<10;j++){
  const q=quiz(i,()=>j/10);
  assert.equal(new Set(q.choices).size,3);assert(q.choices.includes(q.answer))
 }
 p.keys.push(i)
}
go(exit);assert(p.won);
const q=fresh();Object.assign(q,exit,{shield:2});tick(q,.02,0,0);assert(!q.won);
Object.assign(q,guards(q)[0],{shield:0});assert.equal(tick(q,.02,0,0),'caught');assert.equal(q.lives,2)
// A light push cancels tap-to-walk and moves at half speed. Release stops immediately.
const manual=fresh();
manual.route=path(manual,spot(3));
tick(manual,.04,.5,0);
assert.equal(manual.route.length,0);
assert.equal(manual.x,184.5);
tick(manual,.04,0,0);
assert.equal(manual.x,184.5);
tick(manual,.04,1,1);
assert.ok(Math.abs(Math.hypot(manual.x-184.5,manual.y-170)-9)<1e-6);
