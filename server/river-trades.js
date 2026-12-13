import {SPECIES} from '../public/games/riverbank-fishing/rules.js';
import {RIVER_GAME} from '../public/games/riverbank-fishing/shared-river.js';

const TTL=5*60_000;
const validId=value=>typeof value==='string'&&/^[a-f0-9-]{36}$/.test(value);
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const pending="('draft','offered','review')";
const pair=(a,b)=>[a,b].sort();
const friendCondition=`EXISTS (SELECT 1 FROM social_friends f WHERE f.a=MIN(t.sender,t.recipient) AND f.b=MAX(t.sender,t.recipient))`;
const eligible=(row,time)=>row&&row.status!=='complete'&&row.status!=='closed'&&row.expires>time;

async function readTrade(db,id,user){
 return db.prepare(`SELECT t.*,s.name AS sender_name,r.name AS recipient_name FROM river_fish_trades t
   LEFT JOIN social_profiles s ON s.id=t.sender LEFT JOIN social_profiles r ON r.id=t.recipient
   WHERE t.id=? AND (t.sender=? OR t.recipient=?) AND (t.sender=? OR t.status!='draft')`)
  .bind(id,user,user,user).first();
}
function view(row,user,now){
 if(!row)return null;
 const role=row.sender===user?'sender':'recipient';
 const details=(species,trophy)=>species==null?null:{species,trophy:!!trophy};
 return {id:row.id,room:row.room,role,partner:(role==='sender'?row.recipient_name:row.sender_name)||'Your friend',
  offered:details(row.offered_species,row.offered_trophy),returned:details(row.returned_species,row.returned_trophy),
  status:row.expires<=now&&row.status!=='complete'?'closed':row.status};
}
async function roomFriends(db,id,user,now){
 if(!validId(id))return [];
 const row=await db.prepare('SELECT data,updated FROM social_rooms WHERE id=? AND updated>?').bind(id,now-15*60_000).first();
 if(!row)return [];
 const room=JSON.parse(row.data);
 if(room.game!==RIVER_GAME||room.status!=='playing'||!room.players.some(p=>p.id===user&&!p.away))return [];
 const rows=await db.prepare('SELECT CASE WHEN a=? THEN b ELSE a END AS id FROM social_friends WHERE a=? OR b=?').bind(user,user,user).all();
 const ids=new Set(rows.results.map(friend=>friend.id));
 return room.players.flatMap(({id,name,away},seat)=>!away&&ids.has(id)?[{id,name,seat}]:[]);
}
async function start(db,user,body,now){
 const friends=await roomFriends(db,body.room,user,now);
 const target=friends.find(p=>p.seat===body.seat);
 if(!target)fail('Choose a friend in your river.',403);
 const id=crypto.randomUUID();
 const result=await db.prepare(`INSERT INTO river_fish_trades (id,room,sender,recipient,status,expires)
  SELECT ?,?,?,?,'draft',? WHERE EXISTS (SELECT 1 FROM social_friends WHERE a=? AND b=?)
  AND NOT EXISTS (SELECT 1 FROM river_fish_trades
   WHERE expires>? AND status IN ${pending} AND (sender=? OR recipient=? AND status!='draft'))`)
  .bind(id,body.room,user,target.id,now+TTL,...pair(user,target.id),now,user,user).run();
 if(!result.meta.changes)fail('Finish the current trade before starting another.',409);
 return readTrade(db,id,user);
}
async function change(db,user,body,now){
 if(!validId(body.id))fail('Choose a trade.');
 const row=await readTrade(db,body.id,user);
 if(!row)fail('That trade is unavailable.',404);
 if(!eligible(row,now))return row;
 if(body.action==='cancel'){
  await db.prepare(`UPDATE river_fish_trades SET status='closed' WHERE id=? AND status IN ${pending}`).bind(row.id).run();
 }else if(body.action==='publish'||body.action==='reply'){
  const publish=body.action==='publish',fish=body.fish;
  if((publish?row.sender:row.recipient)!==user)fail('That step belongs to your friend.',403);
  if(!Number.isInteger(fish?.species)||!SPECIES[fish.species])fail('Choose a fish from your base.');
  if(publish){
   // A player can exchange only one fish at a time, even if two offers are sent together.
   await db.prepare(`UPDATE river_fish_trades AS t SET
    status=CASE WHEN ${friendCondition} AND NOT EXISTS (
     SELECT 1 FROM river_fish_trades AS other WHERE other.id!=t.id AND other.expires>?
     AND other.status IN ('offered','review')
     AND (other.sender IN (t.sender,t.recipient) OR other.recipient IN (t.sender,t.recipient))
    ) THEN 'offered' ELSE 'closed' END,
    offered_species=?,offered_trophy=?,expires=?
    WHERE id=? AND sender=? AND status='draft' AND expires>?`)
    .bind(now,fish.species,Number(fish.trophy===true),now+TTL,row.id,user,now).run();
  }else{
   await db.prepare(`UPDATE river_fish_trades AS t SET
    status=CASE WHEN ${friendCondition} THEN 'review' ELSE 'closed' END,
    returned_species=?,returned_trophy=?,expires=?
    WHERE id=? AND recipient=? AND status='offered' AND expires>?`)
    .bind(fish.species,Number(fish.trophy===true),now+TTL,row.id,user,now).run();
  }
 }else if(body.action==='confirm'){
  if(row.sender!==user)fail('Your friend confirms this offer.',403);
  await db.prepare(`UPDATE river_fish_trades AS t SET status=CASE WHEN ${friendCondition} THEN 'complete' ELSE 'closed' END
   WHERE id=? AND sender=? AND status='review' AND expires>?`).bind(row.id,user,now).run();
 }else fail('Unknown trade action.');
 return readTrade(db,row.id,user);
}

export async function handleRiverTrade(request,db){
 const user=request.headers.get('oai-authenticated-user-id');
 if(!user)fail('Open your player profile to trade.',401);
 const now=Date.now();
 if(request.method==='POST'){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail('Send a trade from your fish base.',415);
  if(Number(request.headers.get('Content-Length'))>2048)fail('That trade message is too large.',413);
  const text=await request.text();
  if(text.length>2048)fail('That trade message is too large.',413);
  let body;
  try{body=JSON.parse(text);}catch{fail('Invalid trade message.');}
  if(!body||typeof body!=='object'||Array.isArray(body))fail('Invalid trade message.');
  const trade=body.action==='start'?await start(db,user,body,now):await change(db,user,body,now);
  return Response.json({trade:view(trade,user,now)});
 }
 const params=new URL(request.url).searchParams,room=params.get('room'),id=params.get('trade');
 if(id&&!validId(id))fail('Choose a trade.');
 let trade=id?await readTrade(db,id,user):null;
 const friends=await roomFriends(db,room,user,now);
 if(!id&&validId(room)){
  const active=await db.prepare(`SELECT id FROM river_fish_trades WHERE room=? AND expires>? AND status IN ${pending}
   AND (sender=? OR recipient=? AND status!='draft') ORDER BY status='draft' LIMIT 1`).bind(room,now,user,user).first();
  if(active)trade=await readTrade(db,active.id,user);
 }
 return Response.json({trade:view(trade,user,now),friends:friends.map(({name,seat})=>({name,seat}))});
}

export function clearPlayerTrades(db,user){
 // Keep the other player's receipt, while unlinking the player who reset.
 return [
  db.prepare(`UPDATE river_fish_trades SET sender=NULL,status=CASE WHEN status='complete' THEN 'complete' ELSE 'closed' END WHERE sender=?`).bind(user),
  db.prepare(`UPDATE river_fish_trades SET recipient=NULL,status=CASE WHEN status='complete' THEN 'complete' ELSE 'closed' END WHERE recipient=?`).bind(user),
  db.prepare('DELETE FROM river_fish_trades WHERE sender IS NULL AND recipient IS NULL')
 ];
}
