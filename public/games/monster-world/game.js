import {district,elevation} from './districts.js';
import {hazardDisplay} from './frontier.js';
import {T,group,buildTown,bus,monster,portal,weapon,glow} from './art.js';
import {dist,wrap,angle,clamp,blade,points,start,nearForge,upgrade,checkpoint,tick,safe,door,forge,rift,blocks,total,target,clear,spawn,cap,bossKind} from './rules.js';
import {createCoinRun} from '../../economy/wallet.js';
import {readJoystick} from '../touch-joystick.js';
const $=id=>document.getElementById(id),canvas=$('world'),panel=$('panel'),radar=$('radar').getContext('2d');
const params=new URLSearchParams(location.search),quick=params.get('quick'),roomId=/^[a-f0-9-]{36}$/.test(params.get('room'))?params.get('room'):null;
let net=null,party=null,claimAt=0;
const key='archerbox-monster-world-v1',coinRun=createCoinRun('monster-world',{newId:()=>g.run});
let saved=null;
if(!roomId)try{saved=JSON.parse(localStorage.getItem(key))}catch{}
let g=start(),started=false,paused=false,clock=0,last=performance.now(),pitch=0,toast=0,mode='',tracking=false,lift=0,audio=null;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.035,530);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const handScene=new T.Scene(),handCamera=new T.PerspectiveCamera(66,1,.02,5);
handScene.add(new T.HemisphereLight(0xffffff,0x707284,2.5));
const hand=weapon(handScene);
renderer.autoClear=false;
buildTown(scene);bus(scene);
const openPortal=portal(scene),hazards=hazardDisplay(scene);
const floatBlade=weapon(scene,true);
floatBlade.root.position.set(0,1.9,-45);floatBlade.root.scale.set(1.55,1.55,1.55);
const actorLayer=group(scene),models=new Map(),vfx=[];
function roster(){
 for(const a of g.foes){
  if(models.get(a.id)?.actor===a)continue;
  models.get(a.id)?.root.removeFromParent();
  models.set(a.id,{...monster(actorLayer,a),actor:a});
 }
 for(const [id,m] of models)m.root.visible=g.foes.some(a=>a.id===id);
}
function setup(old){
 const previous=g;
 g=start(old);pitch=lift=0;tracking=false;
 for(const a of g.foes){
  const existing=previous.foes.find(e=>e.id===a.id);
  if(existing){for(const k of Object.keys(existing))delete existing[k];Object.assign(existing,a);g.foes[g.foes.indexOf(a)]=existing}
 }
 roster();coinRun.begin();
}
roster();
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,Math.sqrt(2100000/Math.max(1,innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
 for(const c of [camera,handCamera]){
  c.aspect=innerWidth/innerHeight;
  c.updateProjectionMatrix();
 }
}
resize();addEventListener('resize',resize);
function save(){
 saved=checkpoint(g);
 try{localStorage.setItem(key,JSON.stringify(saved))}catch{say('Storage full • Keep this game open')}
}
function beep(from,to,duration,volume=.055,type='sine'){
 if(!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
 gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+duration);
}
function say(text,duration=2.5){$('notice').textContent=text;toast=duration}
const keys=new Set();
let stickId=null,axis={x:0,z:0},drag=null,attack=false,dash=false,held=false;
function release(){
 keys.clear();attack=held=dash=false;axis={x:0,z:0};drag=null;stickId=null;$('stick').firstElementChild.style.transform='';
}
function button(parent,label,action,main=false){
 const b=document.createElement('button');b.textContent=label;if(main)b.className='primary';
 b.onclick=action;parent.appendChild(b);return b;
}
function modal(kind,tag,title,text,actions){
 paused=true;release();mode=kind;
 $('label').textContent=tag;$('title').textContent=title;$('message').textContent=text;
 $('stats').replaceChildren();$('actions').replaceChildren();
 actions.forEach(([name,fn],i)=>button($('actions'),name,fn,i===0));
 if(!panel.open)panel.showModal();
}
function resume(){panel.close();mode='';paused=false;last=performance.now();release();canvas.focus()}
function go(old){
 try{audio??=new AudioContext();audio.resume()}catch{}
 started=true;$('start').hidden=true;$('hud').hidden=false;resume();setup(old);
 if(!g.armed){
  save();say('Sprint straight ahead to the green door!',3.5);
  beep(120,27,.85,.12,'triangle');
 }else say('Back home • Gear up at the forge');
}
function newGame(){
 for(const m of models.values())m.root.removeFromParent();
 models.clear();go(null);
}
function confirmRestart(){
 modal('reset','NEW RUN','Restart the town?','This starts you back on the bus with a new dagger. Your current run will be replaced.',[
  ['Keep playing',()=>{resume();if(!started)$('start').hidden=false}],['Restart',newGame]]);
}
$('escape').onclick=()=>go(saved?.armed?saved:null);
if(saved?.armed){
 $('escape').innerHTML='Continue at home <b>→</b>';$('restart').hidden=false;
 $('restart').onclick=confirmRestart;
 document.querySelector('#cover p').textContent=blade(start(saved)).name+'  •  '+(saved.kills?.length>total?'World Eater unleashed':(saved.kills?.length||0)+' of '+total+' monsters down. Your house is safe.');
}
function pause(){
 if(started&&!paused&&roomId){teamMenu();return}
 if(!started||paused)return;
 modal('pause','NORTHHAVEN  /  PAUSED','Take a breath','WASD or joystick to move. Drag to look, or use ← and → to turn. Shift sprints. Hold Space to swing. Follow the green house on the radar to heal and upgrade.',[
  ['Resume',resume],['Invite friends',invite],['Restart',confirmRestart]]);
}
$('pause').onclick=pause;
function upgradeMenu(){
 if(!nearForge(g)||g.mode!=='play')return;
 const w=blade(g),left=points(g);
 modal('forge','BLADE FORGE  /  '+left+' POINT'+(left===1?'':'S'),w.name,
  (left?'Each improvement costs one monster point. ':'Defeat monsters to earn more points. ')+(w.stage===3?'Your longsword is fully forged.':( [3,7,12][w.stage]-w.n)+' upgrades to the next blade.'),[
  ['Back to town',()=>{g.p.yaw=Math.PI;pitch=0;resume()}]]);
 const format={damage:b=>b.damage+' dmg',reach:b=>b.reach.toFixed(1)+' m',speed:b=>(1/b.delay).toFixed(1)+'/s'};
 for(const [k,label] of [['damage','Damage'],['reach','Reach'],['speed','Speed']]){
  const n=g.stats[k],after=blade({stats:{...g.stats,[k]:n+1}});
  const b=button($('stats'),label,()=>{
   if(roomId){net.event('upgrade',{stat:k});return}
   if(upgrade(g,k)){save();beep(380,1200,.26);upgradeMenu()}
  });
  b.innerHTML='<div>'+label+' · '+n+'/'+cap+'<em style="--amount:'+n/cap*100+'%"></em></div><span>'+format[k](w)+(n<cap?' → '+format[k](after)+' &nbsp; ＋':' · MAX')+'</span>';
  b.disabled=!left||n===cap;
 }
}
$('use').onclick=upgradeMenu;
panel.oncancel=e=>{e.preventDefault();if(['forge','pause','share'].includes(mode))resume();else if(mode==='reset')resume()};
function finish(win){
 if(win){
  try{localStorage.removeItem(key)}catch{}
  saved=null;beep(360,1440,1,.09);
 }else beep(166,34,.76,.1,'triangle');
 modal('end',win?'NORTHHAVEN  /  SAVED':'NORTHHAVEN  /  FALLEN',win?'World saved!':'You fell!',
  win?'All '+total+' monsters defeated. Both the Rift King and World Eater fell to your '+blade(g).name+'. The portal is closed.':
  g.armed?'Your dagger, upgrades and defeated monsters are saved. Recover at home and try again.':'Stay on the road and sprint through the green doorway before they catch you.',
  win?[['Play again',newGame]]:[[g.armed?'Revive at home':'Retry escape',()=>go(saved)],['Start over',confirmRestart]]);
}
function trackHome(){
 if(paused||!g.armed||safe(g.p)||g.hp<=35)return;
 tracking=!tracking;
 canvas.focus();
}
$('gear').onclick=trackHome;
function toggleMap(){
 const big=$('tracker').classList.toggle('expanded');
 $('mapKey').hidden=!big;
}
$('radar').onclick=toggleMap;
$('count').onclick=toggleMap;
const controlCodes=['KeyM','KeyF','Space','KeyE','KeyW','KeyA','KeyD','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Escape'];
addEventListener('keydown',e=>{
 if(!controlCodes.includes(e.code)||!started||paused)return;
 e.preventDefault();keys.add(e.code);
 if(e.code==='Escape'){$('tracker').classList.contains('expanded')?toggleMap():pause()}
 if(e.code==='KeyM'&&!e.repeat)toggleMap();
 if(e.code==='KeyF'&&!e.repeat)trackHome();
 if(e.code==='KeyE'&&!e.repeat)upgradeMenu();
 if(e.code==='Space')attack=true;
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(started&&!paused)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&!paused)pause()});
canvas.addEventListener('pointerdown',e=>{
 if(!started||paused)return;
 canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 if(e.pointerType==='mouse'&&e.button===0){held=true;attack=true}
});
canvas.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id||paused)return;
 g.p.yaw+=.005*(e.clientX-drag.x);pitch=clamp(pitch-.004*(e.clientY-drag.y),-.75,.66);
 drag.x=e.clientX;drag.y=e.clientY;
});
canvas.oncontextmenu=e=>e.preventDefault();
const stick=$('stick');
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);axis=readJoystick(stick,e)};
stick.onpointermove=e=>{if(e.pointerId===stickId)axis=readJoystick(stick,e)};
$('swing').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);held=attack=true};
$('dash').onclick=()=>{dash=!dash};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])addEventListener(ev,e=>{
 if(e.pointerId===stickId){axis={x:0,z:0};stick.firstElementChild.style.transform='';stickId=null}
 if(drag?.id===e.pointerId){drag=null;held=false}
 if(e.target===$('swing'))held=false;
});
function controls(){
 const pressed=(...codes)=>Number(codes.some(c=>keys.has(c)));
 return {x:axis.x+pressed('KeyD')-pressed('KeyA'),forward:-axis.z+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown'),
 turn:pressed('ArrowRight')-pressed('ArrowLeft'),sprint:dash||pressed('ShiftLeft','ShiftRight'),attack:held||attack||pressed('Space')};
}
function feedback(){
 for(const event of g.events){
  const a=event.a;
  if(event.type==='dagger'){
   save();beep(340,1110,.46);say('Dad’s dagger equipped • Home restores health',4);
  }else if(event.type==='boss'){
   roster();say(event.last?'The World Eater has awakened! Dodge the lightning.':'The Rift King has escaped. Defeat it!',4);beep(105,29,1.4,.15,'sawtooth');
  }else if(event.type==='strike'){
   beep(220,48,.15,.07,'triangle');
   const fx=glow(scene,0x94ffee,a.x,elevation(a.z)+1.3,a.z,1.9);vfx.push({obj:fx,until:clock+.23});
  }else if(event.type==='banish'){
   if(models.has(a.id))models.get(a.id).root.visible=false;
  }else if(event.type==='kill'){
   if(models.has(a.id))models.get(a.id).root.visible=false;
   save();coinRun.counter('elimination',g.kills.length);
   if(g.kills.length<total)say('+1 forge point  •  '+(total-g.kills.length)+' left',1.65);beep(470,900,.16);
  }else if(event.type==='hurt')beep(104,31,.28,.09,'triangle');
  else if(event.type==='win'){coinRun.counter('elimination',total+2);finish(true)}
 }
 g.events.length=0;
 if(g.mode==='dead')finish(false);
}
function plot(){
 const c=radar;c.clearRect(0,0,600,600);
 c.save();c.translate(300,214);c.scale(2.3,2.3);
 const big=$('tracker').classList.contains('expanded');
 for(const [x,z,w,d,color] of [[-90,-48,180,134,'#2e304b'],[-90,-48,45,93,'#24465e'],[45,-48,45,93,'#532a47'],[-90,45,180,41,'#214c43'],[-46,86,92,42,'#145064']]){
  c.fillStyle=color;c.fillRect(x,z,w,d);
 }
 c.fillStyle='#121c2a';for(const b of blocks)if(b.z!==107)c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
 c.textAlign='center';c.fillStyle='#e3e7ff';c.font='bold 10px sans-serif';
 c.fillText('N',0,-58);
 if(big){
  c.font='bold 6px sans-serif';
  for(const [name,x,z] of [['LAB',-68,-32],['HOSPITAL',68,-32],['HOME',0,-49],['DOWNTOWN',0,22],['HAUNTED FOREST',0,57],['SEWERS',0,106]]){
   c.fillStyle='white';c.fillText(name,x,z);
  }
 }
 c.fillStyle='#5cffe0';c.fillRect(-6,-47,12,11);c.fillStyle='#ffd044';c.fillRect(-2,-2,4,9);
 for(const a of g.foes){
  if(a.kind==='phantom'&&a.hidden)continue;
  c.fillStyle=bossKind(a)?'#ff44fd':a.kind==='rex'||a.hint?'#ffb453':'#ff5a75';
  c.beginPath();c.arc(a.x,a.z,bossKind(a)?5:big?1.85:2.85,0,Math.PI*2);c.fill();
 }
 if(party)for(const h of party.match.team){
  if(h.seat===party.seat||!h.online||!h.launched||!h.hp)continue;
  c.fillStyle='#5afcff';c.beginPath();c.arc(h.p.x,h.p.z,3,0,Math.PI*2);c.fill();
 }
 c.translate(g.p.x,g.p.z);c.rotate(g.p.yaw);c.fillStyle='#f6ffab52';c.beginPath();c.moveTo(0,0);c.arc(0,0,20,-2.19,-.95);c.fill();
 c.fillStyle='#f7ffcd';c.strokeStyle='#132328';c.lineWidth=.8;c.beginPath();c.moveTo(0,-6);c.lineTo(4,4);c.lineTo(0,2);c.lineTo(-4,4);c.closePath();c.fill();c.stroke();c.restore();
}
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function hud(){
 const inside=safe(g.p),w=blade(g),n=points(g),boss=g.kills.length>=total,lastBoss=g.kills.length>total;
 const closest=target(g),d=closest?dist(closest,g.p):100;
 if(inside)tracking=false;
 const aim=!g.armed?door:inside&&n?forge:inside?door:tracking||g.hp<=35?door:closest;
 if(aim){
  const yaw=wrap(angle(g.p,aim)-g.p.yaw),where=Math.abs(yaw)<.35?'↑':Math.abs(yaw)>2.7?'↶':yaw>0?'→':'←';
  const tag=aim===door?(inside?'Exit':'Home'):aim===forge?'Forge':aim.hidden?'Movement':aim.name;
  text('target',where+'  '+tag+' · '+Math.round(dist(g.p,aim))+' m');
  $('target').style.color=aim===closest?'#ffc4bc':'var(--aqua)';
 }
 text('chapter',!g.armed?'01  /  ESCAPE':inside?'SAFE HOUSE':lastBoss?'04  /  FINAL BOSS':boss?'03  /  RIFT KING':district(g.p).toUpperCase());
 text('goal',!g.armed?'Run north to your house':inside?n?'Power up at the forge':'Leave home to hunt':g.hp<=35?'Get home to heal':tracking?'Return to the green door':lastBoss?'Defeat the World Eater':boss?'Defeat the Rift King':'Hunt the remaining monsters');
 text('count',boss?'BOSS ACTIVE':g.kills.length+' / '+total+' • Map');
 text('life',String(Math.ceil(g.hp)));text('stamina',String(Math.ceil(g.energy)));
 $('energy').style.width=g.energy+'%';$('hp').style.width=g.hp+'%';
 $('reticle').classList.toggle('hit',g.hit>0);
 $('pain').style.opacity=Math.max(0,g.flinch*1.3);
 $('use').hidden=!nearForge(g);
 $('dash').classList.toggle('on',dash);
 $('swing').disabled=!g.armed||inside;
 text('blade',g.armed?w.name:'Unarmed');
 text('essence',g.armed?'◆ '+n+' forge point'+(n===1?'':'s'):'Find Dad’s dagger');
 $('gear').disabled=!g.armed||inside||g.hp<=35;
 text('guide',$('gear').disabled?'':tracking?'◎ Track monsters':'⌂ Track home');
 text('condition',g.coil?'Wrapped! Swing '+g.coil+' more times':g.web>0?'Slowed!':g.effects.some(e=>e.type==='bolt'&&e.age<0&&dist(e,g.p)<e.r+.24)?'Lightning! Move!':'');
 text('hint',inside?'E at the forge  •  Turn around to exit':!g.armed?'W / ↑  Run north  •  Drag to look':'Space  Attack  •  Shift  Sprint  •  ← →  Turn');
 const visible=closest&&!closest.hidden&&!inside&&d<20&&clear(g.p,closest);
 $('enemy').hidden=!(visible||boss&&closest);
 if(!$('enemy').hidden){
  text('ename',closest.name+'  ·  '+Math.ceil(closest.hp)+' HP'+(closest.charge>0?'   ⚠ DODGE!':closest.frozen?' • Frozen in sight':closest.hint?' • '+closest.hint:''));
  $('ehp').style.width=closest.hp/closest.max*100+'%';
 }
 plot();
}
function invite(){
 if(window===parent)location.assign(quick?(quick==='saved'?'/saved':'/quick')+'#play/monster-world':'/#friends/monster-world');
 else parent.postMessage({type:'archerbox:monster-friends'},location.origin);
}
function share(){
 const code=roomId.slice(-12),url=location.origin+(quick==='saved'?'/saved':'/quick')+'#play/monster-world?join='+code;
 modal('share','NORTHHAVEN  /  PRIVATE ROOM',code.toUpperCase().match(/..../g).join('-'),
  'Share this code or the invite link with a friend you trust. They can join the hunt while it’s running. The monsters keep moving.',[
  ['Copy invite link',async e=>{
   const b=e.currentTarget;
   try{await navigator.clipboard.writeText(url);b.textContent='Copied ✓'}catch{b.textContent='Use the code above'}
  }],['Back',resume]]);
}
function teamMenu(){
 const names=party.match.team.map(h=>{
  const state=!h.online?'Away':!h.launched?'On bus':!h.hp?'Returning':safe(h.p)?'Home':h.hp+' HP';
  return party.players[h.seat].name+' · '+state;
 });
 modal('pause','HUNT CREW  /  '+names.length+' OF 4','Team hunt',names.join('   /   ')+'. The game keeps running.',[
  ['Resume',resume],...(quick&&names.length<4?[['Invite friend',share]]:[]),['Leave team',()=>net.leave()]]);
}
$('invite').onclick=invite;
$('friends').onclick=()=>{
 if(roomId){teamMenu();return}
 pause();
 invite();
};
function problem(message){
 $('connection').hidden=false;
 text('connection',message);
}
function receiveTeam(data){
 $('connection').hidden=true;
 party=data;
 if(data.status==='left'||data.status==='finished'){
  const won=data.status==='finished';
  if(won){
   coinRun.counter('elimination',data.match.team[data.seat].credit);
   beep(360,1440,1,.09);
  }
  modal('end','NORTHHAVEN  /  TEAM HUNT',won?'World saved!':'Hunt ended',won?'Your team defeated all '+total+' monsters and both bosses. Your solo save is still safe.':'This team has left the town.',[['Back to arcade',()=>net.leave()]]);
  return;
 }
 if(!data.controlling){
  // The welcome snapshot can arrive before this tab's first input.
  if(!claimAt)claimAt=performance.now()+1300;
  if(performance.now()<claimAt)return;
  if(mode!=='claim')modal('claim','TEAM HUNT','Another tab is playing','Take control here to join your team.',[['Play here',()=>net.claim()],['Leave',()=>net.leave()]]);
  return;
 }
 claimAt=0;
 if(mode==='claim')resume();
 const {team,foes,kills}=data.match,me=team[data.seat];
 if(!me.launched){
  text('teamInfo',data.players.map((p,i)=>p.name+(team[i].launched?' ✓':'')).join('  •  '));
  $('escape').disabled=false;
  text('escape','Escape together →');
  return;
 }
 const first=!started;
 if(first){
  started=true;$('start').hidden=true;$('hud').hidden=false;resume();setup(null);
  say('Run north together to the green door!',3);
 }
 const newLife=first||g.life!==me.life;
 if(newLife){
  g.p={...me.p};pitch=lift=0;tracking=false;
  if(!first){resume();say(me.armed?'Revived at home':'Try the escape again!')}
 }
 const before=blade(g).n,wasArmed=g.armed,oldKills=g.kills.length;
 const {p,...state}=me;
 if(me.flinch>0&&g.flinch<=0)beep(104,31,.28,.09,'triangle');
 if(me.hit>0&&g.hit<=0)beep(220,48,.13,.06,'triangle');
 Object.assign(g,state,{kills,effects:data.match.effects||[]});
 coinRun.counter('elimination',me.credit);
 if(!wasArmed&&me.armed&&!newLife){beep(340,1110,.46);say('Dad’s dagger equipped • Home restores health',3)}
 if(!first&&kills.length>oldKills){
  say(kills.length>total?'World Eater! Dodge purple lightning.':kills.length===total?'The Rift King is here!':'Team kill • +'+(kills.length-oldKills)+' forge point',2);
  beep(470,900,.16);
 }
 if(!me.hp){
  if(mode!=='revive')modal('revive','TEAM HUNT','You fell!','',[]);
  text('message','Returning '+(me.armed?'home':'to the bus')+' in '+me.revive+'… Your team keeps fighting.');
 }else if(mode==='forge'&&before!==blade(g).n){beep(380,1200,.26);upgradeMenu()}
 if(mode==='forge'&&!nearForge({...g,p:me.p}))resume();
 const byId=new Map(g.foes.map(a=>[a.id,a]));
 g.foes=foes.map(f=>{
  let a=byId.get(f.id);
  if(!a)a=spawn(f.kind,f.x,f.z,f.id);
  Object.assign(a,{hp:f.hp,charge:f.charge,flash:f.flash,alt:f.alt,hidden:f.hidden,frozen:f.frozen,goal:f});
  if(first)Object.assign(a,f);
  return a;
 });
 roster();
 text('friends','Team • '+team.filter(h=>h.online).length+(quick&&team.length<4?'  + Invite':''));
}
function teamFrame(dt,input){
 const me=party.match.team[party.seat],f=1-Math.exp(-dt*28);
 g.p.yaw=wrap(g.p.yaw+input.turn*dt*2.6);
 g.p.x+=(me.p.x-g.p.x)*f;g.p.z+=(me.p.z-g.p.z)*f;
 for(const a of g.foes){
  const goal=a.goal;
  a.x+=(goal.x-a.x)*f;a.z+=(goal.z-a.z)*f;
  a.yaw+=wrap(goal.yaw-a.yaw)*f;
  a.walk+=(goal.walk-a.walk)*f;
 }
 net.render(g.p,clock,dt);
 if(attack&&!held&&!keys.has('Space'))net.event('swing');
}
if(roomId){
 $('escape').disabled=true;text('escape','Connecting…');
 $('invite').hidden=true;
 text('teamInfo','Joining friends…');
 document.querySelector('#cover p').textContent='Escape together. Every monster your team defeats gives each of you a forge point.';
 $('escape').onclick=()=>{
  try{audio??=new AudioContext();audio.resume()}catch{}
  net.event('escape');
 };
 import('./coop.js').then(({teamConnection})=>{
  net=teamConnection({id:roomId,scene,problem,receive:receiveTeam,input:()=>started&&!paused?{...controls(),yaw:g.p.yaw}:{}});
 }).catch(()=>problem('Could not connect. Reopen your invitation.'));
}
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.08,(now-last)/1000);last=now;
 if(paused)return;
 clock+=dt;
 if(started){
  const input=controls();
  if(roomId)teamFrame(dt,input);
  else{
   let left=dt;while(left>0){const step=Math.min(left,1/60);tick(g,step,input);left-=step}
   feedback();
  }
  attack=false;toast-=dt;if(toast<=0)text('notice','');
  if(g.swing>.93)beep(140,34,.08,.014,'triangle');
  const sway=g.walking?Math.sin(g.bob)*.048:0;
  camera.position.set(g.p.x,elevation(g.p.z)+1.67+sway,g.p.z);
  const foe=target(g);
  const big=foe&&(bossKind(foe)||['rex','dragon','giant','wolf','tree'].includes(foe.kind))&&!safe(g.p)&&Math.abs(wrap(angle(g.p,foe)-g.p.yaw))<.9;
  const rise=big?foe.kind==='eater'?clamp(17/dist(g.p,foe),.18,.76):clamp((14-dist(g.p,foe))*.045,0,.46):0;
  lift+=(rise-lift)*dt*6;
  camera.rotation.set(pitch+lift-.025,-g.p.yaw,-sway*.18,'YXZ');
  camera.fov+=( (g.sprinting?80:71+lift*26)-camera.fov)*dt*7;
  if(g.foes.some(a=>models.get(a.id)?.actor!==a))roster();
  hazards(g.effects,clock);hud();
 }else{
  const tall=camera.aspect<.85;
  camera.position.set(0,2.29+.012*Math.sin(clock*2.4),.12);
  camera.rotation.set(tall?-.105:.07,tall?-.37:.02,0,'YXZ');
  camera.fov=tall?78:68;
  const a=g.foes[0],t=clamp((clock-.6)/2,0,1);
  a.x=4.4-t*2.27;a.z=-10+t*6.22;a.yaw=angle(a,{x:0,z:0});a.walk=clock*5;
  g.foes[1].x=5.25;g.foes[1].z=-9+3*t;g.foes[1].yaw=2.58;
 }
 camera.updateProjectionMatrix();
 openPortal(clock,started?(g.mode==='win'?0:.98):Math.min(1,.04+clock*1.35));
 for(const a of g.foes){
  const m=models.get(a.id);
  if(!m)continue;
  m.root.visible=(started||a.id>1||clock>.6)&&dist(a,camera.position)<92;
  if(!m.root.visible)continue;
  m.update(clock);
 }
 for(let i=vfx.length-1;i>=0;i--)if(vfx[i].until<=clock){
  const obj=vfx[i].obj;obj.removeFromParent();obj.material.dispose();vfx.splice(i,1);
 }
 floatBlade.root.rotation.y=clock;
 floatBlade.root.scale.y=.92+.055*Math.min(18,blade(g).n);floatBlade.root.position.y=2+.12*Math.sin(clock*2);
 hand.root.visible=g.armed;
 hand.pose(g,clock);
 const portrait=clamp(handCamera.aspect, .45,1);
 hand.root.position.x*=portrait;hand.root.position.z-=.12*(1-portrait);
 renderer.clear();renderer.render(scene,camera);
 if(g.armed){renderer.clearDepth();renderer.render(handScene,handCamera)}
}
requestAnimationFrame(frame);
