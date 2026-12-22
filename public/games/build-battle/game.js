import {botName,icon} from '../../avatar/bot-names.js'
import {GAME,themes,create,example,act,advance,view} from './rules.js';
import {draw,pick,colors} from './island.js';
import {connectMatch} from '../../multiplayer/client.js?v=build1';
import {createCoinRun} from '../../economy/wallet.js';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),reward=createCoinRun(GAME);
let game,solo,seat=0,board,rotation=0,ink=3,erase=false,hover,shown=0,offset=0,history=[],timer;
const visible=(id,value)=>$(id).hidden=!value;
const editable=()=>game?.phase==='build'&&!game.done[seat]&&(!client||client.running);
function paint(){
 const sample=game?game.phase==='build'?board:game.boards[shown]:example(+$('theme').value,0);
 draw(sample,rotation,hover);
}
themes.forEach((name,i)=>$('theme').add(new Option(name,i)));
$('theme').onchange=paint;
function tool(){
 $('erase').setAttribute('aria-pressed',erase);
 Array.from($('palette').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===ink&&!erase));
}
colors.forEach((color,i)=>{
 const b=document.createElement('button');b.style.backgroundColor=color;b.title=['Ink','White','Gold','Red','Wood','Ice','Grass','Blue','Stone','Orange','Purple','Pink','Pine','Teal','Brick','Sand'][i];
 b.onclick=()=>{ink=i;erase=false;tool()};$('palette').append(b);
});
tool();
function send(type,args){
 if(client)client.event(type,args);
 else {act(solo,0,type,args,Date.now());receive(view(solo,0))}
}
function change(){
 paint();$('done').disabled=!board.some(Boolean);$('undo').disabled=!history.length;
 clearTimeout(timer);timer=setTimeout(()=>{if(editable())send('save',{board:board.slice()})},180);
}
$('erase').onclick=()=>{erase=!erase;tool()};
$('rotate').onclick=()=>{rotation=(rotation+1)%4;hover=undefined;paint()};
$('undo').onclick=()=>{if(editable()&&history.length){board=history.pop();change()}};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointermove=e=>{if(editable()&&hover!==pick(e)){hover=pick(e);paint()}};
canvas.onpointerdown=e=>{
 if(!editable())return;
 const id=pick(e);if(id===undefined)return;
 const s=board[id],remove=erase||e.button===2;
 if(remove?!s.length:s.length>=10)return;
 history.push(board.slice());if(history.length>100)history.shift();
 board[id]=remove?s.slice(0,-1):s+ink.toString(16);change();
};
$('done').onclick=()=>{if(editable()&&board.some(Boolean)){clearTimeout(timer);send('lock',{board:board.slice()})}};
for(let n=1;n<=5;n++){
 const b=document.createElement('button');b.textContent=n+'★';b.onclick=()=>send('rate',{id:shown,stars:n});$('stars').append(b);
}
function clock(){
 if(!game||game.phase==='finished')return;
 const time=Math.max(0,Math.ceil((game.deadline-Date.now()-offset)/1000));
 $('status').textContent=(game.phase==='build'?'BUILD':'VOTE')+' · '+Math.floor(time/60)+':'+String(time%60).padStart(2,'0');
 if(!time&&solo){advance(solo,Date.now());receive(view(solo,0))}
}
function receive(next){
 const first=!game;
 if(first){board=next.board.slice();reward.begin();history=[];rotation=0}
 const refresh=first||game.phase!==next.phase||String(game.done)!==String(next.done)||String(game.ratings)!==String(next.ratings);
 game=next;if(!refresh)return;
 clock();hover=undefined;
 const building=next.phase==='build',finished=next.phase==='finished',edit=building&&!next.done[seat];
 for(const id of ['title','theme','invite','start'])visible(id,false);
 for(const id of ['palette','done','undo','erase'])visible(id,edit);
 visible('tools',true);visible('leave',true);visible('panel',false);visible('stars',false);
 $('heading').textContent=themes[next.theme];
 if(building){
  $('done').disabled=!board.some(Boolean);$('undo').disabled=!history.length;
  $('hint').textContent=edit?'Tap to stack up to 10 blocks. Finish early when you’re ready to vote.':'Build locked! Waiting for the other builders.';
 }else if(!finished){
  const left=next.ratings.map((v,i)=>i!==seat&&!v?i:-1).filter(i=>i>=0);
  shown=left[0]??seat;visible('stars',!!left.length);
  $('hint').textContent=left.length?'Rate this build • '+left.length+' left':'Votes saved! Waiting for the results.';
 }else{
  const order=[0,1,2,3].sort((a,b)=>next.scores[b]-next.scores[a]);
  shown=order[0];const win=next.scores[seat]>0&&next.scores[seat]===next.scores[shown];
  if(win)reward.once('win');
  $('status').textContent=win?'YOU WON!':'FINAL RESULTS';
  $('hint').textContent='Tap any builder to see their creation.';
  $('ranking').replaceChildren();
  for(const i of order){
   const b=document.createElement('button');b.textContent=next.scores[i]+' ★  '+next.names[i]+(i===seat?' (you)':'');if(i>=next.humans)b.insertAdjacentHTML('afterbegin',icon(i-next.humans+19));
   b.onclick=()=>{shown=i;paint()};$('ranking').append(b);
  }
  $('leave').textContent=client?'Back to lobby':'Play again';
 }
 paint();
}
$('start').onclick=()=>{solo=create(['You'],+$('theme').value,Date.now());receive(view(solo,0))};
$('invite').onclick=()=>parent===window?location.assign('../../#friends/'+GAME):parent.postMessage({type:'archerbox:build-friends',theme:+$('theme').value},location.origin);
$('leave').onclick=()=>client?client.leave():location.reload();
const client=connectMatch({game:GAME,mount:$('panel'),resumeOnReload:true,
 onWaiting:r=>{$('theme').value=r.track;paint()},
 onRoom:r=>{seat=r.seat;offset=r.now-Date.now();receive(r.match)},
 onClosed:r=>{$('hint').textContent=r.message||'Match closed';visible('panel',true);visible('start',false)},
});
if(client){visible('invite',false);$('theme').disabled=true}
setInterval(clock,250);new ResizeObserver(paint).observe(canvas);paint();
