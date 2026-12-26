import {scoreEvent,validRun} from './rules.js?v=mega1';

const prefix=marker=>'archerbox-device-score:'+marker+':';
export function queueDeviceScore(storage,marker,{game,event,run,progress}){
 if(!marker||!validRun(run)||!scoreEvent(game,event,progress))return;
 const key=prefix(marker)+game+':'+event+':'+run;
 const old=JSON.parse(storage.getItem(key)||'null');
 if(!old||old.progress<progress)storage.setItem(key,JSON.stringify({game,event,run,progress}));
}

// Only a freshly verified lobby starts this process. Never convert room
// scores into solo scores or delete a local result before the server accepts it.
export function syncDeviceScores(marker,owner,{storage=localStorage,send=fetch,changed=()=>{}}={}){
 const sessions=new Map(),root=prefix(marker);
 const pending=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k?.startsWith(root));
 const post=async(path,body)=>{
  const response=await send('/api/charts/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Saved-Device':marker,'X-Archerbox-Player':owner},body:JSON.stringify(body)});
  if(!response.ok)throw Error(String(response.status));
  return response.json();
 };
 return async()=>{
  let updated=false;
  for(const key of pending().slice(0,50)){
   try{
    const raw=storage.getItem(key);
    if(!raw)continue;
    const {game,event,run,progress}=JSON.parse(raw);
    if(!scoreEvent(game,event,progress)||!validRun(run))continue;
    if(!sessions.has(game))sessions.set(game,(await post('play',{game})).session);
    const result=await post('progress',{game,event,run,progress,session:sessions.get(game)});
    if(!result.ok)continue;
    updated=true;
    if(storage.getItem(key)===raw)storage.removeItem(key);
   }catch(error){
    if(error.message==='410')sessions.clear();
    if(!['400','404'].includes(error.message))break;
   }
  }
  if(updated)changed();
  return pending().length;
 };
}
