import {playerName} from '../../avatar/player-name.js'
import {botAvatar} from '../../avatar/bot.js'
import {animateGameEmote} from '../../multiplayer/game-emotes.js?v=gameemotes1';
import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
const coinRun=createCoinRun('hide-and-seek');
import {connectMatch,escapeText} from '../../multiplayer/client.js?v=gameemotes1';
let net=null,remoteStarted=false;
import * as THREE from '../../vendor/three.module.js';
import {MAPS,createGame,tick,interact,ping,startSeeking,nearestSpot,distance,visible} from './rules.js?v=house2';
import {actorHeight,floorOf,STAIR_FLOOR,FLOOR_RISE} from './house-plan.js?v=house2';
import {makeWorld,makeAvatar} from './scene.js?v=house2';
import {readSavedLook} from '../../avatar/catalog.js?v=emotes1';
import {buildAvatar,disposeAvatar} from '../../avatar/models.js?v=gameemotes1';
const $=id=>document.getElementById(id),colors=['#e2b85d','#ed745b','#7dbec6','#ab91cd','#709f74','#d98d61'];
let renderer,scene,camera,world,shadowAt=0,avatars=[],g=null,mapIndex=MAPS.length-1,role='hider',difficulty='easy',paused=false,eye=false,camYaw=0,camPitch=.12,zoom=8,lastTime=0,menuTime=0,drag=null,previousPhase='',audio=null,noticeSound='';const keys=new Set(),tagNodes=[];
try{renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(55,1,.08,180);scene.add(new THREE.HemisphereLight(0xfff4dc,0x466549,2.4));const sun=new THREE.DirectionalLight(0xffe6b7,3);sun.position.set(-22,38,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,far:100});scene.add(sun);}
catch(e){$('error').hidden=false;$('error').textContent='This game needs 3D graphics. Try reloading or using another browser.';throw e}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}window.addEventListener('resize',resize);resize();
function clearActors(){for(const a of avatars){scene.remove(a);if(a.userData.look){disposeAvatar(a);continue;}a.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose()}}})}avatars=[];tagNodes.forEach(t=>t.remove());tagNodes.length=0}
function loadWorld(index){if(world){scene.remove(world.root);world.dispose()}renderer.shadowMap.autoUpdate=!MAPS[index].stairs;renderer.shadowMap.needsUpdate=true;shadowAt=0;world=makeWorld(MAPS[index]);scene.add(world.root);scene.background=new THREE.Color(MAPS[index].sky);scene.fog=new THREE.Fog(MAPS[index].sky,40,110);clearActors()}
function choices(){$('maps').innerHTML=MAPS.map((m,i)=>`<button data-map="${i}" aria-pressed="${i===mapIndex}">${m.short}<span>${m.detail||['CLASSROOMS + COURTYARD','ROOMS + GARDENS','PLAYGROUND + MAZE'][i]}</span></button>`).join('');$('maps').querySelectorAll('button').forEach(b=>b.onclick=()=>{mapIndex=Number(b.dataset.map);loadWorld(mapIndex);choices()});for(const r of ['hider','seeker'])$(r).setAttribute('aria-pressed',r===role);for(const d of ['easy','pro'])$(d).setAttribute('aria-pressed',d===difficulty);$('difficultyHelp').textContent=difficulty==='easy'?'Easy: a slower CPU seeker and '+(MAPS[mapIndex].seekTime??100)+' seconds to search.':'Pro: a faster CPU seeker and '+(MAPS[mapIndex].stairs?105:75)+' seconds to search.';$('mapName').textContent=MAPS[mapIndex].name.toUpperCase();$('mapDescription').textContent=MAPS[mapIndex].description}
for(const r of ['hider','seeker'])$(r).onclick=()=>{role=r;choices()};for(const d of ['easy','pro'])$(d).onclick=()=>{difficulty=d;choices()};loadWorld(mapIndex);choices();
function sound(freq=420,duration=.14){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const oscillator=audio.createOscillator(),gain=audio.createGain();oscillator.connect(gain);gain.connect(audio.destination);oscillator.type='sine';oscillator.frequency.setValueAtTime(freq,audio.currentTime);oscillator.frequency.exponentialRampToValueAtTime(freq*.75,audio.currentTime+duration);gain.gain.setValueAtTime(.055,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);oscillator.start();oscillator.stop(audio.currentTime+duration)}catch{}}
function start(local=false,friendLook=null){if(net&&!local){net.ready();return}coinRun.begin();g=createGame({map:MAPS[mapIndex].id,role,difficulty});paused=false;eye=!!g.map.stairs;camYaw=0;camPitch=eye?0:.12;previousPhase='';noticeSound='';keys.clear();clearActors();g.actors.forEach((a,i)=>{const saved=i===0?readSavedLook():i===1&&net?friendLook:{cpuId:i+2},model=saved?.cpuId!=null?botAvatar(saved.cpuId):saved?buildAvatar(saved):makeAvatar(colors[i],a.role==='seeker');scene.add(model);avatars.push(model);const t=document.createElement('div');t.className='tag'+(a.role==='seeker'?' seeker':'');t.append(document.createTextNode(i?a.name:playerName));const s=document.createElement('small');s.textContent=a.role.toUpperCase();t.append(s);$('tags').append(t);tagNodes.push(t)});$('menu').hidden=true;$('hud').hidden=false;$('overlay').hidden=true;$('view').textContent=eye?'CHASE VIEW  V':'EYE VIEW  V';sound(520);$('world').focus();}
$('start').onclick=start;$('restart').onclick=start;$('choose').onclick=()=>{if(net){net.leave();return}g=null;paused=false;keys.clear();clearActors();$('hud').hidden=true;$('overlay').hidden=true;$('menu').hidden=false;world.walls.forEach(w=>{w.mesh.material.opacity=1;w.mesh.material.transparent=false});choices()};
const format=t=>{const seconds=Math.ceil(Math.max(0,t));return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
function setPause(value){if(!g||g.phase==='finished')return;paused=value;keys.clear();drag=null;$('overlay').hidden=!value;if(value){$('overline').textContent='TAKE A BREATHER';$('resultTitle').textContent='PAUSED';$('resultText').textContent='Your hideout will be right here.';$('results').replaceChildren();$('resume').hidden=false}}$('pause').onclick=()=>setPause(true);$('resume').onclick=()=>{setPause(false);$('world').focus()};
function result(){if(role==='hider'&&g.result.win)coinRun.once('survive');paused=false;keys.clear();$('overline').textContent=g.result.win?'NICELY PLAYED':'ONE MORE ROUND?';$('resultTitle').textContent=g.result.win?(role==='hider'?'YOU STAYED HIDDEN!':'EVERYONE FOUND!'):(role==='hider'?'YOU WERE FOUND!':'TIME’S UP!');$('resultText').textContent=role==='hider'?(g.result.win?'The seeker ran out of time. Your hiding skills won!':'Try a different spot, and watch out for the seeker when you move.'):(g.result.win?'You searched every corner and found all five hiders.':'You found '+g.found+' of five hiders. Try your radar ping and check the yellow spots.');$('results').innerHTML=`<div><b>${g.found} / 5</b><small>HIDERS FOUND</small></div><div><b>${format(g.elapsed)}</b><small>SEEKING TIME</small></div>`;$('resume').hidden=true;$('overlay').hidden=false;sound(g.result.win?660:230,.35);}
function action(){if(g&&!paused){if(net){net.event('interact');return}interact(g);sound(360,.1)}}$('interact').onclick=action;$('ping').onclick=()=>{if(net){net.event('ping');return}if(g&&!paused&&ping(g))sound(850,.22)};$('ready').onclick=()=>{if(!net&&g&&!paused)startSeeking(g)};
function switchView(){eye=!eye;$('view').textContent=eye?'CHASE VIEW  V':'EYE VIEW  V';camPitch=eye?0:.12}$('view').onclick=switchView;
window.addEventListener('keydown',e=>{if($('menu').hidden&&!e.repeat){if(e.code==='Escape'){setPause(!paused);e.preventDefault()}if(e.code==='KeyE'){action();e.preventDefault()}if(e.code==='KeyQ')$('ping').click();if(e.code==='KeyV')switchView()}if(g&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(g)keys.add(e.code)});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();setPause(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});
for(const b of document.querySelectorAll('[data-hold]')){const key=b.dataset.hold;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key)});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>keys.delete(key))}
$('world').tabIndex=0;$('world').addEventListener('contextmenu',e=>e.preventDefault());$('world').addEventListener('pointerdown',e=>{if(g&&!paused){drag={x:e.clientX,y:e.clientY,id:e.pointerId};$('world').setPointerCapture(e.pointerId)}});$('world').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;camYaw-=(e.clientX-drag.x)*.005;camPitch=Math.max(-.55,Math.min(.9,camPitch+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY});$('world').addEventListener('pointerup',()=>drag=null);$('world').addEventListener('pointercancel',()=>drag=null);$('world').addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(4,Math.min(13,zoom+e.deltaY*.01))},{passive:false});
function input(){const right=Number(keys.has('KeyD')||keys.has('ArrowRight')||keys.has('right'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')||keys.has('left')),forward=Number(keys.has('KeyW')||keys.has('ArrowUp')||keys.has('up'))-Number(keys.has('KeyS')||keys.has('ArrowDown')||keys.has('down'));return {x:right*Math.cos(camYaw)-forward*Math.sin(camYaw),z:-right*Math.sin(camYaw)-forward*Math.cos(camYaw),sprint:keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('sprint')}}
const v=new THREE.Vector3(),target=new THREE.Vector3();
function updateCamera(dt){
 const user=g?.actors[0];
 world.setFloor?.(user,eye);
 if(!g){
  menuTime+=dt;
  const yaw=.58+Math.sin(menuTime*.05)*.1;
  camera.position.set(Math.sin(yaw)*44,36,Math.cos(yaw)*44);
  camera.lookAt(innerWidth>700?-8:0,MAPS[mapIndex].stairs?1.9:0,0);
  camera.fov=52;camera.updateProjectionMatrix();
  for(const wall of world.walls){
   wall.mesh.material.opacity=1;wall.mesh.material.transparent=false;wall.mesh.material.depthWrite=true;
   wall.trim?.forEach(object=>{object.visible=true;});
  }
  return;
 }
 const a=user,base=actorHeight(a),floor=floorOf(a),house=!!g.map.stairs;
 const hiding=g.map.spots.find(spot=>spot.id===a.hidden),peek=hiding?.peek;
 camera.fov=eye?74:55;camera.updateProjectionMatrix();
 if(eye&&(a.hidden===null||house)){
  const x=peek?.x??a.x,z=peek?.z??a.z,y=base+(peek?.y??(hiding?1.05:1.74));
  camera.position.set(x,y,z);
  target.set(x-Math.sin(camYaw)*8*Math.cos(camPitch),y-Math.sin(camPitch)*8,z-Math.cos(camYaw)*8*Math.cos(camPitch));
  camera.lookAt(target);
 }else{
  target.set(a.x,base+1,a.z);
  v.set(a.x+Math.sin(camYaw)*zoom,base+(house?4.55:5.7)+camPitch*5,a.z+Math.cos(camYaw)*zoom);
  camera.position.lerp(v,1-Math.exp(-dt*12));
  camera.lookAt(target);
 }
 for(const w of world.walls){
  const blocked=!eye&&floorOf(w.rect)===floor&&!visible({obstacles:[w.rect]},a,{x:camera.position.x,z:camera.position.z,floor});
  const opacity=blocked?.2:1;
  const mat=w.mesh.material;mat.transparent=opacity<1;mat.opacity=opacity;mat.depthWrite=opacity===1;
  w.trim?.forEach(object=>{object.visible=!blocked;});
 }
}
function updateModels(t){world.sign.visible=!g;if(!g)return;const user=g.actors[0];g.actors.forEach((a,i)=>{const m=avatars[i];m.position.set(a.x,actorHeight(a),a.z);m.rotation.y=a.yaw;m.visible=(!g.map.stairs||Math.abs(actorHeight(a)-actorHeight(user))<FLOOR_RISE*.65)&&!a.found&&a.hidden===null&&!(i===0&&eye)&&!(role==='seeker'&&g.phase==='hide'&&i!==0);if(role==='seeker'&&i!==0&&!visible(g.map,user,a))m.visible=false;if(i>=2||!animateGameEmote(m,i===0?'you':'friend',m.visible))m.userData.animate(t,a.moving&&!paused);const tag=tagNodes[i];tag.hidden=!m.visible||distance(a,user)>18||!visible(g.map,user,a);if(!tag.hidden){v.set(a.x,actorHeight(a)+2.8,a.z).project(camera);tag.hidden=v.z<0||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;tag.style.left=(v.x*.5+.5)*innerWidth+'px';tag.style.top=(-v.y*.5+.5)*innerHeight+'px'}});const s=nearestSpot(g);world.spotModels.forEach(o=>{const active=s?.id===o.spot.id;o.ring.material.opacity=active?.95:.45;o.ring.scale.setScalar(active?1.15+Math.sin(t*5)*.05:1);o.badge.visible=floorOf(user)===floorOf(o.spot)&&distance(user,o.spot)<10});}
const mapCtx=$('minimap').getContext('2d');
function minimap(){
 const c=mapCtx,size=180,half=g.map.size/2,scale=size/g.map.size,user=g.actors[0];
 const takingStairs=floorOf(user)===STAIR_FLOOR;
 const floor=takingStairs?Number(actorHeight(user)>=FLOOR_RISE/2):floorOf(user);
 const roomNode=$('houseRoom');
 roomNode.hidden=!g.map.stairs;
 if(g.map.rooms){
  const room=g.map.rooms.find(r=>r.floor===floor&&Math.abs(user.x-r.x)<r.w/2&&Math.abs(user.z-r.z)<r.d/2);
  const name=takingStairs?'Between floors':room?.label||'Hallway';
  if(roomNode.textContent!==name)roomNode.textContent=name;
 }
 const xy=a=>({x:(a.x+half)*scale,y:(a.z+half)*scale});
 const rectangle=o=>c.fillRect((o.x-o.w/2+half)*scale,(o.z-o.d/2+half)*scale,o.w*scale,o.d*scale);
 c.fillStyle='#d6d6bb';c.fillRect(0,0,size,size);
 for(const room of g.map.rooms||[])if(room.floor===floor){
  c.fillStyle='#'+room.tint.toString(16).padStart(6,'0');rectangle(room);
 }
 for(const o of g.map.obstacles)if(floorOf(o)===floor){
  c.fillStyle=o.kind==='wall'?'#778985':o.kind==='stairwell'?'#7c6851':'#a8aa8b';rectangle(o);
 }
 if(g.map.stairs){
  const p=xy({x:g.map.stairs.x,z:1});
  c.fillStyle='#fff6df';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText(floor===0?'↑':'↓',p.x,p.y);
 }
 for(const s of g.map.spots)if(floorOf(s)===floor){
  const p=xy(s);c.fillStyle=user.visited.has(s.id)?'#818b7b':'#bd8c37';
  c.beginPath();c.arc(p.x,p.y,2.7,0,Math.PI*2);c.fill();
 }
 for(const a of g.actors){
  if(a.found||(a.id!==0&&floorOf(a)!==floor))continue;
  const p=xy(a);
  if(a.id===0){
   c.save();c.translate(p.x,p.y);c.rotate(-camYaw);c.fillStyle='#24564a';c.strokeStyle='#fffbe8';c.lineWidth=1.5;
   c.beginPath();c.moveTo(0,-6);c.lineTo(-4,4);c.lineTo(4,4);c.closePath();c.fill();c.stroke();c.restore();
  }else if((g.role==='seeker'&&g.pingTime>0)||(a.role==='seeker'&&distance(a,user)<15&&visible(g.map,user,a))){
   c.fillStyle='#bd4f3c';c.beginPath();c.arc(p.x,p.y,g.pingTime>0?4+Math.sin(g.pingTime*12):4,0,Math.PI*2);c.fill();
  }
 }
}
function hud(){if(role==='seeker')coinRun.counter('find',g.found);const a=g.actors[0],s=nearestSpot(g),hidden=a.hidden!==null;let title='',help='';if(g.phase==='hide'){title=role==='seeker'?'THE HIDERS ARE GETTING READY':hidden?'YOU’RE HIDDEN!':'FIND YOUR HIDING SPOT';help=role==='seeker'?'The search starts in a few seconds.':'Yellow circles mark hiding spots. Press E to hide.'}else if(hidden){title='STAY QUIET. STAY HIDDEN.';help='You can peek with the camera. Press E to leave.'}else{title=role==='seeker'?'READY OR NOT… HERE YOU COME!':g.noiseTime>0?'SPRINTING MAKES NOISE!':'KEEP AN EYE OUT FOR THE SEEKER';help=role==='seeker'?'Search the yellow spots. Use a radar ping if you’re stuck.':'Find a yellow hiding spot and press E.'}if(g.noticeTime>0){title=g.notice;if(g.notice!==noticeSound){if(g.notice.includes('FOUND'))sound(300);noticeSound=g.notice}}$('statusText').textContent=title;$('statusHelp').textContent=help;$('timer').textContent=format(g.time);$('phase').textContent=g.phase==='hide'?'HIDING TIME':hidden?'YOU’RE HIDDEN':'SEEKING TIME';$('roleLabel').textContent=role==='hider'?'YOU’RE THE HIDER':'YOU’RE THE SEEKER';$('remaining').textContent=(5-g.found)+' HIDERS LEFT';$('ready').hidden=!!net||g.phase!=='hide'||role==='seeker';$('ping').hidden=role!=='seeker';$('ping').disabled=g.phase!=='seek'||g.pingCooldown>0;$('ping').textContent=g.pingCooldown>0?Math.ceil(g.pingCooldown)+'s':'PING Q';$('radarLabel').textContent=g.pingTime>0?'RADAR ACTIVE':!g.map.stairs?'YOUR MAP':floorOf(a)===STAIR_FLOOR?'STAIRCASE':floorOf(a)===1?'UPSTAIRS':'DOWNSTAIRS';$('interact').disabled=g.phase==='hide'&&role==='seeker';$('interact').textContent=role==='hider'?(hidden?'LEAVE HIDING SPOT  E':s?'HIDE HERE  E':'FIND A HIDING SPOT'):s?'SEARCH HERE  E':'TAG / SEARCH  E';$('actionHelp').textContent=hidden?g.map.spots.find(s=>s.id===a.hidden).label:s?s.label:role==='seeker'?'Get close to a spot or a visible hider.':'Get close to a yellow hiding spot.';$('roster').innerHTML=g.actors.filter(a=>a.role==='hider').map(a=>`<li class="${a.found?'found':''}"><b>${escapeText(a.name)}</b><span>${a.found?'FOUND':a.id===0?(hidden?'HIDDEN':'MOVING'):'HIDING'}</span></li>`).join('');minimap()}
function frame(time){requestAnimationFrame(frame);const dt=Math.min(.1,(time-lastTime)/1000||.016);lastTime=time;net?.frame(time);if(!net&&g&&!paused&&g.phase!=='finished')tick(g,dt,input());updateCamera(dt);updateModels(time/1000);if(g){hud();if(previousPhase!==g.phase){if(g.phase==='seek')sound(600,.3);if(g.phase==='finished')result();previousPhase=g.phase}}if(MAPS[mapIndex].stairs&&time-shadowAt>145){shadowAt=time;renderer.shadowMap.needsUpdate=true;}renderer.render(scene,camera)}requestAnimationFrame(frame);
if(document.modelContext?.registerTool){try{document.modelContext.registerTool({name:'configure_hide_and_seek',description:'Choose the map, role, and difficulty from the Hide and Seek menu. Only available before a round.',inputSchema:{type:'object',properties:{map:{type:'string',enum:MAPS.map(m=>m.name)},role:{type:'string',enum:['hider','seeker']},difficulty:{type:'string',enum:['easy','pro']}},required:['map','role','difficulty'],additionalProperties:false},execute(input){if(g)throw Error('Return to the game menu before changing settings.');mapIndex=MAPS.findIndex(m=>m.name===input.map);role=input.role;difficulty=input.difficulty;loadWorld(mapIndex);choices();return {map:input.map,role,difficulty,cpuPlayers:5,seekSeconds:role==='seeker'&&difficulty==='pro'?(MAPS[mapIndex].stairs?105:75):MAPS[mapIndex].seekTime??100}}})}catch{}}

net=connectMatch({game:'hide-and-seek',input:()=>!paused&&g?.phase!=='finished'?input():{},ready:()=>({role,difficulty,look:readSavedLook()}),onWaiting:data=>{document.querySelector('#menu header>span').textContent='2 FRIENDS · 4 CPU HIDERS';$('seeker').querySelector('small').textContent='Find your friend and four CPU hiders.';$('difficultyHelp').textContent='The inviter chooses the seeker. Everyone gets '+(MAPS[data.track].hideTime??18)+' seconds to hide.';if(mapIndex!==data.track){mapIndex=data.track;loadWorld(mapIndex);choices()}$('maps').querySelectorAll('button').forEach(b=>b.disabled=true);if(data.seat===1){const next=data.players[0].config?.role==='hider'?'seeker':'hider';if(role!==next){role=next;choices()}$('hider').disabled=$('seeker').disabled=true;}},onRoom:data=>{if(!remoteStarted){mapIndex=data.track;role=data.match.role;loadWorld(mapIndex);start(true,data.players.find(p=>!p.you)?.config?.look);remoteStarted=true;}g={...data.match,map:MAPS[data.track]};for(let i=0;i<g.actors.length;i++){g.actors[i].visited=new Set(g.actors[i].visited);tagNodes[i].firstChild.textContent=g.actors[i].name;tagNodes[i].querySelector('small').textContent=g.actors[i].human?'FRIEND · '+g.actors[i].role.toUpperCase():g.actors[i].role.toUpperCase();}if(data.status==='countdown'){$('statusText').textContent='BOTH FRIENDS READY';}if(g.actors[0].found&&g.phase!=='finished'){$('statusText').textContent='YOU WERE FOUND · WATCH THE SEARCH';}$('restart').hidden=true;},onClosed:()=>{paused=true;keys.clear();}});
