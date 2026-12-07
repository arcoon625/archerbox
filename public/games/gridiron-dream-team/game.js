import {PLAYERS,playerById,RATINGS_EDITION,RATINGS_SOURCE} from './players.js?v=gridiron1';
import {
 SAVE_KEY,SLOT_LABELS,SLOTS,GRADES,PACKS,OPPONENTS,PLAYS,DEFENSES,
 grade,freshClub,restoreClub,openPack,claimPack,assignSlot,bestLineup,teamOverall,startMatch,playDown,payout
} from './rules.js?v=gridiron1';
import {createCoinRun} from '../../economy/wallet.js?v=gridiron1';

const $=id=>document.getElementById(id);
const screen=$('screen'),dialog=$('slot-dialog'),coinRun=createCoinRun('gridiron-dream-team');
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dollars=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString();
const moneyChange=n=>n>0?'+'+dollars(n):dollars(n);
const findSlot=n=>Number.isInteger(n)&&n>=0&&n<SLOTS.length;
let club=readClub(),view=club.opening||!club.starter?'packs':club.match&&club.match.phase!=='final'?'match':'lineup';
let selectedOpponent=club.match?.opponent??OPPONENTS[0].id,selectedSlot=0,filter='All',revealAll=!!club.opening;
let busy=false,statusTimer=null,showFinal=true,lastField=null;

$('ratings').href=RATINGS_SOURCE;
$('ratings').textContent=RATINGS_EDITION+' ratings · EA Sports';
function readClub(){
 try{return restoreClub(JSON.parse(localStorage.getItem(SAVE_KEY)||'null'));}
 catch{return freshClub();}
}

function notice(text){
 $('status').textContent=text;
 $('status').hidden=false;
 clearTimeout(statusTimer);
 statusTimer=setTimeout(()=>$('status').hidden=true,3400);
}

async function saveChange(update,after){
 if(busy)return;
 busy=true;
 try{
  const write=()=>{
   const latest=readClub();
   if(!update(latest)){club=latest;return false;}
   localStorage.setItem(SAVE_KEY,JSON.stringify(latest));
   club=latest;
   return true;
  };
  const changed=navigator.locks?await navigator.locks.request(SAVE_KEY,write):write();
  if(changed){
   after?.();
   render();
   reportWin();
  }else{
   render();
   notice('That action is no longer available.');
  }
 }catch{
  notice('The game could not save. Check that browser storage is enabled and try again.');
 }finally{
  busy=false;
 }
}

function reportWin(){
 const m=club.match;
 if(m?.phase==='final'&&m.you>m.cpu)void coinRun.unique('win',m.id);
}

function header(title,copy,actions=''){
 return '<div class="page-head"><div><h2>'+title+'</h2>'+(copy?'<p>'+copy+'</p>':'')+'</div>'+(actions?'<div class="page-actions">'+actions+'</div>':'')+'</div>';
}
function primary(label,attrs){return '<button class="primary" type="button" '+attrs+'>'+label+'</button>';}
function quiet(label,attrs){return '<button class="quiet" type="button" '+attrs+'>'+label+'</button>';}
function cashOdds(pack){
 return '<dl class="odds">'+pack.odds.map((chance,i)=>'<div data-grade="'+i+'"><dt title="'+GRADES[i].range+' OVR">'+GRADES[i].name+'</dt><dd>'+chance+'%</dd></div>').join('')+'</dl>';
}
function packArt(pack){
 return '<div class="pack-art" data-pack="'+pack.id+'" aria-hidden="true"><i class="pack-ball"></i><b>'+pack.name+'</b><small>'+pack.count+' cards</small></div>';
}
function card(p,attrs=''){
 const tier=grade(p.ovr);
 const tag=attrs?'button':'article';
 const style='--team:'+p.color+';--trim:'+p.accent;
 return '<'+tag+' class="card" data-grade="'+tier+'" style="'+style+'" '+(attrs?'type="button" aria-label="'+escape(p.name+', '+p.position+', '+p.ovr+' overall, '+p.teamName)+'" '+attrs:'')+'>'+
  '<div class="card-meta"><div><strong>'+p.ovr+'</strong><small>OVR · '+p.position+'</small></div><span>'+p.team+'</span></div>'+
  '<img src="../touchdown-rush/faces/'+p.portrait+'.webp" alt="" loading="lazy">'+
  '<div class="card-caption"><strong>'+escape(p.name)+'</strong><small>'+escape(p.teamName)+'</small><span class="grade-chip">'+GRADES[tier].name+'</span></div></'+tag+'>';
}

function revealPage(){
 const {pack:id,cards}=club.opening,pack=PACKS.find(p=>p.id===id);
 const heading=revealAll?'Your new cards':pack.name;
 const sub=revealAll?'These cards are in your collection.':'Open your pack to see who you pulled.';
 return header(heading,sub,revealAll?primary('Go to lineup →','data-claim'):primary('Reveal all '+cards.length+' cards','data-reveal'))+
  '<div class="card-grid reveal-grid">'+cards.map(cardId=>revealAll?card(playerById.get(cardId)):
    '<button type="button" class="card back" data-reveal><span class="crest" aria-hidden="true"><i></i><i></i><i></i></span><span>Reveal cards</span></button>').join('')+'</div>'+
  (revealAll&&id==='starter'?'<div class="lineup-foot"><p class="help">Use the six cards now, or choose each position yourself.</p>'+primary('Use starter lineup →','data-claim="fill"')+'</div>':'');
}

function shopPage(){
 if(club.opening)return revealPage();
 const intro=club.starter?header('Pack Shop','Spend Pack Cash from your CPU games. Odds shown are for each card.'):
  '<section class="starter"><div><p class="eyebrow">Free starter pack</p><h2>Build your <em>dream team.</em></h2><p class="lead">Open six real player cards to fill QB, two RBs, two WRs, and TE.</p>'+
   primary('Open free starter pack →','data-pack="starter"')+'</div><div class="starter-art">'+packArt(PACKS[1])+packArt(PACKS[0])+'</div></section>';
 return intro+(!club.starter?header('Upgrade packs','Play CPU games to earn Pack Cash. Odds shown are for each card.'):'')+
  '<div class="pack-grid">'+PACKS.slice(1).map(pack=>'<article class="pack-tile"><div class="pack-intro">'+packArt(pack)+
   '<div><h3>'+pack.name+'</h3><p>'+pack.count+' different cards</p></div></div>'+cashOdds(pack)+
   '<div class="action-row"><span class="cash-tip">'+(!club.starter?'Open starter first':club.cash<pack.price?'Need '+dollars(pack.price-club.cash)+' more':'')+'</span>'+
   primary('Open · '+dollars(pack.price),'data-pack="'+pack.id+'" '+(!club.starter||club.cash<pack.price?'disabled':''))+'</div></article>').join('')+'</div>';
}

function lineupPage(){
 const ovr=teamOverall(club.roster),count=club.roster.filter(Boolean).length;
 return header('Starting lineup',count+'/6 slots filled'+(count?' · '+ovr+' team OVR':''),club.starter?quiet('Fill best lineup','data-best'):'')+
  '<div class="card-grid lineup-grid">'+SLOTS.map((position,i)=>{
   const player=playerById.get(club.roster[i]);
   return '<div class="card-unit"><div class="slot-label"><b>'+SLOT_LABELS[i]+'</b>'+(player?'Starter':'Empty')+'</div>'+
    (player?card(player,'data-slot="'+i+'"'):
      '<button type="button" class="card empty" '+(club.starter?'data-slot="'+i+'"':'data-view="packs"')+'><strong>'+position+'</strong>Choose card</button>')+'</div>';
  }).join('')+'</div><div class="lineup-foot"><p class="help">'+(count===6?'Your team is ready for kickoff.':'Tap a position to pick one of your cards.')+'</p>'+
  (club.starter?primary(club.match&&club.match.phase!=='final'?'Resume game →':'Play CPU →','data-view="match"'):primary('Get free pack →','data-view="packs"'))+'</div>';
}

function collectionPage(){
 const owned=ownedCards().filter(p=>filter==='All'||p.position===filter);
 const select='<label>Position <select id="position-filter">'+['All','QB','RB','WR','TE'].map(pos=>'<option '+(filter===pos?'selected':'')+'>'+pos+'</option>').join('')+'</select></label>';
 return header('Card collection',Object.keys(club.owned).length+' / '+PLAYERS.length+' players collected',select)+
   (owned.length?'<div class="card-grid">'+owned.map(p=>'<article class="card-unit">'+card(p)+
    '<p class="count">'+club.owned[p.id]+' owned'+(club.roster.includes(p.id)?' · In lineup':'')+'</p>'+
    quiet('Set lineup','data-card="'+p.id+'"')+'</article>').join('')+'</div>':
    '<div class="empty-note"><p>'+(club.starter?'You have no cards at this position.':'Open the free pack to collect your first six cards.')+'</p>'+primary('Go to Pack Shop','data-view="packs"')+'</div>');
}

function ownedCards(){
 return Object.keys(club.owned).map(id=>playerById.get(id)).sort((a,b)=>b.ovr-a.ovr||a.name.localeCompare(b.name));
}

function slotPicker(i,id){
 if(!findSlot(i))return;
 selectedSlot=i;
 const cards=ownedCards().filter(p=>p.position===SLOTS[i]);
 $('slot-title').textContent='Choose '+SLOT_LABELS[i];
 $('slot-cards').innerHTML=cards.map(p=>'<div class="card-unit">'+card(p,'data-assign="'+p.id+'"')+
   (club.roster.includes(p.id)?'<p class="count">'+SLOT_LABELS[club.roster.indexOf(p.id)]+' starter</p>':'')+'</div>').join('');
 if(!dialog.open)dialog.showModal();
 if(id)$('slot-cards').querySelector('[data-assign="'+id+'"]')?.focus();
}

function matchup(){
 const ready=club.roster.every(Boolean);
 return header('Play a CPU game','Call plays for four drives. Stronger cards help your offense.')+
  '<section class="panel"><div class="match-header"><h3>Choose your opponent</h3><b class="chip">'+teamOverall(club.roster)+' team OVR</b></div>'+
  '<div class="opponent-grid">'+OPPONENTS.map(o=>'<button class="opponent" type="button" data-opponent="'+o.id+'" data-chosen="'+(o.id===selectedOpponent)+'" aria-pressed="'+(o.id===selectedOpponent)+'"><b>'+o.name+'</b><span>'+o.defense+' defense OVR</span></button>').join('')+'</div>'+
  (ready?primary('Start match →','data-start'):primary('Fill your six slots →','data-view="lineup"'))+
  '<p class="help matchup-tip">'+(ready?'Start a game any time. Performance pays Pack Cash after the final drive.':'Put a card in each spot before kickoff.')+'</p></section>';
}

function yardLine(x){
 if(x===50)return 'midfield';
 return (x<50?'Own ':'Opp ')+Math.min(x,100-x);
}

function field(m){
 const from=5.2+m.spot*.896,to=5.2+Math.min(100,m.spot+m.toGo)*.896,trySpot=5.2+98*.896;
 const live=m.phase==='try'?trySpot:from;
 const line=m.phase==='final'?'Final score':m.phase==='try'?'Conversion try':(['','1st','2nd','3rd','4th'][m.down]+' & '+(m.spot+m.toGo===100?'goal':m.toGo)+' · '+yardLine(m.spot));
 const labels=[10,20,30,40,50,40,30,20,10].map(n=>'<b>'+n+'</b>').join('');
 return '<div class="match-field" role="img" aria-label="'+line+'"><div class="endzone home">HOME</div><div class="endzone cpu">CPU</div><div class="hash-row a"></div><div class="hash-row b"></div><div class="field-labels">'+labels+'</div>'+
  (m.phase!=='final'?'<i class="scrimmage" style="left:'+live+'%"></i>'+(m.phase==='drive'?'<i class="first-line" style="left:'+to+'%"></i>':'')+
  '<i id="field-ball" class="ball-icon" style="left:'+live+'%"></i>':'')+'</div>'+
  '<div class="possession"><b>'+line+'</b><span>'+(m.phase==='final'?'4 drives played':'Drive '+m.drive+' of 4')+'</span></div>';
}

function playbook(m){
 const defense=DEFENSES[m.defense],tryPlay=m.phase==='try';
 return '<section class="panel call-box"><h3>'+(tryPlay?'Go for two or kick':'Call a play')+'</h3><p class="help">'+defense.name+' · '+defense.hint+'</p>'+
  '<div class="calls">'+PLAYS.map((play,i)=>{
   const p=playerById.get(m.lineup[play.slot]);
   return '<button type="button" class="call" data-play="'+play.id+'"><b><kbd>'+ (i+1) +'</kbd>'+play.name+'</b><small>'+escape(p.name)+' · '+p.ovr+' OVR</small></button>';
  }).join('')+'</div>'+(tryPlay?quiet('Kick extra point · +1 score','data-play="kick"'):'')+'</section>';
}

function earnings(m){
 const total=payout(m.stats);
 const rows=[
  ['Every 10 yards · +$1',total.yards],['Rush / catch TD · +$6',total.td*6],
  ['Pass TD · +$4',total.passTD*4],['Two-point score · +$2',total.two*2],['Fumble / INT · −$2',-total.turnovers*2]
 ];
 return '<section class="panel"><h3>Game earnings</h3><dl class="earnings">'+rows.map(([label,value])=>'<dt>'+label+'</dt><dd>'+moneyChange(value)+'</dd>').join('')+
  '<dt>Net earnings</dt><dd><strong>'+moneyChange(total.net)+'</strong></dd></dl><p class="help cash-notes">Passing, rushing and receiving yards count on each player’s own stat line.</p></section>';
}

function playLog(m){
 const kinds=['info','score','turnover','cpu'];
 return '<section class="panel"><h3>Play by play</h3><ol class="playlog">'+m.log.map(e=>'<li data-kind="'+(kinds.includes(e.kind)?e.kind:'info')+'">'+escape(e.text)+'</li>').join('')+'</ol></section>';
}

function finalBox(m){
 const title=m.you>m.cpu?'You win!':m.you<m.cpu?'CPU wins':'Tie game';
 const rows=m.stats.map((s,i)=>'<tr><td>'+escape(playerById.get(m.lineup[i]).name)+'</td><td>'+s.yards+'</td><td>'+s.passing+'</td><td>'+s.td+'</td><td>'+s.passTD+'</td><td>'+s.two+'</td><td>'+s.turnovers+'</td><td>'+moneyChange(payout([s]).net)+'</td></tr>').join('');
 return '<section class="panel final"><h3>'+title+'</h3><p>'+moneyChange(m.paid)+' Pack Cash added to your balance.</p><div class="stats-wrap"><table class="stats"><thead><tr><th>Player</th><th>Rush/rec yds</th><th>Pass yds</th><th>TD</th><th>Pass TD</th><th>2PT</th><th>FUM/INT</th><th>Cash</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
  '<div class="page-actions">'+primary('Play again →','data-new')+quiet('Open Pack Shop','data-view="packs"')+'</div></section>';
}

function matchPage(){
 const m=club.match;
 if(!m||m.phase==='final'&&!showFinal)return matchup();
 const opponent=OPPONENTS.find(o=>o.id===m.opponent);
 return '<div class="match-header"><p class="eyebrow">CPU matchup</p><span class="chip">Record '+club.wins+'–'+club.losses+'–'+club.ties+'</span></div>'+
  '<div class="match-layout"><div><div class="scoreboard"><b>Dream Team</b><strong>'+m.you+'</strong><span>–</span><strong>'+m.cpu+'</strong><b>'+opponent.name+'</b></div>'+
  field(m)+(m.phase==='final'?finalBox(m):playbook(m))+'</div><aside class="right-side">'+earnings(m)+playLog(m)+'</aside></div>';
}

function render(){
 const focused=document.activeElement?.dataset.play;
 $('cash').textContent=dollars(club.cash);
 $('nav-collection').textContent=Object.keys(club.owned).length;
 $('nav-lineup').textContent=club.roster.filter(Boolean).length+'/6';
 document.querySelectorAll('nav [data-view]').forEach(button=>button.setAttribute('aria-current',String(button.dataset.view===view)));
 const m=club.match;
 const previous=lastField;
 screen.innerHTML=view==='packs'?shopPage():view==='collection'?collectionPage():view==='lineup'?lineupPage():matchPage();
 lastField=view==='match'&&m?{id:m.id,drive:m.drive,spot:m.spot,revision:m.revision}:null;
 if(lastField&&previous?.id===m.id&&previous.drive===m.drive&&previous.revision!==m.revision&&m.phase==='drive'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('field-ball')?.animate([{left:(5.2+previous.spot*.896)+'%'},{left:(5.2+m.spot*.896)+'%'}],{duration:380,easing:'ease-out'});
 }
 if(focused)screen.querySelector('button[data-play="'+focused+'"]')?.focus({preventScroll:true});
}
function switchView(next){
 if(view===next)return;
 view=next;
 render();
 window.scrollTo({top:0});
}
function call(action){
 const m=club.match;
 if(m&&view==='match'&&m.phase!=='final')void saveChange(draft=>playDown(draft,m.id,m.revision,action));
}

document.addEventListener('click',event=>{
 const b=event.target.closest('button');
 if(!b||b.disabled)return;
 const data=b.dataset;
 if(data.view){switchView(data.view);return;}
 if(data.pack){void saveChange(draft=>openPack(draft,data.pack),()=>{revealAll=false;window.scrollTo({top:0});});return;}
 if('reveal' in data){revealAll=true;render();return;}
 if('claim' in data){
  void saveChange(draft=>{
   if(!claimPack(draft))return false;
   if(data.claim==='fill')bestLineup(draft);
   return true;
  },()=>{view='lineup';window.scrollTo({top:0});});
  return;
 }
 if('best' in data){void saveChange(bestLineup,()=>notice('Best lineup set.'));return;}
 if(data.slot!==undefined){slotPicker(Number(data.slot));return;}
 if(data.card){
  const player=playerById.get(data.card);
  const choices=SLOTS.map((position,i)=>position===player.position?i:-1).filter(i=>i>=0);
  const occupied=club.roster.indexOf(player.id);
  const open=choices.find(i=>!club.roster[i]);
  const weaker=choices.reduce((a,i)=>(playerById.get(club.roster[i])?.ovr??0)<(playerById.get(club.roster[a])?.ovr??0)?i:a,choices[0]);
  slotPicker(occupied>=0?occupied:open??weaker,player.id);
  return;
 }
 if(data.assign){
  if(club.roster[selectedSlot]===data.assign){dialog.close();return;}
  void saveChange(draft=>assignSlot(draft,selectedSlot,data.assign),()=>{dialog.close();view='lineup';});
  return;
 }
 if('close' in data){dialog.close();return;}
 if(data.opponent){selectedOpponent=data.opponent;render();return;}
 if('start' in data){void saveChange(draft=>startMatch(draft,selectedOpponent,crypto.randomUUID()),()=>{showFinal=true;});return;}
 if(data.play){call(data.play);return;}
 if('new' in data){showFinal=false;render();window.scrollTo({top:0});}
});
document.addEventListener('change',event=>{
 if(event.target.id!=='position-filter')return;
 filter=event.target.value;render();
});
document.addEventListener('keydown',event=>{
 if(view!=='match'||dialog.open||event.repeat||['INPUT','SELECT','TEXTAREA'].includes(event.target.tagName))return;
 const play=PLAYS[Number(event.key)-1];
 if(play)call(play.id);
});
window.addEventListener('storage',event=>{
 if(event.key===SAVE_KEY&&!busy){club=readClub();revealAll=!!club.opening;render();reportWin();}
});
render();
reportWin();
