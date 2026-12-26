import {usernameChoice} from '../public/onboarding/rules.js';
import {makeRoom} from '../server/matches.js';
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
 return url.pathname==='/quick'||url.pathname==='/api/quick'||url.pathname.startsWith('/api/social/room/'+prefix)||
  (url.searchParams.get('quick')==='1'&&/^\/games\/[a-z0-9-]+\/(?:index(?:\.html)?)?$/.test(url.pathname));
}
export async function quickPlay(request,env,url){
 const path=url.pathname;
 if(path==='/quick'&&request.method==='GET'){
  const asset=await env.ASSETS.fetch(new Request(new URL('/quick-play/shell',url)));
  return privateResponse(asset);
 }
 const player=await guest(request);
 if(path.startsWith('/games/')&&request.method==='GET'){
  if(!player)return Response.redirect(new URL('/quick',url),303);
  const asset=await env.ASSETS.fetch(new Request(new URL(path.replace(/index(?:\.html)?$/,''),url)));
  if(!asset.ok||!asset.headers.get('content-type')?.includes('text/html'))return invalid('Game unavailable.',404);
  const source=await asset.text();
  const script='<meta name="guest" content="'+player.id.slice(-16)+'"><script src="/quick-play/isolated.js"></script>';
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
  headers.set('oai-authenticated-user-id',player.id);
  return env.MATCH_ROOMS.get(env.MATCH_ROOMS.idFromName('quick:'+id)).fetch(new Request(request,{headers}));
 }
 if(path!=='/api/quick'||request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return invalid('Use Quick Play.');
 const raw=await request.text();
 if(raw.length>512)return invalid('Request too large.');
 const body=await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null);
 if(!body)return invalid('Try again.');
 if(body.action==='name'){
  const choice=usernameChoice(body.name);
  if(choice.error)return invalid(choice.error);
  const response=reply({name:choice.name});
  response.headers.append('Set-Cookie','archerbox_quick='+randomHex(32)+'.'+choice.name+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400'+(url.protocol==='https:'?'; Secure':''));
  return response;
 }
 if(!player)return invalid('Choose your Quick Play name first.',401);
 const code=body.action==='create'?randomHex(6):body.code;
 if(typeof code!=='string'||!codePattern.test(code))return invalid('Enter all 12 letters and numbers.');
 const id=prefix+code;
 const room=env.MATCH_ROOMS.get(env.MATCH_ROOMS.idFromName('quick:'+id));
 return room.fetch(new Request('https://private/_quick',{method:'POST',body:JSON.stringify({id,player,action:body.action,game:body.game})}));
}

// Called only through the internal binding. Serialize joins with the start
// button so a late join cannot change the roster after a game has begun.
export async function quickLobby(instance,request){
 const {id,player,action,game}=await request.json(),now=Date.now();
 await instance.initialized;
 return instance.ctx.blockConcurrencyWhile(async()=>{
  const store=instance.ctx.storage;
  let lobby=await store.get('quick');
  if(action==='create'){
   if(lobby||instance.room)return invalid('Try creating a new room.');
   if(!['megacolor-hider','dogs-v-skeletons'].includes(game))return invalid('Choose a multiplayer game.');
   lobby={id,game,players:[player],expires:now+15*60000};
   await store.setAlarm(lobby.expires);
   await store.put('quick',lobby);
  }
  if(!lobby||lobby.id!==id||lobby.expires<=now)return invalid('Room not found or expired.',404);
  const member=lobby.players.some(p=>p.id===player.id);
  if(action==='join'&&!member){
   if(instance.room||lobby.players.length>=4)return invalid('This room is full or already playing.');
   if(lobby.players.some(p=>p.name.toLowerCase()===player.name.toLowerCase()))return invalid('That nickname is in use. Pick another name.');
   lobby.players.push(player);
   await store.put('quick',lobby);
  }else if(!member)return invalid('Join this room first.',403);
  const host=lobby.players[0].id===player.id;
  if(action==='start'&&!instance.room){
   if(!host||lobby.players.length<2)return invalid('The host can start with 2–4 players.',403);
   const [first,second,...others]=lobby.players;
   const room=makeRoom(id,first,second,6,now,lobby.game,lobby.game==='dogs-v-skeletons'?'coop':'versus',others);
   room.quick=true;
   lobby.expires=now+4*3600000;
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
  return reply({code:id.slice(prefix.length),game:lobby.game,players:lobby.players.map(p=>p.name),host,room:instance.room?id:null});
 });
}
