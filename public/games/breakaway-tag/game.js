import {NAMES,TAG_COOLDOWN,canUseAbility,createGame,callRunner,chooseCrossing,tick} from './rules.js?v=fieldlobby1';
import {initLobby} from './lobby.js?v=fieldlobby1';
import {createTrainingField,stationNear,walkTrainingField} from './lobby-field.js?v=fieldlobby1';
import {makeArena} from './arena.js?v=fieldlobby1';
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
let arena;

const canMove=()=>started&&!paused&&game.phase==='crossing'&&(game.actors[0].tagger||game.actors[0].status==='running');
const canExplore=()=>!!arena&&!started&&!lobbyMenu.open;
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
 const player=training.actors[0];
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
 const station=stationNear(training.actors[0]);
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
 if(!started||game.phase==='finished')return;
 paused=value;
 resetInput();
 renderHud();
 if(paused)$('resume').focus();
 else if(game.phase==='pick'&&game.lead===0)$('picked').focus();
 else if(game.phase==='choose'&&game.called===0)$('hero').focus();
 else world.focus();
}

function renderPrompt(){
 const {phase,lead,called,actors}=game;
 const choosing=phase==='choose'&&called===0;
 const picking=phase==='pick'&&lead===0;
 $('prompt').hidden=paused||!started||!choosing&&!picking;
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
 if($('callout').hidden)return;
 if(phase==='pick'){
  title.textContent=actors[lead].name+' is calling a runner';
  note.textContent='The called runner gets to choose.';
 }else if(phase==='choose'){
  title.textContent=actors[called].name+' is choosing';
  note.textContent='Hero runs first. Chicken brings the whole group.';
 }else if(phase==='countdown'){
  title.textContent=(stage==='hero'?'Hero run':choice==='hero'?'Group run':'Chicken · Group run')+' in '+Math.ceil(timer);
  note.textContent=stage==='hero'?(called===0?'The field is yours. Get ready!':actors[called].name+' crosses first.'):'Head for the far safe zone.';
 }else if(phase==='crossing'){
  title.textContent=stage==='hero'?(called===0?'Your Hero run':actors[called].name+' is running solo'):'Group crossing';
  note.textContent=stage==='hero'&&called!==0&&!actors[0].tagger?'The rest of the runners go next.':actors[0].tagger?'Get close to tag a runner.':'Reach the far SAFE zone.';
 }else{
  title.textContent='Switch sides';
  note.textContent='Next crossing starts in '+Math.ceil(timer)+'.';
 }
}

function renderStation(roaming){
 const station=roaming?stationNear(training.actors[0]):null;
 const id=station?.id||'';
 if(lobbyUse.dataset.station===id)return;
 lobbyUse.dataset.station=id;
 lobbyUse.hidden=!station;
 lobbyUseLabel.textContent=station?.action||'';
 $('role-note').textContent=station?'Press E or tap to interact.':'Walk to a booth or the match gate.';
}

function renderControls(player){
 const roaming=canExplore(),running=canMove(),tagger=player.tagger,leading=game.lead===0;
 $('controls').hidden=!roaming&&(!started||paused||game.phase==='finished');
 $('stick').hidden=!roaming&&!running;
 renderStation(roaming);
 if(roaming){
  $('role').dataset.tagging=false;
  $('role-title').textContent='Training Lobby';
  $('role-note').textContent=lobbyUse.hidden?'Walk to a booth or the match gate.':'Press E or tap to interact.';
  $('juke').hidden=false;$('juke').disabled=false;
  $('tag').hidden=$('ability').hidden=$('ability-state').hidden=true;
  return;
 }
 $('role').dataset.tagging=tagger;
 $('role-title').textContent=leading?'Lead tagger':tagger?'Tagger':player.status==='safe'?'Runner · Safe':'Runner';
 $('role-note').textContent=tagger?'Get close, then tap T.':player.status==='safe'?'Wait in the safe zone.':
  game.stage==='hero'&&game.called!==0?'Your turn follows the Hero run.':'Cross the field. Hold J to chain jukes.';
 $('juke').hidden=tagger;
 $('tag').hidden=!tagger;
 $('juke').disabled=!running;
 $('tag').disabled=!running||player.tagCooldown>0||player.stun>0;
 const loadout=game.ability,effects=game.effects,forRole=loadout?.role===(tagger?'tagger':'runner');
 const abilityButton=$('ability'),abilityState=$('ability-state');
 abilityButton.hidden=!forRole||!loadout.active;
 abilityButton.disabled=!canUseAbility(game);
 if(!abilityButton.hidden)abilityButton.querySelector('span').textContent=effects.used?'Used':loadout.name;
 const time=Math.max(effects.ghost,effects.boost,effects.phase);
 abilityState.hidden=!forRole||(!loadout.shield&&!time);
 if(!abilityState.hidden)abilityState.textContent=time>0?loadout.name+' · '+time.toFixed(1)+' s':
  loadout.name+' · '+effects.shield+' left';
 $('tag').querySelector('i').style.width=100*player.tagCooldown/TAG_COOLDOWN+'%';
}

function renderHud(){
 const {phase,actors,round,timer,winner,status}=game;
 const player=actors[0],done=started&&phase==='finished';
 $('lobby-menu').hidden=started;
 $('score').hidden=!started;
 $('pause').hidden=!started||done;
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
  $('end-title').textContent=winner===0?'You’re the last runner!':winner===null?'Taggers win!':actors[winner].name+' wins!';
  $('end-note').textContent=winner===0?'You made it across with the taggers on your heels.':winner===null?'Every runner ended up on the tagging team.':actors[winner].name+' was the last runner to cross safely.';
  $('my-crossings').textContent=player.crossings;
  $('my-tags').textContent=player.tags;
  $('replay').focus();
 }
 shownPhase=phase;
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
  if(!event.repeat)pendingJuke=true;
 }else if(!event.repeat){
  if(event.code==='KeyT')pendingTag=true;
  if(event.code==='KeyE'){
   if(canExplore())visitStation();
   else pendingAbility=true;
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
$('start').onclick=$('replay').onclick=play;
$('change-lead').onclick=$('restart').onclick=setup;
$('call').onclick=()=>{if(callRunner(game,Number($('picked').value)))renderHud();};
for(const choice of ['hero','chicken'])$(choice).onclick=()=>{if(chooseCrossing(game,choice))renderHud();};
const jukeButton=$('juke');
jukeButton.addEventListener('pointerdown',event=>{
 if(!canWalk()||event.button!==0)return;
 event.preventDefault();
 jukeButton.setPointerCapture(event.pointerId);
 touchJuke=pendingJuke=true;
 world.focus();
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
 jukeButton.addEventListener(type,()=>touchJuke=false);
}
jukeButton.onclick=event=>{if(event.detail===0&&canWalk())pendingJuke=true;world.focus();};
$('ability').onclick=()=>{if(canUseAbility(game))pendingAbility=true;world.focus();};
$('tag').onclick=()=>{if(canMove())pendingTag=true;world.focus();};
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
 if(started&&!paused){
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
 if(canExplore()){
  carry+=dt;
  while(carry>=step){
   carry-=step;
   walkTrainingField(training,movement(),step);
   pendingJuke=false;
  }
  renderStation(true);
 }
 arena.render(started?game:training,now/1000,wide,lobby.chestStates);
}
try{
 arena=makeArena(world);
 new ResizeObserver(()=>arena.resize()).observe(world);
 renderHud();
 world.focus();
 requestAnimationFrame(frame);
}catch(error){
 console.error(error);
 $('error').hidden=false;
 $('start').disabled=true;
}
