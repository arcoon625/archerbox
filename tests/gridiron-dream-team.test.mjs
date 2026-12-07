import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {test} from 'node:test';
import {PLAYERS,playerById} from '../public/games/gridiron-dream-team/players.js';
import {
 PACKS,SLOTS,assignSlot,bestLineup,claimPack,freshClub,grade,openPack,payout,playDown,restoreClub,simulateMatch,startMatch,teamOverall
} from '../public/games/gridiron-dream-team/rules.js';

const random=()=>.49;
function ready(){
 const club=freshClub();
 assert(openPack(club,'starter',random));
 assert(claimPack(club));
 assert(bestLineup(club));
 return club;
}

test('the free pack can open once and gives exactly one starter for every position',()=>{
 const club=freshClub();
 assert(!openPack(club,'scout',random));
 assert(openPack(club,'starter',random));
 assert.equal(club.cash,0);
 assert.equal(club.opening.cards.length,6);
 assert.deepEqual(club.opening.cards.map(id=>playerById.get(id).position),SLOTS);
 assert.equal(new Set(club.opening.cards).size,6);
 assert(!openPack(club,'starter',random));
 assert.equal(Object.keys(club.owned).length,6);
 const reloaded=restoreClub(JSON.parse(JSON.stringify(club)));
 assert.deepEqual(reloaded.opening,club.opening);
 assert(claimPack(reloaded));
 assert(!claimPack(reloaded));
 assert(!openPack(reloaded,'starter',random));
});

test('real ratings have a matching local portrait and a card may occupy one matching slot',()=>{
 assert.equal(PLAYERS.length,new Set(PLAYERS.map(p=>p.id)).size);
 assert(PLAYERS.length>=120);
 for(const p of PLAYERS)assert(existsSync(new URL('../public/games/touchdown-rush/faces/'+p.portrait+'.webp',import.meta.url)),p.name);
 for(const [name,team,rating] of [['Josh Allen','BUF',97],["Ja'Marr Chase",'CIN',99],['Fernando Mendoza','LV',73]]){
  const card=PLAYERS.find(p=>p.name===name);
  assert.equal(card.team,team);
  assert.equal(card.ovr,rating);
 }
 const club=ready(),[qb,rb1,rb2]=club.roster;
 assert(!assignSlot(club,0,rb1));
 assert(!assignSlot(club,6,qb));
 assert(assignSlot(club,1,rb2));
 assert.equal(club.roster[1],rb2);
 assert.equal(club.roster[2],rb1);
 assert(teamOverall(club.roster)>70);
 const bad={...club,roster:[qb,rb1,rb1,qb,club.roster[4],club.roster[5]]};
 const clean=restoreClub(bad);
 assert.equal(clean.roster[2],null);
 assert.equal(clean.roster[3],null);
});

test('paid packs charge once, show exact weighted grade odds, and improve at each price',()=>{
 let previous=0;
 for(const pack of PACKS.slice(1)){
  const current=pack.odds[2]+pack.odds[3];
  assert(current>previous);
  previous=current;
  assert.equal(pack.odds.reduce((sum,n)=>sum+n,0),100);
  const broke=ready();
  broke.cash=pack.price-1;
  assert(!openPack(broke,pack.id,random));
  for(let tier=0;tier<4;tier++){
   const club=ready();
   club.cash=pack.price;
   const roll=(pack.odds.slice(0,tier).reduce((sum,n)=>sum+n,0)+pack.odds[tier]/2)/100;
   assert(openPack(club,pack.id,()=>roll));
   assert.equal(club.cash,0);
   assert.equal(club.opening.cards.length,pack.count);
   assert.equal(new Set(club.opening.cards).size,pack.count);
   assert(club.opening.cards.every(id=>grade(playerById.get(id).ovr)===tier));
   assert(!openPack(club,pack.id,()=>roll));
  }
 }
});

test('earnings apply the requested amounts to each player line, including individual yardage',()=>{
 const net=payout([
  {yards:0,passing:51,td:0,passTD:1,two:0,turnovers:1},
  {yards:50,passing:0,td:1,passTD:0,two:1,turnovers:1},
  {yards:9,passing:0,td:0,passTD:0,two:0,turnovers:0}
 ]);
 assert.deepEqual(net,{yards:10,td:1,passTD:1,two:1,turnovers:2,net:18});
});

test('a pass touchdown credits both players, and a conversion settles the match once',()=>{
 const club=ready();
 assert(startMatch(club,'harbor','first',random));
 const m=club.match;
 assert(!startMatch(club,'harbor','second',random));
 m.spot=96;
 m.drive=4;
 assert(playDown(club,'first',0,'slant',random));
 assert.equal(m.phase,'try');
 assert.equal(m.you,6);
 assert.equal(m.stats[3].yards,4);
 assert.equal(m.stats[3].td,1);
 assert.equal(m.stats[0].passTD,1);
 assert(!playDown(club,'first',0,'slant',random),'replayed command cannot score');
 assert(playDown(club,'first',1,'slant',random));
 assert.equal(m.you,8);
 assert.equal(m.stats[3].two,1);
 assert.equal(m.phase,'final');
 assert.equal(club.cash,12);
 assert.equal(club.wins,1);
 const reloaded=restoreClub(JSON.parse(JSON.stringify(club)));
 assert.equal(reloaded.cash,12);
 assert(!playDown(reloaded,'first',2,'slant',random));
 assert(startMatch(reloaded,'harbor','rematch',random));
});

test('interceptions and fumbles change possession and cannot put the pack wallet below zero',()=>{
 const club=ready();
 assert(startMatch(club,'harbor','first',random));
 const m=club.match;
 assert(playDown(club,'first',0,'slant',()=>0));
 assert.equal(m.stats[0].turnovers,1);
 assert.equal(m.drive,2);
 assert(playDown(club,'first',1,'run1',()=>0));
 assert.equal(m.stats[1].turnovers,1);
 assert.equal(m.drive,3);
 assert(playDown(club,'first',2,'slant',()=>0));
 assert(playDown(club,'first',3,'slant',()=>0));
 assert.equal(m.phase,'final');
 assert.equal(payout(m.stats).net,-8);
 assert.equal(club.cash,0);
 assert.equal(club.losses,1);
});

test('the CPU finishes all four drives, credits the lineup, and never pays twice',()=>{
 const club=ready();
 assert(startMatch(club,'harbor','cpu-sim',random));
 assert(simulateMatch(club,'cpu-sim',0,random));
 const m=club.match;
 assert.equal(m.phase,'final');
 assert.equal(m.drive,4);
 assert(m.you>0);
 assert(m.stats[0].passing>0);
 assert(m.stats.some(s=>s.td>0));
 assert.equal(club.cash,payout(m.stats).net);
 assert.equal(club.wins+club.losses+club.ties,1);
 const saved=restoreClub(JSON.parse(JSON.stringify(club)));
 assert(!simulateMatch(saved,m.id,m.revision,random));
 assert.deepEqual(saved,club);
});

test('simulating a saved game continues its stats and score without restarting the lineup',()=>{
 const club=ready();
 assert(startMatch(club,'harbor','saved',random));
 club.match.spot=96;
 assert(playDown(club,'saved',0,'slant',random));
 const saved=restoreClub(JSON.parse(JSON.stringify(club)));
 assert.equal(saved.match.phase,'try');
 assert(!simulateMatch(saved,'saved',0,random));
 assert(simulateMatch(saved,'saved',1,random));
 assert.equal(saved.match.phase,'final');
 assert(saved.match.stats[0].passTD>=1);
 assert(saved.match.stats[3].td>=1);
 assert(saved.match.you>=6);
});
