import {botName,icon} from '../../avatar/bot-names.js'
import {connectMatch} from '../../multiplayer/client.js?v=archduel1';
import {rivals,arrows,windFor,shot,botShot,outcome} from './rules.js';
import {draw,resize,layout} from './range.js';
import {createCoinRun} from '../../economy/wallet.js?v=archery1';

const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), hud=document.querySelector('main');
const reward=createCoinRun('alpine-archery');
let level=1,wind=5,rounds=[],phase='menu',pointer=null,aim,player,bot,flight,timer,audio;
let opponent='',snapshot;
const rival=()=>opponent||rivals[level-1];
function tone(freq,duration){
 if(!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain();
 osc.frequency.value=freq;
 gain.gain.setValueAtTime(.09,audio.currentTime);
 gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration);
}
function select(n){
 level=n;
 for(const button of $('levels').children)button.setAttribute('aria-pressed',Number(button.textContent)===level);
 $('rival').textContent=rival()+' · '+['Rookie','Rookie','Rookie','Club','Club','Pro','Pro','Expert','Expert','Master'][level-1];
}
rivals.forEach((name,i)=>{
 const b=document.createElement('button');
 b.textContent=i+1;b.onclick=()=>select(i+1);
 b.setAttribute('aria-label','Level '+(i+1)+' against '+name);
 $('levels').append(b);
});
select(1);
function menu(message){
 clearTimeout(timer);phase='menu';pointer=flight=player=bot=null;
 hud.hidden=true;$('menu').hidden=false;
 $('intro').textContent=message;
 $('start').textContent=rounds.length?'Play again  ➜':'Start match  ➜';
 canvas.style.cursor='default';
}
$('back').onclick=()=>menu('Six arrows each. Highest score wins.');
$('start').onclick=()=>{
 if(window.AudioContext)audio??=new AudioContext();
 audio?.resume();reward.begin();rounds=[];
 $('menu').hidden=true;hud.hidden=false;$('cpu').textContent=rival().toUpperCase();if(!opponent)$('cpu').insertAdjacentHTML('afterbegin',icon(level+7));
 next();
};
function total(side){return rounds.slice(0,arrows).reduce((sum,pair)=>sum+pair[side].points,0)}
function scores(){
 $('you').textContent=total(0);$('them').textContent=total(1);
 for(const [i,id] of ['left','right'].entries()){
  $(id).textContent=Array.from({length:arrows},(_,j)=>rounds[j]?.[i].points??'·').join(' ');
 }
}
function next(){
 phase='aim';player=bot=null;aim={x:0,y:0};wind=snapshot?.match.wind??windFor(level);scores();
 canvas.style.cursor='none';
 $('speed').textContent=(wind<0?'← ':'→ ')+Math.abs(wind)+' m/s';
 $('turn').textContent=rounds.length>=arrows?'SHOOT-OFF':'ARROW '+(rounds.length+1)+' / '+arrows;
 $('hint').textContent=rounds.length>=arrows?'Tie! Closest to the center wins.':
 'Aim '+(wind<0?'right':'left')+' • Drag and release'+(level<=3?' • Green dot shows impact':' • 2 m/s moves one ring');
}
function shoot(cpu=false,otherHit){
 if(duel&&!cpu){
  if(!duel.running||phase!=='aim')return;
  duel.event('shoot',{round:rounds.length,...aim});
 }
 if(!cpu&&phase!=='aim')return;
 phase='flight';pointer=null;canvas.style.cursor='default';
 flight={hit:otherHit??(cpu?botShot(level,wind):shot(aim.x,aim.y,wind)),cpu,start:performance.now(),t:0};
 $('hint').textContent=cpu?rival()+' shoots…':'Arrow away!';
 tone(175,.18);
}
function land(){
 const {cpu,hit}=flight;flight=null;phase='review';
 tone(hit.points===10?880:105,.25);
 if(!cpu){
  player=hit;
  $('hint').textContent=hit.points===10?'Bullseye! +10':hit.points?'You scored '+hit.points:'Miss!';
  if(duel){
   phase='waiting';
   $('hint').textContent+=' • Waiting for '+opponent;
   reveal();
  }else timer=setTimeout(()=>shoot(true),700);
  return;
 }
 bot=hit;rounds.push([player,bot]);scores();
 const result=outcome(rounds);
 $('hint').textContent=rounds.length>arrows?(result>0?'You were closer!':result<0?rival()+' was closer!':'Another tie!'):
 'You +'+player.points+'   •   '+rival()+' +'+bot.points;
 if(result>0)reward.once('win');
 timer=setTimeout(()=>{
  if(!result)return duel?resumeRound():next();
  const title=result>0?'You win!':rival()+' wins!';
  tone(result>0?660:130,.45);
  if(duel)return finishDuel(title);
  menu(title+'  '+total(0)+' – '+total(1)+(rounds.length>arrows?' • Shoot-off':'')+'  ·  Level '+level);
 },1350);
}
function updateAim(e){
 const {x,y,r}=layout(false,level);
 aim={x:(e.clientX-x)/r,y:(e.clientY-y)/r};
}
canvas.onpointerdown=e=>{
 if(phase!=='aim'||pointer!==null||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;updateAim(e);
};
canvas.onpointermove=e=>{
 if(phase==='aim'&&(pointer===e.pointerId||pointer===null&&e.pointerType==='mouse'))updateAim(e);
};
canvas.onpointerup=e=>{
 if(e.pointerId===pointer){updateAim(e);shoot()}
};
canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null};
window.onkeydown=e=>{
 if(phase!=='aim'||pointer!==null)return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)shoot();return}
 const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(delta){e.preventDefault();for(const [i,key] of ['x','y'].entries())aim[key]=Math.max(-1.4,Math.min(1.4,aim[key]+delta[i]*.05))}
};
function frame(time){
 if(flight){
  flight.t=Math.max(0,(time-flight.start)/470);
  if(flight.t>=1)land();
 }
 draw({menu:phase==='menu',level,wind,aim:phase==='aim'?aim:null,player,bot,flight,held:pointer!==null,time});
 requestAnimationFrame(frame);
}
window.addEventListener('resize',resize);resize();requestAnimationFrame(frame);


$('invite').onclick=()=>{
 if(parent===window)location.assign('../../#friends/alpine-archery');
 else parent.postMessage({type:'archerbox:archery-friends'},location.origin);
};
function finishDuel(title){
 menu(title+' You '+total(0)+' – '+total(1)+' '+opponent+(rounds.length>arrows?' • Shoot-off':''));
 $('start').hidden=true;
 $('invite').hidden=false;
}
function reveal(){
 const pair=snapshot.match.rounds[rounds.length];
 if(phase!=='waiting'||!pair)return;
 player=pair[snapshot.seat];
 shoot(true,pair[1-snapshot.seat]);
}
function resumeRound(){
 const {match,seat}=snapshot;
 // Restore completed pairs from the server in local scoreboard order on reload.
 rounds=match.rounds.map(pair=>[pair[seat],pair[1-seat]]);
 if(match.winner!==null){
  finishDuel(match.winner===seat?'You win!':opponent+' wins!');
  return;
 }
 next();
 if(match.pending[seat]){
  player=match.pending[seat];phase='waiting';canvas.style.cursor='default';
  $('hint').textContent='Waiting for '+opponent;
 }
}
function showRoom(data){
 snapshot=data;
 level=data.track+1;
 opponent=data.players.find(p=>!p.you).name;
 if(data.status==='waiting'||data.status==='countdown'||(!data.controlling&&data.status!=='finished')){
  menu('You vs '+opponent+' · Level '+level+' · Six arrows each');
  $('start').textContent=data.status==='countdown'?'Starting…':!data.controlling?'Connecting…':data.players[data.seat].ready?'Waiting for '+opponent:'Ready to play';
  $('start').disabled=data.status!=='waiting'||data.players[data.seat].ready||!data.controlling;
  return;
 }
 if(phase==='menu'){
  $('menu').hidden=true;hud.hidden=false;
  $('cpu').textContent=opponent;
  reward.begin();resumeRound();
 }else reveal();
}
const duel=connectMatch({
 game:'alpine-archery',mount:$('connection'),resumeOnReload:true,
 onWaiting:showRoom,onRoom:showRoom,
 onClosed:data=>{
  menu(data.message||'Your friend left the range.');
  $('start').hidden=true;$('invite').hidden=false;
 },
 onError:message=>{$('hint').textContent=message}
});
if(duel){
 $('menu').classList.add('duel');
 $('connection').hidden=false;$('invite').hidden=true;
 $('intro').textContent='Connecting to the range…';
 $('start').addEventListener('click',()=>{
  if(window.AudioContext)audio??=new AudioContext();
  audio?.resume();
 });
 $('back').textContent='Leave match';
 $('back').setAttribute('aria-label','Leave friend match');
 $('back').onclick=()=>duel.leave();
}
