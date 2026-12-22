import {opening,wrapper} from './opening.js';
import {botName,icon} from '../../avatar/bot-names.js'
import {GAME,CARDS,CARD_BY_ID,RARITIES,PACKS,PACK_BY_ID,OPPONENTS,OPPONENT_BY_ID} from './cards.js?v=fossils1';
import {coinPrice,MOVES,activeAnimal,canMove,freshClub,SIGNATURE_CHARGE,validTeam} from './rules.js?v=shop2';
import {connectMatch,escapeText} from '../../multiplayer/client.js?v=wildlife1';
import {readWallet,transactWallet,createCoinRun} from '../../economy/wallet.js?v=wildlife1';

const $=id=>document.getElementById(id);
const screen=$('screen'),packDialog=$('packDialog');
const roomId=new URLSearchParams(location.search).get('room');
const coinRun=createCoinRun(GAME,{room:null});
const currency=value=>'$'+value.toLocaleString('en-US');
let club=freshClub(),loaded=false,busy=false,page='packs',net=null,room=null;
let editTeam=[],slot=0,search='',rarityFilter='',resultsKey='',sentRound=null,noticeTimer;
let retryAction=null;
const arenaView=document.createElement('div');
arenaView.className='arena-view';
arenaView.setAttribute('aria-label','3D battle arena');
const arenaPortraits=document.createElement('div');
arenaPortraits.className='arena-portraits';
arenaPortraits.setAttribute('aria-hidden','true');
const arenaSpecials=document.createElement('div');
arenaSpecials.className='arena-specials';
arenaSpecials.setAttribute('aria-hidden','true');
arenaView.append(arenaPortraits,arenaSpecials);
let arena=null,arenaLoading=false,arenaPlaying=false,arenaBattle=null,shownBattle=null;

function showArena(battle,seat){
 const previous=arenaBattle;
 arenaBattle={battle,seat};
 const wasPlaying=arenaPlaying;
 arenaPlaying=arena?.update(battle,seat)??false;
 if(!arenaPlaying)shownBattle=battle;
 else if(!wasPlaying)shownBattle=previous.battle;
 if(arenaPlaying&&!wasPlaying){
  const entry=battle.log[0];
  arenaSpecials.replaceChildren(...[seat,1-seat].flatMap(index=>{
   if(entry.moves[index]!=='signature')return [];
   const label=document.createElement('span');
   label.textContent=CARD_BY_ID.get(entry.animals[index]).signature;
   return [label];
  }));
 }else if(!arenaPlaying)arenaSpecials.replaceChildren();
 const cards=[seat,1-seat].map(index=>CARD_BY_ID.get(activeAnimal(shownBattle,index).id));
 const ids=cards.map(card=>card.id).join(',');
 if(arenaPortraits.dataset.animals!==ids){
  arenaPortraits.dataset.animals=ids;
  arenaPortraits.innerHTML=cards.map(card=>'<img src="'+card.image+'" alt="">').join('');
 }
 if(arenaLoading)return;
 arenaLoading=true;
 void import('./arena.js?v=fossils1').then(({createArena})=>{
  arena=createArena(arenaView,{
   onReady(){arenaView.classList.add('is-3d');},
   onDone(){arenaPlaying=false;render();},
   onUnavailable(){arenaView.classList.remove('is-3d');}
  });
  if(arenaBattle)arena.update(arenaBattle.battle,arenaBattle.seat);
 }).catch(()=>arenaView.classList.remove('is-3d'));
}

async function api(body){
 const response=await fetch('/api/wildlife',{
  cache:'no-store',signal:AbortSignal.timeout(12000),
  ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 });
 const data=await response.json();
 if(!response.ok)throw Object.assign(new Error(data.error||'Wildlife Showdown could not connect.'),{status:response.status});
 return data.club;
}
function say(message){
 const notice=$('notice');notice.textContent=message;notice.hidden=false;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{notice.hidden=true;},4500);
}
function setClub(next){
 club=next;$('cash').textContent=currency(club.cash);
 $('ownedCount').textContent=Object.keys(club.owned).length;
}
async function load(){
 try{
  setClub(await api());loaded=true;editTeam=[...club.team];coinRun.begin();
  if(club.battle?.winner===0)void coinRun.unique('win',club.battle.id);
  page=roomId&&club.team.length?'battle':!roomId&&club.battle?.winner===null?'battle':'packs';
  render();
  if(pendingPayment())void payWithCoins();
 }catch(error){
  screen.setAttribute('aria-busy','false');
  screen.innerHTML='<div class="empty"><p>Couldn’t load your collection.</p><button type="button" class="quiet" data-reload>Try again</button></div>';
  say(error.message);
 }
}
async function change(action,after){
 if(!loaded||busy)return;
 busy=true;
 const key=JSON.stringify(action),request=retryAction?.key===key?retryAction.request:crypto.randomUUID();
 retryAction={key,request};
 try{
  setClub(await api({...action,request}));retryAction=null;
  after?.();render();
 }catch(error){
  if(error.status){
   retryAction=null;
   try{setClub(await api());render();}catch{}
  }
  say(error.status?error.message:'The connection paused. Try that action again.');
 }finally{busy=false;}
}
// Store the debit and request together so reconnecting retries the same purchase.
const prefix='wildlife-pack/';
function pendingPayment(wallet=readWallet()){
 return Object.keys(wallet.progress).find(k=>k.startsWith(prefix));
}
async function payWithCoins(id){
 if(!loaded||busy)return;
 const pack=PACK_BY_ID.get(id);
 let receipt=pendingPayment();
 if(!receipt&&(!pack?.cost||!club.owned.squirrel||!confirm('Spend '+coinPrice(pack)+' Archcoins on '+pack.name+'?')))return;
 busy=true;
 try{
  if(!receipt){
   const price=coinPrice(pack);
   receipt=prefix+id+'/'+crypto.randomUUID();
   const result=await transactWallet(w=>{
    if(pendingPayment(w)||w.balance<price)return {ok:false};
    w.spent+=price;w.balance-=price;w.progress[receipt]=price;
    return {ok:true};
   });
   if(!result.ok){say('Check your Archcoin balance or finish your previous purchase.');return;}
  }
  const [,packId,request]=receipt.split('/');
  const price=readWallet().progress[receipt];
  if(!price)return;
  const settle=refund=>transactWallet(w=>{
   if(w.progress[receipt]!==price)return {ok:false};
   if(refund){w.balance+=price;w.spent-=price;}
   delete w.progress[receipt];return {ok:true};
  });
  try{
   setClub(await api({action:'arch-pack',pack:packId,price,request}));
  }catch(error){
   if(error.status===409||error.status===400){
    await settle(true);render();if(packDialog.open)showPack(packId);
    say(error.message);return;
   }
   if(packDialog.open)packDialog.close();
   render();say('Connection paused. Resume your pack in the shop.');return;
  }
  await settle(false);
  render();showPack(club.lastPack.id,true);
 }finally{busy=false;}
}
function primary(label,attrs=''){return '<button class="primary" type="button" '+attrs+'>'+label+'</button>';}
function quiet(label,attrs=''){return '<button class="quiet" type="button" '+attrs+'>'+label+'</button>';}
function section(title,note='',actions=''){
 return '<div class="section-head"><div><h2>'+escapeText(title)+'</h2>'+(note?'<p>'+escapeText(note)+'</p>':'')+'</div>'+actions+'</div>';
}
function animalCard(card,actions=''){
 const tier=RARITIES[card.rarity];
 return '<article class="animal-card" style="--rarity:'+tier.color+'">'+
  '<img src="'+card.image+'" alt="" loading="lazy" decoding="async"><div class="card-copy"><div class="rarity">'+tier.name+'</div>'+
  '<h3>'+escapeText(card.name)+'</h3><p>'+escapeText(card.habitat)+' · '+card.trait+'</p>'+
  '<div class="card-stats"><span>'+card.hp+' HP</span><span>'+card.attack+' ATK</span></div>'+
  '<p class="signature-name">Special · '+escapeText(card.signature)+'</p></div>'+actions+'</article>';
}
function range(pack){
 const min=RARITIES[pack.first].name,max=RARITIES[pack.first+pack.odds.length-1].name;
 return min+'–'+max;
}
function tile(pack){
 return '<button class="pack" type="button" data-pack="'+pack.id+'">'+wrapper(pack)+
  '<span class="pack-range">'+range(pack)+'</span><div class="pack-copy"><div><h3>'+pack.name+
  '</h3><small>'+pack.count+' cards'+(pack.cost?'<br>'+coinPrice(pack)+' Archcoins':'')+'</small></div><strong>'+(pack.cost?currency(pack.cost):club.owned.squirrel?'Opened':'Free')+'</strong></div></button>';
}
function packsPage(){
 const started=!!club.owned.squirrel;
 return '<section class="hero"><img src="../../assets/wildlife-showdown.webp" alt=""><div class="hero-copy"><h1>Wildlife Showdown</h1>'+
  '<p>Collect '+CARDS.length+' animals, build a team of three, and battle in the arena.</p>'+
  (started?primary('Enter the arena','data-page="battle"'):primary('Open free starter pack','data-open="starter"'))+'</div></section>'+
  (pendingPayment()?primary('Resume pack · already paid','data-resume-pack'):'')+
  section('Pack Shop',readWallet().balance.toLocaleString('en-US')+' Archcoins · Pay with Pack Cash or Archcoins',club.lastPack?quiet('Replay last pull','data-last-pack'):'')+
  '<div class="pack-grid">'+PACKS.map(tile).join('')+'</div>';
}
function showPack(id,reveal=false,summary=false){
 const pack=PACK_BY_ID.get(id);
 if(!pack)return;
 $('packTitle').textContent=reveal?pack.name+' pull':pack.name;
 $('packNote').textContent=reveal?'Your cards are in your collection.':pack.count+' cards · '+range(pack);
 if(reveal&&!summary){
  if(!packDialog.open)packDialog.showModal();
  opening($('packContent'),pack,club.lastPack.cards,animalCard,()=>showPack(id,true,true));
  return;
 }
 if(reveal){
  $('packContent').innerHTML='<div class="pack-reveal">'+club.lastPack.cards.map(id=>animalCard(CARD_BY_ID.get(id))).join('')+
   '</div>'+primary('View collection','data-page="collection"');
 }else{
  const blocked=pack.id==='starter'?!!club.owned.squirrel:!club.owned.squirrel||club.cash<pack.cost;
  const label=pack.id==='starter'?(blocked?'Already opened':'Open free pack'):'Open · '+currency(pack.cost);
  const note=pack.id==='starter'?'Three starter animals plus one random card. Odds apply to the extra card.':
   !club.owned.squirrel?'Open the free starter pack first.':club.cash<pack.cost?
    'Save '+currency(pack.cost-club.cash)+' more Pack Cash to open this pack.':'Odds per card';
  $('packContent').innerHTML='<p class="muted">'+note+'</p><dl class="pack-odds">'+pack.odds.map((odds,i)=>
   '<div><dt>'+RARITIES[pack.first+i].name+'</dt><dd>'+odds+'%</dd></div>').join('')+'</dl>'+
   primary(label,'data-open="'+pack.id+'" '+(blocked?'disabled':''))+
   (pack.cost&&club.owned.squirrel?'<p class="muted">Or use Archcoins · You have '+readWallet().balance.toLocaleString('en-US')+'</p>'+
    primary('Open · '+coinPrice(pack)+' Archcoins','data-coins="'+pack.id+'" '+(readWallet().balance<coinPrice(pack)||pendingPayment()?'disabled':'')):'');
 }
 if(!packDialog.open)packDialog.showModal();
 packDialog.scrollTop=0;
}
function teamFields(){
 const valid=validTeam(editTeam,club.owned),saved=valid&&editTeam.every((id,i)=>id===club.team[i]);
 return '<section class="team"><h3>Your team</h3><div class="team-slots">'+Array.from({length:3},(_,i)=>{
  const card=CARD_BY_ID.get(editTeam[i]);
  return '<button type="button" data-slot="'+i+'" aria-pressed="'+(slot===i)+'">'+(card?'<img src="'+card.image+'" alt=""><span>'+
   escapeText(card.name)+'</span>':'Choose slot '+(i+1))+'</button>';
 }).join('')+'</div><p class="muted">Select a slot, then add one of your cards. The first slot leads.</p>'+
  '<div class="team-actions">'+primary(saved?'Team saved':'Save team','data-save-team '+(!valid||saved?'disabled':''))+
   (saved?quiet(roomId?'Friend duel':'Battle','data-page="battle"'):'')+'</div></section>';
}
function collectionCards(){
 const query=search.trim().toLowerCase(),owned=CARDS.filter(card=>club.owned[card.id]>0&&
  (rarityFilter===''||card.rarity===Number(rarityFilter))&&(!query||card.name.toLowerCase().includes(query)));
 if(!owned.length)return '<p class="empty">'+(club.owned.squirrel?'No owned cards match this search.':'Open the free starter pack for your first four cards.')+'</p>';
 return '<div class="collection-grid">'+owned.slice().reverse().map(card=>{
  const existing=editTeam.indexOf(card.id);
  return animalCard(card,'<div class="card-actions"><small>×'+club.owned[card.id]+'</small>'+
   quiet(existing>=0?'In team':'Use in slot '+(slot+1),'data-card="'+card.id+'" '+(existing>=0?'disabled':''))+'</div>');
 }).join('')+'</div>';
}
function collectionPage(){
 return section('Your collection',Object.keys(club.owned).length+' / '+CARDS.length+' animals collected')+teamFields()+
  '<div class="filters"><label>Find an animal<input id="cardSearch" type="search" placeholder="Animal name" value="'+escapeText(search)+'"></label>'+
  '<label>Rarity<select id="rarityFilter"><option value="">All rarities</option>'+RARITIES.map(tier=>
   '<option value="'+tier.id+'" '+(String(tier.id)===rarityFilter?'selected':'')+'>'+tier.name+'</option>').join('')+
  '</select></label></div><div id="collectionCards">'+collectionCards()+'</div>';
}
function teamSummary(team){
 return '<div class="reserve">'+team.map(id=>{const c=CARD_BY_ID.get(id);return '<img src="'+c.image+'" title="'+escapeText(c.name)+'" alt="'+escapeText(c.name)+'">';}).join('')+'</div>';
}
function battleMenu(){
 const ready=validTeam(club.team,club.owned);
 if(roomId)return section('Friend duel','Both players bring three cards from their collections.')+
  (ready?'<section class="team"><h3>Your team</h3>'+teamSummary(club.team)+'<div class="team-actions">'+quiet('Change team','data-page="collection"')+'</div></section>':
   '<p class="empty">Open your starter pack, then save a team of three in your collection.</p>');
 return section('Battle arena',club.wins+' bot wins · Earn Pack Cash for more packs',primary('Play with a friend','data-friend'))+
  (!ready?'<p class="empty">Open your starter pack to get a team of three.</p>':'')+
  '<div class="opponents">'+OPPONENTS.map((bot,i)=>'<article class="opponent"><img src="'+CARD_BY_ID.get(bot.team[0]).image+
  '" alt=""><h3>'+icon(i+4)+botName(i+4)+'</h3><p>'+bot.note+'</p>'+teamSummary(bot.team)+
  primary('Battle · Win '+currency(bot.reward),'data-bot="'+bot.id+'" '+(ready?'':'disabled'))+'</article>').join('')+'</div>';
}
function fighter(battle,seat,name,opponent=false){
 const side=battle.sides[seat],animal=activeAnimal(battle,seat),card=CARD_BY_ID.get(animal.id);
 const tier=RARITIES[card.rarity];
 return '<section class="fighter '+(opponent?'opponent-side':'')+'"><b class="fighter-label">'+escapeText(name)+'</b>'+
  '<div class="fighter-name"><h3>'+escapeText(card.name)+'</h3><span style="color:'+tier.color+'">'+tier.name+'</span></div>'+
  '<div class="health" role="meter" aria-label="'+escapeText(card.name)+' health" aria-valuemin="0" aria-valuemax="'+card.hp+
  '" aria-valuenow="'+animal.hp+'"><i style="--health:'+animal.hp/card.hp*100+'%"></i></div>'+
  '<small>'+animal.hp+' / '+card.hp+' HP · Charge '+animal.charge+'/'+SIGNATURE_CHARGE+'</small><div class="reserve">'+
  side.animals.map((state,i)=>{const c=CARD_BY_ID.get(state.id);return '<img src="'+c.image+'" alt="'+escapeText(c.name)+
  '" title="'+escapeText(c.name)+'" data-out="'+(state.hp===0)+'" data-active="'+(i===side.active)+'">';}).join('')+'</div></section>';
}
function moveLog(entry){
 return entry.animals.map((id,seat)=>{
  const card=CARD_BY_ID.get(id),move=entry.moves[seat];
  const label=move==='signature'?card.signature:move==='guard'?'Guard':'Strike';
  return '<b>'+escapeText(card.name)+'</b> used '+escapeText(label)+(entry.damage[seat]?' · '+entry.damage[seat]+' damage':'')+
   (entry.fainted[1-seat]?' · Knockout!':'');
 }).join('<br>');
}
function battlePage(battle){
 const friend=!!roomId,seat=friend?room.seat:0,other=1-seat;
 const otherName=friend?room.players.find(player=>!player.you)?.name||'Friend':botName(4+OPPONENTS.findIndex(o=>o.id===battle.opponent));
 const done=battle.winner!==null,countdown=friend&&room.status==='countdown',mine=battle.picks[seat];
 const result=arenaPlaying?'Turn '+shownBattle.round:done?(battle.winner===seat?'You win!':battle.winner===-1?'Draw':'You lost'):countdown?'Get ready':'Turn '+battle.round;
 const liveStatus=arenaPlaying?'Resolving attacks':done?(friend?'Friend duel complete.':currency(battle.reward)+' Pack Cash earned.'):
  countdown?'Both teams are ready.':mine||sentRound===battle.round?'Move locked · Waiting for '+otherName:'Choose your move';
 const specialCard=CARD_BY_ID.get(activeAnimal(shownBattle,seat).id);
 const special=specialCard.special;
 const moveButtons=MOVES.map((move,i)=>{
  const label=['Strike','Guard',specialCard.signature][i];
  const detail=special?.guard?'Pierces Guard':special?.against==='strike'?'Stronger vs. Strike':special?.against==='signature'?'Stronger vs. specials':'Needs 2 charge';
  const details=['Attack · +1 charge','Block damage · +1 charge',special&&canMove(battle,seat,move)?detail:'Needs 2 charge'][i];
  const disabled=arenaPlaying||countdown||sentRound===battle.round||!canMove(battle,seat,move)||(friend&&!net?.running);
  return '<button class="'+(i===2?'primary':'quiet')+'" data-move="'+move+'" '+(disabled?'disabled':'')+'><b>'+escapeText(label)+
   '</b><small>'+details+'</small></button>';
 }).join('');
 return '<div class="battle-panel"><header class="battle-head"><h2>'+result+'</h2><p class="muted">'+(friend?'Friend duel':escapeText(otherName))+'</p></header>'+
  '<div class="fighters">'+fighter(shownBattle,seat,'Your team')+'<span class="versus" aria-hidden="true">VS</span>'+fighter(shownBattle,other,otherName,true)+'</div>'+
  '<div id="arenaMount"></div>'+
  (!done||arenaPlaying?'<div class="moves">'+moveButtons+'</div>':'')+
  '<p id="battle-status" role="status">'+escapeText(liveStatus)+(friend&&!done&&!countdown?' · <span id="turnTimer"></span>':'')+'</p>'+
  (arenaPlaying?'':done?'<div class="team-actions">'+(friend?primary('Back to lobby','data-leave-friend'):primary('Choose another opponent','data-battle-menu')+
   quiet('Open packs','data-page="packs"'))+'</div>':friend?quiet('Leave duel','data-leave-friend'):quiet('Leave battle','data-leave-bot'))+
  '<ol class="log">'+battle.log.map(entry=>'<li><b>Turn '+entry.round+'</b><br>'+moveLog(entry)+'</li>').join('')+'</ol></div>';
}
let showBotResult=true;
function render(){
 if(!loaded)return;
 screen.setAttribute('aria-busy','false');
 document.querySelectorAll('nav [data-page]').forEach(button=>{
  if(button.dataset.page===page)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 });
 const match=room?.match??(!roomId&&showBotResult?club.battle:null);
 const live=roomId&&room?.status!=='waiting'&&!!match;
 const view=live?'battle':page;
 if(view==='battle'&&match)showArena(match,room?.seat??0);
 else if(arenaBattle){arena?.hide();arenaBattle=null;arenaPlaying=false;shownBattle=null;}
 screen.innerHTML=view==='packs'?packsPage():view==='collection'?collectionPage():match?battlePage(match):battleMenu();
 $('arenaMount')?.append(arenaView);
 $('friendLobby').hidden=!roomId||room?.status==='finished'||(room?.status==='playing'&&room.controlling);
 $('friendReady').hidden=!roomId||!!match||room?.status==='left';
 syncReady();
 updateTimer();
}
function syncReady(){
 $('friendReady').disabled=!loaded||room?.status!=='waiting'||room.players.some(player=>player.you&&player.ready)||!validTeam(club.team,club.owned);
}
function changePage(next){
 if(roomId&&room?.match)return;
 if(packDialog.open)packDialog.close();
 page=next;render();window.scrollTo(0,0);
}
function updateTimer(){
 const timer=$('turnTimer');
 if(timer&&room?.match)timer.textContent=Math.max(0,Math.ceil((room.match.deadline-Date.now())/1000))+'s';
}
function move(action){
 const match=room?.match??club.battle;
 if(!match||arenaPlaying||!canMove(match,room?.seat??0,action)||sentRound===match.round||busy)return;
 if(roomId){
  if(!net?.running)return;
  sentRound=match.round;net.event('move',{move:action,round:match.round});render();return;
 }
 void change({action:'move',move:action,round:match.round,battle:match.id},()=>{
  if(club.battle.winner===0)void coinRun.unique('win',club.battle.id);
 });
}
function receiveRoom(data){
 const a=data.match;
 const key=JSON.stringify([data.status,data.controlling,data.players.map(p=>p.ready),a?.round,a?.picks]);
 room=data;
 if(key===resultsKey){syncReady();return;}
 resultsKey=key;
 if(a){
  if(packDialog.open)packDialog.close();
  page='battle';
  if(sentRound!==a.round)sentRound=null;
 }
 render();
}
if(roomId){
 $('friendLobby').hidden=false;
 net=connectMatch({game:GAME,startButton:'friendReady',mount:$('friendPanel'),ready:()=>({team:[...club.team]}),
  onWaiting:receiveRoom,onRoom:receiveRoom,resumeOnReload:true,onError:say,onClosed(data){room=data;render();say(data.message||'The duel ended.');}});
}
window.addEventListener('keydown',event=>{
 if(page!=='battle'||packDialog.open||event.repeat||event.target.matches?.('input, select, textarea'))return;
 const action=MOVES[Number(event.key)-1];
 if(action&&$('screen').querySelector('[data-move="'+action+'"]:enabled')){event.preventDefault();move(action);}
});
document.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button||button.disabled)return;
 const data=button.dataset;
 if(data.page){changePage(data.page);return;}
 if('reload' in data){void load();return;}
 if(data.pack){showPack(data.pack);return;}
 if('lastPack' in data&&club.lastPack){showPack(club.lastPack.id,true);return;}
 if('close' in data){packDialog.close();return;}
 if('resumePack' in data||data.coins){void payWithCoins(data.coins);return;}
 if(data.open){
  void change({action:'pack',pack:data.open},()=>{
   if(data.open==='starter')editTeam=[...club.team];
   showPack(club.lastPack.id,true);
  });return;
 }
 if('slot' in data){slot=Number(data.slot);render();return;}
 if(data.card){
  const existing=editTeam.indexOf(data.card);
  if(existing>=0)editTeam[existing]=editTeam[slot];
  editTeam[slot]=data.card;slot=(slot+1)%3;render();return;
 }
 if('saveTeam' in data){void change({action:'team',team:[...editTeam]},()=>say('Team saved.'));return;}
 if(data.bot){
  void change({action:'bot',opponent:data.bot},()=>{showBotResult=true;page='battle';});return;
 }
 if('battleMenu' in data){showBotResult=false;render();return;}
 if(data.move){move(data.move);return;}
 if('leaveBot' in data){void change({action:'leave-bot',battle:club.battle.id});return;}
 if('leaveFriend' in data){net?.leave();return;}
 if('friend' in data){
  if(window.parent===window)location.assign('../../#friends/'+GAME);
  else window.parent.postMessage({type:'archerbox:wildlife-friends'},location.origin);
 }
});
screen.addEventListener('input',event=>{
 if(event.target.id==='cardSearch')search=event.target.value;
 else if(event.target.id==='rarityFilter')rarityFilter=event.target.value;
 else return;
 $('collectionCards').innerHTML=collectionCards();
});
setInterval(updateTimer,300);
void load();
