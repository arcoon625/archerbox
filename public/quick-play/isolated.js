// Temporary saves live in this tab, never in the profile's wallet or outbox.
(()=>{
 const store=window.sessionStorage;
 const prefix='quick:'+document.querySelector('meta[name="guest"]')?.content+':';
 for(const key of ['sessionStorage','localStorage']){
  const root=prefix+key+':';
  const keys=()=>Object.keys(store).filter(k=>k.startsWith(root));
  Object.defineProperty(window,key,{value:{
   get length(){return keys().length},key(i){return keys()[i]?.slice(root.length)??null},
   getItem:k=>store.getItem(root+k),setItem:(k,v)=>store.setItem(root+k,v),
   removeItem:k=>store.removeItem(root+k),clear:()=>keys().forEach(k=>store.removeItem(k))
  }});
 }
 const send=window.fetch.bind(window);
 window.fetch=(input,options)=>{
  const url=new URL(input.url||input,location.href);
  if(url.origin===location.origin&&url.pathname.startsWith('/api/')&&!url.pathname.startsWith('/api/social/room/00000000-0000-f000-8000-'))
   return Promise.resolve(Response.json({error:'Open your regular profile for this feature.'},{status:503}));
  return send(input,options);
 };
})();
