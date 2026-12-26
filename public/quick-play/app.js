import {GAMES} from '../catalog.js?v=monsterteam1';
const $=id=>document.getElementById(id);
const games=GAMES.filter(g=>!['wildlife-showdown'].includes(g.id));
const requested=location.hash.split('/')[1]?.split('?')[0];
const saved=location.pathname==='/saved',profile=window.savedPlayer;
const choices=saved?(await import('../multiplayer/catalog.js?v=monsterteam1')).FRIEND_GAMES.filter(g=>g.id!=='wildlife-showdown'):[];
const group=saved?choices.map(g=>g.id):['monster-world','dogs-v-skeletons','megacolor-hider'];
function load(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
if(saved){
 document.title='Saved player · Archerbox';
 $('home').href='/saved';
 document.querySelector('header b').textContent='Saved player';
 $('change').hidden=true;
 $('instructions').textContent='Share this code with friends you trust. Have them open archer-box.com/saved on their usual browser.';
 document.querySelector('#play span').textContent='Device saves';
 $('regular').textContent='Reconnect online ↗';
}
let name='',waiting=null,current=null,timer=null;
async function api(body){
 if(saved){
  if(!profile?.current())throw Error('Open the browser where you usually play.');
  body={...body,name:profile.name,color:profile.color,...(['create','join'].includes(body?.action)?{look:load('archerbox-avatar-v1')?.look}:{})};
 }
 const r=await fetch(saved?'/api/saved':'/api/quick',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await r.json();
 if(!r.ok)throw Error(data.error||'Try again.');
 return data;
}
function show(page){
 clearTimeout(timer);
 for(const id of ['missing','intro','games','waiting','play'])$(id).hidden=id!==page;
 document.body.style.overflow=page==='play'?'hidden':'';
 $('error').textContent='';
 if(page!=='play')$('mount').replaceChildren();
 if(page!=='waiting')waiting=null;
 window.scrollTo(0,0);
}
const report=e=>$('error').textContent=e.message||'Try again.';
const invitePattern=/^#play\/monster-world\?join=([a-f0-9]{12})$/i;
addEventListener('hashchange',()=>{
 if(!name||!invitePattern.test(location.hash))return;
 if(!$('games').hidden&&!confirm('Go back to the arcade to join a Monster World invite?'))return;
 lobby();
});
function lobby(){
 $('welcome').textContent='Hi, '+name;
 if(saved){
  const coins=load('archerbox-coins-v1')?.balance;
  $('saveInfo').textContent=(Number.isSafeInteger(coins)?coins.toLocaleString()+' ArchCoins • ':'')+
   'Playing from this browser’s saves. Use room codes while Friends is offline. Scores will try to sync when you reconnect.';
  const portrait=localStorage.getItem('archerbox-avatar-portrait-v1');
  if(portrait?.startsWith('data:image/png;base64,')&&!$('portrait')){
   const img=document.createElement('img');img.id='portrait';img.width=64;img.height=64;img.alt='Your saved avatar';img.src=portrait;$('welcome').before(img);
  }
 }
 show('games');
 const invite=location.hash.match(invitePattern);
 if(invite){
  $('code').value=invite[1];
  $('code').focus();
  history.replaceState(null,'',location.pathname+'#play/monster-world');
 }
}
function launch(g,room){
 current=g;show('play');$('title').textContent=g.name;
 const frame=document.createElement('iframe');frame.title=g.name;
 frame.allowFullscreen=true;frame.allow='fullscreen; autoplay';
 frame.src='/games/'+g.id+'/?quick='+(saved?'saved':'1')+(room?'&room='+room:'');
 frame.onload=()=>frame.focus();
 $('mount').replaceChildren(frame);
}
function render(data){
 const game=games.find(g=>g.id===data.game);
 if(data.room){launch(game,data.room);return}
 if(!waiting){
  show('waiting');
  $('link').hidden=game.id!=='monster-world';
  $('link').textContent='Copy invite link';
 }
 waiting=data.code;
 $('roomGame').textContent=game.name;
 $('copy').textContent=data.code.toUpperCase().match(/..../g).join('-')+'  ⧉';
 $('roster').textContent=data.players.length+' / '+data.limit+' players';
 $('people').textContent=data.players.join(' • ');
 $('start').disabled=!data.host||data.players.length<2;
 $('start').textContent=!data.host?'Waiting for host…':data.players.length<2?'Waiting for friends…':'Start game →';
 clearTimeout(timer);timer=setTimeout(refresh,2000);
}
async function refresh(){
 const code=waiting;
 try{const data=await api({action:'state',code});if(waiting===code)render(data)}
 catch(e){if(waiting===code){lobby();report(e)}}
}
function action(id,fn){
 const el=$(id);
 el[el.tagName==='FORM'?'onsubmit':'onclick']=async e=>{
  e.preventDefault();if(el.dataset.busy)return;el.dataset.busy='1';
  try{await fn()}catch(e){report(e)}finally{delete el.dataset.busy}
 };
}
action('login',async()=>{await api({action:'name',name:$('nickname').value});await open()});
action('change',()=>show('intro'));
action('join',async()=>render(await api({action:'join',code:$('code').value.toLowerCase().replace(/[\s-]/g,'')})));
action('link',async()=>{
 await navigator.clipboard.writeText(location.origin+location.pathname+'#play/monster-world?join='+waiting);
 $('link').textContent='Invite link copied ✓';
});
action('copy',async()=>{await navigator.clipboard.writeText(waiting);$('copy').textContent='Code copied ✓'});
action('leave',async()=>{const code=waiting;lobby();await api({action:'leave',code})});
action('start',async()=>{const code=waiting;const data=await api({action:'start',code});if(waiting===code)render(data)});
action('back',lobby);
async function create(game,track){render(await api({action:'create',game,track}))}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==$('mount').firstChild?.contentWindow)return;
 if(e.data?.type==='archerbox:lobby')lobby();
 if(/^archerbox:[a-z-]+-friends$/.test(e.data?.type)&&group.includes(current.id)){
  lobby();create(current.id,e.data.track).catch(report);
 }
});
for(const g of games.sort((a,b)=>Number(b.id===requested)-Number(a.id===requested))){
 const el=document.createElement('article');
 el.innerHTML='<img loading="lazy" alt=""><h2></h2><div class="row"><button>Play solo</button></div>';
 el.querySelector('img').src='/'+g.image;
 el.querySelector('h2').textContent=g.name;
 el.querySelector('button').onclick=()=>launch(g);
 if(group.includes(g.id)){
  const meta=choices.find(item=>item.id===g.id);
  let arena;
  if(meta?.arenas.length>1){
   arena=document.createElement('select');arena.setAttribute('aria-label',g.name+' arena');
   arena.style.cssText='width:100%;background:#10131b;color:white;font:inherit;padding:8px;border-radius:10px;margin-bottom:12px';
   meta.arenas.forEach((a,i)=>arena.add(new Option(a,i)));
   el.lastElementChild.before(arena);
  }
  const btn=document.createElement('button');btn.textContent='Create room';btn.className='muted';
  btn.onclick=()=>{btn.disabled=true;create(g.id,arena?.selectedIndex).catch(report).finally(()=>btn.disabled=false)};
  el.lastElementChild.append(btn);
 }
 $('cards').append(el);
}
async function open(){
 if(saved&&!profile)return show('missing');
 name=saved?profile.name:(await api()).name;
 if(name)lobby();
 else show('intro');
}
open().catch(report);
