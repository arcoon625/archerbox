import {MONSTER,joinMonster} from '../server/monster-match.js';
import {usernameChoice} from '../public/onboarding/rules.js';
import {deviceAlias,savedPrefix} from './device.js';
import {makeRoom,validGame} from '../server/matches.js';
import {privateResponse} from './onboarding.js';

// A separate namespace for temporary matches. Guest credentials are never
// accepted by the regular session, profile, wallet or score endpoints.
const prefix='00000000-0000-f000-8000-';
const codePattern=/^[a-f0-9]{12}$/;
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const invalid=(error,status=400)=>reply({error},status);
const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
async function guest(request){
 const match=/(?:^|; *)archerbox_quick=([a-f0-9]{64})\.([a-zA-Z0-9_]{3,16})(?:;|$)/.exec(request.headers.get('Cookie')||'');
 if(!match)return null;
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('guest:'+match[1]));
 return {id:'guest-'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''),name:match[2],color:'#c0f16b'};
}
export function quickRoute(url){
 return url.pathname==='/saved'||url.pathname==='/api/saved'||url.pathname.startsWith('/api/social/room/'+savedPrefix)||
  url.pathname==='/quick'||url.pathname==='/api/quick'||url.pathname.startsWith('/api/social/room/'+prefix)||
  (['1','saved'].includes(url.searchParams.get('quick'))&&/^\/games\/[a-z0-9-]+\/(?:index(?:\.html)?)?$/.test(url.pathname));
}
export async function quickPlay(request,env,url){
 const path=url.pathname;
 const saved=path==='/saved'||path==='/api/saved'||path.startsWith('/api/social/room/'+savedPrefix)||
  (path.startsWith('/games/')&&url.searchParams.get('quick')==='saved');
 const marker=saved?await deviceAlias(request):'';
 if(saved&&!marker){
  if(path==='/saved')return Response.redirect(new URL('/',url),303);
  return invalid('Use the browser where you normally play Archerbox.',401);
 }
 if((path==='/quick'||path==='/saved')&&request.method==='GET'){
  const asset=await env.ASSETS.fetch(new Request(new URL('/quick-play/shell',url)));
  if(!saved)return privateResponse(asset);
  const html=(await asset.text()).replace('<head>','<head><meta name="saved-device" content="'+marker+'">');
  return privateResponse(new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8'}}));
 }
 const player=saved?{}:await guest(request);
 if(path.startsWith('/games/')&&request.method==='GET'){
  if(!player)return Response.redirect(new URL('/quick',url),303);
  const asset=await env.ASSETS.fetch(new Request(new URL(path.replace(/index(?:\.html)?$/,''),url)));
  if(!asset.ok||!asset.headers.get('content-type')?.includes('text/html'))return invalid('Game unavailable.',404);
  const source=await asset.text();
  const script=saved?'<meta name="saved-device" content="'+marker+'"><script src="/quick-play/device.js"></script><script src="/settings/game.js?v=1"></script>':'<meta name="guest" content="'+player.id.slice(-16)+'"><script src="/quick-play/isolated.js"></script>';
  const anchor=/<head(?:\s[^>]*)?>/i.test(source)?/<head(?:\s[^>]*)?>/i:/^\s*(?:<!doctype[^>]*>)?/i;
  return privateResponse(new Response(source.replace(anchor,m=>m+script),{headers:{'Content-Type':'text/html;charset=utf-8'}}));
 }
 if(path==='/api/quick'&&request.method==='GET')return reply({name:player?.name||''});
 if(request.headers.get('Origin')!==url.origin)return invalid('Open Quick Play on Archerbox.',403);
 if(path.startsWith('/api/social/room/')){
  const id=path.split('/')[4];
  if(!player||!codePattern.test(id.slice(prefix.length))||![`/api/social/room/${id}`,`/api/social/room/${id}/connect`].includes(path))return invalid('Open your Quick Play room.',403);
  const headers=new Headers(request.headers);
  for(const name of [...headers.keys()])if(name.startsWith('oai-authenticated-user-'))headers.delete(name);
  headers.set('oai-authenticated-user-id',saved?await deviceAlias(request,id):player.id);
  return env.MATCH_ROOMS.get(env.MATCH_ROOMS.idFromName('quick:'+id)).fetch(new Request(request,{headers}));
 }
 if(!['/api/quick','/api/saved'].includes(path)||request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return invalid('Use Quick Play.');
 const raw=await request.text();
 if(raw.length>(saved?4096:512))return invalid('Request too large.');
 const body=await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null);
 if(!body)return invalid('Try again.');
 if(!saved&&body.action==='name'){
  const choice=usernameChoice(body.name);
  if(choice.error)return invalid(choice.error);
  const response=reply({name:choice.name});
  response.headers.append('Set-Cookie','archerbox_quick='+randomHex(32)+'.'+choice.name+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400'+(url.protocol==='https:'?'; Secure':''));
  return response;
 }
 if(!player)return invalid('Choose your Quick Play name first.',401);
 const code=body.action==='create'?randomHex(6):body.code;
 if(typeof code!=='string'||!codePattern.test(code))return invalid('Enter all 12 letters and numbers.');
 const id=(saved?savedPrefix:prefix)+code;
 if(saved){
  const choice=usernameChoice(body.name);
  if(choice.error)return invalid('Open your saved player on this browser.',403);
  player.id=await deviceAlias(request,id);
  player.name=choice.name;
  player.color=/^#[a-f0-9]{6}$/i.test(body.color)?body.color:'#c0f16b';
  if(body.look&&typeof body.look==='object')player.avatar_look=JSON.stringify(body.look);
 }
 const room=env.MATCH_ROOMS.get(env.MATCH_ROOMS.idFromName('quick:'+id));
 return room.fetch(new Request('https://private/_quick',{method:'POST',body:JSON.stringify({id,player,action:body.action,game:body.game,track:body.track})}));
}

// Called only through the internal binding. Serialize joins with the start
// button so a late join cannot change the roster after a game has begun.
export async function quickLobby(instance,request){
 const {id,player,action,game,track}=await request.json(),now=Date.now();
 await instance.initialized;
 return instance.ctx.blockConcurrencyWhile(async()=>{
  const store=instance.ctx.storage;
  let lobby=await store.get('quick');
  if(action==='create'){
   if(lobby||instance.room)return invalid('Try creating a new room.');
   const meta=validGame(game),saved=id.startsWith(savedPrefix);
   if(!meta||game==='wildlife-showdown'||(!saved&&![MONSTER,'megacolor-hider','dogs-v-skeletons'].includes(game)))return invalid('Choose a multiplayer game.');
   const arena=Number.isInteger(track)&&track>=0&&track<meta.arenas.length?track:game==='megacolor-hider'?6:0;
   lobby={id,game,arena,limit:meta.groupSize||2,players:[player],expires:now+15*60000};
   await store.setAlarm(lobby.expires);
   await store.put('quick',lobby);
  }
  if(!lobby||lobby.id!==id||lobby.expires<=now)return invalid('Room not found or expired.',404);
  const member=lobby.players.some(p=>p.id===player.id);
  if(action==='join'&&!member){
   if((instance.room&&lobby.game!==MONSTER)||lobby.players.length>=(lobby.limit||4))return invalid('This room is full or already playing.');
   if(lobby.players.some(p=>p.name.toLowerCase()===player.name.toLowerCase()))return invalid('That nickname is in use. Pick another name.');
   if(instance.room&&!joinMonster(instance.room,player,now))return invalid('This hunt is over.');
   lobby.players.push(player);
   if(instance.room)await store.put({quick:lobby,room:instance.room});
   else await store.put('quick',lobby);
  }else if(!member)return invalid('Join this room first.',403);
  const host=lobby.players[0].id===player.id;
  if(action==='start'&&!instance.room){
   if(!host||lobby.players.length<2)return invalid('The host can start with 2–4 players.',403);
   const [first,second,...others]=lobby.players;
   const room=makeRoom(id,first,second,lobby.arena??6,now,lobby.game,lobby.game==='dogs-v-skeletons'?'coop':'versus',others);
   room.quick=true;
   lobby.expires=now+(id.startsWith(savedPrefix)?48:4)*3600000;
   await store.setAlarm(lobby.expires);
   await store.put({quick:lobby,room});
   instance.room=room;
  }
  if(action==='leave'&&!instance.room){
   lobby.players=lobby.players.filter(p=>p.id!==player.id);
   if(!lobby.players.length)await store.deleteAll();
   else await store.put('quick',lobby);
   return reply({left:true});
  }
  return reply({code:id.slice(prefix.length),game:lobby.game,limit:lobby.limit||4,players:lobby.players.map(p=>p.name),host,room:instance.room?id:null});
 });
}
