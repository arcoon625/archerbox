import {metricFor} from '../public/charts/rules.js';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const pair=(a,b)=>[a,b].sort();
export const privacy=p=>{
 const {offline,requests,invites,chat}=JSON.parse(p.preferences||'{}');
 return {offline:offline===true,requests:requests!==false,invites:invites!==false,chat:chat!==false};
};
export async function canConnect(db,sender,recipient,type){
 const target=await db.prepare(`SELECT preferences FROM social_profiles WHERE id=?
 AND NOT EXISTS(SELECT 1 FROM player_blocks WHERE (owner=? AND other=?) OR (owner=? AND other=?))`).bind(recipient,recipient,sender,sender,recipient).first();
 if(!target||!privacy(target)[type])fail('This player isn’t accepting '+(type==='requests'?'friend requests':'game invitations')+'.',403);
}

export async function settings(db,me,method,body){
 const id=me.id;
 if(method==='GET'){
  const choices=await db.prepare(`SELECT p.public_id AS player,p.name,
   EXISTS(SELECT 1 FROM player_blocks b WHERE b.owner=? AND b.other=p.id) AS blocked
   FROM social_profiles p WHERE p.id IN (
    SELECT other FROM player_blocks WHERE owner=? UNION
    SELECT b FROM social_friends WHERE a=? UNION SELECT a FROM social_friends WHERE b=? UNION
    SELECT sender FROM social_friend_requests WHERE recipient=? AND status='pending'
   ) ORDER BY p.name`).bind(id,id,id,id,id).all();
  return {created:me.created,privacy:privacy(me),players:choices.results};
 }
 if(body.action==='privacy'){
  if(!['offline','requests','invites','chat'].includes(body.key)||typeof body.value!=='boolean')fail('Choose a privacy setting.');
  const updates=[db.prepare("UPDATE social_profiles SET preferences=json_set(preferences,?,json(?)) WHERE id=?").bind('$.'+body.key,JSON.stringify(body.value),id)];
  if(body.value===false){
   if(body.key==='requests')updates.push(db.prepare("UPDATE social_friend_requests SET status='cancelled',updated=? WHERE recipient=? AND status='pending'").bind(Date.now(),id));
   if(body.key==='invites')updates.push(db.prepare("UPDATE social_invites SET status='cancelled' WHERE recipient=? AND status='pending'").bind(id));
  }
  await db.batch(updates);
  return {ok:true};
 }
 if(body.action==='block'||body.action==='unblock'){
  const other=await db.prepare('SELECT id FROM social_profiles WHERE public_id=? OR code=?').bind(String(body.player||''),String(body.player||'').toLowerCase()).first();
  if(!other||other.id===id)fail('Choose another player or check their friend code.');
  if(body.action==='unblock')await db.prepare('DELETE FROM player_blocks WHERE owner=? AND other=?').bind(id,other.id).run();
  else{
   const [a,b]=pair(id,other.id);
   await db.batch([
    db.prepare('INSERT OR IGNORE INTO player_blocks(owner,other) VALUES(?,?)').bind(id,other.id),
    db.prepare('DELETE FROM social_friends WHERE a=? AND b=?').bind(a,b),
    db.prepare('DELETE FROM social_friend_requests WHERE a=? AND b=?').bind(a,b),
    db.prepare("UPDATE social_invites SET status='cancelled' WHERE ((sender=? AND recipient=?) OR (sender=? AND recipient=?)) AND status IN ('pending','accepted')").bind(a,b,b,a)
   ]);
  }
  return {ok:true};
 }
 if(body.action==='report'){
  const text=typeof body.message==='string'?body.message.trim():'';
  if(text.length<5||text.length>500||!(body.game==='lobby'||metricFor(body.game)))fail('Choose a game and describe what happened in 5–500 characters.');
  const t=Date.now(),ticket=crypto.randomUUID();
  const sent=await db.prepare('INSERT INTO bug_reports SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM bug_reports WHERE user_id=? AND created>?)').bind(ticket,id,body.game,text,t,id,t-60000).run();
  if(!sent.meta.changes)fail('Please wait one minute between reports.',429);
  return {ticket:ticket.slice(0,8)};
 }
 fail('Unknown setting.');
}
