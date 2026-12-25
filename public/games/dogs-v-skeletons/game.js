import {battle,step,dogs,shopDogs,equip,restore,checkpoint,clamp,stats} from './rules.js?v=pack2';
import {createView} from './view.js?v=pack2';
import {connectTeam,collect} from './team.js?v=pack2';
import {readJoystick} from '../touch-joystick.js';
import {createCoinRun} from '../../economy/wallet.js?v=dogs1';
const $=id=>document.getElementById(id),store=$('store'),result=$('result'),key='archerbox-dogs-v-skeletons-v1';
const bucks=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2});
const run=createCoinRun('dogs-v-skeletons');
const roomId=new URLSearchParams(location.search).get('room');
const coop=/^[a-f0-9-]{36}$/.test(roomId||'');
let connection,me,team=[],controller=false;
let save;
try{save=restore(JSON.parse(localStorage.getItem(key)))}catch{save=restore()}
const view=createView($('world'),$('tags'));
let b=null,selected=0,mode='camp',noticeTimer,sound,shot=false,dash=false,stickID=null,axis={x:0,z:0},last=performance.now(),t=0;
const keys=new Set(),player={x:0,z:1.29,angle:Math.PI,running:false};
function persist(){
 try{localStorage.setItem(key,JSON.stringify(save))}catch{notice('Storage full • progress is temporary',3300)}
 $('cash').textContent=$('balance').textContent=bucks(save.cash);
 $('best').textContent='Best '+save.best;
}
function notice(text,ms=1650){
 clearTimeout(noticeTimer);$('banner').textContent=text;
 noticeTimer=setTimeout(()=>$('banner').textContent='',ms);
}
function unlock(){
 try{sound??=new AudioContext();if(sound.state==='suspended')sound.resume().catch(()=>{})}catch{}
}
function tone(hz,end=hz,len=.14,type='sine',volume=.05,after=0){
 if(!sound)return;
 const osc=sound.createOscillator(),amp=sound.createGain(),at=sound.currentTime+after;
 osc.type=type;osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(end,at+len);
 amp.gain.setValueAtTime(volume,at);amp.gain.exponentialRampToValueAtTime(.0001,at+len);
 osc.connect(amp);amp.connect(sound.destination);osc.start(at);osc.stop(at+len);
}
function jingle(){[392,523,659,784].forEach((f,i)=>tone(f,f,.31,'triangle',.092,i*.083))}
function stop(){
 keys.clear();shot=false;dash=false;stickID=null;axis={x:0,z:0};$('stick').firstElementChild.style.transform='';
}
function lobby(){
 result.close();store.close();mode='camp';b=null;stop();view.clear();view.select(save.dog);notice('');
 Object.assign(player,{x:0,z:1.29,angle:Math.PI,running:false});
 $('prompt').textContent=save.dog<0?'Get your first dog for '+bucks(dogs[0].price):dogs[save.dog].name+'   •   +'+dogs[save.dog].strength+'% strength   •   +'+dogs[save.dog].speed+'% speed';
 $('fightText').textContent='Fight • Wave '+checkpoint(save.best);
 $('flash').style.opacity=0;
 toggleHud(false);persist();
}
function toggleHud(fight){
 document.body.classList.toggle('fighting',fight);
 $('invite').hidden=fight;
 $('rescue').hidden=true;
 for(const id of ['logo','record','base'])$(id).hidden=fight;
 for(const id of ['arenaHelp','stats','wave','triggers','pause'])$(id).hidden=!fight;
}
function dogInfo(i){
 selected=i;const d=dogs[i],owned=save.owned.includes(i),active=i===save.dog;
 for(const button of $('breeds').children)button.setAttribute('aria-pressed',String(+button.dataset.i===i));
 $('breed').textContent=d.name;
 $('rarity').textContent=d===shopDogs.at(-1)?'★ TOP DOG ★':(d.armed?'GUNNER':'COMPANION')+'  •  '+(shopDogs.indexOf(d)+1)+' / '+shopDogs.length;
 $('boost').innerHTML='<span>+'+d.strength+'% strength</span><span>+'+d.speed+'% speed</span>';
 $('ability').textContent=d.weapon+' • '+d.power+' damage every '+d.delay+'s';
 $('buy').disabled=active||(!owned&&d.price>save.cash);
 $('buy').textContent=active?'✓ Equipped':owned?'Equip':d.price>save.cash?'Need '+bucks(d.price-save.cash)+' more':'Buy & equip • '+bucks(d.price);
}
function list(){
 $('breeds').innerHTML=shopDogs.map((d,i)=>'<button data-i="'+d.index+'"><i>'+String(i+1).padStart(2,'0')+'</i>'+d.name+'<b>'+(d.index===save.dog?'✓':save.owned.includes(d.index)?'Owned':bucks(d.price))+'</b></button>').join('');
 dogInfo(selected);
}
function shop(){
 if(mode==='fight'||store.open||coop&&me?.ready)return;
 stop();result.close();store.showModal();tone(470,720);
 selected=shopDogs.find(d=>!save.owned.includes(d.index))?.index??save.dog;
 list();$('breeds').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'});
}
$('breeds').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return;
 dogInfo(+btn.dataset.i);tone(350,510,.1);
};
$('buy').onclick=()=>{
 if(!equip(save,selected))return;
 persist();view.select(save.dog);list();jingle();
};
function closeShop(){
 store.close();stop();
 if(coop)return;
 if(mode==='camp')lobby();else end(mode);
}
$('closeShop').onclick=closeShop;
store.oncancel=e=>{e.preventDefault();closeShop()};
$('shop').onclick=shop;
function start(wave){
 stop();result.close();store.close();view.clear();view.select(save.dog);
 mode='fight';b=battle(wave);b.index=save.dog;run.begin();toggleHud(true);
 $('number').textContent='WAVE '+wave;
 $('partner').textContent=dogs[save.dog]?.name||'Solo';
 $('flash').style.opacity=0;
 notice(wave%10===0?'Blood Howler • 50 damage per hit':wave===1?($('fire').offsetWidth?'Hold Fire to shoot!':'Hold Space or click to shoot!'):'',1450);
 tone(170,470,.4,'triangle',.12);hud();
}
function option(text,fn,style=''){
 const btn=document.createElement('button');btn.textContent=text;btn.className=style?style+' action':'';
 btn.onclick=fn;$('choices').append(btn);
}
function panel(icon,title,note){
 stop();notice('');
 $('summary').innerHTML='<svg><use href="#'+icon+'"/></svg><h2>'+title+'</h2><p>'+note+'</p>';
 $('choices').replaceChildren();result.showModal();
}
function fight(){
 if(mode!=='camp')return;
 if(coop){connection?.vote(!me?.ready);return}
 const wave=checkpoint(save.best);
 if(wave===1)return start(wave);
 mode='choose';
 panel('fight','Enter the arena','Start fresh or jump to your last checkpoint.');
 option('Start wave '+wave,()=>start(wave),'yellow');
 option('Start wave 1',()=>start(1),'aqua');option('Back to lobby',lobby);
}
$('play').onclick=fight;
function end(state){
 mode=state;persist();const won=state==='won',w=b.wave;
 panel(won?'trophy':'sk',won?'Wave '+w+' cleared!':'Knocked out!',b.kills+' skeleton'+(b.kills===1?'':'s')+' defeated • +'+bucks(b.earned)+' earned<br>'+(won?(w%5?'Full health next wave':'Checkpoint unlocked!'):'You keep your bucks and dogs.'));
 option((won?'Next wave • ':'Retry wave • ')+(won?w+1:w),()=>start(won?w+1:w),'yellow');
 option('Dog Shop • '+bucks(save.cash),shop,'aqua');option('Back to lobby',lobby);
}
function resume(){stop();mode='fight';result.close();last=performance.now()}
function pause(){
 if(mode!=='fight')return;
 if(coop){
  panel('paw','Team menu','The wave is still running. Stand near a fallen friend for two seconds to revive them.');
  if(!controller)option('Play in this tab',()=>{connection.vote(false);result.close()},'aqua');
  option('Keep playing',()=>result.close(),'yellow');
  option('Leave team',()=>connection.leave());return;
 }
 mode='pause';
 panel('fight','Wave '+b.wave+' paused','Hold Fire or Space to attack the nearest skeleton.<br>Dash out of red circles to dodge hits.');
 option('Resume',resume,'yellow');option('Back to lobby',lobby);
}
$('pause').onclick=pause;
result.oncancel=e=>{e.preventDefault();if(coop)result.close();else if(mode==='pause')resume();else lobby()};
function hud(){
 if(!b)return;
 const p=b.hero;
 $('health').textContent='♥ '+p.hp+' / 100';$('bar').style.width=p.hp+'%';
 $('bar').style.background=p.hp<36?'#ff516e':'#53ef9d';
 $('count').textContent=b.kills+' / '+b.total+' defeated';
 const cd=p.dash?p.dash.toFixed(1)+'s':'Dash';
 $('dash').textContent=cd;$('dashHint').lastChild.textContent=' '+cd;
 $('flash').style.opacity=clamp((p.inv-.26)*2,0,.55);
}
function emit(kind,n,info){
 view.effect(kind,n,info,b);
 if(kind==='strike')tone(info.from===b.hero?270:180,56,.11,'triangle',.085);
 if(kind==='hurt')tone(128,44,.27,'sawtooth',.069);
 if(kind==='howl')tone(69,194,.8,'sawtooth',.07);
 if(kind==='kill'){
  tone(688,1022,.24,'sine',.065);persist();run.counter('elimination',b.kills);
 }
 if(kind==='dash')tone(350,102,.2,'triangle');
}
function walk(dt,x,z){
 player.running=!!(x||z);
 if(!player.running)return;
 const v=dt*stats(save.dog).speed;
 player.x=clamp(player.x+x*v,-5.57,5.57);player.z=clamp(player.z+z*v,-1.07,3.66);
 player.angle=Math.atan2(x,z);
 if(player.z<-.07&&Math.abs(player.x)>2.56){
  player.z=.47;
  if(player.x<0)shop();else fight();
 }
}
function controls(){
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=axis.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
 const z=axis.z+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
 const len=Math.max(1,Math.hypot(x,z));
 return {x:x/len,z:z/len};
}
function lobbyExit(){
 if(parent===window)location.assign('../../');
 else parent.postMessage({type:'archerbox:lobby'},location.origin);
}
$('invite').onclick=()=>{
 if(coop){connection?.leave();return}
 if(parent===window)location.assign('../../#friends/dogs-v-skeletons');
 else parent.postMessage({type:'archerbox:dogs-friends'},location.origin);
};
function join(){
 $('invite').querySelector('span').textContent='Leave team';
 $('party').hidden=false;$('party').textContent='Joining friends…';
 $('play').disabled=true;$('fightText').textContent='Connecting…';
 $('pause').textContent='☰';$('pause').setAttribute('aria-label','Team menu');
 run.begin();
 connection=connectTeam(roomId,{
  exit:lobbyExit,notice,
  input(){
   const value=store.open||result.open||document.hidden?{x:0,z:0}:{...controls(),fire:shot||keys.has('Space'),dash};
   dash=false;return {...value,dog:save.dog};
  },
  credit(g){
   if(collect(save,roomId,g))persist();
   if(g.kills)run.counter('elimination',g.kills);
  },
  change(g,players,world,changed,controlling){
   team=players;me=team.find(a=>a.you);controller=controlling;
   if(changed){
    result.close();store.close();stop();view.clear();notice('');
    b=world;mode=b?'fight':'camp';toggleHud(!!b);
    view.select(b?me.dog:save.dog);
    if(b){
     $('number').textContent='WAVE '+g.wave;
     $('partner').textContent=dogs[me.dog]?.name||'Ranger';
     notice(g.wave%10?'Stick together!':'Blood Howler • Dodge the red circle!');
     tone(170,470,.4,'triangle',.12);
    }else{
     $('flash').style.opacity=0;
     if(g.phase==='won')jingle();
    }
   }
   const online=team.filter(a=>a.online),ready=online.filter(a=>a.ready).length;
   const targetWave=g.wave+Number(g.phase==='won');
   if(b){
    $('party').hidden=controller;
    if(!controller)$('party').textContent='Open ☰ to play in this tab';
    const down=online.find(a=>!a.hero.hp);
    $('rescue').hidden=!down;
    if(down)$('rescue').textContent=(down.you?'Down! A friend can revive you':'Stand beside '+down.name+' to revive')+(down.hero.revive?' • '+Math.round(down.hero.revive*50)+'%':'');
    hud();
   }else{
    $('party').hidden=false;
    $('party').textContent=team.filter(a=>!a.left).map(a=>a.name+(a.ready?' ✓':a.online?'':' …')).join('   •   ');
    $('play').disabled=!me.ready&&online.length<2&&controller;
    $('shop').disabled=me.ready;
    $('fightText').textContent=!controller?'Play here':me.ready?'Unready':('Ready • Wave '+targetWave);
    const report=g.phase==='camp'?'':(g.phase==='won'?'Wave cleared!':'Team down')+' +'+bucks(g.battle.earned)+' • ';
    $('prompt').textContent=report+(online.length<2?'Waiting for friends':ready+' / '+online.length+' ready');
   }
  },
  event(e,owner,world){
   const local=e.seat===me.seat;
   const info=e.kind==='strike'?{from:e.fromPet?owner.pet:owner.hero,damage:e.damage,pet:e.fromPet,remote:!local,dog:owner.dog}:e.damage;
   view.effect(e.kind,e,info,world);
   if(e.kind==='strike'&&local)tone(e.fromPet?180:270,56,.1,'triangle');
   if(e.kind==='kill')tone(688,1022,.19);
   if(e.kind==='revive')tone(359,899,.36);
   if(e.kind==='hurt'&&local)tone(128,44,.24,'sawtooth');
   if(e.kind==='howl')tone(69,194,.7,'sawtooth');
  }
 });
}
function loop(now){
 // The browser may timestamp a frame before our initial script or resume callback.
 const dt=clamp((now-last)/1000,0,.09);last=now;
 if(store.open){t+=dt;view.display($('picture'),selected,t)}
 else if(!result.open){
  t+=dt;
  const {x,z}=controls();
  if(coop)connection.frame(dt);
  else if(mode==='camp')walk(dt,x,z);
  else if(mode==='fight'){
   let left=dt;
   while(left>0){
    const delta=Math.min(1/60,left);
    const state=step(b,save,{x,z,fire:shot||keys.has('Space'),dash},delta,emit);
    dash=false;left-=delta;
    if(state!=='fight'){
     if(state==='won')jingle();else tone(175,53,.7,'triangle',.16);
     end(state);break;
    }
   }
   hud();
  }
  view.draw(t,dt,me?.hero||player,b,team);
 }
 requestAnimationFrame(loop);
}
window.addEventListener('pointerdown',unlock,true);
window.addEventListener('keydown',e=>{
 unlock();
 if(store.open||result.open)return;
 if(['Space','ArrowUp','ArrowRight','ArrowLeft','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 keys.add(e.code);
 if(e.code==='Escape'&&mode==='fight'){e.preventDefault();pause();return}
 if(e.code==='ShiftLeft'||e.code==='ShiftRight')dash=true;
 if(mode==='camp'){
  if(e.code==='KeyE')shop();
  if(e.code==='KeyF'||e.code==='Space')fight();
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{stop();if(!coop)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!coop)pause()});
for(const id of ['world','fire']){
 const el=$(id);
 el.onpointerdown=e=>{
  if(e.button!==0)return;
  if(mode==='camp'){
   const hit=view.clicked(e.clientX,e.clientY);
   if(hit==='shop')shop();else if(hit==='fight')fight();
  }else if(mode==='fight'){el.setPointerCapture(e.pointerId);shot=true}
 };
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{shot=false};
}
$('dash').onpointerdown=()=>{dash=true};
const stick=$('stick');
stick.onpointerdown=e=>{stickID=e.pointerId;stick.setPointerCapture(stickID);axis=readJoystick(stick,e)};
stick.onpointermove=e=>{if(e.pointerId===stickID)axis=readJoystick(stick,e)};
stick.onpointercancel=stick.onpointerup=stick.onlostpointercapture=e=>{
 if(e.pointerId===stickID){axis={x:0,z:0};stickID=null;stick.firstElementChild.style.transform=''}
};
lobby();if(coop)join();requestAnimationFrame(loop);
