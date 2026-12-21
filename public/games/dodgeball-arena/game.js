import {GAME,create,tick,modes,timed,tally} from './rules.js?v=modes2';
import {draw} from './render.js?v=modes2';
import {connectMatch} from '../../multiplayer/client.js?v=modes2';
import {createCoinRun} from '../../economy/wallet.js';
const $=id=>document.getElementById(id),menu=document.querySelector('section'),keys=new Set(),reward=createCoinRun(GAME);
let g=create([{name:'You'}]),seat=0,running=false,stick={x:0,z:0},events={},last=performance.now();
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
if(touch)$('help').textContent='Move with the joystick to line up the marked opponent. Turn sideways for a bigger court.';
const tips=[
 'Most KOs in 90 seconds wins. Return three seconds after a hit.',
 'One life each. Knock out the whole opposing team to win.',
 'You return when the exact player who got you out is knocked out. Clear their team to win.',
 'Clear the other team. Pass (P) to a teammate behind the opponents. Catch (C) when prompted to return.',
 'Protect your crowned king. One hit on the enemy king wins the match.',
 'Hit rivals to turn them into teammates. Win by converting everyone!',
 'One ticking ball. Throw it to the marked rival before it bursts. Last team standing wins.',
 'Hits freeze players. Touch frozen teammates to free them. Freeze the entire other team!',
 'Line up with a tower and throw. Each takes three hits. Destroy all three to win.',
 'Most KOs in 90 seconds wins. A new power changes the court every 15 seconds.'
];
modes.forEach((name,i)=>$('mode').add(new Option(name,i)));
function select(mode){
 $('mode').value=mode;$('rules').textContent=tips[mode];
}
select(0);
$('mode').onchange=()=>select(+$('mode').value);
function input(){
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 return {x:stick.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),z:stick.z+down('KeyS','ArrowDown')-down('KeyW','ArrowUp'),fire:keys.has('Space')};
}
function play(){
 $('pass').hidden=g.mode!==3;
 reward.begin();running=true;menu.hidden=true;$('exit').hidden=false;$('touch').hidden=!touch;
 keys.clear();events={};stick={x:0,z:0};last=performance.now();
}
function stop(message){
 running=false;menu.hidden=false;$('exit').hidden=$('touch').hidden=true;
 $('info').hidden=false;$('info').textContent=message;
 $('start').hidden=!!client;$('start').textContent='Play again';$('invite').hidden=false;
}
function finish(){
 const me=g.actors.find(p=>p.seat===seat),won=!timed(g)?g.winner===me.team&&g.lastConverted!==g.actors.indexOf(me):g.score[side]>g.score[1-side];
 if(won)reward.once('win');
 const side=g.lastConverted===g.actors.indexOf(me)?1-me.team:me.team;
 const score=[tally(g,0),tally(g,1)];
 stop((won?'You win! ':'You lost! ')+score[side]+' – '+score[1-side]+(timed(g)?'':' left')+' · '+me.kos+' personal KOs');
}
$('start').onclick=()=>{g=create([{name:'You'}],false,+$('mode').value);play()};
$('invite').onclick=()=>parent===window?location.assign('../../#friends/'+GAME):parent.postMessage({type:'archerbox:dodge-friends',mode:+$('mode').value},location.origin);
$('exit').onclick=()=>client?client.leave():stop('Match ended. Ready for another round?');
const client=connectMatch({game:GAME,mount:$('panel'),input,resumeOnReload:true,
 onWaiting:r=>{select(Math.floor(r.track/2));$('info').hidden=false;$('info').textContent=(r.track%2?'Against friends':'Team up')+' · '+r.players.length+' players + '+(16-r.players.length)+' CPUs'},
 onClosed:r=>stop(r.message||'Match closed'),
 onRoom:r=>{
  if(r.status==='countdown'){$('start').disabled=true;$('start').textContent='Starting in '+Math.max(1,Math.ceil((r.startAt-r.now)/1000));return}
  if(!r.controlling&&r.status!=='finished'){menu.hidden=false;running=false;return}
  seat=r.seat;g=r.match;
  if(!running)play();
  if(r.status==='finished')finish();
 }});
if(client){$('mode').disabled=true;$('invite').hidden=true;}
function action(key){
 if(!running||!key)return;
 if(client)client.event(key);else events[key]=true;
}
window.onkeydown=e=>{
 if(!running)return;
 e.preventDefault();keys.add(e.code);
 if(!e.repeat)action(({KeyP:'pass',Space:'fire',KeyC:'catch',ShiftLeft:'dash',ShiftRight:'dash'})[e.code]);
};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>{keys.clear();stick={x:0,z:0}};
for(const b of document.querySelectorAll('[data-act]'))b.onpointerdown=()=>action(b.dataset.act);
const pad=$('stick');
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
pad.onpointermove=e=>{
 if(!pad.hasPointerCapture(e.pointerId))return;
 const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2,k=Math.max(32,Math.hypot(x,z));
 stick={x:x/k,z:z/k};$('nub').style.transform='translate('+stick.x*29+'px,'+stick.z*29+'px)';
};
pad.onlostpointercapture=()=>{stick={x:0,z:0};$('nub').style.transform=''};
function frame(t){
 const dt=Math.min(.15,(t-last)/1000);last=t;
 if(running){
  if(client)client.frame(t);
  else{
   const n=Math.ceil(dt*60);
   for(let i=0;i<n;i++){
    tick(g,()=>({...input(),...events}),dt/n);events={};
   }
   if(g.phase==='finished')finish();
  }
  draw(g,seat,t);
 }
 requestAnimationFrame(frame);
}
draw(g,0,0);requestAnimationFrame(frame);
