import {deviceAlias} from './device.js';
import {reliableRead} from './profile-recovery.js';
import {usernameChoice} from '../public/onboarding/rules.js';
export const privateResponse=response=>{
  const copy=new Response(response.body,response);
  copy.headers.set('Cache-Control','private, no-store');
  copy.headers.set('Vary','Cookie');
  copy.headers.set('X-Content-Type-Options','nosniff');
  return copy;
};
export async function savedPlayer(db,id) {
  if(!db||!id)return null;
  const row=await db.prepare('SELECT name,color,code FROM social_profiles WHERE id=?').bind(id).first();
  return row?{name:row.name,color:row.color,code:row.code}:null;
}
export async function registrationBody(request) {
  const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail('Send your username as JSON.',415);
  if(Number(request.headers.get('Content-Length'))>4096)fail('That username request is too large.',413);
  const raw=await request.text();if(raw.length>4096)fail('That username request is too large.',413);
  let body;try{body=JSON.parse(raw)}catch{fail('Enter a username to continue.')}
  if(!body||typeof body!=='object'||Array.isArray(body))fail('Enter a username to continue.');
  const choice=usernameChoice(body.username);if(choice.error)fail(choice.error);
  return {name:choice.name,color:'#c0f16b'};
}
async function pageAsset(env,request){
  if(!['GET','HEAD'].includes(request.method))return env.ASSETS.fetch(request);
  return reliableRead('page_asset',async()=>{
    const response=await env.ASSETS.fetch(request);
    if(response.status>=500)throw Error('Asset service unavailable');
    return response;
  },3500);
}

export async function runtimeDocument(asset,request,env,profile,recovered=false){
  if(asset.status===304){
    const headers=new Headers(request.headers);
    for(const name of ['If-None-Match','If-Modified-Since','Range'])headers.delete(name);
    asset=await pageAsset(env,new Request(request,{method:'GET',headers,redirect:'follow'}));
  }
  const code=/^[a-z0-9]{10}$/i.test(profile?.code||'')?profile.code:'';
  // The private lobby response already has a verified profile. Reuse it on
  // first paint only. History restores must still revalidate the current cookie.
  const lobby=code&&['/','/index','/index.html'].includes(new URL(request.url).pathname);
  const initial=lobby?'<meta name="archerbox-profile" content="'+encodeURIComponent(JSON.stringify(profile))+'">':'';
  const gameScript=new URL(request.url).pathname.startsWith('/games/')?'<script src="/settings/game.js?v=1"></script>':'';
  const device=lobby&&!recovered?await deviceAlias(request):'';
  const marker=device?'<meta name="verified-device" content="'+device+'">':'';
  const markup=initial+marker+'<meta name="archerbox-player-key" content="'+code+'"><script src="/player-runtime.js?v=settings1"></script>'+gameScript;
  // HTML allows an implicit head or even an omitted <html> tag. Install the
  // same session and save guards before the first game script in every case.
  const source=await asset.text();
  const anchor=/<head(?:\s[^>]*)?>/i.test(source)?/<head(?:\s[^>]*)?>/i:
    /<html(?:\s[^>]*)?>/i.test(source)?/<html(?:\s[^>]*)?>/i:/^\s*(?:<!doctype[^>]*>)?/i;
  const html=source.replace(anchor,match=>match+markup);
  const headers=new Headers(asset.headers);
  for(const name of ['Content-Length','Content-Encoding','ETag','Last-Modified'])headers.delete(name);
  if(recovered)headers.set('X-Archerbox-Connection','recent-check');
  return privateResponse(new Response(html,{status:asset.status,headers}));
}
export async function gateDocument(request,env,getIdentity) {
  const navigation=request.headers.get('Accept')?.includes('text/html')||['document','iframe'].includes(request.headers.get('Sec-Fetch-Dest'));
  const asset=navigation?await pageAsset(env,request):await env.ASSETS.fetch(request);
  let contentType=asset.headers.get('Content-Type');
  if(asset.status===304&&!contentType){
    const headers=new Headers(request.headers);
    for(const name of ['If-None-Match','If-Modified-Since','Range'])headers.delete(name);
    const metadata=await pageAsset(env,new Request(request,{method:'HEAD',headers}));
    contentType=metadata.headers.get('Content-Type');
  }
  // A 304 still asks the browser to use a cached HTML page. Check the profile
  // before authorizing that cached page, just as for a fresh 200 response.
  if((asset.status!==304&&(asset.status<200||asset.status>=300))||!contentType?.toLowerCase().includes('text/html'))return asset;
  // Inspect the actual asset type rather than trusting URL spelling, extensions, or
  // browser headers. Extensionless and URL-encoded game documents get the same gate.
  if(!env.DB)return reconnectPage();
  let identity;
  try {identity=await getIdentity();}
  catch{console.error({event:'page_unavailable',stage:'profile'});return reconnectPage();}
  const {profile}=identity,url=new URL(request.url);
  if(identity.resetting||url.pathname.startsWith('/reset/recover')){
    const recovery=await pageAsset(env,new Request(new URL('/reset/recover.html',url)));
    return runtimeDocument(recovery,request,env,profile);
  }
  if(profile){
    if(url.pathname.startsWith('/onboarding'))return privateResponse(Response.redirect(new URL('/',url),303));
    return runtimeDocument(asset,request,env,profile,identity.recovered);
  }
  let path=url.pathname;try{path=decodeURIComponent(path)}catch{}
  const game=path.replace(/\/{2,}/g,'/').match(/^\/games\/([a-z0-9-]+)(?:\/|$)/)?.[1];
  if(game){
    const target=new URL('/',url);target.hash='play/'+game+url.search;
    return privateResponse(Response.redirect(target,303));
  }
  const welcome=new URL('/onboarding/index.html',url);
  return runtimeDocument(await pageAsset(env,new Request(welcome,{method:request.method==='HEAD'?'HEAD':'GET'})),request,env,null);
}

// This page must work even when the game bundle or database is unavailable.
// Keep the requested game/room URL. Never create or reset a player here.
export function reconnectPage(){
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Reconnecting · Archerbox</title>
<style>
body{margin:0;min-height:100svh;display:grid;place-items:center;background:#141720;color:#f8fafc;font:16px/1.5 system-ui,sans-serif}
main{padding:28px;max-width:26rem;text-align:center}strong{color:#c0f16b;letter-spacing:.1em}h1{font-size:1.7rem;margin:.7em 0 .3em}
p{color:#d1d5e0;margin:.6em auto 1.4em}button{font:inherit;font-weight:750;color:#182613;background:#c0f16b;padding:12px 26px;border:none;border-radius:12px;cursor:pointer}
</style></head><body><main><strong>ARCHERBOX</strong><h1>Let’s reconnect</h1>
<p>Archerbox couldn’t connect just now. Your progress hasn’t been reset.</p>
<p><a id="device" href="/saved" style="display:inline-block;border-radius:14px;padding:14px 18px;background:#c0f16b;color:#182613;text-decoration:none;font-weight:800">Play with my saved progress →</a></p>
<p id="status" role="status">Try again in a moment.</p><button onclick="location.reload()">Try again</button>
<p><a id="quick" style="color:#c0f16b;font-weight:750" href="/quick">Quick Play · Solo or room code →</a></p></main>
<script>
try {
  document.getElementById('device').hash=location.hash;
  document.getElementById('quick').hash=location.hash;
  const key='archerbox-connection-attempts', now=Date.now();
  const recent=JSON.parse(sessionStorage.getItem(key)||'[]').filter(t=>now-t<120000);
  const delay=[3,10,30][recent.length];
  if(delay){
    document.getElementById('status').textContent='Trying again automatically in '+delay+' seconds…';
    setTimeout(()=>{
      sessionStorage.setItem(key,JSON.stringify([...recent,Date.now()]));
      location.reload();
    },delay*1000);
  }
} catch {}
</script></body></html>`;
  return privateResponse(new Response(html,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Retry-After':'3'}}));
}
