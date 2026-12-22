import {CARDS_BY_RARITY,CARD_BY_ID,PACK_BY_ID,OPPONENT_BY_ID} from './cards.js?v=fossils1';
export const MOVES=['strike','guard','signature'];
export const TEAM_SIZE=3;
export const SIGNATURE_CHARGE=2;
const seededPick=(pool,random)=>pool[Math.floor(random()*pool.length)];
const starter=['squirrel','raccoon','otter'];

export function freshClub(){
 return {cash:0,owned:{},team:[],wins:0,losses:0,lastPack:null,battle:null};
}
export function validTeam(team,owned){
 return Array.isArray(team)&&team.length===TEAM_SIZE&&new Set(team).size===TEAM_SIZE&&
  team.every(id=>typeof id==='string'&&CARD_BY_ID.has(id)&&(!owned||owned[id]>0));
}
export const coinPrice=pack=>Math.ceil(pack.cost/20);
export function openPack(club,id,random=Math.random,coins=false){
 const pack=PACK_BY_ID.get(id),free=id==='starter';
 if(!pack||free&&club.owned.squirrel>0||!free&&!club.owned.squirrel||(coins?free:club.cash<pack.cost))return false;
 const pulled=free?[...starter]:[];
 for(let i=pulled.length;i<pack.count;i++){
  let roll=random()*100,rarity=pack.first;
  for(const chance of pack.odds){if(roll<chance)break;roll-=chance;rarity++;}
  pulled.push(seededPick(CARDS_BY_RARITY[rarity],random).id);
 }
 if(!coins)club.cash-=pack.cost;
 if(free){club.cash+=32;club.team=[...starter];}
 for(const card of pulled)club.owned[card]=(club.owned[card]||0)+1;
 club.lastPack={id,cards:pulled};
 return true;
}
export function createBattle(teams,id,opponent=null){
 return {
  id,opponent,round:1,winner:null,log:[],picks:[null,null],deadline:0,reward:0,
  sides:teams.map(team=>({active:0,animals:team.map(cardId=>({id:cardId,hp:CARD_BY_ID.get(cardId).hp,charge:0}))}))
 };
}
export const activeAnimal=(battle,seat)=>battle.sides[seat].animals[battle.sides[seat].active];
export function canMove(battle,seat,move){
 return battle.winner===null&&MOVES.includes(move)&&!battle.picks[seat]&&
  (move!=='signature'||activeAnimal(battle,seat).charge>=SIGNATURE_CHARGE);
}
function impact(attacker,defender,action,reaction){
 if(action==='guard')return 0;
 const a=CARD_BY_ID.get(attacker.id),d=CARD_BY_ID.get(defender.id);
 let force=a.attack;
 const special=action==='signature'?a.special:null;
 if(action==='signature')force+=special?.bonus??(a.style==='strike'?15:11);
 if(special?.against===reaction)force+=special.extra;
 if(reaction==='guard')force=Math.round(force*(special?.guard??(a.style==='swift'&&action==='signature'?.61:.41)))-d.bonus;
 if(reaction==='signature'&&d.style==='guard')force-=4;
 return Math.max(2,force);
}
function resolveRound(battle){
 const [first,second]=[activeAnimal(battle,0),activeAnimal(battle,1)];
 const [left,right]=battle.picks;
 const dealt=[impact(first,second,left,right),impact(second,first,right,left)];
 [first,second].forEach((animal,seat)=>{
  animal.hp=Math.max(0,animal.hp-dealt[1-seat]);
  animal.charge=battle.picks[seat]==='signature'?0:Math.min(SIGNATURE_CHARGE,animal.charge+1);
 });
 const entry={round:battle.round,animals:[first.id,second.id],moves:[left,right],damage:dealt,fainted:[first.hp===0,second.hp===0]};
 battle.log=[entry,...battle.log].slice(0,6);
 for(const [seat,side] of battle.sides.entries()){
  if(side.animals[side.active].hp===0&&side.active<TEAM_SIZE-1)side.active++;
 }
 const remaining=battle.sides.map(side=>side.animals.some(animal=>animal.hp>0));
 if(!remaining[0]||!remaining[1])battle.winner=remaining[0]?0:remaining[1]?1:-1;
 // A defensive standoff ends after 36 turns using remaining health.
 if(battle.round>=36&&battle.winner===null){
  const health=battle.sides.map(side=>side.animals.reduce((sum,a)=>sum+a.hp,0));
  battle.winner=health[0]===health[1]?-1:health[0]>health[1]?0:1;
 }
 battle.round++;battle.picks=[null,null];
}
export function selectMove(battle,seat,move,round){
 if(round!==battle.round||!canMove(battle,seat,move))return false;
 battle.picks[seat]=move;
 if(battle.picks.every(Boolean))resolveRound(battle);
 return true;
}
export function pickBotMove(battle,level,random=Math.random){
 const me=activeAnimal(battle,1),opponent=activeAnimal(battle,0),roll=random();
 if(me.charge>=SIGNATURE_CHARGE&&roll<.77+level*.09)return 'signature';
 if(level>0&&opponent.charge>=SIGNATURE_CHARGE&&roll<.34+level*.12)return 'guard';
 if(level>0&&me.charge<2&&roll<.19)return 'guard';
 return 'strike';
}
export function startBotBattle(club,id,battleId){
 const bot=OPPONENT_BY_ID.get(id);
 if(!bot||!validTeam(club.team,club.owned)||club.battle&&club.battle.winner===null)return false;
 club.battle=createBattle([club.team,bot.team],battleId,id);
 return true;
}
export function playBotRound(club,id,round,move,random=Math.random){
 const battle=club.battle;
 if(!battle||battle.id!==id||battle.winner!==null||round!==battle.round||!canMove(battle,0,move))return false;
 const bot=OPPONENT_BY_ID.get(battle.opponent),answer=pickBotMove(battle,bot.level,random);
 selectMove(battle,0,move,round);
 selectMove(battle,1,answer,round);
 if(battle.winner!==null){
  battle.reward=battle.winner===0?bot.reward:battle.winner===-1?Math.floor(bot.reward*.38):Math.floor(bot.reward*.22);
  club.cash+=battle.reward;
  if(battle.winner===0)club.wins++;
  if(battle.winner===1)club.losses++;
 }
 return true;
}
