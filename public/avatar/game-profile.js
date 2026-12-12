import {readSavedLook,validateLook,STORAGE_KEY} from './catalog.js?v=emotes1';

const localPortrait='archerbox-avatar-portrait-v1';
const cachedFace=()=>{
 try{
  const saved=localStorage.getItem(localPortrait);
  return saved?.startsWith('data:image/png;base64,')&&saved.length<180000?saved:null;
 }catch{return null;}
};

export function initGameProfile({button,dialog,profile,active,onEdit}){
 const face=button.querySelector('img'),full=dialog.querySelector('img');
 const initial=button.querySelector('.gameAvatarInitial'),fallback=dialog.querySelector('.gameAvatarFallback');
 const name=dialog.querySelector('h2'),close=dialog.querySelector('[data-avatar-close]');
 let key=null,module,request=0;
 function paint(next,cached){
  const thumbnail=next?.face||cached;
  if(thumbnail){face.src=thumbnail;face.hidden=false;}else{face.removeAttribute('src');face.hidden=true;}
  initial.hidden=!!thumbnail;
  if(next?.full){full.src=next.full;full.hidden=false;}else{full.removeAttribute('src');full.hidden=true;}
  fallback.hidden=!!next?.full;
 }
 function refresh(){
  if(!active())return;
  const player=profile(),saved=readSavedLook(),look=validateLook(saved),next=JSON.stringify(look);
  button.title=player.name+'’s avatar';
  name.textContent=player.name+'’s avatar';
  initial.textContent=(player.name[0]||'A').toUpperCase();
  fallback.textContent=initial.textContent;
  button.style.setProperty('--avatar-accent',player.color);
  dialog.style.setProperty('--avatar-accent',player.color);
  if(next===key)return;
  key=next;
  const revision=++request,cache=saved?cachedFace():null;
  paint(null,cache);
  module??=import('./game-portrait.js?v=playavatar1');
  void module.then(({renderGamePortrait})=>{
   if(revision!==request||!active()){if(revision===request)key=null;return;}
   paint(renderGamePortrait(look),cache);
  }).catch(()=>{if(revision===request)paint(null,cache);});
 }
 button.onclick=()=>{
  refresh();
  if(!dialog.open)dialog.showModal();
 };
 close.onclick=()=>dialog.close();
 dialog.querySelector('[data-avatar-edit]').onclick=onEdit;
 window.addEventListener('storage',event=>{
  if(event.key===STORAGE_KEY||event.key===null)refresh();
 });
 return {refresh,close(){if(dialog.open)dialog.close();}};
}
