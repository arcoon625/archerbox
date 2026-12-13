import {ZONES,STATIONS,SPECIES,RODS,WEIGHTS,CAPACITY,bankIncome,fishIncome,saleValue,castDistance,canCast,
 startCast,castPhase,landFish,buyRod,buyWeight,lift,sellFish} from './rules.js?v=fishtrade1';
import {riverWallet} from './save.js?v=fishtrade1';
import {createTradePanel} from './trade-panel.js?v=fishtrade1';
import {createScene} from './scene.js?v=riverfriends1';
import {RIVER_GAME,RIVER_BOUNDS,riverStations} from './shared-river.js?v=riverfriends1';
import {connectMatch} from '../../multiplayer/client.js?v=riverfriends1';
import {bindJoystick} from '../bearwatch/touch-controls.js?v=forest1';
import {createCoinRun} from '../../economy/wallet.js?v=river1';

const $=id=>document.getElementById(id);
const canvas=$('world'),panel=$('panel'),wallet=riverWallet(),coinRun=createCoinRun(RIVER_GAME,{room:null});
const money=cents=>'$'+(cents/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const player={x:0,z:4.6,heading:Math.PI,moving:false};
const keys=new Set();
const {minX,maxX,minZ,maxZ}=RIVER_BOUNDS;
const roomId=new URLSearchParams(location.search).get('room');
let stations=STATIONS,seat=-1,receivedAt=0,net=null,publicTanks=[];
let scene,state=wallet.state,zone=0,cast=null,destination=null,mode=null,pointer=null,busy=false,collecting=false;
let touch={x:0,z:0},yaw=0,pitch=.1,castNotice=-Infinity,previous=performance.now(),hudAt=0,earnedAt=0;
let lastPhase='idle',notice='',noticeEnd=0,liftEnd=0,haulEnd=0,landed=0,renderedPanel='',fishKey='',audio;
let viewing=null,previewModule;
const portraits=new Map();
const enabled=()=>!!scene&&!panel.open&&!trading.open&&(!net||net.running);
const joystick=bindJoystick($('stick'),{enabled,onMove:(x,z)=>{touch={x,z};}});
const distance=station=>Math.hypot(station.x-player.x,station.z-player.z);
const near=station=>distance(station)<station.radius;
const stationById=id=>stations.find(s=>s.id===id);

const movementKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
const trading=createTradePanel({wallet,syncState,announce:say,room:roomId,canStart:()=>!!net?.running,
 onOpen(){destination=null;clear();if(cast)cancelCast('You reeled in your line.');}
});
const panelInfo={
 rods:['Rod shop','Better rods improve your chance of catching the selected rarity and trophy fish.'],
 training:['Dumbbells','Buy a set and lift it to increase your casting range.'],
 base:['Your fish base','Fish earn river cash here. Sell a fish for an instant payout and a free slot.'],
 help:['How to fish','Catch fish, grow your income, and work your way across the river.']
};

function say(text,seconds=2.8){
 notice=text;noticeEnd=performance.now()+seconds*1000;
}
function clear(){
 keys.clear();joystick.reset();pointer=null;
}
function sound(bite){
 try{
  audio??=new AudioContext();
  if(audio.state==='suspended')void audio.resume().catch(()=>{});
  const at=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type='sine';
  osc.frequency.setValueAtTime(bite?485:365,at);
  osc.frequency.exponentialRampToValueAtTime(bite?715:628,at+.15);
  gain.gain.setValueAtTime(.001,at);
  gain.gain.linearRampToValueAtTime(.065,at+.028);
  gain.gain.exponentialRampToValueAtTime(.001,at+.19);
  osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+.2);
 }catch{}
}
const zoneButtons=ZONES.map(({name,color},index)=>{
 const button=document.createElement('button');
 button.type='button';button.style.setProperty('--tier',color);
 button.append(document.createTextNode(name));
 const label=document.createElement('small');button.append(label);
 button.onclick=()=>{selectZone(index);canvas.focus();};
 $('zones').append(button);
 return {button,label};
});
function selectZone(index){
 if(cast||!ZONES[index])return;
 zone=index;drawHud(performance.now());
}
function syncState(next){
 state=next;
 const key=state.fish.map(f=>f.id).join(',');
 if(fishKey!==key){
  fishKey=key;scene?.setFish(state.fish);
  publicTanks=state.fish.map(({species,trophy})=>({species,trophy}));
 }
 if(panel.open)renderPanel();
 trading.render();
}
async function act(command,fromPanel=false){
 if(busy)return null;
 busy=true;
 const originalMode=mode;
 try{
  const {state:next,result}=await wallet.update(command);
  syncState(next);
  if(fromPanel&&panel.open&&mode===originalMode)$('panelFeedback').textContent=result.message;
  else say(result.message);
  drawHud(performance.now());
  return result;
 }catch{
  say('Your river save couldn’t update. Try again in a moment.');
  return null;
 }finally{busy=false;renderPanel();}
}
function cancelCast(message){
 if(!cast)return;
 cast=null;lastPhase='idle';say(message);
}
function go(id,action='open'){
 const station=stationById(id);
 if(!enabled()||!station)return;
 if(cast)cancelCast('You reeled in your line.');
 if(near(station)){arrive(station,action);return;}
 destination={station,action};
 say('Walking to '+station.name.toLowerCase()+'…',3.5);
}
function arrive(station,action){
 if(action==='cast')castNow();
 else if(station.id==='dock')say('Choose a river section and cast.');
 else openPanel(station.id);
}
function openPanel(id){
 if(!panelInfo[id]||panel.open)return;
 if(cast)cancelCast('You reeled in your line.');
 destination=null;clear();mode=id;viewing=null;renderedPanel='';
 $('panelTitle').textContent=panelInfo[id][0];
 $('panelNote').textContent=panelInfo[id][1];
 $('panelFeedback').textContent='';
 renderPanel();panel.showModal();
}
function use(){
 const station=stations.find(s=>s.id!=='dock'&&near(s));
 if(station)openPanel(station.id);
}
function castNow(){
 const allowed=canCast(state,zone,player.z);
 if(!allowed.ok){say(allowed.message,4.2);return;}
 const now=performance.now();
 destination=null;clear();player.heading=Math.PI;yaw=0;pitch=.1;
 cast=startCast(zone,player.x,state.rod,now);
 lastPhase='waiting';say('Watch the bobber. Reel in when it dips!',2.1);
 try{audio??=new AudioContext();void audio.resume().catch(()=>{});}catch{}
}
async function fishAction(){
 if(!enabled()||busy)return;
 const now=performance.now(),phase=castPhase(cast,now);
 if(phase==='bite'){
  const fish=cast.fish;cast=null;lastPhase='idle';
  const result=await act(save=>landFish(save,fish));
  if(result?.ok){
   scene.showCatch(result.entry);haulEnd=performance.now()+1650;sound(false);
   coinRun.counter('catch',++landed);
  }
  return;
 }
 if(phase==='waiting'){
  if(now-castNotice>600){castNotice=now;say('Wait for the bobber to dip.',1.05);}
  return;
 }
 if(phase==='missed'){cancelCast('The fish got away. Cast again when you’re ready.');return;}
 if(state.fish.length===CAPACITY){say('You have 10 fish. Visit your base to sell one.',4.2);return;}
 go('dock','cast');
}
function buildRow(title,detail,id,buttonText,style=''){
 const row=document.createElement('div');
 row.className='entry';
 const words=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small');
 if(style){words.className='fishSpec';words.style.setProperty('--tier',style);}
 b.textContent=title;small.textContent=detail;words.append(b,small);row.append(words);
 if(id){
  const button=document.createElement('button');button.type='button';button.dataset.action=id;
  button.textContent=buttonText;row.append(button);
 }else if(buttonText){
  const status=document.createElement('small');status.textContent=buttonText;row.append(status);
 }
 return row;
}
function renderPanel(){
 if(!mode)return;
 if(mode==='rods')$('panelStats').textContent=RODS[state.rod].name+' equipped';
 if(mode==='training')$('panelStats').textContent='Current cast range · '+state.reach+' m';
 if(mode==='base')$('panelStats').textContent=state.fish.length+' / '+CAPACITY+' fish · $'+bankIncome(state)+'/min';
 if(viewing!==null&&!state.fish.some(fish=>fish.id===viewing))viewing=null;
 if(mode==='help')$('panelStats').textContent='';
 const index=mode==='rods'?state.rod+1:mode==='training'?state.weight+1:null;
 const next=mode==='rods'?RODS[index]:mode==='training'?WEIGHTS[index]:null;
 const key=[mode,viewing,state.rod,state.weight,state.reach,state.fish.map(f=>f.id).join(','),state.tradeHold?.fishId,busy,next?state.coins>=next.price*100:false].join('/');
 if(key===renderedPanel)return;
 renderedPanel=key;
 const list=$('list');list.replaceChildren();
 if(mode==='rods'||mode==='training'){
  const rods=mode==='rods',owned=rods?state.rod:state.weight;
  const catalog=rods?RODS:WEIGHTS;
  for(const [i,item] of catalog.entries()){
   const detail=rods?(i===0?'Starter rod':('+'+Math.round(item.luck*100)+' luck rating')):'+'+item.gain+' m per lift · Up to '+item.limit+' m';
   const label=i===owned?'Equipped':i<owned?'Owned':i===index?'Buy $'+item.price:'$'+item.price+' · Buy in order';
   const row=buildRow(item.name,detail,i===index?(rods?'rod/':'weight/')+i:null,label);
   const button=row.querySelector('button');if(button)button.disabled=busy||state.coins<item.price*100;
   list.append(row);
  }
  if(!rods&&owned>=0){
   const weight=WEIGHTS[owned];
   const row=buildRow('Train','Lift your equipped dumbbells to cast farther.','lift','Lift');
   row.querySelector('button').disabled=busy||state.reach>=weight.limit;
   list.prepend(row);
  }
 }else if(mode==='base'){
  if(viewing!==null){renderFishDetail(state.fish.find(fish=>fish.id===viewing),list);return;}
  if(!state.fish.length)list.append(buildRow('No fish yet','Cast into the Common section to catch your first fish.'));
  for(const fish of state.fish){
   const species=SPECIES[fish.species],rarity=ZONES[species.tier];
   const row=buildRow((fish.trophy?'Trophy ':'')+species.name,rarity.name+' · Earns $'+fishIncome(fish)+'/min',
    'sell/'+fish.id,'Sell $'+saleValue(fish),rarity.color);
   const held=state.tradeHold?.fishId===fish.id;
   const sell=row.querySelector('button'),actions=document.createElement('div'),view=document.createElement('button');
   actions.className='fishActions';view.type='button';view.dataset.action='view/'+fish.id;
   view.textContent='View';view.setAttribute('aria-label','View '+species.name);sell.disabled=busy||held;if(held)sell.textContent='In trade';
   actions.append(view,sell);row.append(actions);list.append(row);
  }
 }else{
  list.innerHTML='<p class="helpText"><kbd>WASD / arrows</kbd> or the joystick to walk. Drag the view to look around. Tap a station’s name to walk there.</p>'+
   '<p class="helpText">Pick a river section with <kbd>1–8</kbd> or tap it. Press <kbd>Space</kbd> to cast at the dock. Press it again when the bobber dips.</p>'+
   '<p class="helpText">Your fish go straight to your base. Keep them for steady cash or sell them. Buy rods for luck and use dumbbells to unlock farther sections.</p>';
 }
}
function renderFishDetail(fish,list){
 const species=SPECIES[fish.species],rarity=ZONES[species.tier];
 const row=buildRow((fish.trophy?'Trophy ':'')+species.name,
  rarity.name+' · Earns $'+fishIncome(fish)+'/min · Sells for $'+saleValue(fish),
  'show-list','Back to fish',rarity.color);
 const figure=document.createElement('figure'),image=document.createElement('img');
 figure.className='fishPortrait';
 image.alt=species.name+' from Riverbank Fishing';image.hidden=true;
 figure.append(image);list.append(row,figure);
 const show=src=>{image.src=src;image.hidden=false;};
 if(portraits.has(species.id)){show(portraits.get(species.id));return;}
 const message=document.createElement('figcaption');message.textContent='Loading fish preview…';figure.append(message);
 previewModule??=import('./fish-preview.js?v=waters1');
 void previewModule.then(({fishPortrait})=>{
  if(!image.isConnected)return;
  const src=portraits.get(species.id)||fishPortrait(species);
  portraits.set(species.id,src);show(src);message.remove();
 }).catch(()=>{message.textContent='Preview is unavailable.';});
}

$('list').onclick=async event=>{
 const button=event.target.closest('[data-action]');if(!button||busy)return;
 const [action,data]=button.dataset.action.split('/'),index=Number(data);
 if(action==='view'){viewing=index;renderPanel();return;}
 if(action==='show-list'){viewing=null;renderPanel();return;}
 if(action==='rod')await act(s=>buyRod(s,index),true);
 if(action==='weight')await act(s=>buyWeight(s,index),true);
 if(action==='sell')await act(s=>sellFish(s,index),true);
 if(action==='lift'){
  const result=await act(s=>lift(s,Date.now()),true);
  if(result?.ok)liftEnd=performance.now()+700;
 }
};
for(const button of document.querySelectorAll('[data-station]'))button.onclick=()=>{go(button.dataset.station);if(!panel.open)canvas.focus();};
$('cast').onclick=()=>{void fishAction();canvas.focus();};
$('use').onclick=use;
$('help').onclick=()=>openPanel('help');
$('close').onclick=()=>panel.close();
panel.addEventListener('close',()=>{mode=null;canvas.focus();});
window.addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
window.addEventListener('keydown',event=>{
 if(!enabled()||event.target instanceof HTMLButtonElement)return;
 if(movementKeys.includes(event.code)){event.preventDefault();keys.add(event.code);return;}
 if(event.code==='Space'){event.preventDefault();if(!event.repeat)void fishAction();return;}
 if(event.repeat)return;
 if(event.code==='KeyE')use();
 if(/^Digit[1-8]$/.test(event.code))selectZone(Number(event.code.slice(-1))-1);
});
window.addEventListener('keyup',event=>keys.delete(event.code));
canvas.addEventListener('pointerdown',event=>{
 if(!enabled()||event.button!==0)return;
 pointer={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);canvas.focus();
});
canvas.addEventListener('pointermove',event=>{
 if(pointer?.id!==event.pointerId)return;
 destination=null;
 yaw-=(event.clientX-pointer.x)*.008;
 pitch=clamp(pitch+(event.clientY-pointer.y)*.005,-.45,.8);
 pointer.x=event.clientX;pointer.y=event.clientY;
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>pointer=null);

function move(dt){
 player.moving=false;
 if(!enabled())return;
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 const strafe=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+touch.x;
 const forward=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+touch.z;
 let x=strafe*Math.cos(yaw)+forward*Math.sin(yaw),z=forward*Math.cos(yaw)-strafe*Math.sin(yaw);
 const effort=Math.hypot(x,z);
 if(effort>.09){
  destination=null;cancelCast('You reeled in your line.');
 }else if(destination){
  const {station,action}=destination;
  x=station.x-player.x;z=station.z-player.z;
  if(Math.hypot(x,z)<.27){destination=null;arrive(station,action);return;}
  const targetYaw=Math.atan2(-x,-z),turn=targetYaw-yaw;
  yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*4);
 }
 const length=Math.hypot(x,z);
 if(length<.09)return;
 const scale=destination?Math.min(1,dt*6.9/length):dt*6.9/Math.max(1,length);
 player.x=clamp(player.x+x*scale,minX,maxX);player.z=clamp(player.z+z*scale,minZ,maxZ);
 player.heading=Math.atan2(x,z);player.moving=true;
}
function setText(id,text){if($(id).textContent!==text)$(id).textContent=text;}
function drawHud(now){
 setText('cash',money(state.coins));setText('range',state.reach+' m');
 setText('count',state.fish.length+' / '+CAPACITY);setText('income','$'+bankIncome(state)+'/min from your fish');
 setText('selected',ZONES[zone].name);
 const dock=stations[0];
 const atDock=near(dock),castZ=atDock?player.z:dock.z;
 for(const [i,{button,label}] of zoneButtons.entries()){
  const m=castDistance(i,castZ);
  button.setAttribute('aria-pressed',String(i===zone));
  button.dataset.out=String(m>state.reach);
  label.textContent=m+' m';
 }
 const phase=castPhase(cast,now),wide=castDistance(zone,castZ)-state.reach;
 const label=phase==='bite'?'Reel in!':phase==='waiting'?'Wait for bite':destination?.action==='cast'?'Walking to dock…':'Cast';
 if($('cast').firstChild.textContent!==label+' '){$('cast').firstChild.textContent=label+' ';}
 $('cast').dataset.phase=phase;
 $('cast').disabled=!!net&&!net.running;
 setText('castDetail',phase==='bite'?'Reel before the bobber comes back up.':phase==='waiting'?'Watch for the bobber to dip.':
  state.fish.length===CAPACITY?'Base full · sell fish to cast again':wide>0?'Need '+wide+' m more range · train at the dumbbells':atDock?'You’re at the dock. Pick a section and cast.':'Cast walks you to the dock.');
 const nearest=stations.find(station=>station.id!=='dock'&&near(station));
 $('use').hidden=!nearest||!!cast||!!destination;
 if(nearest)setText('use','Open '+nearest.name.toLowerCase()+' · E');
 setText('notice',now<noticeEnd?notice:'');
 if(panel.open)renderPanel();
}
async function collect(){
 if(collecting||busy)return;
 collecting=true;
 try{const {state:next}=await wallet.update();syncState(next);}
 catch{}finally{collecting=false;}
}
function frame(now){
 requestAnimationFrame(frame);
 const dt=clamp((now-previous)/1000,0,.079);previous=now;
 if(document.hidden)return;
 move(dt);
 const phase=castPhase(cast,now);
 if(phase==='bite'&&lastPhase!=='bite'){say('Fish on! Reel in now.',1.6);sound(true);}
 if(phase==='missed')cancelCast('The fish got away. Try another cast.');
 lastPhase=phase;
 if(haulEnd&&now>=haulEnd){scene.showCatch(null);haulEnd=0;}
 net?.frame(now);
 const remotes=net?.room?.status==='playing'&&now-receivedAt<6500?{actors:net.room.match.actors,received:receivedAt}:null;
 scene.draw({player,cast,phase,yaw,pitch,lifting:now<liftEnd,reeling:now<haulEnd,outfit:state.rod,remotes},now,dt);
 if(now-hudAt>105){hudAt=now;drawHud(now);}
 if(now-earnedAt>910){earnedAt=now;void collect();}
}
function roomInput(){
 if(seat<0)return {};
 const now=performance.now(),phase=castPhase(cast,now);
 return {...player,rod:state.rod,tanks:publicTanks,lifting:now<liftEnd,reeling:now<haulEnd,
  cast:phase==='waiting'||phase==='bite'?{zone:cast.zone,x:cast.x,age:now-cast.start,phase}:null};
}
function updateRiverRoom(room){
 receivedAt=performance.now();
 if(seat<0){
  seat=room.seat;
  stations=riverStations(seat,room.players.length);
  const saved=room.match.actors[seat];
  Object.assign(player,{x:saved.x,z:saved.z,heading:saved.heading});
  scene.configureRoom(room.players,seat);scene.setFish(state.fish);
 }
 const here=[];
 for(const actor of room.match.actors){
  if(actor.id===seat)continue;
  scene.setFish(actor.tanks.map((fish,id)=>({...fish,id})),actor.id);
  if(actor.alive)here.push(room.players[actor.id].name);
 }
 if(room.controlling){
  $('riverRoster').hidden=false;
  setText('riverRoster',here.length?'Fishing with '+here.join(', '):'Waiting for friends at the river…');
 }else $('riverRoster').hidden=true;
}
$('riverFriends').onclick=()=>{
 if(window.parent===window)location.assign('../../#friends/'+RIVER_GAME);
 else window.parent.postMessage({type:'archerbox:river-friends'},location.origin);
};
try{
 scene=createScene(canvas);
 if(roomId){
  net=connectMatch({game:RIVER_GAME,input:roomInput,onRoom:updateRiverRoom,startButton:'riverFriends',
   mount:$('riverConnection'),resumeOnReload:true,onClosed(data){
    $('riverRoster').hidden=true;clear();cancelCast(data.message);destination=null;
   }});
  if(net){
   $('riverFriends').hidden=true;$('riverConnection').hidden=false;
   $('riverConnection').querySelector('b').textContent='Connecting to your friends…';
  }
 }

 new ResizeObserver(scene.size).observe(canvas);
 coinRun.begin();syncState(wallet.state);drawHud(performance.now());
 void collect().then(trading.refresh);
 setInterval(trading.refresh,2000);
 $('tradePanel').addEventListener('close',()=>canvas.focus());
 canvas.focus();requestAnimationFrame(frame);
}catch(error){
 console.error(error);$('error').hidden=false;$('cast').disabled=true;
}
