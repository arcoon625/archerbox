// Installed before a game's own scripts, after its player-specific storage.
(()=>{
 const key='archerbox-settings-v1';
 let prefs={};
 const gains=new Map(),nativeRatio=window.devicePixelRatio||1;
 let meter,raf,frames=0,last=0;
 function sample(now){
  if(!prefs.fps)return;
  if(!last)last=now;
  frames++;
  if(now-last>=600){
   meter.textContent=Math.round(frames*1000/(now-last))+' FPS';
   last=now;frames=0;
  }
  raf=requestAnimationFrame(sample);
 }
 function meterState(){
  const root=document.documentElement;
  root.style.removeProperty('--touch-stick-size');
  const scale=(prefs.stick??100)/100;
  if(scale!==1){
   const base=getComputedStyle(root).getPropertyValue('--touch-stick-size').trim()||'clamp(80px,25vmin,110px)';
   root.style.setProperty('--touch-stick-size','calc('+base+' * '+scale+')');
  }
  const stick=document.querySelector('#stick');
  if(stick&&/\/(jurassic-island|dodgeball-arena|shark-attack)\//.test(location.pathname)){
   stick.style.width=stick.style.height=prefs.stick&&prefs.stick!==100?'var(--touch-stick-size)':'';
  }
  if(!document.body)return;
  if(!meter){
   meter=document.createElement('output');
   meter.style.cssText='position:fixed;z-index:2147483647;right:8px;top:7px;background:#101a17df;color:#c0f16b;border-radius:6px;padding:4px 7px;font:bold 11px monospace;pointer-events:none';
   meter.setAttribute('aria-live','off');
   document.body.append(meter);
  }
  cancelAnimationFrame(raf);meter.hidden=!prefs.fps;
  frames=last=0;
  if(prefs.fps)raf=requestAnimationFrame(sample);
 }
 const level=()=>prefs.mute?0:(prefs.master??100)*(prefs.effects??100)/10000;
 function refresh(){
  try{prefs=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const ratio=prefs.performance ? 0.7 : ({low:.85,medium:1,high:nativeRatio,ultra:Math.max(2,nativeRatio)})[prefs.graphics]||nativeRatio;
  try{Object.defineProperty(window,'devicePixelRatio',{configurable:true,value:ratio})}catch{}
  window.archerGameSettings=prefs;
  for(const [ctx,gain] of gains)if(ctx.state==='closed')gains.delete(ctx);else gain.gain.value=level();
  meterState();
 }
 refresh();
 document.addEventListener('DOMContentLoaded',meterState);
 window.addEventListener('storage',e=>{if(e.key===key)refresh()});
 // The games synthesize effects and play commentary through Web Audio.
 // Route only the final speaker connection through a shared gain per context.
 if(window.AudioNode){
  const connect=AudioNode.prototype.connect,disconnect=AudioNode.prototype.disconnect;
  AudioNode.prototype.connect=function(target,...args){
   const ctx=this.context;
   if(target===ctx.destination){
    if(!gains.has(ctx)){
     const bus=ctx.createGain();bus.gain.value=level();connect.call(bus,target);gains.set(ctx,bus);
    }
    connect.call(this,gains.get(ctx),...args);return target;
   }
   return connect.call(this,target,...args);
  };
  AudioNode.prototype.disconnect=function(...args){
   if(args[0]===this.context.destination&&gains.has(this.context))args[0]=gains.get(this.context);
   return disconnect.apply(this,args);
  };
 }
 window.addEventListener('mousemove',e=>{
  const scale=(prefs.sensitivity??100)/100;
  if(scale!==1)for(const k of ['movementX','movementY'])Object.defineProperty(e,k,{value:e[k]*scale,configurable:true});
 },true);
 const held=new Map();
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;
  const original=e.code;
  const mapped=held.get(original)||Object.keys(prefs.keys||{}).find(k=>prefs.keys[k]===original);
  if(type==='keyup')held.delete(original);
  if(!mapped||mapped===original)return;
  if(type==='keydown')held.set(original,mapped);
  const key=mapped==='Space'?' ':mapped.startsWith('Key')?mapped.slice(3).toLowerCase():mapped.startsWith('Digit')?mapped.slice(5):mapped.startsWith('Shift')?'Shift':mapped;
  Object.defineProperties(e,{code:{value:mapped},key:{value:key},keyCode:{value:mapped==='Space'?32:key.toUpperCase().charCodeAt(0)}});
 },true);
 window.addEventListener('blur',()=>held.clear());
})();
