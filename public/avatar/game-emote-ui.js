import {EMOTES,emoteById} from './emote-list.js?v=gameemotes1';
import {readSavedLook} from './catalog.js?v=emotes1';
import {PLAY_EMOTE,FRIEND_EMOTE} from '../multiplayer/room-emotes.js?v=gameemotes1';

const colorOf=value=>/^#[a-f0-9]{6}$/i.test(value||'')?value:'#93c9a6';

export function initGameEmotes({button,menu,stack,frame,profile}){
 const cards=new Map();
 let rendererModule,lastPlay=-Infinity;
 const choices=menu.querySelector('.gameEmoteButtons');

 function close(){
  menu.hidden=true;button.setAttribute('aria-expanded','false');
 }
 function stop(side){
  const card=cards.get(side);
  if(!card)return;
  cards.delete(side);
  cancelAnimationFrame(card.raf);clearTimeout(card.timeout);
  card.animation?.dispose();card.element.remove();
 }
 function show(side,{id,age=0,name,color,look}){
  const emote=emoteById(id);
  if(!emote||!Number.isFinite(age)||age<0||age>=emote.duration*1000)return;
  stop(side);
  const start=performance.now()-age;
  const element=document.createElement('article');
  element.className='gameEmoteCard';
  const player=document.createElement('strong'),caption=document.createElement('span'),canvas=document.createElement('canvas');
  player.textContent=name;caption.textContent=emote.name;
  canvas.width=184;canvas.height=180;canvas.setAttribute('aria-hidden','true');
  element.append(player,canvas,caption);stack.append(element);
  const card={element,timeout:setTimeout(()=>stop(side),emote.duration*1000-age)};
  cards.set(side,card);
  rendererModule??=import('./emote-card.js?v=gameemotes1');
  void rendererModule.then(({createEmoteCard})=>{
   if(cards.get(side)!==card)return;
   card.animation=createEmoteCard(canvas,look,colorOf(color));
   card.animation.play(id,start/1000);
   function render(now){
    if(cards.get(side)===card&&card.animation.draw(now/1000))card.raf=requestAnimationFrame(render);
   }
   card.raf=requestAnimationFrame(render);
  }).catch(()=>{canvas.hidden=true;});
 }

 function choose(emote){
  const game=frame();
  if(!game)return;
  close();
  const now=performance.now();
  if(now-lastPlay>=800){
   lastPlay=now;
   show('you',{id:emote.id,name:'You',color:profile().color,look:readSavedLook()});
   game.contentWindow?.postMessage({type:PLAY_EMOTE,id:emote.id},location.origin);
  }
  game.focus();
 }
 for(const emote of EMOTES){
  const item=document.createElement('button');
  item.type='button';item.textContent=emote.name;item.dataset.emote=emote.id;
  item.addEventListener('pointerdown',event=>event.preventDefault());
  item.addEventListener('click',()=>choose(emote));
  choices.append(item);
 }
 button.addEventListener('pointerdown',event=>event.preventDefault());
 button.addEventListener('click',event=>{
  if(!menu.hidden){close();return;}
  const favorite=document.documentElement.dataset.favoriteEmote;
  for(const option of choices.children){
   const emote=emoteById(option.dataset.emote);
   option.textContent=(favorite===emote.id?'★ ':'')+emote.name;
   if(favorite===emote.id)option.style.order='-1';else option.style.order='';
  }
  const first=Array.from(choices.children).find(el=>el.dataset.emote===favorite);
  if(first)choices.prepend(first);
  menu.hidden=false;button.setAttribute('aria-expanded','true');
  if(event.detail===0)choices.querySelector('button')?.focus();
 });
 menu.addEventListener('keydown',event=>{
  if(event.key==='Escape'){close();button.focus();}
 });
 document.addEventListener('click',event=>{
  if(!menu.hidden&&!button.contains(event.target)&&!menu.contains(event.target))close();
 });
 return {reset(){close();stop('you');stop('friend');lastPlay=-Infinity;},message(data){
  if(data?.type!==FRIEND_EMOTE||!frame()?.dataset.room)return;
  const name=String(data.name||'Friend').slice(0,16);
  show('friend',{...data,name});
 }};
}
