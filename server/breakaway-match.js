import {validateLook} from '../public/avatar/catalog.js';
import {NAMES,callRunner,chooseCrossing,createGame,tick} from '../public/games/breakaway-tag/rules.js';
import {createTrainingField,walkTrainingField} from '../public/games/breakaway-tag/lobby-field.js';
import {abilityById} from '../public/games/breakaway-tag/abilities.js';

const ACTIONS=new Set(['juke','tag','ability']);
function randomFor(room){
 return ()=>{
  room.seed=(Math.imul(room.seed,1664525)+1013904223)>>>0;
  return room.seed/4294967296;
 };
}

export function prepareBreakawayRoom(room){
 room.match=createTrainingField(room.players.map(p=>p.name));
 room.seed=crypto.getRandomValues(new Uint32Array(1))[0];
}

export function readyBreakaway(room,player,config,now){
 if(room.status!=='waiting'||player.ready)return;
 const lead=config?.lead;
 player.config={ability:abilityById(config?.ability)?.id??null,lead:Number.isInteger(lead)&&NAMES[lead]?lead:2,
  look:config?.look&&typeof config.look==='object'&&!Array.isArray(config.look)?validateLook(config.look):null};
 player.ready=true;
 if(!room.players.every(p=>p.ready))return;
 room.match=createGame(room.players[0].config.lead,randomFor(room),null,
  room.players.map(p=>p.name),room.players.map(p=>p.config.ability));
 for(const p of room.players){p.input={};p.actions={};}
 room.startAt=now+3200;
 room.updatedAt=now;
 room.status='countdown';
}

export function advanceBreakaway(room,now){
 const waiting=room.status==='waiting';
 if(!waiting&&now<room.startAt){room.updatedAt=now;return;}
 if(!waiting)room.status='playing';
 const elapsed=Math.max(0,Math.min(.20,(now-Math.max(room.updatedAt,room.startAt))/1000));
 room.updatedAt=now;
 if(!elapsed)return;
 const steps=Math.ceil(elapsed*90),dt=elapsed/steps;
 const game=room.match;
 if(!waiting)game.random=randomFor(room);
 const inputs=room.players.map(p=>now-p.seen<1300?p.input||{}:{});
 for(let i=0;i<steps;i++){
  if(waiting){
   inputs.forEach((input,seat)=>walkTrainingField(game,input,dt,seat));
  }else{
   tick(game,seat=>i===0?{...inputs[seat],...room.players[seat].actions}:inputs[seat],dt);
   if(i===0)for(const p of room.players)p.actions={};
   room.time+=dt;
   if(game.phase==='finished'){room.status='finished';break;}
  }
 }
}

export function breakawayAction(room,seat,type,args){
 if(room.status!=='playing')return;
 const game=room.match;
 if(type==='call'&&game.lead===seat)callRunner(game,args.runner);
 if(type==='choose'&&game.called===seat)chooseCrossing(game,args.choice);
 if(game.phase==='crossing'&&ACTIONS.has(type)){
  const player=room.players[seat];
  player.actions??={};player.actions[type]=true;
 }
}

export function breakawayView(game,seat){
 const mine=game.actors[seat];
 const {actors,...field}=game;
 delete field.random;
 return {...field,actors:actors.map(({notice,boldness,speed,...actor})=>{
  if(actor.id===seat)return {...actor,notice};
  // An invisible runner stays visible to teammates, but their active position is private to them.
  if(mine?.tagger&&actor.effects?.ghost>0)return {...actor,x:0,z:0,occluded:true};
  return actor;
 })};
}

export function breakawayCrossings(room,seat){
 return room.match?.actors[seat]?.crossings||0;
}
