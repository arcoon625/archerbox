import {savedPrefix} from './device.js';
import {quickLobby} from './quick-play.js';
import {GAME as WILDLIFE} from '../public/games/wildlife-showdown/cards.js';
import {verifyWildlifeReady} from '../server/wildlife.js';
import {breakawayCrossings} from '../server/breakaway-match.js';
import {skylineCrossings} from '../server/skyline-match.js';
import {tickRoom,publicRoom,encodeRoom,isCoopAdventure} from '../server/matches.js';
import {applyRoomCommand} from '../server/room-commands.js';
import {recordFantasyResult} from '../server/fantasy.js';
import {fullGolfRound} from '../server/golf-match.js';
const terminal=room=>['finished','left'].includes(room.status);
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});

// One live coordinator per match. Game ticks never wait for a remote database.
export class MatchRoom {
 constructor(ctx,env){
  this.ctx=ctx;this.env=env;this.room=null;this.sockets=new Map();this.timer=null;this.savedAt=0;this.databaseAt=0;this.saving=null;this.retired=false;
  this.initialized=ctx.blockConcurrencyWhile(async()=>{this.room=await ctx.storage.get('room')||null;this.retired=!!(await ctx.storage.get('retired'));});
 }
 async load(id){
  await this.initialized;
  if(this.retired)throw Object.assign(new Error('This match ended when a player restarted.'),{status:410});
  if(!this.room&&(id.startsWith('00000000-0000-f000-8000-')||id.startsWith(savedPrefix)))throw Object.assign(Error('Quick Play room expired.'),{status:404});
  if(!this.room){
   this.loading??=(async()=>{const row=await this.env.DB.prepare('SELECT data FROM social_rooms WHERE id=?').bind(id).first();if(!row)throw Object.assign(new Error('This match could not be found.'),{status:404});this.room=JSON.parse(row.data);})();
   try{await this.loading}catch(error){this.loading=null;throw error;}
  }
  if(this.room.id!==id)throw Object.assign(new Error('Wrong match.'),{status:403});
 }
 view(user,connection,ack){return {...publicRoom(this.room,user,connection),...(ack===undefined?{}:{ack}),transport:'live'};}
 async persist(force=false){
  if(this.retired||!this.room)return;
  const now=Date.now(),adventure=isCoopAdventure(this.room.game)||['monster-world','dogs-v-skeletons','megacolor-hider'].includes(this.room.game);
  if(!force&&now-this.savedAt<(adventure?5000:1000))return;
  if(this.saving)return force?this.saving.then(()=>this.persist(true)):this.saving;
  this.savedAt=now;
  const snapshot=encodeRoom(this.room),room=JSON.parse(snapshot),toDatabase=force||now-this.databaseAt>=(adventure?30000:5000);
  this.saving=(async()=>{
   await this.ctx.storage.put('room',room);
   if(toDatabase&&!room.quick){await this.env.DB.prepare('UPDATE social_rooms SET data=?,version=version+1,updated=? WHERE id=?').bind(snapshot,now,room.id).run();this.databaseAt=now;await recordFantasyResult(this.env.DB,room);}
  })().catch(error=>{this.savedAt=0;console.error('Match checkpoint failed:',error);}).finally(()=>{this.saving=null;});
  return this.saving;
 }
 checkpoint(force=false){this.ctx.waitUntil(this.persist(force));}
 sendSnapshot(socket,client,ack){
  const data=this.view(client.user,client.connection,ack);
  client.staticFields??=new Map();
  // Team rosters and loadouts are large but usually unchanged. Send them once
  // per connection; always send fresh actors so hidden positions cannot linger.
  for(const [key,object,field]of [['players',data,'players'],...['teamRosters','teamNames','offenseNumbers','board','boards'].map(field=>['match.'+field,data.match,field])]){
   if(!object||object[field]===undefined)continue;
   const value=JSON.stringify(object[field]);
   if(client.staticFields.get(key)===value){delete object[field];data.patch=true;}else client.staticFields.set(key,value);
  }
  socket.send(JSON.stringify(data));
 }
 broadcast(){
  for(const [socket,client]of this.sockets){
   try{this.sendSnapshot(socket,client);}catch{this.sockets.delete(socket);}
  }
 }
 start(){
  if(this.retired||!this.room||this.timer||!this.sockets.size||terminal(this.room))return;
  this.timer=setInterval(()=>{
   try{const status=this.room.status;tickRoom(this.room,Date.now());this.broadcast();this.checkpoint(terminal(this.room)||this.room.game==='fruit-seas'&&status!==this.room.status);if(terminal(this.room)||!this.sockets.size)this.stop();}
   catch(error){console.error('Match tick failed:',error);}
  },[WILDLIFE,'alpine-archery','build-battle'].includes(this.room.game)?250:isCoopAdventure(this.room.game)||['obstacle-rush','school-trouble','jurassic-island','riverbank-fishing'].includes(this.room.game)?100:50);
 }
 stop(){if(this.timer)clearInterval(this.timer);this.timer=null;}
 disconnect(socket){this.sockets.delete(socket);if(this.retired)return;if(!this.sockets.size){this.stop();this.checkpoint(true);}}
 command(user,body,respond=true){
  if(this.retired)throw Object.assign(new Error('This match has ended.'),{status:410});
  const status=this.room.status;
  tickRoom(this.room,Date.now());
  const connection=applyRoomCommand(this.room,user,body,Date.now());
  const turnAction=[WILDLIFE,'alpine-archery','build-battle'].includes(this.room.game)&&['ready','event'].includes(body.action);
  this.checkpoint(terminal(this.room)||turnAction||this.room.game==='fruit-seas'&&(body.action==='leave'||status!==this.room.status)||['build-battle','shark-attack','dodgeball-arena','skyline-chase','riverbank-fishing','obstacle-rush','school-trouble','jurassic-island','dogs-v-skeletons','monster-world','megacolor-hider'].includes(this.room.game)&&body.action==='leave');
  return respond?this.view(user,connection,body.requestId):null;
 }
 async forgetPlayer(id,user){
  await this.initialized;if(this.retired)return;
  const owner=await this.env.DB.prepare('SELECT data FROM social_rooms WHERE id=?').bind(id).first();
  if(!owner&&!this.room)return;
  if(!(owner?JSON.parse(owner.data):this.room)?.players?.some(p=>p.id===user))throw Object.assign(new Error('This match belongs to other players.'),{status:403});
  this.retired=true;this.stop();if(this.loading)try{await this.loading}catch{}if(this.saving)await this.saving;
  for(const socket of this.sockets.keys())try{socket.close(1000,'A player restarted their profile.')}catch{}
  this.sockets.clear();this.room=null;this.loading=null;
  await this.ctx.storage.deleteAll();await this.ctx.storage.put('retired',true);
 }
 async alarm(){
  await this.initialized;
  const lobby=await this.ctx.storage.get('quick');
  if(!lobby||lobby.expires>Date.now())return;
  this.retired=true;this.stop();
  for(const socket of this.sockets.keys())try{socket.close(1000,'Quick Play expired.')}catch{}
  this.sockets.clear();
  if(this.saving)await this.saving;
  this.room=null;
  await this.ctx.storage.deleteAll();
 }
 async fetch(request){
  try{
   const url=new URL(request.url);
   if(url.pathname==="/_quick")return await quickLobby(this,request);
   // This service-binding route is never routed from the public Worker.
   const forgotten=url.pathname.match(/^\/_restart\/([a-f0-9-]{36})$/);
   if(forgotten&&request.method==='POST'){const user=request.headers.get('oai-authenticated-user-id');if(!user)return json({error:'Player required.'},401);await this.forgetPlayer(forgotten[1],user);return json({forgotten:true});}
   const match=url.pathname.match(/^\/api\/social\/room\/([a-f0-9-]{36})(?:\/(?:connect|score))?$/),user=request.headers.get('oai-authenticated-user-id');
   if(!match||!user)return json({error:'Open this match from your player profile.'},401);
   await this.load(match[1]);
   if(!this.room.players.some(p=>p.id===user))return json({error:'This match belongs to other players.'},403);
   if(url.pathname.endsWith('/score')&&request.method==='GET'){
    const seat=this.room.players.findIndex(p=>p.id===user);
    return json({game:this.room.game||'turbo-kart-racing',...(this.room.game==='mini-golf'?{fullGolfRound:fullGolfRound(this.room)}:{}),...(this.room.game==='breakaway-tag'?{crossings:breakawayCrossings(this.room,seat)}:{}),...(this.room.game==='skyline-chase'?{crossings:skylineCrossings(this.room,seat)}:{}),...(this.room.game==='megacolor-hider'?{camouflage:this.room.players[seat].score}:{}),kills:this.room.game==='monster-world'?this.room.match.team[seat].credit:this.room.game==='dogs-v-skeletons'?this.room.match.team[seat].kills:this.room.match?.actors?.find(a=>a.seat===seat&&a.human)?.kills||0});
   }
   if(request.headers.get('Upgrade')?.toLowerCase()==='websocket'){
    if(request.headers.get('Origin')!==url.origin)return json({error:'Open this match from Archerbox.'},403);
    const connection=url.searchParams.get('clientId');
    if(!/^[a-f0-9-]{36}$/.test(connection||''))return json({error:'Invalid player connection.'},400);
    // Limit duplicate/abandoned tabs without changing who owns the controls.
    if(this.sockets.size>=8)return json({error:'Close other tabs for this match.'},429);
    const pair=new WebSocketPair(),client=pair[0],socket=pair[1];socket.accept();
    const state={user,connection,window:Date.now(),messages:0};this.sockets.set(socket,state);
    socket.addEventListener('message',async message=>{
     let body;
     try{
      if(typeof message.data!=='string'||message.data.length>4096)throw Error('Match message is too large.');
      const now=Date.now();if(now-state.window>1000){state.window=now;state.messages=0;}if(++state.messages>80)throw Error('Too many match messages.');
      body=JSON.parse(message.data);
      // A socket's player and tab identity come only from its authenticated handshake.
      body.clientId=connection;
      if(this.room.game===WILDLIFE&&body.action==='ready')body=await verifyWildlifeReady(this.env.DB,this.room.game,user,body);
      this.command(user,body,false);
      if(body.action!=='input'){this.sendSnapshot(socket,state,body.requestId);this.broadcast();}
     }catch(error){socket.send(JSON.stringify({error:error.message,ack:body?.requestId}));}
    });
    socket.addEventListener('close',()=>this.disconnect(socket));socket.addEventListener('error',()=>this.disconnect(socket));
    this.sendSnapshot(socket,state);this.start();
    return new Response(null,{status:101,webSocket:client});
   }
   if(request.method!=='POST')return json({error:'Use a live connection or POST.'},405);
   if(request.headers.get('Origin')!==url.origin)return json({error:'Open this match from Archerbox.'},403);
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Send JSON.'},415);
   const raw=await request.text();if(raw.length>4096)return json({error:'Match message is too large.'},413);
   const body=JSON.parse(raw);
   return json(this.command(user,this.room.game===WILDLIFE?await verifyWildlifeReady(this.env.DB,this.room.game,user,body):body));
  }catch(error){return json({error:error.message||'Could not connect to the match.'},error.status||400);}
 }
}
