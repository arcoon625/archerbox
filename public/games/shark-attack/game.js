import {GAME,create,tick,fleet,species} from './rules.js?v=fleet1';
import {draw,portrait} from './render.js?v=fleet1';
import {connectMatch} from '../../multiplayer/client.js?v=sharkattack1';
import {createCoinRun} from '../../economy/wallet.js';
const $=id=>document.getElementById(id),menu=document.querySelector('section'),keys=new Set(),reward=createCoinRun(GAME);
let g=create([{name:'You'}]),seat=0,running=false,stick={x:0,z:0},events={},last=performance.now();
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
if(touch)$('help').textContent='Drag the stick to steer. Turn sideways for a wider view.';
let role=0,heading=0,drag=null;
const surface=document.querySelector('canvas');
surface.onpointerdown=e=>{
 if(!running)return;
 surface.setPointerCapture(e.pointerId);drag=e.clientX;
};
surface.onpointermove=e=>{
 if(drag===null||!surface.hasPointerCapture(e.pointerId))return;
 heading-=(e.clientX-drag)*.008;drag=e.clientX;
};
surface.onlostpointercapture=()=>drag=null;
const choices=[0,0];
function preview(){
 const id=choices[role],name=(role?species:fleet)[id];
 $('picture').src=portrait(role,id);
 $('picture').alt=name;
 $('modelName').textContent=name;
 draw(create([{name:'You',config:{model:id}}],role),0,0,true);
}
for(const [key,step] of [['prev',-1],['next',1]]){
 $(key).onclick=()=>{choices[role]=(choices[role]+step+4)%4;preview()};
}
function select(i){
 if(role===i&&$('picture').src)return;
 role=i;preview();
 $('boat').setAttribute('aria-pressed',i===0);
 $('shark').setAttribute('aria-pressed',i===1);
 $('rules').textContent=i?'Stop three survivors. Get close and bite twice to sink a boat, then catch the swimmer.':'Get three survivors to the dock in the last 22 seconds. Green crates repair your boat, even if you’re swimming!';
}
$('boat').onclick=()=>select(0);$('shark').onclick=()=>select(1);select(0);
function input(){
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 const speed=stick.z+down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
 return {x:Math.sin(heading)*speed,z:Math.cos(heading)*speed,yaw:heading,aim:true,fire:keys.has('Space')};
}
function play(){
 $('bite').hidden=g.actors[0].seat!==seat;
 heading=g.actors.find(p=>p.seat===seat).yaw;
 reward.begin();running=true;menu.hidden=true;$('exit').hidden=false;$('touch').hidden=!touch;
 keys.clear();events={};stick={x:0,z:0};last=performance.now();
}
function stop(message){
 running=false;menu.hidden=false;$('exit').hidden=$('touch').hidden=true;
 $('info').hidden=false;$('info').textContent=message;
 $('start').hidden=!!client;$('start').textContent='Play again';$('invite').hidden=false;
}
function finish(){
 const won=(g.actors[0].seat===seat)===g.sharkWon;
 if(won)reward.once('win');
 stop((won?'You win! ':'You lost! ')+g.saved+' rescued · '+g.lost+' caught');
}
$('start').onclick=()=>{g=create([{name:'You',config:{model:choices[role]}}],role);play()};
$('invite').onclick=()=>parent===window?location.assign('../../#friends/'+GAME):parent.postMessage({type:'archerbox:shark-friends'},location.origin);
$('exit').onclick=()=>client?client.leave():stop('Back at the dock');
const client=connectMatch({game:GAME,mount:$('panel'),input,ready:()=>({model:choices[role]}),resumeOnReload:true,
 onWaiting:r=>{
  $('prev').disabled=$('next').disabled=r.players[r.seat].ready;
  select(Number(r.track===1&&r.seat===0||r.track===2&&r.seat===1));
  $('info').hidden=false;$('info').textContent=(role?'You are the shark':'You are a survivor')+' · '+r.players.length+' friends + '+(6-r.players.length)+' CPUs';
 },
 onClosed:r=>stop(r.message||'Match closed'),
 onRoom:r=>{
  if(r.status==='countdown'){$('prev').disabled=$('next').disabled=true;$('start').disabled=true;$('start').textContent='Starting in '+Math.max(1,Math.ceil((r.startAt-r.now)/1000));return}
  if(!r.controlling&&r.status!=='finished'){menu.hidden=false;running=false;return}
  seat=r.seat;g=r.match;
  if(!running)play();
  if(r.status==='finished')finish();
 }});
if(client){$('roles').hidden=true;$('invite').hidden=true;}
function action(key){
 if(!running||!key)return;
 if(client)client.event(key);else events[key]=true;
}
window.onkeydown=e=>{
 if(!running)return;
 e.preventDefault();keys.add(e.code);
 if(!e.repeat)action(({Space:'fire',ShiftLeft:'boost',ShiftRight:'boost'})[e.code]);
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
  const turn=stick.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  heading-=Math.max(-1,Math.min(1,turn))*dt*2.5;
  if(client)client.frame(t);
  else{
   const n=Math.ceil(dt*60);
   for(let i=0;i<n;i++){
    tick(g,()=>({...input(),...events}),dt/n);events={};
   }
   if(g.phase==='finished')finish();
  }
  draw(g,seat,t,false,heading,turn);
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
