import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FIELD,callRunner,chooseCrossing,createGame,tick} from '../public/games/breakaway-tag/rules.js';

function start(g,choice,id){
 assert(callRunner(g,id));
 assert(chooseCrossing(g,choice));
 tick(g,{},2);
 assert.equal(g.phase,'crossing');
}
const runStep=(g,input={})=>tick(g,input,1/90);

test('each lead tagger choice starts with two taggers and seventeen runners',()=>{
 for(let i=0;i<19;i++){
  const g=createGame(i,()=>.5);
  assert.equal(g.lead,i);
  assert(g.actors[i].tagger);
  assert.equal(g.actors.filter(p=>p.tagger).length,2);
  assert.equal(g.actors.filter(p=>!p.tagger).length,17);
  assert(!callRunner(g,i));
  tick(g,{},1);
  if(i===0)assert.equal(g.phase,'pick','a human lead waits for a selection');
  else assert.equal(g.called,0,'a CPU lead calls the human first');
 }
});

test('the Hero crosses alone before the other runners, and the next round reverses direction',()=>{
 const g=createGame(1,()=>.5);
 start(g,'hero',0);
 assert.deepEqual(g.actors.filter(p=>p.status==='running').map(p=>p.id),[0]);
 assert(g.actors.filter(p=>p.status==='waiting').every(p=>p.z<-FIELD.line));
 const hero=g.actors[0];
 hero.z=FIELD.line-.1;
 runStep(g,{z:-1});
 runStep(g,{z:-1});
 assert.equal(hero.status,'safe');
 assert.equal(hero.crossings,1);
 assert.equal(g.phase,'countdown');
 assert.equal(g.stage,'group');
 assert.equal(g.actors.filter(p=>p.status==='running').length,16);
 tick(g,{},2);
 for(const p of g.actors.filter(p=>p.status==='running'))p.z=FIELD.line-.01;
 runStep(g);
 assert.equal(g.phase,'break');
 tick(g,{},3);
 assert.equal(g.round,2);
 assert.equal(g.direction,-1);
 assert(hero.z>FIELD.line);
});

test('Chicken sends the called runner and all other runners off together',()=>{
 const g=createGame(1,()=>.5);
 start(g,'chicken',0);
 assert.equal(g.stage,'group');
 assert.equal(g.actors.filter(p=>p.status==='running').length,17);
});

test('T requires touch range and never tags a waiting or safe runner',()=>{
 const g=createGame(0,()=>.2);
 start(g,'chicken',1);
 const [player,target,botTagger]=g.actors;
 botTagger.stun=2;
 Object.assign(player,{x:0,z:0});
 Object.assign(target,{x:2.2,z:0});
 runStep(g,{tag:true});
 assert(!target.tagger);
 player.reach=player.tagCooldown=0;
 Object.assign(target,{x:.8,z:0});
 runStep(g);
 assert(!target.tagger,'touch without T is insufficient');
 runStep(g,{tag:true});
 assert(target.tagger);
 assert.equal(player.tags,1);
 const waiting=g.actors[3];
 Object.assign(waiting,{status:'safe',x:0,z:0});
 player.reach=player.tagCooldown=0;
 runStep(g,{tag:true});
 assert(!waiting.tagger);
});

test('the J spin evades a close tag, then a tagged runner can tag for the other team',()=>{
 const g=createGame(1,()=>.2);
 start(g,'chicken',0);
 const [player,tagger]=g.actors;
 Object.assign(player,{x:0,z:0});
 Object.assign(tagger,{x:0,z:.7});
 runStep(g,{juke:true});
 assert(player.juke>0&&player.jukeCooldown>0);
 assert(!player.tagger);
 player.juke=0;
 runStep(g,{juke:true});
 assert.equal(player.juke,0,'juke cannot be repeated during cooldown');
 assert(player.tagger);
 assert.equal(tagger.tags,1);
 player.stun=0;
 const other=g.actors[3];
 Object.assign(player,{x:12,z:0});
 Object.assign(other,{x:12,z:.3});
 runStep(g,{tag:true});
 assert(other.tagger);
 assert.equal(player.tags,1);
});

test('a last safe runner wins, or the taggers win after catching the field',()=>{
 for(const success of [true,false]){
  const g=createGame(1,()=>.2);
  start(g,'chicken',0);
  const player=g.actors[0];
  for(const other of g.actors.slice(1)){
   other.tagger=true;other.status='tagger';other.stun=1;
  }
  if(success){
   player.z=FIELD.line-.02;
   runStep(g,{z:-1});
  }else{
   const tagger=g.actors[1];
   Object.assign(tagger,{x:0,z:.6,stun:0});
   Object.assign(player,{x:0,z:0});
   runStep(g);
  }
  assert.equal(g.phase,'finished');
  assert.equal(g.winner,success?0:null);
 }
});

test('forward aims at the opposite end and right stays on the camera’s right after switching sides',()=>{
 const g=createGame(1,()=>.5);
 for(const direction of [1,-1]){
  g.phase='pick';
  g.direction=direction;
  start(g,'hero',0);
  const player=g.actors[0];
  const {x,z}=player;
  runStep(g,{x:1,z:-1});
  assert((player.x-x)*direction<0);
  assert((player.z-z)*direction>0);
  player.status='waiting';
 }
});
