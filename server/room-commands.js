import {MEGA,megaInput} from './megacolor-match.js';
import {MONSTER,monsterInput} from './monster-match.js';
import {DOGS,dogsInput} from './dogs-match.js';
import {SCHOOL,schoolInput} from './school-escape.js';
import {DINO,parkInput} from './dino-visits.js';
import {riverInput} from './riverbank-match.js';
import {playRoomEmote} from './match-emotes.js';
import {readyPlayer,safeInput,event,FOREST_PRESENCE_MS,isCoopAdventure} from './matches.js';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function applyRoomCommand(room,user,body,now){
 const player=room.players.find(p=>p.id===user);
 if(!player)fail('This match belongs to other players.',403);
 if(!body||typeof body!=='object'||Array.isArray(body))fail('Invalid match message.');
 const connection=typeof body.clientId==='string'&&/^[a-f0-9-]{36}$/.test(body.clientId)?body.clientId:null;
 if(body.action!=='leave'&&!connection)fail('Reconnect to the match.');
 if(!['input','ready','claim','event','recover','emote','leave'].includes(body.action))fail('Unknown match action.');
 const river=room.game==='riverbank-fishing';
 const reconnecting=(isCoopAdventure(room.game)||['build-battle','shark-attack','dodgeball-arena','skyline-chase','obstacle-rush',SCHOOL,DINO,MONSTER,DOGS,MEGA].includes(room.game)||river)&&room.status==='playing'&&body.action==='input'&&now-player.seen>=FOREST_PRESENCE_MS;
 if(!player.connection||reconnecting||body.action==='claim'||(body.action==='ready'&&room.status==='waiting')){player.connection=connection;player.seq=-1;player.emoteSeq=0;}
 const controlling=player.connection===connection;
 if(controlling)player.seen=now;
 if(body.action==='leave'){
  // Unloading an old tab must not close the tab that now owns the controls.
  if((controlling||!connection)&&!['finished','left'].includes(room.status)){
   if(room.game==='fruit-seas'&&room.status==='playing'){
    player.away=true;player.connection=null;player.input={};player.seen=now;room.match.waiting=true;
   }else if(river){
    player.away=true;player.connection=null;player.riverAt=0;player.river.cast=null;
    if(room.players.every(p=>p.away)){room.status='left';room.message='Everyone left the river.';}
   }else if(['build-battle','shark-attack','dodgeball-arena','skyline-chase','obstacle-rush',SCHOOL,DINO,MONSTER,DOGS,MEGA].includes(room.game)){
    player.away=true;player.ready=false;player.connection=null;player.input={};player.actions={};
    if(room.players.every(p=>p.away)){room.status='left';room.message='Everyone left the match.';}
   }else{room.status='left';room.message=player.name+' left the match.';}
  }
  return connection;
 }
 if(!controlling)return connection;
 if(river){
  if(room.status!=='playing')return connection;
  if(body.action==='emote')playRoomEmote(room,player,body,now);
  if(Number.isSafeInteger(body.seq)&&body.seq>player.seq&&body.input&&typeof body.input==='object'){
   const pose=riverInput(body.input);
   if(pose){player.seq=body.seq;player.river=pose;player.riverAt=now;player.away=false;}
  }
  return connection;
 }
 if(body.action==='emote'){playRoomEmote(room,player,body,now);return connection;}
 if(room.game===MEGA){megaInput(room,player,body,now);return connection}
 if(room.game===MONSTER){monsterInput(room,player,body,now);return connection}
 if(room.game===DOGS){dogsInput(room,player,body,now);return connection}
 if(room.game===SCHOOL){schoolInput(room,player,body,now);return connection}
 if(room.game==='obstacle-rush'){
  if(room.status==='playing'&&Number.isSafeInteger(body.seq)&&body.seq>player.seq&&body.input&&!player.race?.finish){
   player.seq=body.seq;player.away=false;
   const value=(key,min,max)=>Math.min(max,Math.max(min,Number(body.input[key])||0));
   const i=Math.floor(value('i',0,19)),d=value('d',0,18);
   player.race={i,d,x:value('x',-4,4),y:value('y',-3,9),finish:i===19&&d===18&&body.input.finish&&room.startAt&&now>room.startAt?now:0};
  }
  return connection;
 }
 if(room.game===DINO){
  if(room.status==='playing'&&Number.isSafeInteger(body.seq)&&body.seq>player.seq&&body.input){
   player.seq=body.seq;parkInput(player,body.input,room.players.length,now);
  }
  return connection;
 }
 if(room.game==='fruit-seas'||['build-battle','shark-attack','dodgeball-arena','skyline-chase'].includes(room.game))player.away=false;
 if(Number.isSafeInteger(body.seq)&&body.seq>player.seq&&body.input){player.seq=body.seq;player.input=safeInput(body.input,room.game);}
 if(body.action==='ready')readyPlayer(room,user,room.game&&room.game!=='turbo-kart-racing'?body.config:body.kart,now);
 if(body.action==='recover'&&room.status==='racing'){
  const kart=room.racers.find(k=>k.playerId===user);if(kart&&!kart.finished){kart.lane=0;kart.heading=0;kart.speed=Math.min(kart.speed,7);kart.air=kart.vy=0;}
 }
 if(body.action==='event'&&Number.isSafeInteger(body.eventSeq)&&body.eventSeq>(player.eventSeq??-1)){
  player.eventSeq=body.eventSeq;event(room,room.players.indexOf(player),String(body.event||''),body.args&&typeof body.args==='object'?body.args:{},now);
 }
 return connection;
}
