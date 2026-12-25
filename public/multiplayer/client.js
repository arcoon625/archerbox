import {createPlayback} from './playback.js';
import {createMatchTransport} from './transport.js?v=gameemotes1';
import {friendGame} from './catalog.js?v=dogpack1';
export const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function matchClientId(id,resumeOnReload){
 const fresh=crypto.randomUUID();
 if(!resumeOnReload)return fresh;
 try{
  const key='archerbox-match-client:'+id;
  const saved=sessionStorage.getItem(key);
  if(/^[a-f0-9-]{36}$/.test(saved||''))return saved;
  sessionStorage.setItem(key,fresh);
 }catch{}
 return fresh;
}
export function connectMatch({game,onRoom,onWaiting,input=()=>({}),ready=()=>({}),startButton='start',mount=null,onClosed=()=>{},onError=()=>{},resumeOnReload=false}){
 const id=new URLSearchParams(location.search).get('room');if(!id||!/^[a-f0-9-]{36}$/.test(id))return null;
 const clientId=matchClientId(id,resumeOnReload),button=document.getElementById(startButton),meta=friendGame(game),panel=mount||document.createElement('aside');
 if(!mount)panel.id='friendMatchPanel';panel.setAttribute('aria-label','Friend match');panel.innerHTML='<b></b><span role="status"></span><button type="button" hidden>Play in this tab</button><button type="button">Leave match</button>';if(!mount)document.body.append(panel);
 if(!mount){const style=document.createElement('style');style.textContent='#friendMatchPanel{position:fixed;right:14px;bottom:14px;z-index:70;width:min(315px,calc(100% - 28px));background:#14271ff2;color:#f2f6e9;border:1px solid #c0f16b88;border-radius:12px;padding:13px 15px;font:12px/1.5 Arial;box-shadow:0 8px 30px #0004}#friendMatchPanel b,#friendMatchPanel span{display:block}#friendMatchPanel b{font-size:13px;color:#c0f16b}#friendMatchPanel span{margin:5px 0 10px}#friendMatchPanel button{font:700 11px Arial;padding:8px 10px;margin:0 6px 0 0;border:1px solid #c0f16b66;border-radius:6px;background:#c0f16b;color:#173323;cursor:pointer}#friendMatchPanel button:last-child{background:transparent;color:#dfedce}#friendMatchPanel.compact{top:8px;bottom:auto;right:58px;width:auto;max-width:calc(100% - 175px);padding:5px 9px;pointer-events:none;opacity:.85}#friendMatchPanel.compact span,#friendMatchPanel.compact button{display:none}#friendMatchPanel.compact b{font-size:9px}@media(max-width:650px){#friendMatchPanel{bottom:8px;padding:10px;max-width:270px}#friendMatchPanel.compact{max-width:calc(100% - 155px);right:51px;top:6px}#friendMatchPanel.compact b{font-size:8px}}';document.head.append(style);}
 const title=panel.querySelector('b'),status=panel.querySelector('span'),claim=panel.querySelector('button'),leaveButton=panel.querySelector('button:last-child');
 const playback=createPlayback();
 let closed=false,last=null,failures=0,eventSequence=Date.now()*1000;
 const api={get room(){return last},get controlling(){return last?.controlling===true},get running(){return last?.status==='playing'&&last?.controlling===true},frame(now=performance.now()){playback.frame(now)},ready(config=ready()){if(last&&['finished','left'].includes(last.status)){api.leave();return}transport.command({action:'ready',config})},event(type,args={}){if(!api.running)return;transport.command({action:'event',event:type,args,eventSeq:++eventSequence})},leave(){if(closed)return;closed=true;transport.stop();navigator.sendBeacon('/api/social/room/'+id,new Blob([JSON.stringify({action:'leave',clientId})],{type:'application/json'}));if(window.parent===window)location.assign('../../');else window.parent.postMessage({type:'archerbox:lobby'},location.origin);},closed:false};
 claim.onclick=()=>{transport.command({action:'claim'})};leaveButton.onclick=()=>api.leave();button.textContent='CONNECTING TO FRIEND…';button.disabled=true;button.onclick=()=>api.ready();
 function receive(data){
  if(data.game&&data.game!==game){status.textContent='Open this match from its invitation.';button.disabled=true;transport.stop();return;}
  playback.receive(data.match,performance.now(),data.match?.phase==='training'?'playing':data.status);last=data;failures=0;
  const city=game==='skyline-chase';
  title.textContent=meta.name+(city?' · '+data.players.length+' players + '+(14-data.players.length)+' CPUs':' · FRIEND MATCH');
  claim.hidden=data.controlling!==false;panel.classList.toggle('compact',data.status==='playing'&&data.controlling);
  const message=data.status==='waiting'?data.players.map(p=>p.name+' · '+(p.away?'Away':p.ready?'Ready ✓':'Choosing')).join(' / '):data.status==='countdown'?'Both friends ready. Starting together…':data.status==='left'?data.message||'Your friend left the match.':data.controlling===false?'This match is controlled in another tab.':data.status==='finished'?'Match complete! Send another invite to play again.':'Playing with '+data.players.filter(p=>!p.you).map(p=>p.name).join(', ');
   if(status.textContent!==message)status.textContent=message;
   if(data.status==='waiting'){
    const you=data.players.find(p=>p.you);
    button.textContent=city?(you?.ready?'Waiting for everyone…':'Ready to play ▶'):(you?.ready?'WAITING FOR YOUR FRIEND…':'READY TO PLAY WITH FRIEND ▶');
    button.disabled=!!you?.ready;onWaiting?.(data);
   }
   else if(data.status==='left'){api.closed=true;transport.stop();onClosed(data);}else {onRoom(data);if(data.status==='finished')transport.stop();}
 }
 const transport=createMatchTransport({id,clientId,input:()=>last?.controlling?input():{},onRoom:receive,onError:message=>{onError(message);if(++failures>=2){panel.classList.remove('compact');status.textContent=message+' Reconnecting…';}}});
 return api;
}
