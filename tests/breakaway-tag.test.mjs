import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ABILITIES,CHESTS} from '../public/games/breakaway-tag/abilities.js';
import {buyAbility,equipAbility,equippedAbility,openChest,ownsAbility} from '../public/games/breakaway-tag/locker.js';
import {award,restoreWallet} from '../public/economy/rules.js';
import {transactWallet} from '../public/economy/wallet.js';
import {FIELD,canUseAbility,callRunner,chooseCrossing,createGame,tick} from '../public/games/breakaway-tag/rules.js';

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

test('J spins chain with no cooldown and still leave a window for a close tag',()=>{
 const g=createGame(1,()=>.2);
 start(g,'chicken',0);
 const [player,tagger]=g.actors;
 Object.assign(player,{x:0,z:0});
 Object.assign(tagger,{x:0,z:.7});
 runStep(g,{juke:true});
 assert(player.juke>0&&player.jukeCooldown===0);
 assert(!player.tagger);
 for(const chaser of g.actors.filter(actor=>actor.tagger))chaser.stun=3;
 runStep(g,{juke:true});
 assert(player.jukeQueued,'pressing J during a spin buffers another one');
 let restarted=false;
 for(let step=0;step<46;step++){
  const before=player.juke;
  runStep(g);
  if(player.juke>before)restarted=true;
 }
 assert(restarted&&player.juke>0,'the next spin begins without cooling down');
 player.juke=.06;
 tagger.stun=tagger.tagCooldown=0;
 Object.assign(tagger,{x:0,z:.7});
 runStep(g,{juke:true});
 assert(player.tagger,'a chaser can still land a well-timed tag');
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

function runnerGame(id){
 const g=createGame(1,()=>.2,id);
 start(g,'hero',0);
 for(const tagger of g.actors.filter(p=>p.tagger))Object.assign(tagger,{x:16,z:13});
 return g;
}
test('runner abilities activate once per crossing and their effects expire',()=>{
 const ghost=runnerGame('invisibility');
 assert(canUseAbility(ghost));
 Object.assign(ghost.actors[0],{x:0,z:0});
 const tagger=ghost.actors[1];Object.assign(tagger,{x:0,z:.55});
 runStep(ghost,{ability:true});
 assert(ghost.effects.ghost>3.9);
 assert(!canUseAbility(ghost));
 assert.equal(tagger.z,.55,'taggers lose track of an invisible runner');
 assert(!ghost.actors[0].tagger);
 ghost.effects.ghost=.001;
 runStep(ghost,{ability:true});
 assert(ghost.actors[0].tagger,'the tagger can see the runner after the ability wears off');

 const freeze=runnerGame('freeze-tag');
 runStep(freeze,{ability:true});
 assert(canUseAbility(freeze),'missing does not spend the charge');
 Object.assign(freeze.actors[1],{x:freeze.actors[0].x,z:freeze.actors[0].z+4});
 runStep(freeze,{ability:true});
 assert(freeze.actors[1].freeze>=1.99);
 assert.equal(freeze.actors[2].freeze,0);
 const all=runnerGame('time-freeze');
 runStep(all,{ability:true});
 assert(all.actors.filter(actor=>actor.tagger).every(actor=>actor.freeze>=2.99));

 const phase=runnerGame('phase-run');
 Object.assign(phase.actors[0],{x:0,z:0});
 Object.assign(phase.actors[1],{x:0,z:.6,reach:.18});
 runStep(phase,{ability:true});
 assert(phase.effects.phase>2);
 assert(!phase.actors[0].tagger);
 assert.equal(runnerGame('overtime').timer,17);
 assert.equal(runnerGame('spin-shoes').actors[0].spinDuration,.32);
});
test('one and two shields block separate tags before a runner is converted',()=>{
 for(const [id,charges] of [['tag-shield',1],['double-shield',2]]){
  const g=runnerGame(id),[player,tagger]=g.actors;
  Object.assign(player,{x:0,z:0});
  for(let count=charges;count>0;count--){
   Object.assign(tagger,{x:0,z:.6,tagCooldown:0,reach:0});
   runStep(g);
   assert(!player.tagger);assert.equal(g.effects.shield,count-1);
   assert.equal(tagger.tags,0);assert(g.effects.guard>0);
   runStep(g);assert.equal(g.effects.shield,count-1,'contact during the grace window is ignored');
   g.effects.guard=0;
  }
  tagger.tagCooldown=0;
  runStep(g);assert(player.tagger);
 }
});
test('the movement and tagger equipment changes the move it describes',()=>{
 const base=runnerGame(),step=runnerGame('quick-step'),sprint=runnerGame('long-sprint');
 for(const g of [base,step,sprint])runStep(g,{z:-1,ability:true});
 assert(sprint.actors[0].moving>step.actors[0].moving&&step.actors[0].moving>base.actors[0].moving);
 const dash=runnerGame('side-dash'),x=dash.actors[0].x;
 runStep(dash,{x:1,ability:true});assert(dash.actors[0].x<x-3.9);
 const surge=runnerGame('late-surge');surge.timer=4.99;runStep(surge,{z:-1});assert(surge.actors[0].moving>10);
 const head=runnerGame('head-start');assert(Math.abs(head.actors[0].z-runnerGame().actors[0].z-1.5)<1e-8);
 const lives=['long-reach','tag-rush'];
 for(const id of lives){
  const g=createGame(0,()=>.2,id);start(g,'chicken',1);
  const [me,runner,cpu]=g.actors;
  Object.assign(me,{x:0,z:0});Object.assign(runner,{x:id==='long-reach'?1.81:.6,z:0});
  cpu.stun=2;
  runStep(g,{tag:true});assert(runner.tagger);
  if(id==='tag-rush'){runStep(g,{z:-1});assert(me.moving>10);}
 }
});
test('all 15 abilities use ascending prices and the shared wallet persists unlocks and loadouts',async()=>{
 assert.equal(ABILITIES.length,15);
 assert.equal(new Set(ABILITIES.map(a=>a.id)).size,15);
 ABILITIES.forEach((ability,index)=>{if(index)assert(ability.price>ABILITIES[index-1].price);});
 assert.equal(CHESTS.length,3);
 const wallet=restoreWallet({version:1,balance:100,earned:100,spent:0});
 assert(!equipAbility(wallet,'invisibility').ok);
 const starter=openChest(wallet,'bronze',()=>0);
 assert.equal(starter.ability.id,'quick-step');assert.equal(equippedAbility(wallet).id,'quick-step');
 assert.equal(openChest(wallet,'bronze').reason,'opened');
 assert.equal(openChest(wallet,'silver').reason,'locked');
 award(wallet,{game:'breakaway-tag',event:'cross',run:'first',progress:12});
 assert.equal(openChest(wallet,'silver',()=>0).ability.id,'late-surge');
 assert.equal(equippedAbility(wallet).id,'quick-step');
 assert.equal(openChest(wallet,'gold').reason,'locked');
 assert(buyAbility(wallet,'invisibility').ok);
 assert.equal(wallet.balance,48);
 assert(buyAbility(wallet,'invisibility').ok);assert.equal(wallet.balance,48);
 assert.equal(buyAbility(wallet,'time-freeze').reason,'insufficient');
 const restored=restoreWallet(JSON.parse(JSON.stringify(wallet)));
 assert.equal(equippedAbility(restored).id,'invisibility');
 assert(ownsAbility(restored,'quick-step'));
 assert.equal(openChest(restored,'silver').reason,'opened');
 assert(equipAbility(restored,null).ok);assert.equal(equippedAbility(restored),null);
 award(restored,{game:'breakaway-tag',event:'cross',run:'first',progress:40});
 assert.equal(openChest(restored,'gold',()=>0).ability.id,'overtime');

 const records=new Map(),storage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
 const options={storage,locks:null,notify:()=>{}};
 const both=await Promise.all([0,1].map(()=>transactWallet(w=>openChest(w,'bronze',()=>.5),options)));
 assert.equal(both.filter(r=>r.ok).length,1,'two chest opens cannot award two abilities');
});

test('the practice field uses match movement and each booth can be reached on foot',async()=>{
 const {createTrainingField,stationNear,STATIONS,walkTrainingField}=await import('../public/games/breakaway-tag/lobby-field.js');
 const field=createTrainingField(),player=field.actors[0];
 assert.equal(field.actors.length,1);
 assert.equal(stationNear(player),null);
 const walk=(input,frames)=>{for(let i=0;i<frames;i++)walkTrainingField(field,input,1/90);};
 walk({z:-1},142);
 assert.equal(stationNear(player).id,'play');
 walk({z:-1},400);
 assert.equal(player.z,FIELD.end);
 assert.equal(stationNear(player),null);
 for(const [id,x] of [['shop',-1],['chests',1]]){
  Object.assign(player,{x:0,z:-20});
  walk({x,z:-1,juke:true},92);
  assert.equal(stationNear(player)?.id,id);
  assert(player.juke>0);
  const station=STATIONS.find(s=>s.id===id);
  Object.assign(player,{x:station.x,z:station.z-2});
  walk({z:-1},100);
  assert(player.z<station.z-1,'the stand has a solid counter');
  assert.equal(stationNear(player)?.id,id);
 }
});
