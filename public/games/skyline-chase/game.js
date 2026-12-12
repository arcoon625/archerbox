import {DISTRICTS,TRAITS,SAFE_Z,makeMatch,tick} from './rules.js?v=city1';
import {makeScene} from './scene.js?v=city1';
import {bindJoystick} from '../bearwatch/touch-controls.js?v=forest1';
import {createCoinRun} from '../../economy/wallet.js?v=city1';

const $=id=>document.getElementById(id);
const canvas=$('world'),dialog=$('match-dialog');
const keys=new Set(),actions={};
const coinRun=createCoinRun('skyline-chase');
let game=makeMatch(),scene,running=false,paused=false,yaw=0,pointer=null;
let touch={x:0,z:0},previous=performance.now(),lag=0,lastHud=0;
const buttonActions={Space:'jump',KeyQ:'dash',KeyC:'slide',KeyE:'zip',KeyT:'tag',KeyF:'pulse'};
const moveKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight'];
const joystick=bindJoystick($('stick'),{enabled:()=>running&&!paused,onMove:(x,z)=>{touch={x,z};}});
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
 const direction=game.dir*(game.actors[0].role==='hunter'?-1:1);
 yaw=direction<0?0:Math.PI;
 scene.snap();
}
function start(){
 if(!scene)return;
 if(dialog.open)dialog.close();
 game=makeMatch({district:$('district').selectedIndex,role:$('role').value,trait:$('trait').selectedIndex,fast:$('pace').value==='fast'});
 scene.load(game.map);snapView();coinRun.begin();
 running=true;paused=false;lag=0;lastHud=0;clearInput();
 $('menu').hidden=true;$('hud').hidden=false;
 updateHud();canvas.focus();
}
function goToSetup(){
 if(dialog.open)dialog.close();
 running=paused=false;clearInput();
 $('menu').hidden=false;$('hud').hidden=true;loadPreview();
 $('start').focus();
}
function pause(){
 if(!running||game.phase==='finished'||paused)return;
 paused=true;clearInput();
 $('dialog-title').textContent='Match paused';
 $('dialog-note').textContent='Your crossing will wait.';
 $('resume').hidden=false;dialog.showModal();
}
function resume(){
 if(game.phase==='finished')return;
 if(dialog.open)dialog.close();
 paused=false;lag=0;canvas.focus();
}
$('start').onclick=$('retry').onclick=start;
$('setup').onclick=goToSetup;
$('pause').onclick=pause;$('resume').onclick=resume;
dialog.addEventListener('cancel',event=>{event.preventDefault();if(game.phase==='finished')goToSetup();else resume();});
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
window.addEventListener('keydown',event=>{
 if(event.code==='Escape'&&running&&!dialog.open){event.preventDefault();pause();return;}
 if(!running||paused||event.target instanceof HTMLButtonElement||event.target instanceof HTMLSelectElement)return;
 if(moveKeys.includes(event.code)){event.preventDefault();keys.add(event.code);}
 const action=buttonActions[event.code];
 if(action){event.preventDefault();if(!event.repeat)actions[action]=true;}
});
window.addEventListener('keyup',event=>keys.delete(event.code));
for(const button of document.querySelectorAll('[data-action]'))button.onclick=()=>{
 if(!paused){actions[button.dataset.action]=true;canvas.focus();}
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

function control(){
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+touch.x;
 const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+touch.z;
 const cos=Math.cos(yaw),sin=Math.sin(yaw);
 const input={...actions,x:x*cos+z*sin,z:z*cos-x*sin,sprint:down('ShiftLeft','ShiftRight')||Math.hypot(touch.x,touch.z)>.82};
 if(input.pulse&&Math.hypot(x,z)<.08){input.aimX=-sin;input.aimZ=-cos;}
 for(const action of Object.keys(actions))delete actions[action];
 return input;
}
function updateHud(){
 const p=game.actors[0],hunters=game.actors.filter(a=>a.role==='hunter').length;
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
  game.noticeTime?game.notice:canZip?'Press E or tap Zipline to cross.':
  p.state==='caught'?'You’ll hunt on the next crossing.':p.state==='safe'?'Safe! Waiting for the other runners.':'';
 if($('notice').textContent!==notice)$('notice').textContent=notice;
}
function endMatch(){
 const p=game.actors[0];
 const title=game.winner===0?'Last runner standing!':game.winner===null?'Hunters win':game.actors[game.winner].name+' wins';
 $('dialog-title').textContent=title;
 $('dialog-note').textContent=p.crossings+' safe '+(p.crossings===1?'crossing':'crossings')+' · '+p.tags+' '+(p.tags===1?'tag':'tags');
 $('resume').hidden=true;paused=true;clearInput();dialog.showModal();
}
const step=1/60;
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.085,(now-previous)/1000);previous=now;
 if(document.hidden)return;
 if(running&&!paused){
  lag+=dt;
  while(lag>=step&&!paused){
   lag-=step;
   const round=game.round,crossings=game.actors[0].crossings;
   tick(game,control(),step);
   if(game.round!==round){snapView();clearInput();}
   if(game.actors[0].crossings>crossings)void coinRun.counter('cross',game.actors[0].crossings);
   if(game.phase==='finished')endMatch();
  }
  if(now-lastHud>72){lastHud=now;updateHud();}
 }
 scene.draw(game,now/1000,paused?0:dt,yaw,!running);
}
try{
 scene=makeScene(canvas);loadPreview();traitHint();
 new ResizeObserver(scene.size).observe(canvas);
 requestAnimationFrame(frame);
}catch(error){
 console.error(error);$('error').hidden=false;$('start').disabled=true;
}
