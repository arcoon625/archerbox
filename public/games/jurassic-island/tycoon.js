import {park,fresh,restorePark,count,income,cost,shopCost,act} from './park.js?v=walk1';

import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
const $=id=>document.getElementById(id),nav=document.querySelector('nav'),dialog=document.querySelector('dialog');
const money=n=>'$'+n.toLocaleString('en-US'),saveKey='archerbox-dino-tycoon-v1',run=createCoinRun('jurassic-island');
let session;
const inRoom=/^[a-f0-9-]{36}$/.test(new URLSearchParams(location.search).get('room')||'');
$('invite').hidden=inRoom;
$('leavePark').hidden=!inRoom;
$('invite').onclick=()=>{if(parent===window)location.assign('../../#friends/jurassic-island');else parent.postMessage({type:'archerbox:park-friends'},location.origin)};
let g=fresh(),mode='',timer,missions=0;
try{const s=JSON.parse(localStorage.getItem(saveKey));g=restorePark(s)}catch{}
let i=Math.min(count(g),park.length-1),set=()=>{};
function note(msg){clearTimeout(timer);$('notice').textContent=msg;timer=setTimeout(()=>$('notice').textContent='',3100)}
function toggleTour(target){
 const walking=$('tour').hidden;
 if(!walking&&Number.isInteger(target)){
  if(session?.inspect(target))return;
  if(target>count(g))return note('Hatch '+park[count(g)].name+' first');
  i=target;
 }
 $('tour').hidden=!walking;
 document.querySelector('main').hidden=walking;
 $('walk').textContent=walking?'Exit walk':'Walk park';
 document.body.classList.toggle('walking',walking);
 if(walking&&session?.enter())return;
 session?.exit();
 set.walk(walking,i,g);
 if(!walking)show();
}
$('walk').disabled=true;
$('walk').textContent='Loading 3D…';
import('./habitat.js?v=parks1').then(({habitat})=>{
 set=habitat($('world'),toggleTour);
 set(i,g);
 $('walk').onclick=()=>toggleTour();
 $('walk').textContent='Walk park';
 $('walk').disabled=false;
 if(inRoom){
  note('Connecting to friends…');
  import('./visits.js').then(({visits})=>{session=visits(g,set,toggleTour,note)}).catch(()=>note('Visit unavailable. Try inviting again.'));
 }
}).catch(error=>{
 console.error(error);$('walk').hidden=true;set=()=>{};note('3D unavailable. You can still manage the park.');
});
function save(){try{localStorage.setItem(saveKey,JSON.stringify(g))}catch{note('Storage unavailable. This park cannot save.')}}
run.begin();
function funds(){
 $('cash').textContent=money(g.cash);$('rate').textContent='+'+money(income(g))+'/s';
 const lv=g.levels[i],d=park[i],ready=g.fossils===d.need;
 $('main').disabled=lv?lv===4||g.cash<cost(g,i):ready&&g.cash<d.price;
 $('main').textContent=lv?(lv===4?'Max habitat':['','Pond','Boulders','Shelter'][lv]+' · '+money(cost(g,i))):ready?'Hatch '+(d.price?money(d.price):'free'):'Dig for fossils';
 if(mode==='shop')$('buy').disabled=g.shop===4||g.cash<shopCost(g);
 if(mode==='dig')$('buy').disabled=g.cash<d.price;
}
function show(hatch=false){
 const n=count(g),d=park[i],lv=g.levels[i];
 set(i,g,hatch);
 nav.replaceChildren(...park.map((p,k)=>{
  const b=document.createElement('button');
  b.innerHTML='<span>'+(k<n?'LV '+g.levels[k]:k===n?'DIG':'#'+(k+1))+'</span>'+['Stego','Raptor','Trike','Anky','Brachio','T. rex','Pachy','Para','Carno','Spino'][k];
  b.title=b.ariaLabel=p.name;b.setAttribute('aria-current',String(k===i));
  b.onclick=()=>{if(k>n)return note('Hatch '+park[n].name+' first');i=k;show()};return b;
 }));
 $('details').innerHTML='<small>'+d.zone.toUpperCase()+' · '+n+'/'+park.length+' SPECIES</small><h2>'+d.name+'</h2><p>'+(lv?money(d.rate*lv)+'/s before shops · '+(lv===4?'Fully upgraded':'Upgrade to add '+money(d.rate)+'/s'):g.fossils+'/'+d.need+' fossils · '+(d.price?money(d.price)+' to hatch':'First hatch is free'))+'</p>';
 funds();
}
function close(){dialog.close();mode=''}
$('close').onclick=close;dialog.oncancel=()=>mode='';
function earn(){run.counter('mission',++missions)}
function hatch(){
 if(!act(g,'hatch',i))return;
 close();save();show(true);earn();
 note(count(g)===park.length?'All six species hatched! Max out every habitat.':park[i].name+' hatched! Tap DIG for the next species.');
}
function dig(){
 mode='dig';const d=park[i],ready=g.fossils===d.need;
 $('label').textContent=d.zone.toUpperCase()+' · '+g.fossils+'/'+d.need+' FOSSILS';
 document.querySelector('h1').textContent=ready?'Egg ready!':'Fossil dig';
 $('help').textContent=ready?'Hatch your '+d.name+' to bring visitors to the park.':'Tap sand to find '+d.need+' bones for '+d.name+'. Amber and rocks earn cash.';
 $('board').replaceChildren(...Array.from({length:12},(_,k)=>{
  const b=document.createElement('button'),found=g.dug.includes(k),type=g.tiles[k];
  b.disabled=found||ready;b.className=found?type:'';b.ariaLabel=found?type:'Dig tile '+(k+1);
  b.textContent=found?({rock:'🪨',amber:'💎',bone:'🦴'})[type]:'✧';
  b.onclick=()=>{const before=g.cash,result=act(g,'dig',k);if(result){save();dig();if(g.cash>before)$('help').textContent='+'+money(g.cash-before)+' · '+(result==='amber'?'Amber!':'Stone sold.')+' Keep digging.'}};
  return b;
 }));
 $('buy').hidden=!ready;$('buy').textContent=d.price?'Hatch · '+money(d.price):'Hatch for free';$('buy').onclick=hatch;
 if(!dialog.open)dialog.showModal();
 $('details').querySelector('p').textContent=g.fossils+'/'+d.need+' fossils · '+(d.price?money(d.price)+' to hatch':'First hatch is free');
 funds();
}
$('main').onclick=()=>{
 if(!g.levels[i])return g.fossils===park[i].need?hatch():dig();
 if(act(g,'upgrade',i)){save();show();earn();note(g.levels.every(l=>l===4)&&g.shop===4?'Park complete!':'Habitat upgraded!')}
};
function shop(){
 mode='shop';$('board').replaceChildren();$('label').textContent='VISITOR CENTER · '+g.shop+'/4';
 document.querySelector('h1').textContent=['Snack cart','Gift shop','Treehouse café','Sky tram','All shops open'][g.shop];
 $('help').innerHTML='Each attraction adds 25% of base income across the park. Current bonus +'+g.shop*25+'%. Balance <b id="balance">'+money(g.cash)+'</b>.';
 $('buy').hidden=false;$('buy').textContent=g.shop===4?'Max level':'Build · '+money(shopCost(g));
 $('buy').onclick=()=>{if(act(g,'shop')){save();close();show();note('Park income bonus +'+g.shop*25+'%')}};
 if(!dialog.open)dialog.showModal();funds();
}
$('shop').onclick=shop;
show();
setInterval(()=>{
 if(document.hidden||!income(g))return;
 g.cash+=income(g);funds();save();
 if(dialog.open&&mode==='shop')$('balance').textContent=money(g.cash);
},1000);
