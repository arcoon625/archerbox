import {canConnect} from './settings.js';
import {makeRoom,encodeRoom} from './matches.js';

const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const uuid=/^[a-f0-9-]{36}$/;
export const roomForPlayer='(host=? OR guest=? OR id IN (SELECT room_id FROM social_room_players WHERE user_id=?))';

export async function inviteGroup(db,host,ids,meta,track,now){
 if(!Array.isArray(ids)||ids.length<1||ids.length>=meta.groupSize||new Set(ids).size!==ids.length||
  ids.some(id=>typeof id!=='string'||!uuid.test(id)||id===host)){
  fail('Choose one to three different friends.');
 }
 const friends=await Promise.all(ids.map(async(id)=>{
  const [a,b]=[host,id].sort();
  const friend=await db.prepare('SELECT id,name FROM social_profiles WHERE id=? AND EXISTS (SELECT 1 FROM social_friends WHERE a=? AND b=?)').bind(id,a,b).first();
  if(!friend)fail('Add each player as a friend first.',403);
  await canConnect(db,host,id,'invites');
  return friend;
 }));
 const party=crypto.randomUUID(),statements=[];
 for(const {id} of friends){
  statements.push(db.prepare("UPDATE social_invites SET status='cancelled' WHERE sender=? AND recipient=? AND status='pending'").bind(host,id));
  statements.push(db.prepare("INSERT INTO social_invites (id,sender,recipient,status,track,game,variant,created,expires,party_id) VALUES (?,?,?,'pending',?,?,?,?,?,?)")
   .bind(crypto.randomUUID(),host,id,track,meta.id,['monster-world','dogs-v-skeletons','school-trouble','riverbank-fishing','jurassic-island'].includes(meta.id)?'coop':'versus',now,now+120000,party));
 }
 await db.batch(statements);
 return friends.map(f=>f.name);
}

export async function openGroupParty(db,party,host,now,{early=false}={}){
 if(typeof party!=='string'||!uuid.test(party))fail('Choose a friend group.');
 for(let attempt=0;attempt<5;attempt++){
  const existing=await db.prepare('SELECT id FROM social_rooms WHERE id=? AND host=?').bind(party,host).first();
  if(existing)return existing.id;
  const invitations=(await db.prepare(`SELECT i.recipient,i.status,i.track,i.game,i.variant,i.created,i.expires,p.id,p.name,p.color,p.avatar_look
   FROM social_invites i JOIN social_profiles p ON p.id=i.recipient WHERE i.party_id=? AND i.sender=? ORDER BY i.created,i.id`)
   .bind(party,host).all()).results;
  if(!invitations.length||now>invitations[0].created+300000){
   if(early)fail('That group has expired. Send new invitations.',410);
   return null;
  }
  if(!early&&invitations.some(i=>i.status==='pending'&&i.expires>now))return null;
  const accepted=invitations.filter(i=>i.status==='accepted');
  if(!accepted.length){if(early)fail('Wait for at least one friend to accept.',409);return null;}
  const owner=await db.prepare('SELECT id,name,color,avatar_look FROM social_profiles WHERE id=?').bind(host).first();
  if(!owner){if(early)fail('The host has left.',410);return null;}
  const room=makeRoom(party,owner,accepted[0],accepted[0].track,now,accepted[0].game,accepted[0].variant,accepted.slice(1));
  const placeholders=accepted.map(()=>'?').join(',');
  // Check the accepted set in the transaction. A friend can answer while the host opens the lobby.
  const guard=`(SELECT COUNT(*) FROM social_invites WHERE party_id=? AND sender=? AND status='accepted')=?
    AND (SELECT COUNT(*) FROM social_invites WHERE party_id=? AND sender=? AND status='accepted' AND recipient IN (${placeholders}))=?
    AND EXISTS (SELECT 1 FROM social_profiles WHERE id=?)
    AND NOT EXISTS (SELECT 1 FROM browser_sessions WHERE user_id=? AND resetting=1)`;
  const insert=db.prepare(`INSERT OR IGNORE INTO social_rooms (id,host,guest,data,version,updated)
    SELECT ?,?,?,?,0,? WHERE ${guard}`).bind(party,host,accepted[0].id,encodeRoom(room),now,
     party,host,accepted.length,party,host,...accepted.map(i=>i.id),accepted.length,host,host);
  const membership=db.prepare(`INSERT OR IGNORE INTO social_room_players (room_id,user_id)
    SELECT r.id,json_extract(p.value,'$.id') FROM social_rooms r,json_each(r.data,'$.players') p WHERE r.id=?`).bind(party);
  const close=db.prepare(`UPDATE social_invites SET status='cancelled' WHERE party_id=? AND status='pending'
    AND EXISTS (SELECT 1 FROM social_rooms WHERE id=?)`).bind(party,party);
  await db.batch([insert,membership,close]);
  const made=await db.prepare('SELECT id FROM social_rooms WHERE id=? AND host=?').bind(party,host).first();
  if(made)return made.id;
 }
 fail('The group is updating. Try opening it again.',409);
}
