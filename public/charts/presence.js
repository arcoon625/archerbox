export function createGamePresence(){
 const tab=crypto.randomUUID();
 let game=null,seq=0;
 function update(visible=document.visibilityState==='visible'){
  void fetch('/api/charts/presence',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
   body:JSON.stringify({tab,game:visible?game:null,seq:++seq})}).catch(()=>{});
 }
 document.addEventListener('visibilitychange',()=>{if(game)update();});
 window.addEventListener('pagehide',()=>{if(game)update(false);});
 window.addEventListener('pageshow',event=>{if(event.persisted&&game)update();});
 setInterval(()=>{if(game&&!document.hidden)update();},25000);
 return {set(next){
  if(game===next)return;
  game=next;
  update();
 }};
}
