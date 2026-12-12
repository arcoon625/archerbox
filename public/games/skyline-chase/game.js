import {DISTRICTS,TRAITS,SAFE_Z,makeDistrict,makeMatch,tick} from './rules.js?v=citycrew1';
import {makeScene} from './scene.js?v=playavatar1';
import {readSavedLook} from '../../avatar/catalog.js?v=emotes1';
import {connectMatch} from '../../multiplayer/client.js?v=citycrew1';
import {bindJoystick} from '../bearwatch/touch-controls.js?v=forest1';
import {createCoinRun} from '../../economy/wallet.js?v=city1';

const $=id=>document.getElementById(id);
const canvas=$('world'),dialog=$('match-dialog'),roomPanel=$('city-room');
const keys=new Set(),actions={};
const coinRun=createCoinRun('skyline-chase');
let game=makeMatch(),scene,running=false,paused=false,yaw=0,pointer=null;
let net=null,seat=0,closed=false,roster=null;
let touch={x:0,z:0},previous=performance.now(),lag=0,lastHud=0;
const buttonActions={Space:'jump',KeyQ:'dash',KeyC:'slide',KeyE:'zip',KeyT:'tag',KeyF:'pulse'};
const moveKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight'];
const localPlayer=()=>game.actors[seat];
const canMove=()=>running&&!paused&&!closed&&(!net||net.running);
const joystick=bindJoystick($('stick'),{enabled:canMove,onMove:(x,z)=>{touch={x,z};}});
function clearInput(){
 keys.clear();for(const action of Object.keys(actions))delete actions[action];
 joystick.reset();pointer=null;
}
function loadPreview(){
 const district=$('district').selectedIndex;
 $('district-note').textContent=DISTRICTS[district].note;
 if(scene){game=makeMatch({district});scene.load(game.map);}
}
function traitHint(){$('trait-note').textContent=TRAITS[$('trait').selectedIndex].note;}
$('district').onchange=loadPreview;$('trait').onchange=traitHint;
function snapView(){
 const direction=game.dir*(localPlayer().role==='hunter'?-1:1);
 yaw=direction<0?0:Math.PI;
 scene.snap();
}
function start(){
 if(!scene)return;
 if(dialog.open)dialog.close();
 game=makeMatch({district:$('district').selectedIndex,role:$('role').value,trait:$('trait').selectedIndex,fast:$('pace').value==='fast'});
 scene.load(game.map);scene.setLooks([readSavedLook()]);snapView();coinRun.begin();
 running=true;paused=false;lag=0;lastHud=0;clearInput();
 $('menu').hidden=true;$('hud').hidden=false;
 updateHud();canvas.focus();
}
function goToSetup(){
 if(net){net.leave();return;}
 if(dialog.open)dialog.close();
 running=paused=false;clearInput();
 $('menu').hidden=false;$('hud').hidden=true;loadPreview();
 $('start').focus();
}
function pause(){
 if(!running||game.phase==='finished'||paused)return;
 paused=true;clearInput();
 $('dialog-title').textContent=net?'City match':'Match paused';
 $('dialog-note').textContent=net?'The match keeps going while this menu is open.':'Your crossing will wait.';
 $('resume').hidden=false;dialog.showModal();
}
function resume(){
 if(game.phase==='finished'||closed)return;
 if(dialog.open)dialog.close();
 paused=false;lag=0;canvas.focus();
}
$('start').onclick=$('retry').onclick=start;
$('setup').onclick=goToSetup;
$('pause').onclick=pause;$('resume').onclick=resume;
$('invite').onclick=()=>window.parent===window?location.assign('../../#friends/skyline-chase'):
 window.parent.postMessage({type:'archerbox:city-friends'},location.origin);
dialog.addEventListener('cancel',event=>{event.preventDefault();if(game.phase==='finished'||closed)goToSetup();else resume();});
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
window.addEventListener('keydown',event=>{
 if(event.code==='Escape'&&running&&!dialog.open){event.preventDefault();pause();return;}
 if(!canMove()||event.target instanceof HTMLButtonElement||event.target instanceof HTMLSelectElement)return;
 if(moveKeys.includes(event.code)){event.preventDefault();keys.add(event.code);}
 const action=buttonActions[event.code];
 if(action){event.preventDefault();if(!event.repeat)queueAction(action);}
});
window.addEventListener('keyup',event=>keys.delete(event.code));
for(const button of document.querySelectorAll('[data-action]'))button.onclick=()=>{
 if(canMove()){queueAction(button.dataset.action);canvas.focus();}
};
canvas.addEventListener('pointerdown',event=>{
 if(!running||paused||event.button!==0)return;
 pointer={id:event.pointerId,x:event.clientX};canvas.setPointerCapture(event.pointerId);canvas.focus();
});
canvas.addEventListener('pointermove',event=>{
 if(pointer?.id!==event.pointerId)return;
 yaw-=(event.clientX-pointer.x)*.007;pointer.x=event.clientX;
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>pointer=null);

function movement(){
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+touch.x;
 const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+touch.z;
 const cos=Math.cos(yaw),sin=Math.sin(yaw);
 return {x:x*cos+z*sin,z:z*cos-x*sin,sprint:!!down('ShiftLeft','ShiftRight')||Math.hypot(touch.x,touch.z)>.82};
}
function pulseAim(){return {aimX:-Math.sin(yaw),aimZ:-Math.cos(yaw)};}
function queueAction(action){
 if(net){net.event(action,action==='pulse'?pulseAim():{});return;}
 actions[action]=true;
}
function control(){
 const input={...actions,...movement()};
 if(input.pulse)Object.assign(input,pulseAim());
 for(const action of Object.keys(actions))delete actions[action];
 return input;
}
function updateHud(){
 const p=localPlayer(),hunters=game.actors.filter(a=>a.role==='hunter').length;
 const target=game.dir<0?'North Transit':'South Transit';
 const hunting=p.role==='hunter',active=game.phase==='crossing',waiting=p.state==='safe'||p.state==='caught';
 $('role-label').textContent=hunting?'Hunter':'Runner';
 $('role-label').parentElement.classList.toggle('hunting',hunting);
 $('round-label').textContent='Crossing '+game.round;
 const seconds=Math.max(0,Math.ceil(game.timer));
 $('clock').textContent='0:'+String(seconds).padStart(2,'0');
 $('target-label').textContent=target;
 $('runners').textContent=game.actors.filter(a=>a.state==='running'||a.state==='safe').length;
 $('hunters').textContent=hunters;
 $('route').hidden=!active||waiting;
 $('route-label').textContent=hunting?'Intercept the runners':target;
 $('route-arrow').hidden=hunting;
 $('route-arrow').style.transform='rotate('+((game.dir<0?0:Math.PI)-yaw)+'rad)';
 $('distance').textContent=hunting?'':Math.ceil(Math.max(0,SAFE_Z-p.z*game.dir))+' m to safety';
 $('flow').style.width=Math.round(100*p.flow)+'%';
 $('tag-hint').hidden=!hunting;$('tag-touch').hidden=$('pulse-touch').hidden=!hunting;
 $('pulse-touch').disabled=p.pulse>0;$('tag-touch').disabled=p.tag>0;
 const z=game.map.zip;
 const canZip=active&&!waiting&&p.y>z.y-1&&Math.abs(p.x-z.x)<2.9&&Math.abs(p.z+game.dir*z.z)<2.9;
 $('zip-touch').hidden=!canZip;
 const notice=game.phase==='ready'?'Get ready · '+seconds:
  game.phase==='break'?game.safe+' made it across. Switching sides…':
  p.noticeTime?p.notice:canZip?'Press E or tap Zipline to cross.':
  p.state==='caught'?'You’ll hunt on the next crossing.':p.state==='safe'?'Safe! Waiting for the other runners.':'';
 if($('notice').textContent!==notice)$('notice').textContent=notice;
}
function endMatch(){
 const p=localPlayer();
 const title=game.winner===seat?'Last runner standing!':game.winner===null?'Hunters win':game.actors[game.winner].name+' wins';
 $('dialog-title').textContent=title;
 $('dialog-note').textContent=p.crossings+' safe '+(p.crossings===1?'crossing':'crossings')+' · '+p.tags+' '+(p.tags===1?'tag':'tags');
 $('resume').hidden=true;paused=true;clearInput();if(!dialog.open)dialog.showModal();
}

function joinFriends(){
 net=connectMatch({
  game:'skyline-chase',mount:roomPanel,resumeOnReload:true,
  ready:()=>({role:$('role').value,trait:$('trait').selectedIndex,fast:$('pace').value==='fast',look:readSavedLook()}),
  input:()=>canMove()?movement():{},
  onWaiting(data){
   const ready=data.players[data.seat]?.ready===true;
   $('role').disabled=$('trait').disabled=ready;
   $('pace').disabled=data.seat!==0||ready;
   if($('district').selectedIndex!==data.track){$('district').selectedIndex=data.track;loadPreview();}
  },
  onRoom(data){
   if(!data.match)return;
   const first=!running,lastRound=game.round,lastPhase=game.phase;
   seat=data.seat;
   game={...data.match,map:first?makeDistrict(data.track):game.map};
   if(first){
    running=true;paused=false;
    scene.load(game.map);coinRun.begin();
    $('menu').hidden=true;$('hud').hidden=false;$('hud').append(roomPanel);
    $('setup').textContent='Leave for Archerbox';$('resume').textContent='Back to match';$('retry').hidden=true;
    canvas.focus();
   }
   if(data.players!==roster){
    roster=data.players;
    scene.setLooks(roster.map(player=>player.you?readSavedLook():player.config?.look));
   }
   if(first||game.round!==lastRound){snapView();clearInput();}
   if(data.controlling&&localPlayer().crossings)void coinRun.counter('cross',localPlayer().crossings);
   if(first||lastRound!==game.round||lastPhase!==game.phase)updateHud();
   if(game.phase==='finished'&&(first||lastPhase!=='finished'))endMatch();
  },
  onClosed(data){
   closed=true;paused=true;clearInput();
   $('dialog-title').textContent='City match closed';$('dialog-note').textContent=data.message||'Invite your friends again.';
   $('resume').hidden=$('retry').hidden=true;$('setup').textContent='Back to Archerbox';
   if(!dialog.open)dialog.showModal();
  }
 });
 if(net){$('invite').hidden=true;$('district').disabled=true;roomPanel.hidden=false;}
}
const step=1/60;
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.085,(now-previous)/1000);previous=now;
 if(document.hidden)return;
 if(running&&!paused&&!net){
  lag+=dt;
  while(lag>=step&&!paused){
   lag-=step;
   const round=game.round,crossings=game.actors[0].crossings;
   tick(game,control(),step);
   if(game.round!==round){snapView();clearInput();}
   if(game.actors[0].crossings>crossings)void coinRun.counter('cross',game.actors[0].crossings);
   if(game.phase==='finished')endMatch();
  }
 }
 net?.frame(now);
 if(running&&now-lastHud>72){lastHud=now;updateHud();}
 scene.draw(game,now/1000,paused&&!net?0:dt,yaw,!running,seat);
}
try{
 scene=makeScene(canvas,$('friend-labels'));loadPreview();scene.setLooks([readSavedLook()]);traitHint();joinFriends();
 new ResizeObserver(scene.size).observe(canvas);
 requestAnimationFrame(frame);
}catch(error){
 console.error(error);$('error').hidden=false;$('start').disabled=true;
}
