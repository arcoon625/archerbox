import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import test from 'node:test';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import worker from '../worker/index.js';
import {confirmWildlifeWin} from '../server/wildlife.js';
import {CARDS,PACKS,RARITIES,OPPONENTS} from '../public/games/wildlife-showdown/cards.js';
import {freshClub,openPack,createBattle,selectMove,playBotRound,startBotBattle,activeAnimal,validTeam} from '../public/games/wildlife-showdown/rules.js';
import {ANIMAL_ATTACKS,turnPose} from '../public/games/wildlife-showdown/animal-motion.js';

const origin='https://wildlife.test';
test('all 25 packs have valid odds, all portraits exist, and prehistoric cards begin at Ancient',()=>{
 assert.equal(PACKS.length,25);
 assert.equal(new Set(PACKS.map(pack=>pack.id)).size,25);
 assert.equal(CARDS.length,36);
 assert.equal(RARITIES.length,9);
 for(const pack of PACKS){
  assert.equal(pack.odds.reduce((sum,n)=>sum+n,0),100,pack.name);
  assert(pack.first+pack.odds.length<=RARITIES.length);
  const club=freshClub();
  assert(openPack(club,'starter',()=>.42));
  assert.equal(Object.values(club.owned).reduce((sum,n)=>sum+n,0),4);
  assert(!openPack(club,'starter'));
  if(pack.cost){
   assert(!openPack(club,pack.id));
   club.cash=pack.cost;
   assert(openPack(club,pack.id,()=>.999));assert.equal(club.lastPack.cards.length,pack.count);
   assert.equal(club.cash,0);
  }
 }
 for(const card of CARDS)assert(existsSync(new URL('../public/games/wildlife-showdown/'+card.image,import.meta.url)),card.name);
 for(const id of ['trex','triceratops','smilodon','mammoth'])assert.equal(RARITIES[CARDS.find(card=>card.id===id).rarity].name,'Ancient');
});

test('all animals have distinct attack poses and packs take multiple bot wins to afford',()=>{
 assert.equal(ANIMAL_ATTACKS.size,CARDS.length);
 assert.equal(new Set(CARDS.map(({id})=>JSON.stringify(ANIMAL_ATTACKS.get(id).frames))).size,CARDS.length);
 for(const {id} of CARDS){
  const pose=turnPose(id,'signature',.49,true,false);
  assert(pose.go>0&&Object.values(pose).every(Number.isFinite),id);
 }
 const club=freshClub();
 openPack(club,'starter',()=>0);
 assert.equal(Math.ceil((PACKS[1].cost-club.cash)/OPPONENTS[0].reward),4);
 assert(PACKS.at(-1).cost>=12*OPPONENTS.at(-1).reward);
});

test('a duel locks each move once, charges signatures and ends guarded standoffs',()=>{
 const team=['squirrel','raccoon','otter'];
 const fight=createBattle([team,team],'duel');
 assert(!selectMove(fight,0,'signature',1));
 assert(selectMove(fight,0,'guard',1));
 assert(!selectMove(fight,0,'strike',1));
 assert(selectMove(fight,1,'strike',1));
 assert.equal(fight.round,2);
 assert(activeAnimal(fight,0).hp<91);
 assert(activeAnimal(fight,0).hp>70);
 assert(selectMove(fight,0,'strike',2));
 assert(selectMove(fight,1,'guard',2));
 assert(selectMove(fight,0,'signature',3));
 assert(selectMove(fight,1,'guard',3));
 assert.equal(activeAnimal(fight,0).charge,0);
 const standoff=createBattle([team,team],'repeat');
 for(let round=1;round<=36;round++){
  assert(selectMove(standoff,0,'guard',round));
  assert(selectMove(standoff,1,'guard',round));
 }
 assert.equal(standoff.winner,-1);
 const club=freshClub();openPack(club,'starter',()=>0);
 assert(startBotBattle(club,OPPONENTS[0].id,'one'));
 while(club.battle.winner===null){
  const {round}=club.battle;
  assert(playBotRound(club,'one',round,activeAnimal(club.battle,0).charge===2?'signature':'strike',()=>.9));
 }
 assert(club.battle.reward>0);
 const balance=club.cash;
 assert(!playBotRound(club,'one',club.battle.round,'strike'));
 assert.equal(club.cash,balance);
});

test('registered friends can use only owned teams and each private move stays hidden until the turn resolves',async()=>{
 const {db,sqlite}=fantasyDatabase(),env={DB:db};
 const request=async(player,path,body)=>{
  const response=await worker.fetch(new Request(origin+path,{
   method:body?'POST':'GET',headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),...(player?{Cookie:player}:{})},
   ...(body?{body:JSON.stringify(body)}:{})
  }),env);
  return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
 };
 try{
  const a=await request(null,'/api/session',{username:'LionFan'}),b=await request(null,'/api/session',{username:'OtterFan'});
  const act=(p,body)=>request(p.cookie,'/api/wildlife',{request:crypto.randomUUID(),...body});
  assert.equal((await request(null,'/api/wildlife')).status,401);
  assert((await act(a,{action:'pack',pack:'starter'})).body.club.owned.raccoon);
  assert((await act(b,{action:'pack',pack:'starter'})).body.club.owned.raccoon);
  assert.equal((await act(a,{action:'pack',pack:'forest-floor'})).status,409);
  sqlite.prepare("UPDATE wildlife_clubs SET data=json_set(data,'$.cash',200) WHERE user_id=(SELECT id FROM social_profiles WHERE name='LionFan')").run();
  const replay=crypto.randomUUID();
  const purchase=await act(a,{action:'pack',pack:'forest-floor',request:replay});
  assert.equal(purchase.status,200);
  assert.equal((await act(a,{action:'pack',pack:'forest-floor',request:replay})).body.club.cash,purchase.body.club.cash);
  assert.equal((await request(b.cookie,'/api/wildlife')).body.club.cash,32);
  assert.equal(await confirmWildlifeWin(db,a.body.profile.code,'discovery:'+crypto.randomUUID(),1),false);
  assert.equal((await request(a.cookie,'/api/social/add',{code:b.body.profile.code})).status,200);
  const friend=(await request(a.cookie,'/api/social/state')).body.friends[0].id;
  assert.equal((await request(a.cookie,'/api/social/invite',{game:'wildlife-showdown',friend,track:0})).status,200);
  const invite=(await request(b.cookie,'/api/social/state')).body.incoming[0].id;
  const room=(await request(b.cookie,'/api/social/respond',{invite,accept:true})).body.roomId;
  const [tabA,tabB]=[crypto.randomUUID(),crypto.randomUUID()];
  const command=(p,tab,body)=>request(p.cookie,'/api/social/room/'+room,{clientId:tab,...body});
  assert.equal((await command(a,tabA,{action:'ready',config:{team:['trex','leviathan','phoenix']}})).status,400);
  const team=purchase.body.club.team;
  assert(validTeam(team,purchase.body.club.owned));
  assert.equal((await command(a,tabA,{action:'ready',config:{team}})).body.status,'waiting');
  const ready=await command(b,tabB,{action:'ready',config:{team}});
  assert.equal(ready.body.status,'countdown');
  const checkpoint=JSON.parse(sqlite.prepare('SELECT data FROM social_rooms WHERE id=?').get(room).data);
  checkpoint.startAt=Date.now()-5;sqlite.prepare('UPDATE social_rooms SET data=? WHERE id=?').run(JSON.stringify(checkpoint),room);
  const host=await command(a,tabA,{action:'event',event:'move',eventSeq:1,args:{move:'guard',round:1}});
  assert.equal(host.body.match.picks[0],'guard');
  const guest=await command(b,tabB,{action:'input',input:{},seq:1});
  assert.equal(guest.body.match.picks[0],true);
  assert.equal(guest.body.match.picks[1],null);
  const played=await command(b,tabB,{action:'event',event:'move',eventSeq:1,args:{move:'strike',round:1}});
  assert.equal(played.body.match.round,2);
  assert.deepEqual(played.body.match.log[0].moves,['guard','strike']);
 }finally{sqlite.close();}
});
