import {GAME,create,tick} from './rules.js';
import {draw} from './render.js?v=gym3';
import {connectMatch} from '../../multiplayer/client.js?v=dodge1';
import {createCoinRun} from '../../economy/wallet.js';
const $=id=>document.getElementById(id),menu=document.querySelector('section'),keys=new Set(),reward=createCoinRun(GAME);
let g=create([{name:'You'}]),seat=0,running=false,stick={x:0,z:0},events={},last=performance.now();
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
if(touch)$('help').textContent='Move with the joystick to line up the marked opponent. Turn sideways for a bigger court.';
function input(){
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 return {x:stick.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),z:stick.z+down('KeyS','ArrowDown')-down('KeyW','ArrowUp'),fire:keys.has('Space')};
}
function play(){
 reward.begin();running=true;menu.hidden=true;$('exit').hidden=false;$('touch').hidden=!touch;
 keys.clear();events={};stick={x:0,z:0};last=performance.now();
}
function stop(message){
 running=false;menu.hidden=false;$('exit').hidden=$('touch').hidden=true;
 $('info').textContent=message;
 $('start').hidden=!!client;$('start').textContent='Play again';$('invite').hidden=false;
}
function finish(){
 const me=g.actors.find(p=>p.seat===seat),won=g.score[me.team]>g.score[1-me.team];
 if(won)reward.once('win');
 stop((won?'You win! ':'You lost! ')+g.score[me.team]+' – '+g.score[1-me.team]+' · '+me.kos+' personal KOs');
}
$('start').onclick=()=>{g=create([{name:'You'}]);play()};
$('invite').onclick=()=>parent===window?location.assign('../../#friends/'+GAME):parent.postMessage({type:'archerbox:dodge-friends'},location.origin);
$('exit').onclick=()=>client?client.leave():stop('Match ended. Ready for another round?');
const client=connectMatch({game:GAME,mount:$('panel'),input,resumeOnReload:true,
 onWaiting:r=>{$('info').textContent=(r.track?'Against friends':'Team up')+' · '+r.players.length+' players + '+(16-r.players.length)+' CPUs'},
 onClosed:r=>stop(r.message||'Match closed'),
 onRoom:r=>{
  if(r.status==='countdown'){$('start').disabled=true;$('start').textContent='Starting in '+Math.max(1,Math.ceil((r.startAt-r.now)/1000));return}
  if(!r.controlling&&r.status!=='finished'){menu.hidden=false;running=false;return}
  seat=r.seat;g=r.match;
  if(!running)play();
  if(r.status==='finished')finish();
 }});
if(client)$('invite').hidden=true;
function action(key){
 if(!running||!key)return;
 if(client)client.event(key);else events[key]=true;
}
window.onkeydown=e=>{
 if(!running)return;
 e.preventDefault();keys.add(e.code);
 if(!e.repeat)action(({Space:'fire',KeyC:'catch',ShiftLeft:'dash',ShiftRight:'dash'})[e.code]);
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
