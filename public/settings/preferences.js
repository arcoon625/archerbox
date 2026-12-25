export const storeKey='archerbox-settings-v1';
export const defaults={
 graphics:'high',performance:false,shake:true,sensitivity:100,stick:100,fps:false,keys:{},
 master:100,music:0,effects:100,mute:false,emote:'wave',
 mode:'dark',accent:'#c0f16b',background:'plain',buttons:'rounded',
 friendAlerts:true,inviteAlerts:true,messages:true,eventAlerts:true,releases:true
};
export function read(key,fallback={}){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export const prefs={...defaults,...read(storeKey)};
for(const [key,min,max] of [['master',0,100],['music',0,100],['effects',0,100],['sensitivity',25,200],['stick',70,145]]){
 if(!Number.isFinite(prefs[key])||prefs[key]<min||prefs[key]>max)prefs[key]=defaults[key];
}
if(!prefs.keys||typeof prefs.keys!=='object')prefs.keys={};
export const colorOptions=['#c0f16b','#7be3ed','#bfa1ff','#ffb38b','#ff94bb'];
const gameClockKey='archerbox-playtime-v1';
export function duration(ms){
 const secs=Math.floor(ms/1000),mins=Math.floor(secs/60);
 return mins>=60?Math.floor(mins/60)+'h '+mins%60+'m':mins?mins+'m '+secs%60+'s':secs+'s';
}
export function createClock(){
 let id=null,start=null;
 function checkpoint(game=id){
  const now=Date.now();
  if(id&&start!==null){
   const rows=read(gameClockKey);
   rows[id]={time:(rows[id]?.time||0)+Math.max(0,Math.min(60000,now-start)),last:now};
   try{localStorage.setItem(gameClockKey,JSON.stringify(rows))}catch{}
  }
  id=game;start=game&&!document.hidden?now:null;
 }
 document.addEventListener('visibilitychange',()=>checkpoint());
 window.addEventListener('pagehide',()=>{checkpoint();start=null});
 window.addEventListener('pageshow',()=>checkpoint());
 setInterval(()=>{if(id)checkpoint()},15000);
 return {set:checkpoint,read:()=>{checkpoint();return read(gameClockKey)}};
}
export const bindings={KeyW:'Forward',KeyA:'Left',KeyS:'Back',KeyD:'Right',Space:'Jump / action',ShiftLeft:'Sprint',KeyE:'Interact',KeyR:'Reload',KeyF:'Special',KeyQ:'Ability'};
export function keyLabel(code){return code.replace(/^Key|^Digit/,'').replace('ShiftLeft','Left Shift').replace('Arrow','')}
export function assignKey(keys,action,code){
 const next={...keys};
 const owner=[...new Set([...Object.keys(bindings),...Object.keys(keys),code])].find(k=>(next[k]||k)===code);
 if(owner)next[owner]=next[action]||action;
 next[action]=code;
 return next;
}
