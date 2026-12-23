import assert from 'node:assert/strict';
import {fresh,step,center} from '../public/games/obstacle-rush/rules.js';
import {makeRoom,tickRoom,publicRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';
for(const hard of [0,1]){
 const p=fresh(hard);
 for(let i=0;i<20;i++){
  for(let trial=0;trial<100&&p.i===i&&!p.finish;trial++){
   p.elapsed+=.09;
   const falls=p.falls;
   for(let n=0;n<900&&p.i===i&&!p.finish&&falls===p.falls;n++){
    const {d,x,elapsed:t}=p;
    let side=0,jump=false;
    if([0,5,11,18].includes(i))jump=p.ground&&d>1.7&&d<3||p.grip==='rope'&&p.swing>1.25;
    if(i===18&&x<2.1)side=1;
    if(i===6)side=-x*4;
    if(i===7){
     side=(center(i,Math.min(14,d+.57),t+.1,hard)-x)*6;
     jump=p.ground&&d>4.6&&d<14&&(d-3)%4>1.7;
    }
    if(i===10)side=(2.85-x)*5;
    if(i===12)jump=n%24===0;
    if(i===13)jump=d>10.5;
    if(i===14)jump=d>2.3&&d<14;
    if(i===17)side=(center(i,Math.min(14,Math.max(3,d+.95)),t,hard)-x)*20;
    if(i===19)jump=d>=18;
    step(p,{f:1,side,jump},1/90)
   }
  }
  assert.ok(p.i>i||p.finish,'Failed '+hard+' '+JSON.stringify(p))
 }
}
const players=['a','b','c'].map(id=>({id,name:id,color:'red'}));
const room=makeRoom('race',players[0],players[1],1,100,'obstacle-rush','versus',[players[2]]);
for(const {id} of players)applyRoomCommand(room,id,{action:'input',clientId:crypto.randomUUID(),seq:1,input:{x:1,d:0}},200);
tickRoom(room,201);
assert.equal(room.startAt,4201);
assert.equal(publicRoom(room,'a').match.actors.length,3);
import {friendGame} from '../public/multiplayer/catalog.js';
import {arenas} from '../public/games/obstacle-rush/arenas.js';
assert.equal(arenas.length,6);
for(const [track,arena] of arenas.entries()){
 assert.equal(friendGame('obstacle-rush').arenas[track],arena.name);
 const match=makeRoom('arena',players[0],players[1],track,100,'obstacle-rush');
 assert.equal(publicRoom(match,'b').track,track);
}
