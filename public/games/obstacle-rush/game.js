import {fresh,retry,step,stages,clamp} from './rules.js';
import {course} from './scene.js?v=arenas2';
import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
import {connectMatch} from '../../multiplayer/client.js?v=rush2';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),url=new URL(location.href);
const multi=url.searchParams.has('room'),coinRun=createCoinRun('obstacle-rush'),keys=new Set(),look={x:0,y:0};
import {arenas} from './arenas.js';
const buttons=arenas.map(({name},i)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(i);
 $('courses').append(b);return b
});
let idle=0,p,draw,track,playing=false,full=true,jump=false,side=0,f=0,drag=null,others=[],wait=multi?'Connecting…':'',last=performance.now(),acc=0,room;
const time=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
function select(n){
 idle=0;if(n!==track){draw?.dispose();track=n;draw=course(canvas,n)}
 p=fresh(n%2);playing=false;$('menu').hidden=multi;$('race').hidden=!multi;$('end').hidden=true;
 buttons.forEach((b,i)=>b.classList.toggle('active',i===n));
 const best=Number(localStorage['rushBest'+n]);
 $('best').textContent=(n%2?'Faster hazards':'Classic course')+'   •   '+(best?'Best '+time(best):'Checkpoint every 5');
 $('resume').hidden=![5,10,15].includes(+localStorage['rushSave'+n]);
}
function begin(i=0){
 p=fresh(track%2);p.i=i;full=!i;playing=true;coinRun.begin();jump=false;acc=0;
 $('race').hidden=false;$('menu').hidden=true;$('back').hidden=multi;
}
select(0);
$('start').onclick=()=>begin();$('resume').onclick=()=>begin(+localStorage['rushSave'+track]);

$('back').onclick=()=>select(track);$('reset').onclick=()=>retry(p);
$('again').onclick=()=>multi?parent.postMessage({type:'archerbox:lobby'},location.origin):select(track);
$('invite').onclick=()=>parent.postMessage({type:'archerbox:rush-friends',track:track},location.origin);
if(multi)connectMatch({game:'obstacle-rush',startButton:'invite',resumeOnReload:true,
 input:()=>({i:p.i,x:p.x,y:p.y,d:p.d,finish:p.finish}),
 onRoom:data=>{
  if(!room){select(arenas[data.track]?Number(data.track):0);begin()}
  room=data;
  wait=!data.controlling?'Open in another tab':!data.startAt?'Waiting for friends…':data.now<data.startAt?'Ready… '+Math.ceil((data.startAt-data.now)/1000):'';
  others=data.match.actors.filter(a=>a.id!==data.seat&&!a.away);
  $('board').hidden=false;
  $('board').textContent=data.match.actors.filter(a=>!a.away).sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:b.i-a.i||b.d-a.d).map(a=>data.players[a.id].name+' '+(a.finish?'🏁 '+time((a.finish-data.startAt)/1000):a.i+1)).join('  ·  ');
 },onClosed:()=>parent.postMessage({type:'archerbox:lobby'},location.origin)});
onkeydown=e=>{if(!playing)return;e.preventDefault();keys.add(e.code);if(!e.repeat&&e.code==='Space')jump=true;if(e.code==='KeyR')retry(p)};
onkeyup=e=>keys.delete(e.code);onblur=()=>{keys.clear();side=f=0;drag=null};
$('jump').onpointerdown=()=>jump=true;
const pad=$('pad');
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
pad.onpointermove=e=>{
 if(!pad.hasPointerCapture(e.pointerId))return;
 const b=pad.getBoundingClientRect();side=clamp((e.clientX-b.x-67)/42,-1,1);f=clamp((b.y+67-e.clientY)/42,-1,1);
 pad.firstChild.style.transform='translate('+side*38+'px,'+(-f*38)+'px)'
};
pad.onlostpointercapture=()=>{side=f=0;pad.firstChild.style.transform=''};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e};
canvas.onpointermove=e=>{if(drag){look.x=clamp((drag.clientX-e.clientX)*.005,-1,1);look.y=clamp((drag.clientY-e.clientY)*.005,-.8,.8)}};
canvas.onlostpointercapture=()=>drag=null;
const down=(a,b)=>+(keys.has(a)||keys.has(b));
function frame(now){
 const dt=Math.min(.15,(now-last)/1000);last=now;
 if(!drag){look.x*=.82;look.y*=.82}
 if(playing&&!wait){
  acc+=dt;
  while(acc>=1/90&&!p.finish){
   const i=p.i;
   step(p,{f:f||down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),side:side||down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),jump},1/90);
   acc-=1/90;jump=false;
   if(i!==p.i&&p.i%5===0&&!multi)localStorage['rushSave'+track]=p.i;
  }
  if(p.finish){
   playing=false;$('race').hidden=true;$('end').hidden=false;
   $('result').textContent=time(p.elapsed)+' • '+p.falls+' retries'+(full?'':' • From checkpoint');
   if(!multi)localStorage.removeItem('rushSave'+track);
   if(full){localStorage['rushBest'+track]=Math.min(+localStorage['rushBest'+track]||Infinity,p.elapsed);coinRun.counter('finish',1)}
  }
 }
 if(!$('race').hidden){
  $('clock').textContent=time(p.elapsed);$('title').textContent=(p.i+1)+' / 20   '+stages[p.i][0];
  $('tip').textContent=wait||(p.flash?'Try again!  '+stages[p.i][1]:p.checkpoint?'Checkpoint reached!':p.grip==='rope'&&p.swing>1.18?'JUMP NOW!':p.i===19&&p.d>=17?'Center yourself and press Jump at the buzzer':stages[p.i][1]);
  document.querySelector('progress').value=p.i*18+p.d;
 }
 if(playing||idle++<3)draw(p,!$('menu').hidden,look,others);
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
onresize=()=>idle=0;
