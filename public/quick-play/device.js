// Allow only this browser's active save generation. Never adopt a moved
// account, clear another generation or create an account while offline.
(()=>{
 const marker=document.querySelector('meta[name=saved-device]')?.content;
 if(!marker)return;
 const raw=localStorage,session=sessionStorage;
 const epoch=raw.getItem('__archerbox_restart_epoch')||'';
 const prefix=epoch?'archerbox-save:'+epoch+':':'';
 const read=k=>raw.getItem(prefix+k);
 const current=()=>!raw.getItem('__archerbox_restart_pending')&&!raw.getItem('__archerbox_incoming_move')&&
  !read('archerbox-outgoing-move')&&(raw.getItem('__archerbox_restart_epoch')||'')===epoch&&
  (!read('archerbox-verified-device')||read('archerbox-verified-device')===marker);
 let profile;
 try{profile=JSON.parse(read('archerbox-lobby-v1'))?.profile}catch{}
 const ok=current()&&/^[A-Za-z0-9_]{3,16}$/.test(profile?.name||'');
 function scoped(storage){
  const allowed=k=>ok&&current()&&!String(k).startsWith('__archerbox_')&&!String(k).startsWith('archerbox-save:');
  const keys=()=>Object.keys(storage).filter(k=>k.startsWith(prefix)&&allowed(k.slice(prefix.length)));
  return {
   get length(){return keys().length},key:i=>keys()[i]?.slice(prefix.length)??null,
   getItem:k=>allowed(k)?storage.getItem(prefix+k):null,
   setItem(k,v){if(!allowed(k))throw Error('Reopen your saved player.');storage.setItem(prefix+k,v)},
   removeItem(k){if(allowed(k))storage.removeItem(prefix+k)},
   clear(){throw Error('Restart is only available in your regular profile.')}
  };
 }
 Object.defineProperty(window,'localStorage',{value:scoped(raw)});
 Object.defineProperty(window,'sessionStorage',{value:scoped(session)});
 if(!ok){
  if(location.pathname.startsWith('/games/'))location.replace('/saved');
  return;
 }
 window.savedPlayer={...profile,marker,current,epoch};
 const send=window.fetch.bind(window);
 window.fetch=(input,options)=>{
  const url=new URL(input.url||input,location.href);
  if(url.origin===location.origin&&url.pathname.startsWith('/api/')&&url.pathname!=='/api/saved'&&!url.pathname.startsWith('/api/social/room/00000000-0000-f001-8000-'))
   return Promise.resolve(Response.json({error:'Reconnect your profile to use this feature.'},{status:503}));
  return send(input,options);
 };
 window.addEventListener('storage',()=>{if(!current())location.replace('/saved')});
})();
