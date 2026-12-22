import {GAME,PACK_BY_ID} from '../public/games/wildlife-showdown/cards.js';
import {coinPrice,freshClub,openPack,validTeam,startBotBattle,playBotRound} from '../public/games/wildlife-showdown/rules.js';

const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const uuid=value=>typeof value==='string'&&/^[a-f0-9-]{36}$/.test(value);
const canWrite='EXISTS (SELECT 1 FROM social_profiles WHERE id=?) AND NOT EXISTS (SELECT 1 FROM browser_sessions WHERE user_id=? AND resetting=1)';

const clubRow=(db,user)=>db.prepare('SELECT data,version FROM wildlife_clubs WHERE user_id=?').bind(user).first();
const publicClub=({requests,wonBattles,...club})=>club;

export async function verifyWildlifeReady(db,game,user,body){
 if(game!==GAME||body?.action!=='ready')return body;
 const row=await clubRow(db,user),club=row&&JSON.parse(row.data),team=body.config?.team;
 if(!club||!validTeam(team,club.owned))fail('Open your free pack and choose three different cards you own.');
 return {...body,config:{team}};
}
export async function confirmWildlifeWin(db,user,run,amount){
 const id=run.startsWith('discovery:')?run.slice(10):null;
 if(amount!==1||!uuid(id))return false;
 const row=await clubRow(db,user);
 return !!(row&&JSON.parse(row.data).wonBattles?.includes(id));
}
function apply(club,body){
 switch(body.action){
  case 'arch-pack':{
   const pack=PACK_BY_ID.get(body.pack);
   if(!pack||!pack.cost||body.price!==coinPrice(pack)||!openPack(club,pack.id,Math.random,true))fail('Check your pack price and open your free starter first.',409);
   break;
  }
  case 'pack':
   if(typeof body.pack!=='string'||!openPack(club,body.pack))fail('Check your Pack Cash or open your free starter first.',409);
   break;
  case 'team':
   if(!validTeam(body.team,club.owned))fail('Choose three different cards from your collection.');
   club.team=body.team;
   break;
  case 'bot':
   if(!startBotBattle(club,body.opponent,crypto.randomUUID()))fail('Set a team of three and finish the current battle first.',409);
   break;
  case 'move':
   if(!playBotRound(club,body.battle,body.round,body.move))fail('That move is unavailable. Check the current turn.',409);
   if(club.battle.winner===0)club.wonBattles=[...(club.wonBattles||[]).slice(-63),club.battle.id];
   break;
  case 'leave-bot':
   if(club.battle?.id!==body.battle||club.battle.winner!==null)fail('That battle has already ended.',409);
   club.battle=null;
   break;
  default:fail('Choose an action in Wildlife Showdown.');
 }
}

export async function handleWildlife(request,db){
 const user=request.headers.get('oai-authenticated-user-id');
 if(!user)fail('Choose a player name to play Wildlife Showdown.',401);
 if(request.method==='GET'){
  const row=await clubRow(db,user);
  return Response.json({club:row?publicClub(JSON.parse(row.data)):freshClub()});
 }
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail('Send a Wildlife Showdown action.',415);
 if(Number(request.headers.get('Content-Length'))>2048)fail('That action is too large.',413);
 const raw=await request.text();
 if(raw.length>2048)fail('That action is too large.',413);
 let body;
 try{body=JSON.parse(raw);}catch{fail('Invalid action.');}
 if(!uuid(body?.request))fail('Reload Wildlife Showdown and try again.');
 await db.prepare(`INSERT OR IGNORE INTO wildlife_clubs (user_id,data) SELECT ?,? WHERE ${canWrite}`)
  .bind(user,JSON.stringify(freshClub()),user,user).run();
 for(let attempt=0;attempt<5;attempt++){
  const row=await clubRow(db,user);
  if(!row)fail('Your player profile could not be loaded.',409);
  const club=JSON.parse(row.data);
  if(club.requests?.includes(body.request))return Response.json({club:publicClub(club)});
  apply(club,body);
  club.requests=[...(club.requests||[]).slice(-19),body.request];
  const result=await db.prepare(`UPDATE wildlife_clubs SET data=?,version=version+1
   WHERE user_id=? AND version=? AND ${canWrite}`).bind(JSON.stringify(club),user,row.version,user,user).run();
  if(result.meta.changes)return Response.json({club:publicClub(club)});
 }
 fail('Your collection is updating. Try again in a moment.',409);
}
