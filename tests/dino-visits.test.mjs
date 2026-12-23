import assert from 'node:assert/strict';
import test from 'node:test';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import {handleSocial} from '../server/social.js';

const origin='https://arcade.test';
const profile=name=>({id:crypto.randomUUID(),name,color:'#c0f16b'});

async function setup(){
 const {db,sqlite}=fantasyDatabase(),players=['Archer','Rin','Tess','Nova','Outsider'].map(profile);
 const call=async(player,path,body)=>{
  const response=await handleSocial(new Request(origin+'/api/social/'+path,{
   method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json','oai-authenticated-user-id':player.id},
   ...(body?{body:JSON.stringify(body)}:{})
  }),db);
  return {...await response.json(),http:response.status};
 };
 for(const player of players)assert.equal((await call(player,'profile',{name:player.name})).http,200);
 for(const friend of players.slice(1,4))
  sqlite.prepare('INSERT INTO social_friends (a,b,created) VALUES (?,?,?)').run(...[players[0].id,friend.id].sort(),Date.now());
 const invite=async friends=>call(players[0],'invite',{game:'jurassic-island',track:0,friends:friends.map(p=>p.id)});
 const respond=async(player,accept=true)=>{
  const {incoming}=await call(player,'state');
  return call(player,'respond',{invite:incoming[0].id,accept});
 };
 return {sqlite,db,players,call,invite,respond};
}

test('a private group can tour four distinct parks without sharing save data',async()=>{
 const {sqlite,players:[host,a,b,c,other],call,invite,respond}=await setup();
 try{
  assert.equal((await invite([other])).http,403);
  const party=(await invite([a,b,c])).outgoing[0].party;
  await respond(a);await respond(b);
  assert.equal((await respond(c)).roomId,party);
  const path='room/'+party;
  const send=(p,id,seq,input)=>call(p,path,{action:'input',clientId:id,seq,input});
  const ids=Array.from({length:4},()=>crypto.randomUUID());
  assert.equal((await send(other,crypto.randomUUID(),1,{})).http,403);
  const input={walking:true,host:0,x:0,z:10,yaw:0,cash:400000};
  for(const [seat,player] of [host,a,b,c].entries()){
   assert.equal((await call(player,'state')).activeRoom,party);
   const view=await send(player,ids[seat],1,{...input,levels:Array(10).fill(seat)});
   assert.equal(view.http,200);
  }
  // Invitations with the same timestamp are sorted by invitation ID.
  const view=await send(a,ids[1],2,{...input,host:2,x:3,levels:Array(10).fill(1)});
  assert.deepEqual(view.match.actors.map(p=>p.levels[0]).sort(),[0,1,2,3]);
  assert.equal(view.match.actors[view.seat].levels[0],1);
  assert.equal(view.match.actors[view.seat].host,2);
  assert(view.match.actors.every(p=>p.online&&!('cash' in p)));
  const bad=await send(c,ids[3],2,{...input,levels:Array(10).fill(100),host:8});
  assert.equal(bad.match.actors[bad.seat].levels[0],3);
  await call(a,path,{action:'leave',clientId:ids[1]});
  const after=await send(host,ids[0],2,{...input,levels:Array(10).fill(0)});
  assert.equal(after.match.actors[view.seat].online,false);
  assert.equal(after.status,'playing');
 }finally{sqlite.close()}
});
