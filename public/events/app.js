import {eventWindowLabel} from './schedule.js?v=holidays1';

const copy={
 'anniversary':'Earn double player XP in every game.',
 'pull-day':'Every NFL Dream Team pack includes a 99 OVR player. Every Creature Vault pack includes a Legendary Prism.'
};
const symbols={'new-year':'✷','snow-day':'❄',valentine:'♥','lucky-day':'♧','summer-splash':'☀','harvest-fest':'❧','spring-bloom':'❀',anniversary:'2×','pull-day':'✦',halloween:'◉',winter:'❄'};
const escape=text=>String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function initEvents(root){
 let timer=null,request=null,open=false;
 async function refresh(){
  request?.abort();
  const controller=new AbortController();
  request=controller;
  try{
   const response=await fetch('/api/charts/events',{cache:'no-store',signal:controller.signal});
   if(!response.ok)throw Error('Could not load events.');
   const {events}=await response.json();
   if(!open||request!==controller)return;
   root.querySelector('.eventCards').innerHTML=events.map(event=>{
    const item=event.item;
    const reward=item?'<div class="eventReward"><div><strong>'+escape(item.name)+'</strong><small>'+item.price+' Archcoins</small></div><a href="#avatar?item='+encodeURIComponent(item.id)+'">Preview in Avatar ↗</a></div>':'';
    const activities=event.id==='pull-day'?'<div class="eventLinks"><a href="#play/gridiron-dream-team">NFL Dream Team ↗</a><a href="#play/creature-vault">Creature Vault ↗</a></div>':'';
    return '<article class="eventCard" data-live="'+event.active+'"><span class="eventIcon" aria-hidden="true">'+(symbols[event.id]||'✦')+'</span>'+
     '<div class="eventCardMain"><div class="eventDate">'+(event.active?'<strong>Live</strong> ':'')+escape(eventWindowLabel(event))+'</div><h2>'+escape(event.name)+'</h2>'+
     (copy[event.id]?'<p>'+copy[event.id]+'</p>':'')+reward+activities+'</div></article>';
   }).join('');
  }catch(error){
   if(open&&request===controller&&error.name!=='AbortError')root.querySelector('.eventCards').textContent='Could not load events. Open Events again to retry.';
  }
 }
 return {
  open(){
   if(open)return;
   open=true;root.hidden=false;
   root.innerHTML='<header class="eventsHeading"><h1>Events</h1><p>Special days, rewards, and avatar items. All dates use Pacific time and repeat each year.</p></header><div class="eventCards" aria-live="polite">Loading events…</div>';
   void refresh();
   timer=setInterval(()=>{if(!document.hidden)void refresh();},60000);
  },
  close(){
   open=false;root.hidden=true;
   request?.abort();clearInterval(timer);
  }
 };
}
