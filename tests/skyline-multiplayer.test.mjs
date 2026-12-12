import assert from 'node:assert/strict';
import test from 'node:test';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import {handleSocial} from '../server/social.js';
import {makeRoom,publicRoom,tickRoom} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';
import {resetPlayer} from '../worker/reset-player.js';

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
 const invite=async friends=>call(players[0],'invite',{game:'skyline-chase',track:1,friends:friends.map(p=>p.id)});
 const respond=async(player,accept=true)=>{
  const {incoming}=await call(player,'state');
  return call(player,'respond',{invite:incoming[0].id,accept});
 };
 return {sqlite,db,players,call,invite,respond};
}

test('a group invite sends four authorized players into one city and cleans extra seats on a reset',async()=>{
 const {sqlite,db,players:[host,a,b,c,outsider],call,invite,respond}=await setup();
 try{
  assert.equal((await invite([a,a])).http,400);
  assert.equal((await invite([a,outsider])).http,403);
  const sent=await invite([a,b,c]);assert.equal(sent.http,200,sent.error);
  const party=sent.outgoing[0].party;
  assert.equal(new Set(sent.outgoing.map(i=>i.party)).size,1);
  assert.equal((await call(outsider,'skyline-party',{party})).http,410);
  assert.equal((await respond(a)).roomId,null);
  assert.equal((await call(a,'state')).cityWaiting,host.name);
  assert.equal((await respond(b)).roomId,null);
  const last=await respond(c);assert.equal(last.roomId,party);
  for(const player of [host,a,b,c]){
   const state=await call(player,'state');assert.equal(state.activeRoom,party);assert.equal(state.activeGame,'skyline-chase');
  }
  assert.equal((await call(outsider,'state')).activeRoom,null);
  assert.equal((await call(outsider,'room/'+party,{action:'input',clientId:crypto.randomUUID()})).http,403);
  const found=JSON.parse(sqlite.prepare('SELECT data FROM social_rooms WHERE id=?').get(party).data);
  assert.equal(found.track,1);assert.equal(found.players.length,4);
  const allowed=await call(c,'room/'+party,{action:'input',clientId:crypto.randomUUID(),seq:1,input:{}});
  assert.equal(allowed.http,200);assert.equal(allowed.players[allowed.seat].name,c.name);assert.equal(allowed.players.length,4);
  const retire=[];
  assert(await resetPlayer(db,c.id,{idFromName:id=>id,get(id){return {async fetch(){retire.push(id);return new Response(null,{status:200});}}}}));
  assert.deepEqual(retire,[party]);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM social_room_players').get().count,0);
  assert.equal((await call(host,'state')).activeRoom,null);
 }finally{sqlite.close();}
});

test('the host can open the city with accepted friends while pending invites close',async()=>{
 const {sqlite,players:[host,a,b,c],call,invite,respond}=await setup();
 try{
  const sent=await invite([a,b,c]);assert.equal(sent.http,200);
  const party=sent.outgoing[0].party;
  assert.equal((await call(host,'skyline-party',{party})).http,409);
  const pending=(await call(c,'state')).incoming[0].id;
  await respond(b,false);await respond(a);
  const opened=await call(host,'skyline-party',{party});assert.equal(opened.http,200,opened.error);
  assert.equal(opened.roomId,party);
  assert.equal((await call(a,'state')).activeRoom,party);
  assert.equal((await call(b,'state')).activeRoom,null);
  assert.equal((await call(c,'respond',{invite:pending,accept:true})).http,410);
  assert.equal((await call(c,'state')).activeRoom,null);
 }finally{sqlite.close();}
});

test('all seats control the same city and disconnected players become CPU-controlled',()=>{
 const people=['Archer','Rin','Tess','Nova'].map(profile),now=Date.now();
 const room=makeRoom(crypto.randomUUID(),people[0],people[1],1,now,'skyline-chase','versus',people.slice(2));
 const ids=people.map(()=>crypto.randomUUID());
 const command=(seat,body,t=now)=>applyRoomCommand(room,people[seat].id,{clientId:ids[seat],...body},t);
 for(let seat=0;seat<3;seat++)command(seat,{action:'ready',config:{role:seat<2?'hunter':'runner'}});
 assert.equal(room.status,'waiting');
 command(3,{action:'ready',config:{trait:2,role:'runner',look:{head:'head-11',skin:'#563d34',pet:'invalid-item'}}});
 const g=room.match;
 assert.equal(room.status,'playing');assert.equal(g.actors.filter(p=>p.human).length,4);
 assert.equal(g.actors.filter(p=>p.role==='hunter').length,2);
 assert.equal(g.actors.filter(p=>!p.human).length,10);
 assert.equal(g.map.theme.name,'Harbor Exchange');
 const t=now+2600;
 g.phase='crossing';g.timer=27;room.updatedAt=t;
 for(let seat=0;seat<4;seat++)command(seat,{action:'input',seq:1,input:{x:seat===3?1:0,z:0}},t);
 const x=g.actors[3].x,other=g.actors[2].x;
 assert.equal(publicRoom(room,people[3].id,ids[3]).seat,3);
 const outfit=publicRoom(room,people[1].id,ids[1]).players[3].config.look;
 assert.equal(outfit.head,'head-11');assert.equal(outfit.skin,'#563d34');assert.equal(outfit.pet,null);
 command(3,{action:'event',event:'jump',eventSeq:1,args:{}},t);
 tickRoom(room,t+100);
 assert(g.actors[3].x>x+.25);
 assert(g.actors[3].y>.2);
 assert.equal(g.actors[2].x,other);
 assert(g.actors.some(p=>!p.human&&Math.hypot(p.vx,p.vz)>0));
 command(3,{action:'leave'},t+130);
 Object.assign(g.actors[3],{z:-45,x:0,y:0});
 tickRoom(room,t+150);
 assert.equal(g.actors[3].state,'safe');
 assert.equal(g.actors[3].crossings,0,'CPU stand-ins cannot earn the player a crossing');
 assert.equal(room.status,'playing');
 const otherSeat=publicRoom(room,people[1].id,ids[1]);
 assert.equal(otherSeat.match.actors[3].online,false);
 assert.equal(otherSeat.match.actors[3].name,people[3].name);
 command(3,{action:'input',seq:2,input:{}},t+200);
 assert.equal(room.players[3].away,false);
});
