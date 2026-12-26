// Only fast, read-only operations go through this helper. A stalled network
// request must not use up the entire game loader timeout before we retry.
const issue=error=>{
  const message=String(error?.message||'');
  if(/quota|daily limit|exceeded.*limit/i.test(message))return 'quota';
  if(/no such (table|column)|schema/i.test(message))return 'schema';
  if(/asset service unavailable/i.test(message))return 'upstream_5xx';
  if(/timeout|timed out/i.test(message))return 'timeout';
  if(/network|disconnect|connection|remote node/i.test(message))return 'connection';
  if(/reset|overload|busy/i.test(message))return 'busy';
  return 'other';
};
async function bounded(read,ms){
  let timer;
  try {
    return await Promise.race([read(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Read timeout')),ms);
    })]);
  } finally {clearTimeout(timer);}
}
export async function reliableRead(stage,read,ms=2400){
  const start=Date.now();
  for(let attempt=1;;attempt++){
    try {return await bounded(read,ms);}
    catch(error){
      const reason=issue(error),retry=attempt===1&&reason!=='quota';
      // Never log cookies, profile data, query strings, or raw database errors.
      console.warn({event:'page_read',stage,reason,attempt,retry,elapsedMs:Date.now()-start});
      if(!retry)throw error;
      await new Promise(resolve=>setTimeout(resolve,150));
    }
  }
}

const TTL=30*60_000;
const internal='https://recent-player.internal/';
// One private, server-only object per hashed browser session. It cannot sign a
// player in, authorize API changes or extend the original cookie lifetime.
export class RecentPlayer {
  constructor(ctx){this.storage=ctx.storage;}
  async fetch(request){
    const now=Date.now();
    if(request.method==='DELETE'){
      // Prevent a late background save from undoing a reset.
      await this.storage.put('last',{revoked:true,until:now+TTL});
      await this.storage.setAlarm(now+TTL);
      return new Response(null,{status:204});
    }
    const update=request.method==='PUT'?await request.json():null;
    const last=await this.storage.get('last');
    if(new URL(request.url).pathname==='/xp'){
      if(!last||last.revoked||last.until<=now)return Response.json(null);
      if(request.method==='GET')return Response.json(last.xp||null);
      if(update)await this.storage.put('last',{...last,xp:update});
      return new Response(null,{status:204});
    }
    if(request.method==='GET'){
      return Response.json(last?.until>now&&!last.revoked?last.profile:null);
    }
    if(request.method!=='PUT')return new Response(null,{status:405});
    const {profile,expires,checked}=update;
    const until=Math.min(expires,checked+TTL);
    if(!profile?.code||!(until>now)||last?.revoked||last?.checked>=checked)return new Response(null,{status:204});
    if(last&&last.until>now+TTL-60000&&JSON.stringify(last.profile)===JSON.stringify(profile))return new Response(null,{status:204});
    await this.storage.put('last',{profile,until,checked,xp:last?.xp});
    await this.storage.setAlarm(until);
    return new Response(null,{status:204});
  }
  async alarm(){
    const last=await this.storage.get('last');
    if(last?.until>Date.now())await this.storage.setAlarm(last.until);
    else await this.storage.deleteAll();
  }
}

export function levelCache(binding,key){
  if(!binding||!key)return undefined;
  return {
    read:()=>contact(binding,key,'GET',undefined,'xp'),
    write:data=>contact(binding,key,'PUT',data,'xp')
  };
}
async function contact(binding,key,method,body,path=''){
  const object=binding.get(binding.idFromName(key));
  const result=await object.fetch(new Request(internal+path,{method,body:body&&JSON.stringify(body)}));
  if(!result.ok)throw Error('Profile backup unavailable');
  if(method==='GET')return result.json();
}

export async function pagePlayer(read,binding,key,ctx){
  const checked=Date.now();
  let identity;
  try {identity=await reliableRead('profile',read);}
  catch(error){
    if(binding&&key){
      const profile=await bounded(()=>contact(binding,key,'GET'),1200).catch(()=>null);
      if(profile){
        console.warn({event:'page_recovery',source:'recent_check'});
        return {profile,recovered:true};
      }
    }
    throw error;
  }
  // A successful "missing", expired or resetting result always wins.
  if(binding&&key&&identity.profile&&!identity.resetting){
    const {profile,expires}=identity;
    const save=contact(binding,key,'PUT',{profile,expires,checked})
      .catch(()=>console.warn({event:'page_recovery',source:'save_failed'}));
    if(ctx)ctx.waitUntil(save);
    else await save;
  }
  return identity;
}
export async function forgetPagePlayer(binding,key){
  if(binding&&key)await bounded(()=>contact(binding,key,'DELETE'),3000);
}
