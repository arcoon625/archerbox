import {pagePlayer,forgetPagePlayer,reliableRead} from './profile-recovery.js';
export {RecentPlayer} from './profile-recovery.js';
import {metrics} from '../server/metrics.js';
import {resetPlayer,resetConfirmation} from './reset-player.js';
import {privateResponse,savedPlayer,registrationBody,gateDocument,reconnectPage} from './onboarding.js';
import {handleSocial} from '../server/social.js';
import {handleFantasy} from '../server/fantasy.js';
import {handleWildlife} from '../server/wildlife.js';
import {handleRiverTrade} from '../server/river-trades.js';
import {handleCharts} from '../server/charts.js';
export {MatchRoom} from './match-room.js';

const COOKIE = 'archerbox_session';
const LIFETIME = 365 * 24 * 60 * 60;
const json = (body, status) => Response.json(body, {status, headers: {'Cache-Control': 'no-store'}});
const cookieValue = request => (request.headers.get('Cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
const tokenHash = async token => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), n => n.toString(16).padStart(2, '0')).join('');

async function sessionKey(request){
  const token=cookieValue(request);
  return token&&/^[a-f0-9]{64}$/.test(token)?tokenHash(token):null;
}
const checkedPlayer=(request,db)=>reliableRead('session',()=>browserIdentity(request,db,false,true));

async function browserIdentity(request, db, create, includeProfile=false,key) {
  if(key===undefined)key=await sessionKey(request);
  const now = Date.now();
  if (key) {
    const query = includeProfile
      ? `SELECT b.user_id,b.generation_guard,b.resetting,b.expires,p.name,p.color,p.code
         FROM browser_sessions b LEFT JOIN social_profiles p ON p.id=b.user_id
         WHERE b.token_hash=? AND b.expires>?`
      : 'SELECT user_id,generation_guard,resetting FROM browser_sessions WHERE token_hash=? AND expires>?';
    const row = await db.prepare(query).bind(key, now).first();
    if (row) return {
      id:row.user_id,expires:row.expires,guard:row.generation_guard===1,resetting:row.resetting===1,
      profile:row.code?{name:row.name,color:row.color,code:row.code}:null
    };
  }
  if (!create) return {};
  const fresh = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare('DELETE FROM browser_sessions WHERE expires<=?').bind(now),
    db.prepare('INSERT INTO browser_sessions (token_hash,user_id,expires,generation_guard) VALUES (?,?,?,?)').bind(await tokenHash(fresh),id,now+LIFETIME*1000,/(?:^|;\s*)archerbox_restart=1(?:;|$)/.test(request.headers.get('Cookie')||'')?1:0)
  ]);
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return {id, cookie: `${COOKIE}=${fresh}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${LIFETIME}${secure}`};
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Compatibility links open the browser-profile screen; no external sign-in.
    if (['/signin-with-chatgpt', '/signout-with-chatgpt'].includes(url.pathname)) {
      return Response.redirect(new URL('/#profile', url), 302);
    }
    if (url.pathname==='/api/metrics') {
      if(request.method!=='GET')return json({error:'Use GET.'},405);
      try {
        const identity=await checkedPlayer(request,env.DB);
        if(identity.resetting||!identity.profile)return json({error:'Open Archerbox first.'},401);
        return privateResponse(json(await metrics(env.DB,url.searchParams),200));
      } catch(error) {
        return json({error:error.status===400?error.message:'Metrics unavailable.'},error.status===400?400:503);
      }
    }
    if (!url.pathname.startsWith('/api/')) {
      try {return await gateDocument(request,env,async()=>{
        const key=await sessionKey(request);
        return pagePlayer(()=>browserIdentity(request,env.DB,false,true,key),env.RECENT_PLAYERS,key,ctx);
      });}
      catch(error){
        console.error({event:'page_unavailable',stage:'delivery'});
        if(request.headers.get('Accept')?.includes('text/html'))return reconnectPage();
        return privateResponse(new Response('Archerbox is temporarily unavailable.',{status:503}));
      }
    }
    if (!['GET', 'POST'].includes(request.method)) return json({error:'Use GET or POST.'},405);
    if (request.method === 'POST' && request.headers.get('Origin') !== url.origin) return json({error:'Open Archerbox to make changes.'},403);
    if (!env.DB) return json({error:'The online database is not connected yet.'},503);
    const handler = url.pathname.startsWith('/api/social/') ? handleSocial
      : url.pathname.startsWith('/api/fantasy/') ? handleFantasy
      : url.pathname.startsWith('/api/charts/') ? handleCharts
      : url.pathname==='/api/river-trade' ? handleRiverTrade
      : url.pathname==='/api/wildlife' ? handleWildlife : null;
    if (!handler && !['/api/session','/api/session/reset'].includes(url.pathname)) return json({error:'Unknown API route.'},404);
    try {
      // Only an explicit username submission may create a new browser profile.
      const registration=url.pathname==='/api/session'&&request.method==='POST'?await registrationBody(request):null;
      const identity = url.pathname==='/api/session'&&!registration
        ? await checkedPlayer(request,env.DB)
        : await browserIdentity(request,env.DB,!!registration);
      // Never trust identity headers supplied by an internet visitor.
      const headers = new Headers(request.headers);
      for (const name of [...headers.keys()]) if (name.startsWith('oai-authenticated-user-')) headers.delete(name);
      if (identity.id) headers.set('oai-authenticated-user-id', identity.id);
      const restarting=url.pathname==='/api/session/reset';
      if(identity.guard&&url.pathname!=='/api/session'){
        const player=await savedPlayer(env.DB,identity.id);
        if(player&&(request.headers.get('X-Archerbox-Player')||(request.headers.get('Upgrade')?.toLowerCase()==='websocket'?url.searchParams.get('playerKey'):null))!==player.code)return privateResponse(json({error:'This page belongs to your previous player. Reload Archerbox.',reloadRequired:true},409));
      }
      if(restarting){
        if(request.method!=='POST')return privateResponse(json({error:'Use POST to confirm a restart.'},405));
        await resetConfirmation(request);
        if(identity.id)await forgetPagePlayer(env.RECENT_PLAYERS,await sessionKey(request));
        if(identity.id&&!await resetPlayer(env.DB,identity.id,env.MATCH_ROOMS))return privateResponse(json({reset:false,pending:true},200));
        const response=privateResponse(json({reset:true},200)),secure=url.protocol==='https:'?'; Secure':'';
        response.headers.append('Set-Cookie',`${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`);
        response.headers.append('Set-Cookie',`archerbox_restart=1; Path=/; HttpOnly; SameSite=Strict; Max-Age=${LIFETIME}${secure}`);
        return response;
      }
      if(identity.resetting&&url.pathname!=='/api/session')return privateResponse(json({error:'Your player restart is in progress.',resetting:true},409));
      if(url.pathname==='/api/session'){
        if(identity.resetting){if(registration)return privateResponse(json({error:'Finish your player restart first.',resetting:true},409));return privateResponse(json({ready:false,profile:null,resetting:true},200));}
        if(!registration){const profile=identity.profile??null;return privateResponse(json({ready:!!profile,profile},200));}
        const profileUrl=new URL('/api/social/profile',url);
        const result=await handleSocial(new Request(profileUrl,{method:'POST',headers,body:JSON.stringify(registration)}),env.DB);
        if(!result.ok)return privateResponse(result);
        const data=await result.json(),response=privateResponse(json({ready:true,profile:data.profile},200));
        if(identity.cookie)response.headers.append('Set-Cookie',identity.cookie);
        return response;
      }
      if(url.pathname==='/api/social/profile'&&!await savedPlayer(env.DB,identity.id))return privateResponse(json({error:'Choose your username before playing.',needsUsername:true},428));
      const match = url.pathname.match(/^\/api\/social\/room\/([a-f0-9-]{36})(?:\/(?:connect|score))?$/);
      if (match && env.MATCH_ROOMS) {
        if (!identity.id) return json({error:'Open your player profile first.'},401);
        const room=env.MATCH_ROOMS.get(env.MATCH_ROOMS.idFromName(match[1]));
        // Preserve the WebSocket upgrade response; it cannot be reconstructed.
        return room.fetch(new Request(request,{headers}));
      }
      const getRoomScore=env.MATCH_ROOMS?async(user,roomId)=>{
        const room=env.MATCH_ROOMS.get(env.MATCH_ROOMS.idFromName(roomId));
        const result=await room.fetch(new Request(new URL('/api/social/room/'+roomId+'/score',url),{headers:{'oai-authenticated-user-id':user}}));
        if(!result.ok)throw Object.assign(new Error('That match does not belong to you.'),{status:result.status});
        return result.json();
      }:undefined;
      const result = await handler(new Request(request, {headers}), env.DB,{getRoomScore});
      const response = new Response(result.body, result);
      response.headers.set('Cache-Control','private, no-store');
      response.headers.set('X-Content-Type-Options','nosniff');
      if (identity.cookie) response.headers.append('Set-Cookie', identity.cookie);
      return response;
    } catch (error) {
      if(!error.status)console.error({event:'api_unavailable',stage:handler?'game':'session'});
      return json({error:error.status?error.message:'Online features could not connect. Please try again.'},error.status||500);
    }
  }
};
