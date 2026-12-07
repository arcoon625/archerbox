import {createPullDayClock,renderPackEvent} from '../../events/pack-clock.js?v=pullday1';
import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
const coinRun=createCoinRun('creature-vault');
import {ELEMENTS,RARITIES,CARDS,PACKS,cardById,rarityOf,freshCollection,restoreCollection,openPack,revealCard,revealAll,finishPack,craftCard,favoriteCard,showcaseCard,filterCards,stats} from './rules.js?v=pullday1';
const $=id=>document.getElementById(id),KEY='archerbox-creature-vault-v1',elementOf=c=>ELEMENTS.find(e=>e.id===c.element),num=n=>String(n).padStart(3,'0');
const eventClock=createPullDayClock();
let openingPack=false;
let state=freshCollection(),page='packs',detailId=null,soundOn=true,audio,toastTimer,view='all';
try{state=restoreCollection(JSON.parse(localStorage.getItem(KEY)||'null'));soundOn=localStorage.getItem(KEY+'-sound')!=='off';}catch{}
const imageStyle=(element,stage)=>`background-image:url('art/${element}.png');background-position:${stage%2*100}% ${Math.floor(stage/2)*100}%`;
function cardHTML(c,{finish='standard',locked=false}={}){
 const r=rarityOf(c),e=elementOf(c);
 return `<div class="tcgCard ${c.rarity} ${finish} ${locked?'locked':''}"><div class="cardInterior"><div class="cardHeader"><strong class="cardName">${c.name}</strong><span class="cardHp">HP<b>${c.hp}</b></span></div><div class="cardArt ${locked?'lockedArt':''}" role="img" aria-label="${locked?'Undiscovered '+e.name+' creature':c.name+' creature illustration'}" style="${imageStyle(c.element,c.stage)}"></div><div class="cardType"><b>${e.symbol} ${e.name.toUpperCase()} CREATURE</b><span>SET 01</span></div><div class="cardSkill"><span>${c.move}</span><b>${c.power}</b></div><p class="cardFlavor">${c.flavor}</p><div class="cardBottom"><span>CV ${num(c.number)} / 024</span><span class="cardRarity">${r.symbol} ${r.name.toUpperCase()}</span></div></div>${finish!=='standard'?'<span class="finishLabel">'+(finish==='prism'?'PRISM':'HOLO')+'</span>':''}</div>`;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));$('storageWarning').hidden=true;return true;}catch{$('storageWarning').hidden=false;return false;}}
function random(){if(globalThis.crypto?.getRandomValues){const n=new Uint32Array(1);crypto.getRandomValues(n);return n[0]/4294967296;}return Math.random();}
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function chime(rarity='common'){
 if(!soundOn)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const rank=RARITIES.find(r=>r.id===rarity)?.rank||0;[0,1,2].forEach((n)=>{const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+n*.09;o.type='sine';o.frequency.value=[330,440,554,660,880][rank]*[1,1.25,1.5][n];v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(.025,t+.025);v.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+.35);});}catch{}
}
function updateSound(){$('sound').setAttribute('aria-pressed',!soundOn);$('sound').setAttribute('aria-label',soundOn?'Mute card sounds':'Turn on card sounds');$('sound').textContent=soundOn?'♫':'♪';}
function syncStats(){
 const s=stats(state);$('dustCount').textContent=state.dust.toLocaleString();$('navCount').textContent=s.unique+'/24';$('uniqueCount').innerHTML=s.unique+'<span>/24</span>';$('packsCount').textContent=state.packs;$('shinyCount').textContent=s.shiny;$('binderCount').textContent=s.unique;$('binderProgress').style.width=s.unique/24*100+'%';$('legendPromise').textContent=eventClock.current().active?'One Legendary Prism in every pack today.':'A legendary card within your next '+(12-state.sinceLegend)+' '+(12-state.sinceLegend===1?'pack.':'packs.');
 $('progressTitle').textContent=s.complete?'A whole world, all together.':s.unique===0?'Every great collection starts somewhere.':s.unique<12?'Your collection is coming to life.':'So many stories in one little binder.';
 $('progressText').textContent=s.complete?'All 24 creatures discovered! Find shiny finishes and choose your favorites.':s.unique===0?'Open your first pack and meet your first creatures.':s.unique+' creatures found · '+(24-s.unique)+' more to discover · '+s.legends+' / 2 Legendary creatures.';
}
function changePage(next){
 if(!['packs','collection','showcase'].includes(next))return;page=next;for(const p of ['packs','collection','showcase'])$(p+'Page').hidden=p!==next;document.querySelectorAll('[data-page]').forEach(b=>b.dataset.page===next?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));if(next==='collection')renderBinder();if(next==='showcase')renderShowcase();window.scrollTo({top:0,behavior:'instant'});
}
function renderPacks(){
 $('packChoices').innerHTML=PACKS.map(p=>`<article class="packChoice" style="--pack:${p.color}"><div class="packWrapper" aria-hidden="true"><div class="wrapperArt" style="${imageStyle(p.art,p.stage)}"></div><span class="wrapperBrand">CREATURE VAULT</span><strong>${p.name.split(' ').join('<br>')}</strong><small>5 CARDS · SET 01</small></div><div class="packInfo"><small>${p.subtitle}</small><h3>${p.name}</h3><div class="packElements">${p.elements.map(id=>{const e=ELEMENTS.find(e=>e.id===id);return `<span class="elementPill" style="--element:${e.color}">${e.symbol} ${e.name}</span>`;}).join('')}</div><p>${p.description}</p><button class="primary" data-pack="${p.id}" aria-label="Open free ${p.name} pack">OPEN PACK <span>↗</span></button></div></article>`).join('');
 document.querySelectorAll('[data-pack]').forEach(b=>b.onclick=()=>beginPack(b.dataset.pack));
}
async function beginPack(id){
 if(openingPack)return;
 if(state.pending){renderOpening();return;}
 openingPack=true;
 try{
  await eventClock.sync();
  const rollPack=()=>{
   try{
    const latest=localStorage.getItem(KEY);
    if(latest)state=restoreCollection(JSON.parse(latest));
   }catch{}
   if(!openPack(state,id,random,{pullDay:eventClock.current().active}))return;
   if(save())for(const pull of state.pending.cards)if(pull.isNew)coinRun.unique('discovery',pull.id);
  };
  if(navigator.locks)await navigator.locks.request(KEY,rollPack);
  else rollPack();
  syncStats();renderOpening();updatePullDayBanner();
 }finally{openingPack=false;}
}
function updatePullDayBanner(){
 renderPackEvent($('pullDayEvent'),eventClock.current(),'Every pack guarantees a Legendary Prism creature');
}
function renderOpening(){
 const p=state.pending;if(!p)return;const pack=PACKS.find(k=>k.id===p.pack),guarantee=p.pullDay?'Legendary Prism':'Rare or better';$('openingPack').textContent=pack.name.toUpperCase()+(p.pullDay?' · PULL DAY':' · 5 CREATURE CARDS');
 $('revealGrid').innerHTML=p.cards.map((pull,i)=>{const c=cardById(pull.id),r=rarityOf(c);return `<div class="revealSlot ${i===4?'rareSlot':''}"><button class="revealButton ${pull.revealed?'revealed':''}" data-reveal="${i}" aria-label="${pull.revealed?'Inspect '+c.name:'Reveal card '+(i+1)+(i===4?' — '+guarantee:'')}" aria-pressed="${pull.revealed}"><span class="flipInner"><span class="face cardBack" aria-hidden="${pull.revealed}"><span class="backMark">◇</span><strong>CREATURE<br>VAULT</strong><small>${i===4?guarantee.toUpperCase():'TAP TO DISCOVER'}</small></span><span class="face frontFace" aria-hidden="${!pull.revealed}">${cardHTML(c,{finish:pull.finish})}</span></span></button><div class="revealBadge" data-badge="${i}">${pull.revealed?badge(pull,r):i===4?'✧ '+guarantee.toUpperCase():'CARD '+(i+1)}</div></div>`;}).join('');
 $('revealGrid').querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{const i=+b.dataset.reveal;if(state.pending?.cards[i].revealed){const c=state.pending.cards[i];inspect(c.id,c.finish);return;}revealOne(i);});
 if(!$('opening').open)$('opening').showModal();updateOpening();
}
function badge(pull,r){return `${pull.isNew?'<strong>NEW</strong>':pull.upgrade?'<strong>NEW SHINE</strong>':''}<span style="color:${r.color}">${r.name}</span>${pull.dust?'<span class="duplicate">+'+pull.dust+' ✦</span>':''}`;}
function revealOne(i){
 if(!revealCard(state,i))return;save();const pull=state.pending.cards[i],c=cardById(pull.id),b=$('revealGrid').querySelector('[data-reveal="'+i+'"]');b.classList.add('revealed');b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Inspect '+c.name);b.querySelector('.frontFace').setAttribute('aria-hidden','false');b.querySelector('.cardBack').setAttribute('aria-hidden','true');$('revealGrid').querySelector('[data-badge="'+i+'"]').innerHTML=badge(pull,rarityOf(c));chime(c.rarity);updateOpening();
}
function updateOpening(){
 const p=state.pending;if(!p)return;const revealed=p.cards.filter(c=>c.revealed).length,done=revealed===5;$('keepCards').disabled=!done;$('revealAll').disabled=done;$('revealHint').textContent=done?'Tap a revealed card to inspect it. All five cards are yours.':revealed+' of 5 revealed · Tap each card to discover it.';
 $('openingTitle').textContent=done?'New stories for your binder.':'What will you discover?';
 if(done){const newCount=p.cards.filter(c=>c.isNew).length,dust=p.cards.reduce((sum,c)=>sum+c.dust,0),best=p.cards.map(c=>cardById(c.id)).sort((a,b)=>rarityOf(b).rank-rarityOf(a).rank)[0];$('packSummary').textContent=newCount+' new '+(newCount===1?'creature':'creatures')+' · '+(dust?'+'+dust+' stardust from duplicates · ':'')+'Best pull: '+best.name+' ('+rarityOf(best).name+').';}else $('packSummary').textContent='Your cards are already saved. Enjoy the surprise.';
}
function keep(){if(!finishPack(state))return;save();$('opening').close();syncStats();if(page==='collection')renderBinder();if(page==='showcase')renderShowcase();toast('Five cards safely tucked into your binder.');}
function renderBinder(){
 const cards=filterCards(state,{query:$('search').value,element:$('elementFilter').value,rarity:$('rarityFilter').value,view,sort:$('sortFilter').value});$('filterCount').textContent=cards.length+' CREATURE'+(cards.length===1?'':'S');$('empty').hidden=cards.length>0;
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',view===b.dataset.view));
 $('binderGrid').innerHTML=cards.map(c=>{const owned=state.inventory[c.id];return `<button class="binderItem" data-card="${c.id}" aria-label="${owned?'Inspect':'Preview undiscovered'} ${c.name}, ${rarityOf(c).name}${owned?', '+owned.copies+' copies':''}">${cardHTML(c,{finish:owned?.finish||'standard',locked:!owned})}<span class="binderMeta"><span class="${owned?'found':''}">${owned?'✓ COLLECTED':'? TO DISCOVER'}</span><span class="copies">${owned?(state.favorites.includes(c.id)?'★ ':'')+'×'+owned.copies:'CV '+num(c.number)}</span></span></button>`;}).join('');$('binderGrid').querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>inspect(b.dataset.card));
}
function inspect(id,finishOverride){
 const c=cardById(id);if(!c)return;detailId=id;const r=rarityOf(c),owned=state.inventory[id],e=elementOf(c),finish=finishOverride||owned?.finish||'standard';
 $('detailCard').innerHTML=cardHTML(c,{finish});$('detailRarity').textContent=r.symbol+' '+r.name.toUpperCase()+' · '+e.name.toUpperCase()+' · CV '+num(c.number);$('detailRarity').style.color=r.color;$('detailTitle').textContent=c.name;$('detailFlavor').textContent=c.flavor;$('detailFacts').innerHTML='<div><small>HP</small><b>'+c.hp+'</b></div><div><small>POWER</small><b>'+c.power+'</b></div><div><small>COPIES</small><b>'+(owned?.copies||0)+'</b></div>';
 $('detailStatus').textContent=owned?(finish==='prism'?'A beautiful rainbow Prism card.':finish==='holo'?'A shimmering Holo card.':'A classic card for your collection.'):'An undiscovered creature. Find it in any pack or craft it with stardust.';
 $('favoriteCard').hidden=!owned;$('showcaseCard').hidden=!owned;$('craftCard').hidden=!!owned;$('favoriteCard').textContent=state.favorites.includes(id)?'★ FAVORITED':'☆ ADD TO FAVORITES';$('favoriteCard').classList.toggle('active',state.favorites.includes(id));$('showcaseCard').innerHTML=state.showcase.includes(id)?'REMOVE FROM SHOWCASE <span>−</span>':'ADD TO SHOWCASE <span>↗</span>';
 $('craftCard').innerHTML='CRAFT FOR '+r.cost+' STARDUST <span>✦</span>';$('craftCard').disabled=!!state.pending||state.dust<r.cost;$('craftNote').textContent=owned?'Power and HP describe the card. This is a collecting game.':state.pending?'Finish revealing your pack before crafting.':'You have '+state.dust+' stardust. Duplicates give more, and packs are always free.';
 if(!$('cardDetail').open)$('cardDetail').showModal();
}
function renderShowcase(){
 $('showcaseCards').innerHTML=[0,1,2].map(i=>{const id=state.showcase[i];if(id){const c=cardById(id);return `<article class="showcaseItem"><button data-inspect="${id}" aria-label="Inspect showcase card ${c.name}">${cardHTML(c,{finish:state.inventory[id].finish})}</button><button class="removeShowcase" data-remove="${id}">Remove from showcase</button></article>`;}return '<div class="showcaseEmpty"><span>✧</span><b>A place for a favorite.</b><small>Open a collected card and tap Add to showcase.</small><button class="secondary" data-find>EXPLORE YOUR BINDER ↗</button></div>';}).join('');
 $('showcaseCards').querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>inspect(b.dataset.inspect));$('showcaseCards').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{showcaseCard(state,b.dataset.remove);save();renderShowcase();});$('showcaseCards').querySelectorAll('[data-find]').forEach(b=>b.onclick=()=>changePage('collection'));
 const s=stats(state),milestones=[['✧','First discovery','Open your first pack.',state.packs>0],['❧','Getting to know you','Find 6 creatures.',s.unique>=6],['◇','A growing world','Find 12 creatures.',s.unique>=12],['✦','A little shimmer','Find a shiny card.',s.shiny>0],['✶','Legend keeper','Find a Legendary.',s.legends>0],['♜','The whole world','Collect all 24.',s.complete]];$('milestones').innerHTML=milestones.map(([icon,name,text,earned])=>`<div class="milestone ${earned?'earned':''}"><span>${icon}</span><b>${name}</b><small>${earned?'✓ COMPLETE':text}</small></div>`).join('');
}
function showHelp(odds=false){
 $('helpTitle').textContent=odds?'Inside every little pack.':'A little collector’s guide.';
 $('helpContent').innerHTML=odds?'<p>Every free pack has five cards. The first three are Common (72%) or Uncommon (28%). The fourth is Common (35%), Uncommon (45%), or Rare (20%).</p><table><thead><tr><th>Guaranteed Rare+ slot</th><th>Chance</th></tr></thead><tbody><tr><td>Rare</td><td>70%</td></tr><tr><td>Epic</td><td>25%</td></tr><tr><td>Legendary</td><td>5%</td></tr></tbody></table><p>After 11 packs in a row without a Legendary, the next pack guarantees one. All packs use the same rarity chances. Each card favors its pack’s featured elements when that rarity is available, but any creature can appear.</p><p>All Legendary cards are Prism. Epic cards are Holo or Prism. Rare cards can be Standard, Holo, or Prism, and some Uncommon cards are Holo. Shiny finishes are cosmetic.</p>':'<h3>1 · Open a little adventure</h3><p>Choose Wildwood, Ocean Spark, or Starforge. Every pack is free and includes five cards, with a Rare or better guaranteed.</p><h3>2 · Discover your creatures</h3><p>Tap a card to flip it, or use Reveal all. Cards are saved when the pack opens, so a refresh won’t lose them. Finish revealing and tap Keep cards & continue.</p><h3>3 · Make the binder yours</h3><p>Search by name, filter by element or rarity, and inspect your cards. Favorite your best finds and choose three for your showcase.</p><h3>4 · Give duplicates a little purpose</h3><p>Duplicates stay in your binder and give stardust: Common 5, Uncommon 10, Rare 20, Epic 50, Legendary 100. Open an undiscovered card to craft it with stardust.</p><p>Your collection is saved on this browser. Clearing browser storage removes that local collection. Creature Vault has original characters and focuses on opening packs and collecting cards.</p>';
 if(eventClock.current().active)$('helpContent').insertAdjacentHTML('afterbegin','<p><strong>Pull Day is live.</strong> The fifth card is always a Legendary Prism today. The table below shows the regular odds.</p>');
 $('helpDialog').showModal();
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>changePage(b.dataset.page));$('heroOpen').onclick=()=>beginPack('starforge');$('browseCollection').onclick=$('showcaseBrowse').onclick=()=>changePage('collection');$('revealAll').onclick=()=>{if(!state.pending)return;const best=state.pending.cards.map(p=>cardById(p.id)).sort((a,b)=>rarityOf(b).rank-rarityOf(a).rank)[0];revealAll(state);save();renderOpening();chime(best.rarity);};$('keepCards').onclick=keep;
$('opening').addEventListener('cancel',e=>{e.preventDefault();if(state.pending?.cards.every(c=>c.revealed))keep();else toast('Reveal your cards or tap Reveal all. They’re already saved.');});
$('closeDetail').onclick=()=>$('cardDetail').close();$('favoriteCard').onclick=()=>{favoriteCard(state,detailId);save();inspect(detailId);if(page==='collection')renderBinder();};$('showcaseCard').onclick=()=>{if(!showcaseCard(state,detailId)){toast('Your showcase has three cards. Remove one to make room.');return;}save();inspect(detailId);if(page==='showcase')renderShowcase();toast(state.showcase.includes(detailId)?'A special place for '+cardById(detailId).name+'.':'Showcase updated.');};$('craftCard').onclick=()=>{if(!craftCard(state,detailId))return;if(save())coinRun.unique('discovery',detailId);syncStats();inspect(detailId);renderBinder();chime(cardById(detailId).rarity);toast(cardById(detailId).name+' joined your collection!');};
for(const id of ['search','elementFilter','rarityFilter','sortFilter'])$(id).addEventListener(id==='search'?'input':'change',renderBinder);document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;renderBinder();});$('clearFilters').onclick=()=>{$('search').value='';$('elementFilter').value=$('rarityFilter').value='all';$('sortFilter').value='number';view='all';renderBinder();};$('help').onclick=()=>showHelp();$('odds').onclick=()=>showHelp(true);$('closeHelp').onclick=$('gotIt').onclick=()=>$('helpDialog').close();$('sound').onclick=()=>{soundOn=!soundOn;updateSound();try{localStorage.setItem(KEY+'-sound',soundOn?'on':'off');}catch{}if(soundOn)chime('uncommon');};
window.addEventListener('storage',e=>{if(e.key!==KEY)return;try{state=restoreCollection(JSON.parse(e.newValue||'null'));syncStats();if(state.pending)renderOpening();else if($('opening').open)$('opening').close();if(page==='collection')renderBinder();if(page==='showcase')renderShowcase();if($('cardDetail').open)inspect(detailId);}catch{}});
$('elementFilter').insertAdjacentHTML('beforeend',ELEMENTS.map(e=>'<option value="'+e.id+'">'+e.symbol+' '+e.name+'</option>').join(''));$('rarityFilter').insertAdjacentHTML('beforeend',RARITIES.map(r=>'<option value="'+r.id+'">'+r.name+'</option>').join(''));
$('heroCards').innerHTML=['cv-012','cv-004','cv-008'].map(id=>'<div class="heroCard"><span class="heroPreview">COLLECTION PREVIEW</span>'+cardHTML(cardById(id),{finish:cardById(id).rarity==='legendary'?'prism':'holo'})+'</div>').join('');
renderPacks();syncStats();updateSound();updatePullDayBanner();
void eventClock.sync().then(()=>{updatePullDayBanner();syncStats();});
setInterval(()=>{updatePullDayBanner();syncStats();},30000);if(new URLSearchParams(location.search).get('cover')==='1')document.body.classList.add('cover');else if(state.pending)renderOpening();
