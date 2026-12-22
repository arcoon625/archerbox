import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceCrewVoyage,createCrewVoyage,crewAction,crewVoyageView,ISLANDS} from '../public/games/fruit-seas/rules.js';
import {makeRoom,tickRoom,publicRoom,validGame,encodeRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';

function near(sailor,x,z){Object.assign(sailor,{x,z,y:0});}
test('two sailors move independently and defeat a shared enemy for both quests',()=>{
 const voyage=createCrewVoyage('crew'),[a,b]=voyage.crew;
 advanceCrewVoyage(voyage,[{x:-1},{x:1}],.3);
 assert(a.x<-74&&b.x>-70);
 for(const sailor of [a,b])near(sailor,-72,43);
 assert(crewAction(voyage,0,'accept'));
 assert(crewAction(voyage,1,'accept'));
 const e=voyage.enemies[0];
 near(a,e.x,e.z+1);
 near(b,e.x+2,e.z);
 assert(crewAction(voyage,0,'attack'));
 assert.equal(e.hp,36);
 assert(crewAction(voyage,1,'attack'));
 assert.equal(e.hp,18);
 a.attack=0;
 assert(crewAction(voyage,0,'attack'));
 assert.equal(e.hp,0);
 assert.equal(a.quest.count,1);
 assert.equal(b.quest.count,1);
 assert.equal(a.money,20);
 assert.equal(b.money,20);
 assert.equal(crewVoyageView(voyage,1).enemies[0].hp,0);
 assert.equal(crewVoyageView(voyage,1).actors[0].id,0);
 assert(crewVoyageView(voyage,0).events.every(e=>Number.isSafeInteger(e.id)));
});

test('distant or traveling sailors do not receive bounty, and shops and ferries verify proximity',()=>{
 const voyage=createCrewVoyage('crew'),[a,b]=voyage.crew;
 const e=voyage.enemies[0];
 e.hp=1;
 near(a,e.x,e.z+1);
 assert(!crewAction(voyage,0,'accept'));
 assert(crewAction(voyage,0,'attack'));
 assert.equal(b.money,0);
 near(a,-51,43);
 assert(!crewAction(voyage,0,'travel',{id:'town'}));
 a.level=10;
 assert(crewAction(voyage,0,'travel',{id:'town'}));
 assert.equal(b.island,'starter');
 assert.equal(crewVoyageView(voyage,0).enemies.length,6);
 assert(crewVoyageView(voyage,0).enemies.every(e=>e.island==='town'));
 a.money=2000;
 assert(!crewAction(voyage,0,'weapon',{id:'slingshot'}));
 near(a,-12,7);
 assert(crewAction(voyage,0,'weapon',{id:'slingshot'}));
 assert.deepEqual(b.owned,['cutlass']);
});

test('Time Stop freezes NPCs on the caster’s island while both players can move',()=>{
 const voyage=createCrewVoyage('crew'),[a,b]=voyage.crew;
 a.fruit='slow';a.fruits=['slow'];
 const e=voyage.enemies[0],other=voyage.enemies.at(-1);
 e.hp=other.hp=0;e.respawn=other.respawn=5;
 assert(crewAction(voyage,0,'power',{index:1}));
 const x=b.x;
 advanceCrewVoyage(voyage,[{}, {x:1}],.35);
 assert(b.x>x);
 assert.equal(e.respawn,5);
 assert(other.respawn<5);
 assert(crewVoyageView(voyage,1).freeze>9);
});

test('a room can be left, restored, and resumed with the same crew and quest progress',()=>{
 const id=crypto.randomUUID(),a=crypto.randomUUID(),b=crypto.randomUUID(),start=10000;
 let room=makeRoom(id,{id:'a',name:'Archer'},{id:'b',name:'Nova'},0,start,'fruit-seas');
 assert.equal(validGame('fruit-seas').arenas[0],ISLANDS.starter.name);
 assert.equal(room.variant,'coop');
 applyRoomCommand(room,'a',{action:'ready',clientId:a,config:{look:{head:'head-01'}}},start);
 applyRoomCommand(room,'b',{action:'ready',clientId:b},start);
 tickRoom(room,room.startAt);
 const progress=room.match.crew[0];
 progress.money=120;progress.quest={island:'starter',count:3};
 const away=room.startAt+500;
 applyRoomCommand(room,'a',{action:'leave',clientId:a},away);
 assert.equal(room.status,'playing');
 assert(room.match.waiting);
 assert.throws(()=>applyRoomCommand(room,'outsider',{action:'input',clientId:a},away),/other players/);
 room=JSON.parse(encodeRoom(room));
 const later=away+3600000,rejoin=crypto.randomUUID();
 tickRoom(room,later);
 applyRoomCommand(room,'a',{action:'input',clientId:rejoin,seq:1,input:{x:-1}},later);
 applyRoomCommand(room,'b',{action:'input',clientId:b,seq:1,input:{x:1}},later);
 tickRoom(room,later+10);
 assert(!room.match.waiting);
 const initial=room.match.crew[0].x;
 tickRoom(room,later+210);
 const view=publicRoom(room,'a',rejoin);
 assert(view.controlling);
 assert.equal(view.players[0].config.look.head,'head-01');
 assert.equal(view.match.money,120);
 assert.equal(view.match.quest.count,3);
 assert(view.match.x<initial);
});

test('friends can sail to Coral Cove at level five and share Black Ocean on Abyss Crown',()=>{
 const voyage=createCrewVoyage('outer');
 for(const [seat,sailor] of voyage.crew.entries()){
  near(sailor,-51,43);
  sailor.level=5;
  assert(crewAction(voyage,seat,'travel',{id:'coral'}));
  assert(!crewAction(voyage,seat,'travel',{id:'abyss'}));
  sailor.level=100;
  assert(crewAction(voyage,seat,'travel',{id:'abyss'}));
  near(sailor,160,147);
 }
 Object.assign(voyage.crew[0],{fruit:'abyss',fruits:['abyss']});
 assert(crewAction(voyage,0,'power',{index:1}));
 const view=crewVoyageView(voyage,1);
 assert.equal(view.areas[0].fruit,'abyss');
 assert.equal(view.enemies.length,6);
 assert(view.enemies.every(e=>e.name==='Abyss Warden'));
});
