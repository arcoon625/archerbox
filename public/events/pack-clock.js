import {pullDay,eventDateLabel} from './schedule.js?v=pullday1';

export function createEventClock({fetcher=globalThis.fetch,localNow=Date.now,elapsed=()=>performance.now()}={}){
 let sample=null,pending=null,checkedAt=null;
 function now(){
  return sample?sample.time+Math.max(0,elapsed()-sample.at):localNow();
 }
 function sync(){
  if(pending)return pending;
  const at=elapsed();
  if(checkedAt!==null&&at-checkedAt<60000)return Promise.resolve(now());
  checkedAt=at;
  pending=(async()=>{
   try{
    const response=await fetcher('/api/charts/events',{cache:'no-store',signal:AbortSignal.timeout(2500)});
    if(response.ok){
     const {asOf}=await response.json();
     if(Number.isFinite(asOf))sample={time:asOf,at:elapsed()};
    }
   }catch{
    // Browser-saved packs also open when the event clock is offline.
   }
   return now();
  })().finally(()=>pending=null);
  return pending;
 }
 return {now,sync};
}

export function createPullDayClock(options){
 const clock=createEventClock(options);
 return {current:()=>pullDay(clock.now()),sync:async()=>pullDay(await clock.sync())};
}

export function renderPackEvent(region,event,guarantee){
 region.dataset.active=String(event.active);
 region.querySelector('strong').textContent=event.active?'Pull Day is live':'Pull Day · '+eventDateLabel(event);
 region.querySelector('span').textContent=guarantee+' · Pacific Time';
}
