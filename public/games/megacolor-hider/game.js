import {join,sceneFromRoom,smooth} from './party.js?v=party1';
import {escapeText} from '../../multiplayer/client.js?v=dogpack1';
import {names,poses,maps,buildMap,surface,disguise,pickPair,start,release,paint,tag,tick} from './rules.js?v=party1';
import {icon} from '../../avatar/bot-names.js';
import {createCoinRun} from '../../economy/wallet.js?v=mega1';
import {readJoystick} from '../touch-joystick.js';
import {createView} from './view.js?v=party1';

const $=id=>document.getElementById(id),run=createCoinRun('megacolor-hider');
const keys=new Set(),buttons=$('maps'),canvas=$('world');
const picker=$('picker'),summary=$('summary');
let m,g,pair=[1,2],draft,options='',stickID,drag,axis={x:0,z:0},last=performance.now(),t=0,alertUntil=0,lastInfo='';
const room=new URLSearchParams(location.search).get('room');
const multiplayer=/^[a-f0-9-]{36}$/.test(room||'');
let party,session,roster=names,rosterKey='';
let audio;
function sound(freq,end,length=.15){
 if(!audio||audio.state!=='running')return;
 const wave=audio.createOscillator(),amp=audio.createGain(),t0=audio.currentTime;
 wave.frequency.setValueAtTime(freq,t0);wave.frequency.exponentialRampToValueAtTime(end,t0+length);
 amp.gain.setValueAtTime(.052,t0);amp.gain.exponentialRampToValueAtTime(.0001,t0+length);
 wave.connect(amp);amp.connect(audio.destination);wave.start();wave.stop(t0+length);
}
function unlock(){
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
window.addEventListener('pointerdown',unlock,true);
window.addEventListener('keydown',unlock,true);
const colors=['#ff598f','#ff913e','#ffea49','#68ec7e','#59e8fe','#a48bff','#ff679f','#ffb44c','#ffed63'];
$('mega').innerHTML=[...'MEGACOLOR'].map((v,i)=>'<span style="color:'+colors[i]+';transform:rotate('+(i%2?3:-3)+'deg)">'+v+'</span>').join('');
buttons.innerHTML=maps.map(m=>'<button data-id="'+m.id+'"><canvas width="236" height="130"></canvas><b>'+m.name+'</b></button>').join('');
const view=createView(canvas);
function select(i){
 m=buildMap(i);view.setMap(m);
 for(const b of buttons.children)b.setAttribute('aria-pressed',String(+b.dataset.id===i));
 $('location').textContent=m.name;$('sub').textContent=m.tag;
}
buttons.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(multiplayer)party.send('configure',{track:+b.dataset.id,pair});else select(+b.dataset.id)};
function team(){
 $('pair').textContent=pair.map(i=>roster[i]).join(' + ');
 $('play').textContent='Play as '+(pair.includes(0)?'seeker':'hider');
}
function list(){
 $('people').innerHTML=roster.map((name,i)=>'<button aria-pressed="'+draft.includes(i)+'" data-id="'+i+'">'+icon(i+4)+escapeText(name)+'</button>').join('');
}
$('choose').onclick=()=>{draft=pair.slice();list();picker.showModal()};
$('people').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 draft=pickPair(draft,+b.dataset.id);list();
};
$('confirm').onclick=()=>{
 if(multiplayer)party.send('configure',{track:m.id,pair:draft});
 else{pair=draft;team()}
 picker.close();
};
function stop(){
 keys.clear();drag=null;stickID=null;axis={x:0,z:0};$('stick').firstElementChild.style.transform='';
}
function toast(s,duration=2.2){
 $('alert').textContent=s;$('alert').hidden=false;alertUntil=t+duration;
}
function begin(){
 stop();summary.close();view.reset();run.begin();sound(290,810,.3);
 g=start(m,pair);$('lobby').hidden=true;$('hud').hidden=false;
 $('role').textContent=g.me.seek?'Seeker':'Hider';
 $('skip').textContent=g.me.seek?'Start seeking ›':'Ready early ›';
 $('alert').hidden=true;lastInfo='';tray('');hud();last=performance.now();
}
$('play').onclick=()=>{
 if(!multiplayer)return begin();
 if(session)party.send('ready',{value:!session.players[session.seat].ready});
};
$('again').onclick=()=>{
 if(!multiplayer)return begin();
 stop();g=null;summary.close();$('lobby').hidden=false;$('hud').hidden=true;select(m.id);
};
$('back').onclick=()=>{
 if(multiplayer)return party.leave();
 stop();g=null;summary.close();$('lobby').hidden=false;$('hud').hidden=true;select(m.id);
};
function menu(pause){
 stop();tray('');
 const left=g.hiders.filter(p=>!p.found).length;
 const won=g.me.seek?!left:!g.me.found;
 if(!pause)sound(won?430:190,won?1120:57,.42);
 if(!multiplayer&&!pause&&won&&!g.me.seek)run.once('survive');
 $('overline').textContent=m.name.toUpperCase()+' • '+(g.me.seek?'SEEKER':'HIDER');
 $('result').textContent=pause?'Paused':g.me.seek?(won?'All eight found!':'Time’s up!'):(won?'You stayed hidden!':'You were spotted!');
 $('details').textContent=pause?(g.me.seek?'Tag hiders within reach. Look for silhouettes against the scenery.':'Paint to match your spot and copy the suggested pose. Stay still when seekers are nearby.'):(g.me.seek?'You tagged '+g.tags+'. Your team found '+(8-left)+' of 8 hiders.':won?left+' of 8 hiders survived.':'Try matching both color and pose. Walls block a seeker’s view.');
 if(multiplayer){
  $('again').textContent='Group lobby';$('back').textContent='Leave group';
  if(pause){$('result').textContent='Group menu';$('details').textContent='The round is still running. '+$('details').textContent}
 }
 $('resume').hidden=!pause;$('again').hidden=pause;summary.showModal();
}
$('pause').onclick=()=>menu(true);
$('resume').onclick=()=>{summary.close();last=performance.now()};
summary.oncancel=e=>{e.preventDefault();if(g.phase!=='over')$('resume').click();else $('back').click()};
$('skip').onclick=()=>{if(g?.phase==='hide'){
 if(multiplayer)party.send('early',{value:!session.match.members[session.seat].early});
 else{release(g);phaseChange()}
}};
function phaseChange(){
 sound(610,188,.41);
 tray('');toast(g.me.seek?'Go! Get close and tap Tag.':'Seekers are out! Stay still.');hud();
}
const optionsBox=$('options');
function tray(mode){
 options=mode;optionsBox.hidden=!mode;
 if(!mode)return;
 const spot=surface(m,g.me);
 optionsBox.innerHTML=mode==='paint'?'<button class="sample" data-pick="'+spot.color+'">Match my spot</button>'+m.colors.map((c,i)=>'<button class="swatch" aria-label="Paint color '+(i+1)+'" data-pick="'+i+'" aria-pressed="'+(i===g.me.color)+'" style="background:'+c+'"></button>').join(''):
 poses.map((v,i)=>'<button data-pick="'+i+'" aria-pressed="'+(i===g.me.pose)+'">'+v+(spot.pose===i?' ★':'')+'</button>').join('');
}
$('paint').onclick=()=>tray(options==='paint'?'':'paint');
$('pose').onclick=()=>tray(options==='pose'?'':'pose');
optionsBox.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(options==='paint'){if(multiplayer)party.send('paint',{color:+b.dataset.pick});else paint(g,+b.dataset.pick);sound(210,990,.21)}
 else if(options==='pose'){sound(270,540);stop();if(multiplayer)party.send('pose',{pose:+b.dataset.pick});else{g.me.walk=false;g.me.pose=+b.dataset.pick}}
 tray('');hud();
};
$('tag').onclick=()=>{
 if(multiplayer){party.send('tag');return}
 if(tag(g)){sound(560,1180);run.counter('find',g.tags);if(g.phase==='over')menu(false)}
 else toast('Get within reach of a hider.',1.1);
};
function hud(){
 const {me,phase}=g,hide=phase==='hide',waiting=me.seek&&hide;
 if(multiplayer&&hide){
  const online=session.match.members.filter(p=>p.online);
  const vote=online.filter(p=>p.early).length;
  const text=(session.match.members[session.seat].early?'Wait':'Ready early')+' · '+vote+'/'+online.length;
  if($('skip').textContent!==text)$('skip').textContent=text;
 }
 const clock=Math.floor(Math.ceil(g.time)/60)+':'+String(Math.ceil(g.time)%60).padStart(2,'0');
 if($('time').textContent!==clock){
  $('time').textContent=clock;
  if(g.time<=5)sound(680,510,.11);
 }
 const alive=g.hiders.filter(p=>!p.found).length+' left';
 if($('alive').textContent!==alive)$('alive').textContent=alive;
 $('risk').hidden=!me.risk;$('risk').lastElementChild.style.width=me.risk*100+'%';
 const s=surface(m,me),score=Math.round(disguise(m,me)*100);
 const key=[s.color,s.pose,score,me.color,phase,me.seek,g.tags,me.found].join();
 if(key!==lastInfo){
  lastInfo=key;
  $('phase').textContent=hide?'HIDE & PAINT':'SEEK TIME';
  $('skip').hidden=!hide;$('wait').hidden=!waiting;$('tag').hidden=!me.seek||hide;
  $('paint').hidden=me.seek||!hide;$('pose').hidden=me.seek;$('stick').hidden=waiting;
  $('paint').firstElementChild.style.background=me.color<0?'':m.colors[me.color];
  $('info').innerHTML=me.seek?'Tagged by you · '+g.tags:'<i style="background:'+m.colors[s.color]+'"></i><span>'+(s.k==='floor'?'Floor':'Spot')+' · '+poses[s.pose]+'</span><strong>'+score+'% hidden</strong>';
  if(me.found){
   $('moves').hidden=true;$('stick').hidden=true;$('risk').hidden=true;
   $('role').textContent='Spotted';$('info').textContent='Watching '+g.watching.name;
  }
  if(options)tray(options);
 }
 if(t>alertUntil)$('alert').hidden=true;
 if(g.events.length)toast(g.events.splice(0).pop(),1.45);
}
const stick=$('stick');
stick.onpointerdown=e=>{stickID=e.pointerId;stick.setPointerCapture(stickID);axis=readJoystick(stick,e)};
stick.onpointermove=e=>{if(stickID===e.pointerId)axis=readJoystick(stick,e)};
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(stickID===e.pointerId){stickID=null;axis={x:0,z:0};stick.firstElementChild.style.transform=''}
};
canvas.onpointerdown=e=>{
 if(!g)return;
 tray('');canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};
};
canvas.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 view.turn(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
};
canvas.onlostpointercapture=()=>drag=null;
window.addEventListener('keydown',e=>{
 if(!g||summary.open||e.repeat)return;
 if(e.key==='Escape'){e.preventDefault();if(options)tray('');else menu(true);return}
 if(g.me.found)return;
 const action={KeyP:'paint',KeyB:'pose',KeyE:'tag'}[e.code];
 if(action&&!$(action).hidden){$(action).click();return}
 if(['KeyW','KeyA','KeyS','KeyD','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.code)){
  e.preventDefault();keys.add(e.code);
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(!multiplayer&&g&&!summary.open)menu(true)}});
function controls(){
 if(!g||g.me.found||summary.open||document.hidden)return {x:0,z:0};
   const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
   const x=axis.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),z=axis.z+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
   const len=Math.max(1,Math.hypot(x,z)),s=Math.sin(view.yaw),c=Math.cos(view.yaw);
 return {x:(x*c+z*s)/len,z:(z*c-x*s)/len};
}
function frame(now){
 let dt=Math.max(0,(now-last)/1000);last=now;
 party?.check();
 if(!summary.open){
  t+=Math.min(.1,dt);
  if(g&&multiplayer){smooth(g,dt);hud()}
  else if(g){
   const {x,z}=controls();

   const phase=g.phase;
   dt=Math.min(2,dt);
   while(dt>0&&g.phase!=='over'){
    const step=Math.min(dt,1/30);tick(g,step,x,z);dt-=step;
   }
   if(g.phase==='over')menu(false);else if(phase!==g.phase)phaseChange();else hud();
  }
  view.render(g,t);
 }
 requestAnimationFrame(frame);
}

function status(message){
 $('linkStatus').textContent=message;$('linkStatus').hidden=!message;
}
function groupLobby(data){
 const {match,players,seat,controlling,track}=data;
 const key=[track,seat,controlling,match.host,...match.pair,...players.map(p=>p.ready),...match.members.map(a=>a.left?'gone':a.online?'here':'waiting')].join();
 if(key===rosterKey)return;
 rosterKey=key;
 const host=seat===match.host,canChoose=host&&controlling;
 if(!canChoose)picker.close();
 if(m.id!==track)select(track);
 roster=names.map((name,i)=>!players[i]||match.members[i].left?(i?name:'DriftKid7'):seat===i?'You':players[i].name);
 pair=match.pair;team();
 $('choose').disabled=!canChoose;
 $('choose').querySelector('b').textContent=canChoose?'Change ›':'Host picks';
 for(const b of buttons.children)b.disabled=!canChoose;
 const present=match.members.filter(p=>p.online).length;
 $('total').textContent=present+' / 4 ONLINE';
 $('group').innerHTML=players.filter(p=>!match.members[p.seat].left).map(p=>{
  const label=(p.seat===match.host?'★ ':'')+escapeText(roster[p.seat]);
  return !match.members[p.seat].online?label+' …':p.ready?'<b>'+label+' ✓</b>':label;
 }).join(' &nbsp;·&nbsp; ');
 $('play').disabled=controlling&&present<2&&!players[seat].ready;
 $('play').textContent=!controlling?'Play here':players[seat].ready?'Unready':present<2?'Waiting…':'Ready · '+(pair.includes(seat)?'Seeker':'Hider');
 $('sub').textContent=host?'Pick the map and two seekers':players[match.host].name+' is picking the map and seekers';
}
function receive(data,old){
 const {match,seat,controlling}=data;
 session=data;
 if(controlling&&!old?.controlling)status('');
 if(controlling){
  for(const event of ['find','survive'])if(match.score[event])run.counter(event,match.score[event]);
 }
 if(match.phase==='lobby'||match.phase==='over')groupLobby(data);
 if(match.phase==='lobby'||(match.phase==='over'&&old?.match.phase==='over'))return;
 if(m.id!==data.track)select(data.track);
 const initial=!g||old?.match.round!==match.round;
 const prev=g;
 g=sceneFromRoom(data,m,initial?null:prev);
 if(initial){
  stop();summary.close();picker.close();view.reset();tray('');lastInfo='';rosterKey='';
  $('lobby').hidden=true;$('hud').hidden=false;$('moves').hidden=false;$('alert').hidden=true;
  $('role').textContent=g.me.seek?'Seeker':'Hider';
  $('pause').textContent='☰';$('pause').setAttribute('aria-label','Group menu');
  sound(290,810,.3);
 }
 if(match.phase==='over'){
  if(summary.open)summary.close();
  menu(false);return;
 }
 if(!initial&&prev.phase!==g.phase)phaseChange();
 if(g.me.found&&!prev?.me.found){tray('');stop();view.reset()}
 if(!initial&&match.serial!==old.match.serial&&match.message)toast(match.message);
 if(!initial&&match.miss!==old.match.miss)toast('Get within reach of a hider.',1.1);
 if(!initial&&g.tags>prev.tags)sound(560,1180);
 if(!controlling)status('Playing in another tab · Play here');
 else if(!old?.controlling)status('');
}
$('invite').onclick=()=>{
 if(multiplayer){party.leave();return}
 if(window.parent===window)location.assign('../../#friends/megacolor-hider');
 else parent.postMessage({type:'archerbox:mega-friends',track:m.id},location.origin);
};
select(6);team();
if(multiplayer){
 $('card').classList.add('shared');
 $('invite').querySelector('span').textContent='Leave group';
 $('group').hidden=false;$('group').textContent='Joining friends…';
 $('play').disabled=true;$('play').textContent='Connecting…';$('choose').disabled=true;
 for(const b of buttons.children)b.disabled=true;
 run.begin();
 party=join(room,{input:controls,receive,status,exit(){
  if(window.parent===window)location.assign('../../');
  else parent.postMessage({type:'archerbox:lobby'},location.origin);
 }});
 $('linkStatus').onclick=()=>{if(session&&!session.controlling)party.send('claim')};
}
requestAnimationFrame(frame);
