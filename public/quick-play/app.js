import {GAMES} from '../catalog.js';
const $=id=>document.getElementById(id);
const games=GAMES.filter(g=>!['wildlife-showdown'].includes(g.id));
const requested=location.hash.split('/')[1]?.split('?')[0];
const group=['dogs-v-skeletons','megacolor-hider'];
let name='',waiting=null,current=null,timer=null;
async function api(body){
 const r=await fetch('/api/quick',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await r.json();
 if(!r.ok)throw Error(data.error||'Try again.');
 return data;
}
function show(page){
 clearTimeout(timer);
 for(const id of ['intro','games','waiting','play'])$(id).hidden=id!==page;
 document.body.style.overflow=page==='play'?'hidden':'';
 $('error').textContent='';
 if(page!=='play')$('mount').replaceChildren();
 if(page!=='waiting')waiting=null;
 window.scrollTo(0,0);
}
const report=e=>$('error').textContent=e.message||'Try again.';
function lobby(){
 $('welcome').textContent='Hi, '+name;
 show('games');
}
function launch(g,room){
 current=g;show('play');$('title').textContent=g.name;
 const frame=document.createElement('iframe');frame.title=g.name;
 frame.allowFullscreen=true;frame.allow='fullscreen; autoplay';
 frame.src='/games/'+g.id+'/?quick=1'+(room?'&room='+room:'');
 frame.onload=()=>frame.focus();
 $('mount').replaceChildren(frame);
}
function render(data){
 const game=games.find(g=>g.id===data.game);
 if(data.room){launch(game,data.room);return}
 if(!waiting)show('waiting');
 waiting=data.code;
 $('roomGame').textContent=game.name;
 $('copy').textContent=data.code.toUpperCase().match(/..../g).join('-')+'  ⧉';
 $('roster').textContent=data.players.length+' / 4 players';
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
action('copy',async()=>{await navigator.clipboard.writeText(waiting);$('copy').textContent='Code copied ✓'});
action('leave',async()=>{const code=waiting;lobby();await api({action:'leave',code})});
action('start',async()=>{const code=waiting;const data=await api({action:'start',code});if(waiting===code)render(data)});
action('back',lobby);
async function create(game){render(await api({action:'create',game}))}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==$('mount').firstChild?.contentWindow)return;
 if(e.data?.type==='archerbox:lobby')lobby();
 if(['archerbox:mega-friends','archerbox:dogs-friends'].includes(e.data?.type)&&group.includes(current.id)){
  lobby();create(current.id).catch(report);
 }
});
for(const g of games.sort((a,b)=>Number(b.id===requested)-Number(a.id===requested))){
 const el=document.createElement('article');
 el.innerHTML='<img loading="lazy" alt=""><h2></h2><div class="row"><button>Play solo</button></div>';
 el.querySelector('img').src='/'+g.image;
 el.querySelector('h2').textContent=g.name;
 el.querySelector('button').onclick=()=>launch(g);
 if(group.includes(g.id)){
  const btn=document.createElement('button');btn.textContent='Create room';btn.className='muted';
  btn.onclick=()=>{btn.disabled=true;create(g.id).catch(report).finally(()=>btn.disabled=false)};
  el.lastElementChild.append(btn);
 }
 $('cards').append(el);
}
async function open(){
 name=(await api()).name;
 if(name)lobby();
 else show('intro');
}
open().catch(report);
