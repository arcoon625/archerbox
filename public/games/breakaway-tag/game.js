import {NAMES,TAG_COOLDOWN,canUseAbility,playerAbility,createGame,callRunner,chooseCrossing,tick} from './rules.js?v=tagfriends1';
import {connectMatch} from '../../multiplayer/client.js?v=tagretry1';
import {initLobby} from './lobby.js?v=tagfriends1';
import {createTrainingField,stationNear,walkTrainingField} from './lobby-field.js?v=tagfriends1';
import {makeArena} from './arena.js?v=playavatar1';
import {readSavedLook} from '../../avatar/catalog.js?v=emotes1';
import {bindJoystick} from '../bearwatch/touch-controls.js?v=forest1';
import {createCoinRun} from '../../economy/wallet.js?v=taglobby1';

const $=id=>document.getElementById(id);
const world=$('world');
const coinRun=createCoinRun('breakaway-tag');
const keys=new Set();
const lobbyMenu=$('setup'),lobby=initLobby(lobbyMenu);
const lobbyUse=$('lobby-use'),lobbyUseLabel=lobbyUse.querySelector('span');
let training=createTrainingField();
let game=createGame(),started=false,paused=false,wide=false,touch={x:0,z:0};
let pendingJuke=false,pendingTag=false,pendingAbility=false,touchJuke=false,shownPhase='',shownRound=0;
let previous=performance.now(),carry=0;
let arena,net=null,seat=0,roomClosed=false,lobbyNames='',roster=null;
const roomPanel=$('tag-friend-room');
const matchPlayer=()=>game.actors[seat]||game.actors[0];
const trainingPlayer=()=>training.actors[seat]||training.actors[0];

const ownsControls=()=>!net||net.controlling;
const canMove=()=>started&&!paused&&!roomClosed&&ownsControls()&&game.phase==='crossing'
 &&(matchPlayer().tagger||matchPlayer().status==='running');
const canExplore=()=>!!arena&&!started&&!lobbyMenu.open&&!roomClosed&&ownsControls();
const canWalk=()=>canMove()||canExplore();
const joystick=bindJoystick($('stick'),{enabled:canWalk,onMove:(x,z)=>{touch={x,z};}});
function resetInput(){
 keys.clear();
 joystick.reset();
 pendingJuke=pendingTag=pendingAbility=touchJuke=false;
}
function setOptions(select,choices){
 select.replaceChildren(...choices.map(({id,name})=>new Option(name,id)));
}
setOptions($('lead'),NAMES.map((name,id)=>({id,name:id===0?'You (start as a tagger)':name})));
$('lead').value='1';

function openLobby(tab='play'){
 if(started||!arena)return;
 resetInput();
 const player=trainingPlayer();
 player.moving=player.juke=0;
 player.jukeQueued=false;
 if(!lobbyMenu.open)lobbyMenu.showModal();
 lobby.show(tab);
 renderHud();
 const control=lobbyMenu.querySelector('[data-lobby-tab="'+tab+'"]');
 control?.focus();
}

function visitStation(){
 if(!canExplore())return;
 const station=stationNear(trainingPlayer());
 if(station)openLobby(station.id);
}

function closeLobby(){
 if(lobbyMenu.open)lobbyMenu.close();
 resetInput();
 renderHud();
 world.focus();
}

function play(){
 if(!arena||lobby.busy)return;
 if(lobbyMenu.open)lobbyMenu.close();
 game=createGame(Number($('lead').value),Math.random,lobby.equipped()?.id);
 started=true;
 paused=false;
 shownPhase='';
 carry=0;
 coinRun.begin();
 resetInput();
 renderHud();
 world.focus();
}
function setup(){
 game=createGame(Number($('lead').value));
 started=paused=false;
 training=createTrainingField();
 shownPhase='';
 resetInput();
 renderHud();
 world.focus();
}
function pause(value){
 if(net||!started||game.phase==='finished')return;
 paused=value;
 resetInput();
 renderHud();
 if(paused)$('resume').focus();
 else if(game.phase==='pick'&&game.lead===seat)$('picked').focus();
 else if(game.phase==='choose'&&game.called===seat)$('hero').focus();
 else world.focus();
}

function renderPrompt(){
 const {phase,lead,called,actors}=game;
 const choosing=phase==='choose'&&called===seat;
 const picking=phase==='pick'&&lead===seat;
 $('prompt').hidden=paused||!started||roomClosed||!ownsControls()||net?.room?.status==='countdown'||!choosing&&!picking;
 if($('prompt').hidden)return;
 $('pick').hidden=!picking;
 $('choice').hidden=!choosing;
 if(picking){
  $('prompt-label').textContent='You’re the lead tagger';
  $('prompt-title').textContent='Call a runner';
  $('prompt-note').textContent='They’ll choose how this round starts.';
  if(shownPhase!==phase||shownRound!==game.round){
   setOptions($('picked'),actors.filter(p=>!p.tagger));
   $('picked').focus();
  }
 }else{
  $('prompt-label').textContent=actors[lead].name+' called on you';
  $('prompt-title').textContent='Hero or Chicken?';
  $('prompt-note').textContent='Choose how you want to cross.';
  if(shownPhase!==phase)$('hero').focus();
 }
}

function renderCallout(){
 const {phase,actors,lead,called,stage,timer,choice}=game;
 const title=$('callout-title'),note=$('callout-note');
 $('callout').hidden=paused||!started||!$('prompt').hidden||!['pick','choose','countdown','crossing','break'].includes(phase);
 if(roomClosed){$('callout').hidden=true;return;}
 if(net?.room?.status==='countdown'){
  title.textContent='Match starts in '+Math.max(1,Math.ceil((net.room.startAt-net.room.now)/1000));
  note.textContent='Both players are ready.';
  return;
 }
 if($('callout').hidden)return;
 if(phase==='pick'){
  title.textContent=actors[lead].name+' is calling a runner';
  note.textContent='The called runner gets to choose.';
 }else if(phase==='choose'){
  title.textContent=actors[called].name+' is choosing';
  note.textContent='Hero runs first. Chicken brings the whole group.';
 }else if(phase==='countdown'){
  title.textContent=(stage==='hero'?'Hero run':choice==='hero'?'Group run':'Chicken · Group run')+' in '+Math.ceil(timer);
  note.textContent=stage==='hero'?(called===seat?'The field is yours. Get ready!':actors[called].name+' crosses first.'):'Head for the far safe zone.';
 }else if(phase==='crossing'){
  title.textContent=stage==='hero'?(called===seat?'Your Hero run':actors[called].name+' is running solo'):'Group crossing';
  note.textContent=stage==='hero'&&called!==seat&&!matchPlayer().tagger?'The rest of the runners go next.':matchPlayer().tagger?'Get close to tag a runner.':'Reach the far SAFE zone.';
 }else{
  title.textContent='Switch sides';
  note.textContent='Next crossing starts in '+Math.ceil(timer)+'.';
 }
}

function renderStation(roaming){
 const station=roaming?stationNear(trainingPlayer()):null;
 const id=station?.id||'';
 if(lobbyUse.dataset.station===id)return;
 lobbyUse.dataset.station=id;
 lobbyUse.hidden=!station;
 lobbyUseLabel.textContent=station?.action||'';
 $('role-note').textContent=station?'Press E or tap to interact.':'Walk to a booth or the match gate.';
}

function renderControls(player){
 const roaming=canExplore(),running=canMove(),tagger=player.tagger,leading=game.lead===seat;
 $('controls').hidden=roomClosed||!roaming&&(!started||paused||game.phase==='finished');
 $('stick').hidden=!roaming&&!running;
 renderStation(roaming);
 if(!started){
  $('role').dataset.tagging=false;
  $('role-title').textContent='Training Lobby';
  $('role-note').textContent=lobbyUse.hidden?'Walk to a booth or the match gate.':'Press E or tap to interact.';
  $('juke').hidden=false;$('juke').disabled=!roaming;
  $('tag').hidden=$('ability').hidden=$('ability-state').hidden=true;
  return;
 }
 $('role').dataset.tagging=tagger;
 $('role-title').textContent=leading?'Lead tagger':tagger?'Tagger':player.status==='safe'?'Runner · Safe':'Runner';
 $('role-note').textContent=tagger?'Get close, then tap T.':player.status==='safe'?'Wait in the safe zone.':
  game.stage==='hero'&&game.called!==seat?'Your turn follows the Hero run.':'Cross the field. Hold J to chain jukes.';
 $('juke').hidden=tagger;
 $('tag').hidden=!tagger;
 $('juke').disabled=!running;
 $('tag').disabled=!running||player.tagCooldown>0||player.stun>0;
 const loadout=playerAbility(player),effects=player.effects,forRole=loadout?.role===(tagger?'tagger':'runner');
 const abilityButton=$('ability'),abilityState=$('ability-state');
 abilityButton.hidden=!forRole||!loadout.active;
 abilityButton.disabled=!running||!canUseAbility(game,player);
 if(!abilityButton.hidden)abilityButton.querySelector('span').textContent=effects.used?'Used':loadout.name;
 const time=Math.max(effects.ghost,effects.boost,effects.phase);
 abilityState.hidden=!forRole||(!loadout.shield&&!time);
 if(!abilityState.hidden)abilityState.textContent=time>0?loadout.name+' · '+time.toFixed(1)+' s':
  loadout.name+' · '+effects.shield+' left';
 $('tag').querySelector('i').style.width=100*player.tagCooldown/TAG_COOLDOWN+'%';
}

function renderHud(){
 const {phase,actors,round,timer,winner}=game;
 const player=matchPlayer(),status=player.notice||game.status,done=started&&phase==='finished';
 $('lobby-menu').hidden=started||roomClosed;
 $('invite-friend').hidden=started||!!net;
 $('score').hidden=!started;
 $('pause').hidden=!started||done||!!net;
 $('view').hidden=done||lobbyMenu.open;
 $('paused').hidden=!paused;
 $('end').hidden=!done;
 $('taggers').textContent=actors.filter(p=>p.tagger).length;
 $('runners').textContent=actors.filter(p=>!p.tagger).length;
 $('round').textContent='Round '+round;
 $('time').textContent=phase==='crossing'?Math.ceil(timer)+'s':'—';
 renderPrompt();
 renderCallout();
 renderControls(player);
 $('notice').hidden=!started||paused||done||!status||!$('prompt').hidden;
 if($('notice').textContent!==status)$('notice').textContent=status;
 if(phase!==shownPhase&&['countdown','crossing'].includes(phase))world.focus();
 if(done&&shownPhase!=='finished'){
  $('end-title').textContent=winner===seat?'You’re the last runner!':winner===null?'Taggers win!':actors[winner].name+' wins!';
  $('end-note').textContent=winner===seat?'You made it across with the taggers on your heels.':winner===null?'Every runner ended up on the tagging team.':actors[winner].name+' was the last runner to cross safely.';
  $('my-crossings').textContent=player.crossings;
  $('my-tags').textContent=player.tags;
   if(net){$('replay').textContent='Back to Archerbox';$('change-lead').hidden=true;}
  $('replay').focus();
 }
 shownPhase=net?.room?.status==='countdown'?'countdown':phase;
 shownRound=round;
}

const movement=()=>{
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 return {
  x:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+touch.x,
  z:down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+touch.z,
  juke:pendingJuke||keys.has('KeyJ')||touchJuke,tag:pendingTag,ability:pendingAbility
 };
};
function action(kind){
 if(net&&started){net.event(kind);return;}
 if(kind==='juke')pendingJuke=true;
 if(kind==='tag')pendingTag=true;
 if(kind==='ability')pendingAbility=true;
}
const movementKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
window.addEventListener('keydown',event=>{
 if(event.code==='Escape'&&(started||lobbyMenu.open)){
  event.preventDefault();
  if(!event.repeat){if(lobbyMenu.open)closeLobby();else pause(!paused);}
  return;
 }
 if(!canWalk()||['SELECT','BUTTON'].includes(event.target.tagName))return;
 if(movementKeys.includes(event.code)){
  event.preventDefault();
  keys.add(event.code);
 }else if(event.code==='KeyJ'){
  event.preventDefault();
  keys.add('KeyJ');
  if(!event.repeat)action('juke');
 }else if(!event.repeat){
  if(event.code==='KeyT')action('tag');
  if(event.code==='KeyE'){
   if(canExplore())visitStation();
   else action('ability');
  }
 }
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});
$('lobby-menu').onclick=()=>openLobby();
$('close-lobby-menu').onclick=closeLobby;
lobbyMenu.addEventListener('cancel',event=>{event.preventDefault();closeLobby();});
lobbyUse.onclick=visitStation;
$('invite-friend').onclick=()=>window.parent===window?location.assign('../../#friends/breakaway-tag'):
 window.parent.postMessage({type:'archerbox:tag-friends'},location.origin);
$('start').onclick=play;
$('replay').onclick=()=>net?net.leave():play();
$('change-lead').onclick=$('restart').onclick=setup;
$('call').onclick=()=>{
 const runner=Number($('picked').value);
 if(net)net.event('call',{runner});
 else if(callRunner(game,runner))renderHud();
};
for(const choice of ['hero','chicken'])$(choice).onclick=()=>{
 if(net)net.event('choose',{choice});
 else if(chooseCrossing(game,choice))renderHud();
};
const jukeButton=$('juke');
jukeButton.addEventListener('pointerdown',event=>{
 if(!canWalk()||event.button!==0)return;
 event.preventDefault();
 jukeButton.setPointerCapture(event.pointerId);
 touchJuke=true;action('juke');
 world.focus();
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
 jukeButton.addEventListener(type,()=>touchJuke=false);
}
jukeButton.onclick=event=>{if(event.detail===0&&canWalk())action('juke');world.focus();};
$('ability').onclick=()=>{if(canMove()&&canUseAbility(game,matchPlayer()))action('ability');world.focus();};
$('tag').onclick=()=>{if(canMove())action('tag');world.focus();};
$('view').onclick=()=>{
 wide=!wide;
 $('view').setAttribute('aria-pressed',wide);
 $('view').textContent=wide?'Follow view':'Wide view';
 if(canWalk())world.focus();
};
$('pause').onclick=()=>pause(!paused);
$('resume').onclick=()=>pause(false);
const step=1/90;
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.1,(now-previous)/1000);
 previous=now;
 if(document.hidden)return;
 net?.frame(now);
 if(!net&&started&&!paused){
  const player=game.actors[0],crossings=player.crossings;
  carry+=dt;
  while(carry>=step){
   carry-=step;
   tick(game,movement(),step);
   pendingJuke=pendingTag=pendingAbility=false;
  }
  if(player.crossings>crossings)coinRun.counter('cross',player.crossings);
  renderHud();
 }
 if(!net&&canExplore()){
  carry+=dt;
  while(carry>=step){
   carry-=step;
   walkTrainingField(training,movement(),step);
   pendingJuke=false;
  }
  renderStation(true);
 }
 arena.render(started?game:training,now/1000,wide,lobby.chestStates,seat);
}
try{
 arena=makeArena(world,$('tag-friend-name'));
 arena.setLooks([readSavedLook()]);
 connectFriends();
 new ResizeObserver(()=>arena.resize()).observe(world);
 renderHud();
 world.focus();
 requestAnimationFrame(frame);
}catch(error){
 console.error(error);
 $('error').hidden=false;
 $('start').disabled=true;
}

function syncLooks(players){
 if(roster===players)return;
 roster=players;
 arena.setLooks(players.map(player=>player.you?readSavedLook():player.config?.look));
}

function connectFriends(){
 net=connectMatch({
  game:'breakaway-tag',startButton:'friend-ready',mount:roomPanel,resumeOnReload:true,
  ready:()=>({lead:Number($('lead').value),ability:lobby.equipped()?.id,look:readSavedLook()}),
  input:()=>{
   if(!canWalk())return {};
   const input=movement();
   pendingJuke=false;
   return {x:input.x,z:input.z,juke:input.juke};
  },
  onWaiting:data=>{
   if(!data.match)return;
   seat=data.seat;training=data.match;syncLooks(data.players);
   const names=data.players.map(p=>p.name),signature=JSON.stringify([seat,...names]);
   if(lobbyNames!==signature){
    lobbyNames=signature;
    setOptions($('lead'),NAMES.map((name,id)=>({id,name:id===seat?'You (start as a tagger)':names[id]||name})));
    $('lead').value='2';
   }
   $('lead').disabled=seat!==0||!!data.players[seat]?.ready;
   if(seat!==0)$('lead').value=String(data.players[0]?.config?.lead??2);
   renderHud();
  },
  onRoom:data=>{
   if(!data.match)return;
   seat=data.seat;game=data.match;syncLooks(data.players);
   const wasStarted=started;
   started=true;
   if(!wasStarted){
    if(lobbyMenu.open)lobbyMenu.close();
    shownPhase='';resetInput();coinRun.begin();world.focus();
   }
   const player=matchPlayer();
   if(player.human&&player.crossings)coinRun.counter('cross',player.crossings);
   renderHud();
  },
  onClosed:()=>{
   resetInput();roomClosed=true;
   if(lobbyMenu.open)lobbyMenu.close();
   renderHud();
  }
 });
 if(net){
  $('start').hidden=true;$('friend-ready').hidden=false;
  roomPanel.hidden=false;
 }
}
