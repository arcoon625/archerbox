import {playerName} from '../../avatar/player-name.js'
import {botName,icon} from '../../avatar/bot-names.js'
import {readJoystick} from '../touch-joystick.js?v=sticksize1';
import {WEATHER,rollWeather,normalizeWeather,windLabel} from './weather.js?v=seasons1';
import {makeWeatherScene} from './weather-scene.js?v=venue1';
import {setupSeasonClub} from './season-ui.js?v=levels1';
import {createFrameRecovery} from '../../game-errors.js?v=recovery1';
import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
import {club} from '../ultimate-team/club.js?v=packs2';
const ultimate=new URLSearchParams(location.search).has('ultimate')?club():null;
const footballId=ultimate?'ultimate-team':'touchdown-rush';
let coinRun=createCoinRun(footballId);
import {setupBroadcast} from './broadcast-ui.js?v=twopoint1';
import {playerTraits,traitStrengths,traitWeaknesses,TRAITS_CHECKED} from './traits.js?v=realism2026';
import {athleteProfile} from './athlete-detail.js?v=athletes2';
import {gameRoster} from './classic.js?v=traits1';
import {injuryTraining,isUnavailable} from './injuries.js?v=injuries1';
import {connectMatch} from '../../multiplayer/client.js?v=ultimate1';
let net=null,remoteStarted=false;
import * as THREE from '../../vendor/three.module.js';
import {TEAM_SIZE,PASS_TARGETS,DIFFICULTIES,normalizeDifficulty,RUN_PLAYS,playForKey,createGame,step,action,snap,punt,chooseTry,beginPlaceKick,aimPlaceKick,strikePlaceKick,practicePlaceKicks,kickDistance,selectReceiver,switchDefender,direction,distance,passRead,passSlope,DEFENSIVE_PLAYS,CPU_DEFENSE_CALL_SECONDS,defenseForKey,chooseDefense,canHurdle,hurdle,hurdleHeight,hurdleProgress,hasPassingOption,canBreakTackle,canUseRunnerMove,runnerMove,runnerMoveProgress} from './rules.js?v=shortclock1';
import {OFFENSE_PLAYS,GOAL_LINE_PLAYS,playById,teamPlaybook,recommendedPlays} from './playbook.js?v=goalline1';
import {drawPlayDiagram,playDiagram,playGuideFor} from './play-diagram.js?v=runguide1';
import {makeReplayRecorder,replayAt} from './replay.js?v=catchhands1';
import {approachCatch,catchPresentation,catchTuck,CATCH_SETTLE_SECONDS} from './catch-motion.js?v=divingplays1';
import {GOALPOST,KICK_CLEARANCE,kickVelocity,kickPosition,goalCrossing,kickIsGood} from './kicking.js?v=seasons1';
import {STADIUMS,makeStadium,makePlayer,makeBall,dispose,animateStadium,animatePlayer,celebrationJoints,playerEnvironment} from './scene.js?v=twopoint1';
import {TEAMS,DEFAULT_TEAM_ID,DEFAULT_OPPONENT_ID,findTeams,teamById,rosterNumbers,captainNumber} from './teams.js?v=realism2026';
import {teamRoster,realNumbers,ROSTER_CHECKED} from './rosters.js?v=injuries1';
import {SPECIAL_TEAMS_CHECKED} from './special-teams.js?v=specialists1';
import {CELEBRATIONS,CELEBRATION_DURATION,celebrationById,celebrationPose} from './celebrations.js?v=flex3';
import {readCreations,saveCreations,restoreCreations,allTeams,resolveTeam,rosterForTeam} from './creator-data.js?v=accuracy1';
import {setupCreators} from './creator-ui.js?v=uniformfit1';
import {scoreboardState} from './scoreboard.js?v=twopoint1';
import {coveredVenue,homeVenue} from './nfl-venues.js?v=realvenue1';
import {teamLogoUrl} from './team-branding.js?v=creators1';
import {makeOfficials} from './officials.js?v=refs1';
let creations;try{creations=readCreations(localStorage);}catch{creations=restoreCreations({});}let creators=null,remoteCreations=null;
const creationData=()=>remoteCreations||creations;
const escapeHtml=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=id=>document.getElementById(id),canvas=$('world');
const frameRecovery=createFrameRecovery({onFault:e=>{$('error').dataset.reason=e.message||e.type;$('error').hidden=false;$('error').textContent='Recovering the field… Your saved players and teams are safe.';},onRecovered:()=>{$('error').hidden=true;window.dispatchEvent(new Event('archerbox:game-recovered'));}});
window.addEventListener('error',e=>{if(frameRecovery.fault(e))console.error(e.message,e.error?.stack||'');});
window.addEventListener('archerbox:frame-ok',()=>{if(!graphicsLost)frameRecovery.frameSucceeded();});
let graphicsLost=false,graphicsRecoveryTimer=null;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();graphicsLost=true;frameRecovery.fault({message:'The graphics context is being restored.'});clearTimeout(graphicsRecoveryTimer);graphicsRecoveryTimer=setTimeout(()=>{if(graphicsLost&&window.parent!==window)window.parent.postMessage({type:'archerbox:game-error'},location.origin);},8000);});
canvas.addEventListener('webglcontextrestored',()=>{graphicsLost=false;clearTimeout(graphicsRecoveryTimer);last=performance.now();});
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,350),ambient=new THREE.HemisphereLight(0xe5f1ff,0x536b46,2.2);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xffeed1,3.1),sunOffset=new THREE.Vector3(-28,65,35);
sun.position.copy(sunOffset);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.016;sun.shadow.bias=-.00016;
Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:135});sun.shadow.camera.updateProjectionMatrix();
const bounce=new THREE.DirectionalLight(0xdce9ff,.34);bounce.position.set(18,12,-30);
scene.add(sun,sun.target,bounce);
const officiating=makeOfficials();scene.add(officiating.group);

let shadowRadius=65;
function focusShadows(x,z,radius){
 const step=radius*2/2048;
 sun.target.position.set(Math.round(x/step)*step,0,Math.round(z/step)*step);
 sun.position.copy(sun.target.position).add(sunOffset);
 if(radius===shadowRadius)return;
 shadowRadius=radius;
 Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius});
 sun.shadow.camera.updateProjectionMatrix();
}
let park=0,playerTeam=teamById(DEFAULT_TEAM_ID),cpuTeam=teamById(DEFAULT_OPPONENT_ID),numbers=realNumbers(DEFAULT_TEAM_ID),customNumbers={},renderedOffense=0,difficulty='pro',world,views=[],game=createGame(),state='menu',keys={},touch={x:0,z:0,sprint:false},last=performance.now(),accumulator=0,lastEvent='',audio,cameraMode=0;let poseTime=0;
const weatherScene=makeWeatherScene(scene,renderer,ambient,sun,bounce);
let seasonClub=null,seasonFixtureId=null,seasonSaveTime=0;
let favoriteCelebration='spike',celebration=null,resumeState='playing';
let homeSide=0,netHomeId=null,tourView='field';
const VENUE_LIGHTING=[{name:'Day Game',tag:'DAYLIGHT'},{name:'Night Game',tag:'UNDER THE LIGHTS'},{name:'Afternoon',tag:'SOFTER LIGHT'}];
const homeTeamIndex=()=>netHomeId?(playerTeam.id===netHomeId?0:1):homeSide;
const broadcast=setupBroadcast({getGame:()=>game,getTeams:()=>[playerTeam,cpuTeam],getHomeIndex:homeTeamIndex,active:()=>state==='playing'||(state==='celebrating'&&!celebration?.preview)});
let kickDraft=null,lastKickAimSent=0,playSection='picks',playbookKey='',queuedPlay=null;
let playArt=null,playArtKey='';
const replayRecorder=makeReplayRecorder();
let activeReplay=null;
let renderedPersonnel=-1;
let studioModel=null,studioYaw=Math.PI+.3,studioZoom=0,studioDrag=null;
function studioPlayers(){const r=selectedRoster(),all=[...r.offense,...r.defense,...['K','P','H','LS','KR','PR'].map(k=>r.specialTeams[k])];return [...new Map(all.map(p=>[p.id,p])).values()];}
function studioAthlete(preserveView=false){
 if(studioModel){scene.remove(studioModel);dispose(studioModel);}
 const p=studioPlayers().find(p=>p.id===$('studioPlayer').value)||studioPlayers()[0],number=p.id===selectedRoster().offense[0].id?numbers[0]:p.number;
 studioModel=makePlayer(playerTeam.color,number,{...playerTeam,playerId:p.id,playerName:p.name,role:p.position,customProfile:p.customProfile,spotlight:true,away:$('studioUniform').value==='away'});studioModel.position.set(0,0,35);scene.add(studioModel);
 const profile=p.customProfile||athleteProfile(p.id,p.position);document.querySelector('#athleteStudio aside>small').textContent=p.created?'Your created player measurements':profile.measured?'2026 roster measurements':'Estimated measurements';$('studioName').textContent=p.name;$('studioPosition').textContent=playerTeam.name+' · '+p.position+' · #'+number;
 $('studioMeasurements').textContent=Math.floor(profile.height/12)+"′ "+profile.height%12+'″  /  '+profile.weight+' LB';if(!preserveView){studioYaw=Math.PI+.3;studioZoom=0;$('studioZoom').value='0';}
}
function openStudio(){if(net)return;broadcast.suspend();keys={};state='studio';$('menu').hidden=true;$('hud').hidden=true;$('overlay').hidden=true;$('athleteStudio').hidden=false;$('studioPlayer').innerHTML=studioPlayers().map(p=>`<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} · ${escapeHtml(p.position)}</option>`).join('');studioAthlete();$('closeStudio').focus();}
function closeStudio(){
 if(studioModel){scene.remove(studioModel);dispose(studioModel);studioModel=null;}
 $('athleteStudio').hidden=true;$('menu').hidden=false;state='menu';
 // Spotlight never changes the match. Restore the existing field and models
 // immediately instead of rebuilding the entire stadium on every close.
 camera.position.set(-2.7,2.8,30.5);camera.lookAt(1.3,1.45,35);camera.updateMatrixWorld();ball.visible=true;updateActors(poseTime);$('openStudio').focus();
}
function renderStudio(time){
 for(const v of views){v.mesh.visible=false;v.tag.hidden=true;}ball.visible=ring.visible=scrimmage.visible=firstDown.visible=false;
 if(!studioModel)return;const pose=$('studioPose').value,height=studioModel.userData.profile.heightYards;
 const t=time%2.6,rig=studioModel.userData,diving=pose==='diveCatch',catching=pose==='catch'||diving,helmetOn=$('studioHelmet').value==='on';
 const arrival=.84,catchAge=t-arrival;
 const armReach=THREE.MathUtils.smoothstep(t,.48,arrival);
 const sideReach=diving?1.45:.72;
 const catchX=sideReach*Math.cos(studioYaw)+.28*Math.sin(studioYaw),catchZ=35-sideReach*Math.sin(studioYaw)+.28*Math.cos(studioYaw);
 const approach=Math.max(0,-catchAge)*2.9;
 const receiving=catching&&catchAge<CATCH_SETTLE_SECONDS?{
  x:catchX+Math.cos(studioYaw)*approach,y:height*(diving?.38:.85)+approach*.15,z:catchZ-Math.sin(studioYaw)*approach,
  reach:armReach,look:THREE.MathUtils.smoothstep(t,.31,.65),secured:catchAge>=0,age:catchAge,tuck:catchTuck(catchAge),
  dive:diving?THREE.MathUtils.smoothstep(t,.55,arrival)*(1-THREE.MathUtils.smoothstep(catchAge,.38,.80)):0
 }:null;
 rig.helmetRig.visible=helmetOn;rig.hairRig.visible=!helmetOn;
 studioModel.position.set(0,0,35);studioModel.rotation.set(0,studioYaw,0,'YXZ');
 animatePlayer(studioModel,{id:0,moving:pose==='run'?7.5:catching?2.7:0,role:rig.role},time,{
  quarterback:pose==='throw',carrier:pose==='throw'||catching&&catchAge>=0,
  throwTime:pose==='throw'&&t<.62?t:undefined,
  receive:receiving?.look>0||receiving?.reach>0?receiving:null,
  runnerMove:diving&&catchAge>=0&&catchAge<.84?{kind:'catchDive',progress:catchAge/.84}:null,
  tackle:pose==='tackle'?{time:Math.max(0,t-.45),side:1,role:'tackler'}:null
 });
 if(catching){
  ball.visible=true;
  if(catchAge<0)ball.position.set(receiving.x,receiving.y,receiving.z);
  else if(receiving)ball.position.copy(rig.catchBall);
  else rig.ballGrip.getWorldPosition(ball.position);
  ball.rotation.set(.28,studioYaw,catchAge<0?t*20:1);
 }else if(pose==='throw'&&t<.205){
  ball.visible=true;studioModel.updateMatrixWorld(true);rig.ballGrip.getWorldPosition(ball.position);
  ball.rotation.set(.3,studioYaw,1);
 }
 const fit=Math.max(1,.78/camera.aspect),z=(3.35*(1-studioZoom)+1.12*studioZoom)*fit,target=height*(.49*(1-studioZoom)+.88*studioZoom)-(innerWidth<800?.35*(1-studioZoom)+.15*studioZoom:0);
 camera.position.set(.14, target+.14,35+z);camera.lookAt(0,target,35);camera.updateMatrixWorld();
}
$('openStudio').onclick=openStudio;$('closeStudio').onclick=closeStudio;$('studioPlayer').onchange=()=>studioAthlete();$('studioUniform').onchange=()=>studioAthlete(true);$('studioZoom').oninput=()=>studioZoom=Number($('studioZoom').value);$('studioLeft').onclick=()=>studioYaw-=.3;$('studioRight').onclick=()=>studioYaw+=.3;
canvas.addEventListener('pointerdown',e=>{if(state!=='studio')return;studioDrag={x:e.clientX,yaw:studioYaw};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(state==='studio'&&studioDrag)studioYaw=studioDrag.yaw+(e.clientX-studioDrag.x)*.009;});canvas.addEventListener('pointerup',()=>studioDrag=null);canvas.addEventListener('pointercancel',()=>studioDrag=null);
window.addEventListener('keydown',e=>{if(state!=='studio')return;if(e.code==='Escape'){e.preventDefault();closeStudio();}if(!['INPUT','SELECT'].includes(e.target.tagName)&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){e.preventDefault();studioYaw+=e.code==='ArrowLeft'?-.15:.15;}});
function openStadiumTour(){if(net)return;broadcast.suspend();keys={};state='stadium';tourView='field';$('menu').hidden=true;$('hud').hidden=true;$('stadiumTour').hidden=false;const home=[playerTeam,cpuTeam][homeTeamIndex()],bowl=world.userData.bowl.userData;const venue=bowl.venue;$('tourEyebrow').textContent='2026 / '+(venue?.city||STADIUMS[park].name).toUpperCase();$('tourTitle').textContent=(venue?.name||home.shortName+' Home Field').toUpperCase();$('tourCrowd').textContent='95% HOME CROWD · '+bowl.homeFanCount.toLocaleString()+' '+home.shortName+' fans';setTourView('field');$('closeStadiumTour').focus();}
function closeStadiumTour(){$('stadiumTour').hidden=true;state='menu';$('menu').hidden=false;camera.position.set(-2.7,2.8,30.5);camera.lookAt(1.3,1.45,35);camera.updateMatrixWorld();ball.visible=true;updateActors(poseTime);$('openStadiumTour').focus();}
function setTourView(view){tourView=view;$('stadiumTour').querySelectorAll('[data-tour]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tour===view));$('tourCaption').textContent={field:world.userData.venue?.detail.toUpperCase()||'TIERED SEATING · LIVE RIBBON BOARDS · HOME FIELD',scoreboard:'LIVE SCORE · GAME CLOCK · POSSESSION · DOWN & DISTANCE',crowd:'95% HOME SUPPORT · TEAM LOGO SHIRTS · 5% VISITING FANS',sidelines:'TEAM BENCHES · SIDELINE CREW · BLUE MEDICAL TENTS'}[view];renderStadiumTour();}
function renderStadiumTour(){
 for(const v of views){v.mesh.visible=false;v.tag.hidden=true;}ball.visible=ring.visible=scrimmage.visible=firstDown.visible=false;
 const venue=world.userData.venue,structure=venue?.structure,narrow=camera.aspect<.85;
 if(tourView==='field'){
  if(coveredVenue(venue)){
   if(narrow)camera.position.set(-19,33,89);else camera.position.set(-44,36,82);
   camera.lookAt(0,narrow?10:11,-14);
  }else{
   if(narrow)camera.position.set(0,92,111);else camera.position.set(-44,43,82);
   camera.lookAt(1,1,-7);
  }
 }else if(tourView==='scoreboard'){
  if(structure==='dallas'||structure==='sofi'||structure==='petals'){
   camera.position.set(narrow?-39:-49,24,structure==='petals'?34:40);
   camera.lookAt(0,34,0);
  }else{
   const side=structure==='pirate'?-1:1;
   camera.position.set(-3,24,side*(-94+Math.max(39,40/camera.aspect)));
   camera.lookAt(0,31,-94*side);
  }
 }else if(tourView==='sidelines'){
  const fit=Math.max(1,.95/camera.aspect);camera.position.set(-36+15*fit,4.8*fit,17+6*fit);camera.lookAt(-36,1.05,16);
 }else{
  camera.position.set(-37,7.3,-18);camera.lookAt(-49,7.3,-19);
 }
 camera.updateMatrixWorld();
}
$('openStadiumTour').onclick=openStadiumTour;$('closeStadiumTour').onclick=closeStadiumTour;$('stadiumTour').querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>setTourView(b.dataset.tour));window.addEventListener('keydown',e=>{if(state==='stadium'&&e.code==='Escape'){e.preventDefault();closeStadiumTour();}});
let classicHill=false,playerTraitsEnabled=true,selectedTrait=0,renderedTraitKey='';
try{playerTraitsEnabled=localStorage.getItem('archerbox-football-traits-v1')!=='off';}catch{}
const numberKey=(id=playerTeam.id)=>id+(classicHill&&id==='miami-dolphins'?':classic-hill':'');
const selectedRoster=()=>{const r=rosterForTeam(playerTeam,creationData(),classicHill);return ultimate?ultimate.roster(r):r};
let injuries=true,medicalKey='',noticeId=0,noticeUntil=0;
try{injuries=localStorage.getItem('archerbox-football-injuries-v1')!=='off';}catch{}
const reducedCrowdMotion=matchMedia('(prefers-reduced-motion: reduce)');
const CELEBRATION_KEY='archerbox-football-celebration-v1';
try{favoriteCelebration=celebrationById(localStorage.getItem(CELEBRATION_KEY)).id}catch{}
const CUSTOM_KEY=ultimate?'archerbox-ultimate-settings':'archerbox-football-customization-v1';
try{const saved=JSON.parse(localStorage.getItem(CUSTOM_KEY)||'{}');difficulty=normalizeDifficulty(saved.difficulty);homeSide=saved.homeSide===1?1:0;playerTeam=resolveTeam(saved.team,creations)||playerTeam;cpuTeam=resolveTeam(saved.opponent,creations)||cpuTeam;if(cpuTeam.id===playerTeam.id)cpuTeam=TEAMS.find(t=>t.id!==playerTeam.id);classicHill=playerTeam.id==='miami-dolphins'&&saved.classicHill===true;if(saved.customNumbers){for(const [id,values] of Object.entries(saved.customNumbers))if(resolveTeam(id.split(':')[0],creations))customNumbers[id]=rosterNumbers(values)}else if(saved.numbers)customNumbers[playerTeam.id]=rosterNumbers(saved.numbers);numbers=customNumbers[numberKey()]||selectedRoster().offense.map(p=>p.number)}catch{}
function saveCustom(){try{localStorage.setItem(CUSTOM_KEY,JSON.stringify({team:playerTeam.id,opponent:cpuTeam.id,homeSide,customNumbers,classicHill,difficulty}))}catch{}}
function assignNumbers(){game.offenseNumbers[0]=numbers.slice();if(game.offense===0)game.actors.slice(0,TEAM_SIZE).forEach((a,i)=>a.jerseyNumber=numbers[i])}
function newMatch(weather={kind:'clear'}){closeReplay(false);updatePlayArt(null);replayRecorder.reset();$('replayButton').hidden=true;playSection='picks';playbookKey='';queuedPlay=null;medicalKey='';noticeId=0;noticeUntil=0;$('injuryPanel').hidden=true;$('injuryNotice').hidden=true;$('injuryToggle').setAttribute('aria-expanded','false');game=createGame(difficulty,{teamIds:[playerTeam.id,cpuTeam.id],teamNames:[playerTeam.name,cpuTeam.name],teamRosters:[selectedRoster(),rosterForTeam(cpuTeam,creationData())],offenseNumbers:[numbers.slice(),null],injuries,weather,playerTraits:playerTraitsEnabled})}
function selectTeam(t){playerTeam=t;if(t.id!=='miami-dolphins')classicHill=false;numbers=customNumbers[numberKey()]?.slice()||selectedRoster().offense.map(p=>p.number);selectedTrait=0;}
const ball=makeBall();scene.add(ball);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.82,.075,8,40),new THREE.MeshBasicMaterial({color:0xf7d268}));ring.rotation.x=-Math.PI/2;scene.add(ring);
const marker=(color)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(53.3,.04,.42),new THREE.MeshBasicMaterial({color,toneMapped:false}));m.position.y=.12;scene.add(m);return m};const scrimmage=marker(0x39aef3),firstDown=marker(0xffce34);
const kickGuide=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xbdf167,transparent:true,opacity:.75}));kickGuide.visible=false;scene.add(kickGuide);
function menu(){
 creators?.refresh();traitsMenu();
 $('traitChoices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.traits==='on')===playerTraitsEnabled));
 $('injuryChoices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.injuries==='on')===injuries));
 celebrationMenu();
 const matchup=[playerTeam,cpuTeam],home=matchup[homeTeamIndex()],away=matchup[1-homeTeamIndex()],venue=homeVenue(home);
 $('stadiumOptionLabel').textContent=venue?'STADIUM LIGHTING':'CHOOSE YOUR STADIUM';
 $('stadiums').innerHTML=(venue?VENUE_LIGHTING:STADIUMS).map((a,i)=>`<button class="choice ${park===i?'active':''}" data-park="${i}" aria-pressed="${park===i}"${net?' disabled':''}><strong>${a.name}</strong><small>${a.tag}</small></button>`).join('');$('stadiums').querySelectorAll('button').forEach(b=>b.onclick=()=>{park=+b.dataset.park;load()});
 $('selectedTeam').style.setProperty('--team',playerTeam.css);$('selectedTeam').style.setProperty('--trim',playerTeam.accentCss);$('selectedMark').textContent=playerTeam.mark;$('selectedName').textContent=playerTeam.name;$('selectedConference').textContent=playerTeam.conference+' · '+(homeTeamIndex()===0?'HOME':'AWAY')+(playerTeam.custom?' · YOUR CUSTOM CLUB':' · 32 NFL TEAMS');
 $('opponent').innerHTML=allTeams(creationData()).filter(t=>t.id!==playerTeam.id).map(t=>`<option value="${t.id}" ${t.id===cpuTeam.id?'selected':''}>${escapeHtml(t.name)}</option>`).join('');$('jerseyNumber').value=numbers[0];$('jerseyNumber').setCustomValidity('');jerseyPreview();$('matchup').textContent=away.shortName.toUpperCase()+' AT '+home.shortName.toUpperCase();
 $('homeTeam').innerHTML=matchup.map((t,i)=>`<option value="${i}" ${i===homeTeamIndex()?'selected':''}>${escapeHtml(t.name)}${i===0?' · YOU':' · '+(net?'FRIEND':'CPU')}</option>`).join('');$('homeCrowdNote').textContent=net&&$('homeTeam').disabled?'The inviting friend chooses the home stadium.':(venue?venue.name+' · '+venue.city+'. ':'')+'95% of the fans support the '+home.shortName+'.';$('homeWelcome').textContent=homeTeamIndex()===0?'WELCOME TO YOUR HOME FIELD':'ON THE ROAD · VISITING THE '+home.shortName.toUpperCase();
 renderDifficultyOptions();$('stadiumName').textContent=(venue?.name||STADIUMS[park].name).toUpperCase();
}
function renderDifficultyOptions(){
 const guest=net?.room?.seat===1;
 const locked=guest||net?.room?.players.find(p=>p.you)?.ready===true;
 const list=$('difficulties'),note=$('difficultyNote');
 if(!list.childElementCount){
  list.innerHTML=Object.entries(DIFFICULTIES).map(([id,level])=>
   `<button type="button" class="choice" data-difficulty="${id}"><strong>${level.name}</strong><small>${level.detail}</small></button>`
  ).join('');
  for(const button of list.children)button.onclick=()=>{
   difficulty=normalizeDifficulty(button.dataset.difficulty);
   if(!net)saveCustom();
   renderDifficultyOptions();
  };
 }
 for(const option of list.children){
  const active=option.dataset.difficulty===difficulty;
  option.classList.toggle('active',active);
  option.setAttribute('aria-pressed',String(active));
  option.disabled=locked;
 }
 note.hidden=!guest;
 note.textContent=guest?'The friend who sent the invite chooses the difficulty.':'';
}
function traitsMenu(){
 const key=playerTeam.id+'|'+classicHill+'|'+selectedTrait;if(key===renderedTraitKey)return;renderedTraitKey=key;
 $('classicChoice').hidden=playerTeam.id!=='miami-dolphins';$('classicHill').checked=classicHill;$('classicNote').hidden=!classicHill;
 const roster=selectedRoster(),players=[...roster.offense,...roster.defense];selectedTrait=Math.min(selectedTrait,players.length-1);
 $('traitPlayers').innerHTML=players.map((p,i)=>`<button type="button" data-trait-player="${i}" aria-pressed="${selectedTrait===i}">${escapeHtml(p.shortName)} <small>${p.position}</small></button>`).join('');
 $('traitPlayers').querySelectorAll('button').forEach(b=>b.onclick=()=>{selectedTrait=Number(b.dataset.traitPlayer);traitsMenu();});
 const p=players[selectedTrait],r=p.customTraits||playerTraits(p.id,p.position),keys=p.position==='QB'?['accuracy','speed','finish']:['WR','TE','RB'].includes(p.position)?['speed','hands','finish']:['speed','tackle'];
 const strengths=traitStrengths(r).filter(n=>keys.includes(n.toLowerCase())||n==='Tackling'&&keys.includes('tackle')),weaknesses=traitWeaknesses(r).filter(n=>keys.includes(n.toLowerCase())||n==='Tackling'&&keys.includes('tackle'));
 $('traitCard').innerHTML=`<header><div><small>${p.classic?'CLASSIC GUEST · ':''}${escapeHtml(p.position)} · #${p.number}</small><h3>${escapeHtml(p.name)}</h3></div><span>${r.custom?'CREATED':r.scouted?'SCOUTED':'BALANCED'}</span></header><div class="traitMeters">${keys.map(k=>`<div data-level="${r[k]>=84?'strong':r[k]<70?'weak':'normal'}"><label>${k==='tackle'?'TACKLING':k.toUpperCase()} <b>${r[k]}</b></label><meter min="0" max="99" value="${r[k]}" aria-label="${k} ${r[k]} out of 99"></meter></div>`).join('')}</div><p class="traitPlus">${strengths.length?'STRENGTHS · '+strengths.join(' / '):'Balanced core abilities'}</p>${weaknesses.length?`<p class="traitMinus">WATCH FOR · ${weaknesses.join(' / ')}</p>`:''}<ul>${r.notes.map(n=>`<li>${escapeHtml(n)}</li>`).join('')}</ul>${r.source?`<a target="_blank" rel="noopener noreferrer" href="${escapeHtml(r.source)}">Stats source ↗</a>`:''}${r.speedSource?`<a target="_blank" rel="noopener noreferrer" href="${escapeHtml(r.speedSource)}">Speed source ↗</a>`:''}<small>${r.custom?'Your created athlete. Custom game abilities.':'Checked '+TRAITS_CHECKED+'. Ratings are game estimates.'}</small>`;
}
$('classicHill').onchange=()=>{classicHill=$('classicHill').checked;numbers=customNumbers[numberKey()]?.slice()||selectedRoster().offense.map(p=>p.number);saveCustom();load();};
$('tryHill').onclick=()=>{classicHill=true;selectTeam(teamById('miami-dolphins'));if(cpuTeam.id===playerTeam.id)cpuTeam=teamById(DEFAULT_OPPONENT_ID);selectedTrait=1;saveCustom();load();$('traitsRoster').open=true;};
$('traitChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>{playerTraitsEnabled=b.dataset.traits==='on';try{localStorage.setItem('archerbox-football-traits-v1',playerTraitsEnabled?'on':'off');}catch{}menu();});
function teamPicker(){const q=$('teamSearch').value.trim().toLowerCase(),choices=allTeams(creationData()).filter(t=>(t.name+' '+t.mark+' '+t.conference).toLowerCase().includes(q));$('teamCount').textContent=choices.length+(choices.length===1?' team':' teams');$('teamChoices').innerHTML=choices.map(t=>`<button type="button" class="teamChoice ${playerTeam.id===t.id?'active':''}" style="--team:${t.css};--trim:${t.accentCss}" data-team="${t.id}" aria-label="Choose ${escapeHtml(t.name)}" aria-pressed="${playerTeam.id===t.id}"><i>${t.mark}</i><span><b>${escapeHtml(t.shortName)}</b><small>${escapeHtml(t.name.slice(0,-t.shortName.length).trim())} · ${t.conference}</small></span></button>`).join('');$('noTeams').hidden=choices.length>0;$('teamChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>{selectTeam(resolveTeam(b.dataset.team,creationData()));if(cpuTeam.id===playerTeam.id)cpuTeam=teamById(DEFAULT_OPPONENT_ID);if(cpuTeam.id===playerTeam.id)cpuTeam=teamById(DEFAULT_TEAM_ID);saveCustom();load();$('teamDialog').close()})}
$('changeTeam').onclick=()=>{$('teamSearch').value='';teamPicker();$('teamDialog').showModal();$('teamSearch').focus()};$('closeTeams').onclick=()=>$('teamDialog').close();$('teamSearch').oninput=teamPicker;
const rivalIcon=icon(16);
function makeActorView(a,withTag){
 const team=a.team===0?playerTeam:cpuTeam;
 const mesh=makePlayer(team.color,a.jerseyNumber,{...team,playerId:a.playerId,playerName:a.name,role:a.role,customProfile:a.customProfile,away:a.team!==homeTeamIndex()});
 const tag=withTag?document.createElement('div'):null;
 if(tag){tag.className='nameTag';tag.textContent=a.name;$('nameTags').append(tag);}
 scene.add(mesh);
 return {mesh,tag};
}
function releaseActorView({mesh,tag}){scene.remove(mesh);dispose(mesh);tag?.remove();}
function actors(){
 renderedOffense=game.offense;renderedPersonnel=game.personnelVersion;
 views.forEach(releaseActorView);views=game.actors.map(a=>makeActorView(a,true));
 if(activeReplay)for(const {mesh,tag} of views){mesh.visible=false;tag.hidden=true;}
 else updateActors(0);
}
function load(){broadcast.reset(game);clearCelebration();if(world){scene.remove(world);dispose(world)}newMatch();world=makeStadium(park,[playerTeam,cpuTeam],homeTeamIndex(),game.teamRosters);scene.add(world);sunOffset.set(...[[-28,65,35],[-43,54,24],[-32,59,39]][park]);scene.environment?.dispose();scene.environment=playerEnvironment(STADIUMS[park].sky);actors();officiating.update(game,poseTime,0,{reset:true});menu();camera.position.set(-2.7,2.8,30.5);camera.lookAt(1.3,1.45,35);camera.updateMatrixWorld();state='menu';weatherScene.update(game.weather,poseTime,camera,park,{active:false});renderer.render(scene,camera);}
function jerseyPreview(){const mock=$('jerseyMock');mock.style.setProperty('--team',playerTeam.css);mock.style.setProperty('--trim',playerTeam.accentCss);mock.style.setProperty('--number',playerTeam.numberColor);$('jerseyTeam').textContent=playerTeam.shortName.toUpperCase();$('jerseyPrint').textContent=numbers[0];$('quarterbackName').textContent=selectedRoster().offense[0].name+' · QB';$('realNumbers').textContent=playerTeam.custom?'RESET NUMBERS ↺':'USE REAL NUMBERS ↺';$('rosterStamp').textContent=playerTeam.custom?'Your club · fictional roster':selectedRoster().offense.some(p=>p.created)?'2026 NFL roster + your created players':'2026 NFL player names · checked '+ROSTER_CHECKED;
 const s=selectedRoster().specialTeams;$('specialTeamsList').innerHTML=[['K','Kicker'],['P','Punter'],['H','Holder'],['LS','Long snapper'],['KR','Kick returner'],['PR','Punt returner']].map(([role,label])=>`<div><small>${label}</small><b>${escapeHtml(s[role].name)} <em>#${s[role].number}</em></b></div>`).join('');$('specialTeamsStamp').textContent=playerTeam.custom?'Your club specialists':'Listed specialists · checked '+SPECIAL_TEAMS_CHECKED;$('specialTeamsSource').hidden=!s.sourcePage;if(s.sourcePage)$('specialTeamsSource').href=s.sourcePage;
}
function updateCaptain(){if(state!=='menu')return;try{numbers=captainNumber(numbers,$('jerseyNumber').value);customNumbers[numberKey()]=numbers.slice();$('jerseyNumber').setCustomValidity('');assignNumbers();actors();jerseyPreview();saveCustom()}catch(e){$('jerseyNumber').setCustomValidity(e.message)}}
$('homeTeam').onchange=()=>{if(net&&$('homeTeam').disabled)return;homeSide=Number($('homeTeam').value)===1?1:0;saveCustom();load();};
$('jerseyNumber').oninput=updateCaptain;$('jerseyNumber').onchange=()=>{updateCaptain();$('jerseyNumber').reportValidity()};$('opponent').onchange=()=>{const t=resolveTeam($('opponent').value,creationData());if(t&&t.id!==playerTeam.id){cpuTeam=t;saveCustom();load()}};
$('editRoster').onclick=()=>{$('rosterError').textContent='';$('rosterRows').innerHTML=game.actors.slice(0,TEAM_SIZE).map((a,i)=>`<label><span>${escapeHtml(a.name)}<small>${a.position}</small></span><input type="number" min="0" max="99" step="1" required value="${numbers[i]}" aria-label="${escapeHtml(a.name)} jersey number" data-roster="${i}"></label>`).join('');$('rosterTitle').textContent=playerTeam.shortName+' offense';$('rosterDialog').showModal()};$('closeRoster').onclick=()=>$('rosterDialog').close();$('rosterForm').onsubmit=e=>{e.preventDefault();try{numbers=rosterNumbers([...$('rosterRows').querySelectorAll('input')].map(el=>el.value));customNumbers[numberKey()]=numbers.slice();assignNumbers();actors();menu();saveCustom();$('rosterDialog').close()}catch(error){$('rosterError').textContent=error.message}};
$('realNumbers').onclick=()=>{delete customNumbers[numberKey()];numbers=selectedRoster().offense.map(p=>p.number);assignNumbers();actors();menu();saveCustom()};
function sound(frequency,duration=.08){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';osc.frequency.value=frequency;gain.gain.setValueAtTime(.035,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)}catch{}}
function resetInput(){keys={};touch={x:0,z:0,sprint:false};$('stickKnob').style.transform=''}
function start(local=false,options={}){if(net&&!local){net.ready();return}clearCelebration();if(!$('jerseyNumber').reportValidity())return;ultimate?.begin();seasonFixtureId=options.fixtureId||null;newMatch(options.weather||rollWeather());if(options.snapshot){game=options.snapshot;game.teamIds??=[playerTeam.id,cpuTeam.id];game.weather=normalizeWeather(game.weather);renderedPersonnel=-1;}$('restart').hidden=!!seasonFixtureId||!!net;$('seasonReturn').hidden=!seasonFixtureId;game.weatherPractice=options.practice===true;coinRun=createCoinRun(footballId,seasonFixtureId?{room:'season:'+seasonFixtureId}:{});coinRun.begin();actors();state='playing';resetInput();accumulator=0;cameraMode=0;poseTime=0;officiating.update(game,poseTime,0,{reset:true});$('cameraView').textContent='BROADCAST V';lastEvent='';$('menu').hidden=true;$('hud').hidden=false;$('overlay').hidden=true;updateActors(0);updateCamera(1,true);hud();saveSeasonGame();broadcast.start(game);sound(420,.12)}
function pause(){if(activeReplay||!['playing','celebrating'].includes(state))return;saveSeasonGame();broadcast.suspend();if(celebration?.preview){endCelebration();return}resumeState=state;state='paused';resetInput();$('overlay').hidden=false;$('overline').textContent='TIME OUT';$('resultTitle').textContent='PAUSED';$('resultText').textContent='Your game clock is paused. Ready for the next big play?';$('stats').replaceChildren();$('resume').textContent='BACK TO THE FIELD ↗'}
function finish(){ultimate?.earn(game,true);if(seasonFixtureId)seasonClub.complete(seasonFixtureId,game);state='finished';updateScorebar();resetInput();$('overlay').hidden=false;$('overline').textContent='FINAL WHISTLE';$('resultTitle').textContent=game.scores[0]>game.scores[1]?playerTeam.shortName.toUpperCase()+' WIN!':'GOOD GAME!';$('resultText').textContent=playerTeam.name+' '+game.scores[0]+' · '+cpuTeam.name+' '+game.scores[1]+'. '+(game.scores[0]>game.scores[1]?'You took it all the way!':'Give your playbook another try.');$('stats').innerHTML=`<div><b>${game.stats.touchdowns}</b>TOUCHDOWNS</div><div><b>${game.stats.passes}/${game.stats.passAttempts||game.stats.passes}</b>COMPLETIONS</div><div><b>${game.stats.tackles}</b>TACKLES</div><div><b>${game.stats.returnTouchdowns||0}</b>RETURN TDS</div><div><b>${game.stats.fieldGoals||0}</b>FIELD GOALS</div><div><b>${game.stats.extraPoints||0}</b>EXTRA POINTS</div><div><b>${game.stats.twoPointConversions||0}/${game.stats.twoPointAttempts||0}</b>TWO-POINT TRIES</div><div><b>${game.stats.incompletions||0}</b>INCOMPLETE PASSES</div><div><b>${game.stats.interceptions||0}</b>INTERCEPTIONS</div><div><b>${game.stats.interceptionsThrown||0}</b>PASSES PICKED OFF</div>`;$('resume').textContent=seasonFixtureId?'VIEW SEASON RESULTS ↗':'PLAY AGAIN ↗';sound(640,.22)}
function updateScorebar(){
 const board=$('scorebar'),teams=[playerTeam,cpuTeam],s=scoreboardState(game,homeTeamIndex());
 const nextPossession=game.phase==='dead'&&!game.twoPointTry&&game.passResult?.kind==='interception';
 const possession=nextPossession?1-game.offense:game.phase==='kick'?game.ball.receivingTeam:game.offense;
 for(const [side,i] of [['away',1-s.homeIndex],['home',s.homeIndex]]){
  const card=$(side+'ScoreTeam'),team=teams[i];
  if(card.dataset.team!==team.id){
   card.dataset.team=team.id;
   card.setAttribute('aria-label',team.name);
   card.style.setProperty('--team-color',team.css);
   card.querySelector('.scoreTeamCode').textContent=team.mark;
   const logo=card.querySelector('img'),src=teamLogoUrl(team);
   logo.hidden=!src;
   if(src)logo.src=src;
  }
  const score=card.querySelector('strong');
  if(score.textContent!==String(s.scores[i]))score.textContent=s.scores[i];
  card.dataset.possession=String(i===possession&&!game.ended);
 }
 const running=state==='playing'&&s.running;
 board.dataset.running=String(running);
 $('clock').textContent=s.clock;
 const status=$('clockStatus');
 status.hidden=!!(game.ended||game.practiceKicks||game.injuryTraining);
 status.textContent=running?'RUNNING':game.overtime?'OVERTIME':'STOPPED';
 $('possession').textContent=game.ended?'FINAL':teams[possession].mark+(nextPossession?' BALL NEXT':' BALL');
 $('down').textContent=s.down+' & '+s.toGo;
 $('yardLine').textContent=s.ballOn==='50'?'MIDFIELD':s.ballOn;
 if(game.placeKick){
  $('down').textContent=game.placeKick.kind==='extraPoint'?'EXTRA POINT':'FIELD GOAL';
  $('yardLine').textContent=game.placeKick.distance+' YD ATTEMPT';
 }else if(game.twoPointTry){
  $('down').textContent='TWO-POINT TRY';
  $('yardLine').textContent=game.twoPointTry==='good'?'+2 POINTS':game.twoPointTry==='failed'?'NO SCORE':'OPP 2';
 }else if(game.pendingTry){
  $('down').textContent='AFTER TOUCHDOWN';
  $('yardLine').textContent='TRY PENDING';
 }else if(game.phase==='kick'){
  $('down').textContent=game.ball.kind==='punt'?'PUNT':'KICKOFF';
  $('yardLine').textContent='IN THE AIR';
 }else if(game.returnPlay){
  const yards=Math.max(0,Math.round((game.actors[game.carrier].z-game.returnPlay.start)*(game.viewDirection??direction(game.offense))));
  $('down').textContent=game.returnPlay.kind==='punt'?'PUNT RETURN':'KICK RETURN';
  $('yardLine').textContent=yards+' RETURN YDS';
 }else if(RUN_PLAYS[game.play]&&['live','dead'].includes(game.phase)){
  const gain=Math.round((game.actors[game.carrier].z-game.line)*(game.viewDirection??direction(game.offense)));
  $('yardLine').textContent=(gain>0?'+':'')+gain+' YDS THIS RUN';
 }
}
function updatePlayArt(guide){
 const key=guide?[guide.play.id,guide.direction,game.line,guide.maxDepth,guide.beginnerRun,guide.live].join(':'):'';
 if(key===playArtKey)return;
 playArtKey=key;
 if(playArt){scene.remove(playArt);dispose(playArt);playArt=null;}
 if(!guide)return;
 const {play,direction,maxDepth,beginnerRun,live}=guide;
 const art=new THREE.Group();
 const materials={
  ball:new THREE.MeshBasicMaterial({color:0xffdb73,toneMapped:false,side:THREE.DoubleSide}),
  route:new THREE.MeshBasicMaterial({color:0xc5f2df,toneMapped:false,side:THREE.DoubleSide})
 };
 for(const {kind,points} of playDiagram(play).actions){
  if(kind!=='ball'&&kind!=='route')continue;
  const width=kind==='ball'?(beginnerRun?.40:.20):.12,material=materials[kind];
  const path=(live?points.slice(1):points).map(([x,depth])=>[x,game.line+direction*Math.min(depth,maxDepth)]);
  let arrow;
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[toX,toZ]=path[i];
   const length=Math.hypot(toX-x,toZ-z);
   if(length<.03)continue;
   const segment=new THREE.Mesh(new THREE.PlaneGeometry(width,length),material);
   segment.rotation.set(-Math.PI/2,0,Math.atan2(toX-x,toZ-z),'YXZ');
   segment.position.set((x+toX)/2,.135,(z+toZ)/2);
   art.add(segment);
   arrow={x:toX,z:toZ,dx:(toX-x)/length,dz:(toZ-z)/length};
  }
  if(!arrow)continue;
  const {x,z,dx,dz}=arrow,y=.14,size=kind==='ball'?(beginnerRun?.82:.52):.35;
  const geometry=new THREE.BufferGeometry().setFromPoints([
   new THREE.Vector3(x+dx*size,y,z+dz*size),
   new THREE.Vector3(x-dz*size*.6,y,z+dx*size*.6),
   new THREE.Vector3(x+dz*size*.6,y,z-dx*size*.6)
  ]);
  art.add(new THREE.Mesh(geometry,material));
 }
 for(const material of Object.values(materials))if(!art.children.some(child=>child.material===material))material.dispose();
 scene.add(art);
 playArt=art;
}
function hud(){if(game&&state==="playing")ultimate?.earn(game);if(game&&!game.practiceKicks&&!game.injuryTraining&&!game.weatherPractice)coinRun.counter('touchdown',game.stats.touchdowns);
 const defending=game.offense!==0,calling=state==='playing'&&game.phase==='ready',passing=hasPassingOption(game);
 const canRunMove=state==='playing'&&!defending&&game.phase==='live'&&!passing;
 const breakReady=canRunMove&&canBreakTackle(game);
 const kicking=!defending&&game.carrier===0&&!game.returnPlay&&game.twoPointTry!=='active'&&(game.phase==='ready'||game.phase==='live'&&passing);
 if(queuedPlay&&(game.phase!=='ready'||defending||!selectedPlay())){
  queuedPlay=null;
  updatePlaySelection();
 }
 const viewingField=calling&&!defending&&queuedPlay?.viewingField===true;
 const conversion=game.twoPointTry==='active';
 const playbook=$('playbook');
 if(conversion&&playbook.dataset.goalLine!=='true')playSection='picks';
 playbook.dataset.goalLine=String(conversion);
 const directionOnField=game.viewDirection??direction(game.offense);
 const guide=state==='playing'?playGuideFor(game,viewingField?selectedPlay():null):null;
 updatePlayArt(guide);
 const help=guide?.beginnerRun&&guide.live?'Follow the gold arrow · SHIFT sprint':'WASD move · SHIFT sprint';
 if($('controlHelp').textContent!==help)$('controlHelp').textContent=help;
 $('playbook').hidden=!calling||viewingField;
 $('changePlay').hidden=!viewingField;
 if(viewingField){
  const label=$('chosenPlayLabel');
  if(label.textContent!==queuedPlay.play.name)label.textContent=queuedPlay.play.name;
 }
 const weather=normalizeWeather(game.weather),forecast=WEATHER[weather.kind];$('weatherBadge').dataset.weather=weather.kind;$('weatherBadge').textContent=(seasonFixtureId?'SEASON · ':'')+(game.weatherPractice?'PRACTICE · ':'')+forecast.icon+' '+forecast.name.toUpperCase()+' · '+(weather.kind==='wind'?windLabel(weather,game.viewDirection??direction(game.offense)):forecast.detail);
 medicalUI();
 if(renderedOffense!==game.offense||renderedPersonnel!==game.personnelVersion)actors();
 updateScorebar();
 updateTryChoice();
 const d=directionOnField,toGoal=Math.max(0,Math.ceil((game.goal-game.line)*d));
 $('event').textContent=game.event;$('detail').textContent=viewingField?(guide?.beginnerRun?'Follow the gold arrow. Press Space or tap Snap Ball.':'Press Space or tap Snap Ball.'):game.detail;const result=game.passResult,showResult=result&&game.phase==='dead'&&!game.twoPointTry&&result.kind!=='complete';$('announcement').dataset.passResult=showResult?(result.kind==='interception'?(result.fromTeam===0?'picked':'interception'):'incomplete'):'';
 $('offensivePlaybook').hidden=defending;
 $('playbook').classList.toggle('teamPlaybook',!defending);
 if(calling&&!defending&&!viewingField)showTeamPlaybook(toGoal);
 $('defensivePlaybook').hidden=!defending;
 if(calling&&defending){
  const selected=game.defenseCalls?.[0]??'man';
  const timing=net?'BEFORE YOUR FRIEND SNAPS':'SNAP IN '+Math.max(0,Math.ceil(CPU_DEFENSE_CALL_SECONDS-game.phaseTime))+'S';
  if($('defenseTiming').textContent!==timing)$('defenseTiming').textContent=timing;
  for(const b of $('defensivePlays').children)b.setAttribute('aria-pressed',b.dataset.defense===selected);
 }$('receivers').hidden=state!=='playing'||game.offense!==0||game.phase!=='live'||!passing;
 const ability=game.actors[game.control].traits||playerTraits(game.actors[game.control].playerId,game.actors[game.control].position);$('controlledTraits').textContent=(game.playerTraits===false?'BALANCED ABILITIES':game.actors[game.control].role==='QB'?'ACCURACY '+ability.accuracy+' · SPEED '+ability.speed:'SPEED '+ability.speed+' · '+(game.offense===0?'FINISH '+ability.finish:'TACKLING '+ability.tackle));
 $('controlledName').textContent='YOU · '+game.actors[game.control].name+' #'+game.actors[game.control].jerseyNumber+' · '+game.actors[game.control].position;$('staminaBar').style.width=game.actors[game.control].stamina+'%';$('action').textContent=game.phase==='ready'?(game.offense===0?'SNAP BALL':net?'GET READY':'START PLAY'):game.offense===1?'TACKLE':passing?'THROW':breakReady?'BREAK TACKLE':'JUKE';$('action').disabled=state!=='playing'||['dead','finished','flight','kick'].includes(game.phase)||(game.phase==='ready'&&(defending&&!!net||!defending&&conversion&&!selectedPlay()));$('action').dataset.breakReady=String(breakReady);
 $('announcement').dataset.breakReady=String(breakReady);
 for(const kind of ['spin','stiffArm','hurdle','dive']){
  $(kind).hidden=!canRunMove;
  $(kind).disabled=kind==='hurdle'?!canHurdle(game):!canUseRunnerMove(game,kind);
 }
 $('switch').hidden=game.offense===0;$('punt').hidden=!kicking;
 $('targets').querySelectorAll('button').forEach(b=>{const a=game.actors[+b.dataset.target];b.classList.toggle('active',a.id===game.selected);b.setAttribute('aria-pressed',a.id===game.selected);const read=passRead(game,a.id);b.dataset.risk=read.risk;b.setAttribute('aria-label','Pass to '+a.name+' · '+read.risk);b.querySelector('strong').textContent=a.shortName;b.querySelector('small').textContent='#'+a.jerseyNumber+' · '+read.risk});
 const read=passRead(game,game.selected);$('passAdvice').textContent=read.pressure>.3?'UNDER PRESSURE · This throw may miss. Find space or release quickly.':game.actors[game.carrier].moving>5?'ON THE RUN · Harder to throw accurately. OPEN receivers are safest.':'OPEN is safest · RISKY throws can be intercepted. Running or pressure can make a pass miss.';
 $('fieldGoal').hidden=!kicking;
 const fg=$('plays').querySelector('[data-play="fieldGoal"] small');if(fg)fg.textContent=kickDistance(game.line,d)+' YARDS · 3 POINTS';updateKickUI();
 if(lastEvent!==game.event){lastEvent=game.event;if(game.event.includes('TOUCHDOWN')){sound(660,.2);setTimeout(()=>sound(880,.18),140)}else if(['CAUGHT!','DIVING CATCH!'].includes(game.event))sound(520,.06);else if(game.event.includes('INTERCEPTED')){sound(180,.18);setTimeout(()=>sound(130,.13),100);}else if(game.event.includes('INCOMPLETE'))sound(200,.1);else if(game.event.includes('GOOD!'))sound(760,.18);}
 scrimmage.position.z=game.line;firstDown.position.z=Math.max(-50,Math.min(50,game.goal));
}
function medicalUI(){
 const m=game.medical;if(!m)return;const events=m.events,active=events.filter(e=>e.status!=='returned');
 $('injuryCount').textContent=m.enabled?active.length:'OFF';
 const key=JSON.stringify([m.revision,m.plays,m.enabled]);
 if(key!==medicalKey){medicalKey=key;$('injuryList').innerHTML=events.length?events.map(e=>{
  const returned=e.status==='returned',out=e.status==='out',left=Math.max(0,e.returnAt-m.plays),status=returned?'BACK IN':out?'OUT FOR GAME':'SITS '+left+' MORE '+(left===1?'PLAY':'PLAYS');
  return `<article class="injuryCard" data-status="${e.status}"><div class="injuryTeam">${escapeHtml(game.teamNames[e.team])}<span>${status}</span></div><h3>${escapeHtml(e.name)} <em>#${e.number}</em></h3><p>${escapeHtml(e.label)} · ${escapeHtml(e.position)}</p><div class="injuryReplacement"><small>${returned?'BACKUP RETURNS TO BENCH':'SUBSTITUTE'}</small><b>${escapeHtml(e.replacement.name)} #${e.replacement.number}</b></div></article>`;
 }).join(''):`<div class="injuryEmpty"><b>${m.enabled?'EVERYONE IS READY':'INJURIES ARE OFF'}</b><p>${m.enabled?'Players who leave the game and their backups appear here.':'Turn them on in the football setup menu.'}</p></div>`;}
 if(m.notice&&m.notice.id!==noticeId){noticeId=m.notice.id;noticeUntil=performance.now()+8000;const n=m.notice;$('injuryNotice').innerHTML=`<small>${n.type==='return'?'BACK ON THE FIELD':'SIDELINE UPDATE'} · ${escapeHtml(game.teamNames[n.team])}</small><b>${escapeHtml(n.name)} #${n.number}</b><span>${n.type==='return'?'Ready to return at the next lineup.':escapeHtml(n.label)+' · '+(n.status==='out'?'Out for game':'Brief absence')}</span>${n.type==='return'?'':`<strong>IN: ${escapeHtml(n.replacement)} #${n.replacementNumber}</strong>`}`;}
 $('injuryNotice').hidden=performance.now()>noticeUntil||!noticeUntil||!$('injuryPanel').hidden||!!celebration;
}
$('injuryChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>{injuries=b.dataset.injuries==='on';try{localStorage.setItem('archerbox-football-injuries-v1',injuries?'on':'off');}catch{}menu();});
$('injuryToggle').onclick=()=>{$('injuryPanel').hidden=!$('injuryPanel').hidden;$('injuryToggle').setAttribute('aria-expanded',!$('injuryPanel').hidden);medicalUI();};
$('closeInjuries').onclick=()=>{$('injuryPanel').hidden=true;$('injuryToggle').setAttribute('aria-expanded','false');$('injuryToggle').focus();};
$('practiceInjury').onclick=()=>{if(net)return;start(true);if(injuryTraining(game)){$('injuryPanel').hidden=false;$('injuryToggle').setAttribute('aria-expanded','true');hud();updateActors(0);}};

const spiralAxis=new THREE.Vector3(0,0,1),flightDirection=new THREE.Vector3(),passOrigin=new THREE.Vector3();
function updateActors(time,match=game,actorViews=views,watchingReplay=false){
 const diveMove=['dive','catchDive'].includes(match.runnerMove?.kind);
 const touchdownDive=!watchingReplay&&celebration&&!celebration.preview&&diveMove&&match.runnerMove.carrier===match.carrier&&runnerMoveProgress(match)!=null&&celebration.elapsed<.5;
 const landingTime=touchdownDive?celebration.elapsed:0;
 const pass=match.ball?.kind==='pass'?match.ball:null,result=match.passResult,receiving=catchPresentation(match,landingTime);
 const sliding=match.phase==='dead'&&match.qbSlide;
 const moveProgress=runnerMoveProgress(match,landingTime);
 const motion=moveProgress==null?null:{...match.runnerMove,progress:moveProgress};
 const carryLeft=motion?.kind==='stiffArm'&&motion.side>0
  ?THREE.MathUtils.smoothstep(moveProgress,0,.18)*(1-THREE.MathUtils.smoothstep(moveProgress,.72,1)):0;
 const wrap=match.phase==='live'?match.finishContact:null;
 const gripSide=wrap?Math.sign(match.actors[wrap.defender].x-match.actors[wrap.carrier].x)||1:1;
 const tackle=match.phase==='dead'&&(watchingReplay||!celebration)?match.tacklePose:null;
 const contactSide=tackle?Math.sign(match.actors[tackle.tackler].x-match.actors[tackle.carrier].x)||1:1;
 match.actors.forEach((a,i)=>{
  const v=actorViews[i],m=v.mesh,hasBall=a.id===match.carrier&&!match.ball;
  const receive=receiving?.id===a.id?receiving:pass?.target===a.id?approachCatch(a,pass):null;
  const slideTime=hasBall&&sliding?match.phaseTime:null;
  const contactRole=a.id===tackle?.carrier?'carrier':a.id===tackle?.tackler?'tackler':null;
  m.visible=watchingReplay||!celebration||touchdownDive||i===celebration.actor;
  const lift=hurdleHeight(a);m.position.set(a.x,lift,a.z);m.rotation.set(0,a.yaw,0,'YXZ');
  animatePlayer(m,a,time,{
   ready:match.phase==='ready',hurdle:hurdleProgress(a),slideTime,blocking:a.blocking!=null||a.blockedBy!=null,carrier:hasBall,
   runnerMove:a.id===motion?.carrier?motion:null,carryLeft,
   stumble:a.id===motion?.defender?motion:null,
   grapple:a.id===wrap?.carrier?{side:gripSide,defender:false}:a.id===wrap?.defender?{side:-gripSide,defender:true}:null,
   quarterback:hasBall&&a.role==='QB'&&!RUN_PLAYS[match.play]&&!match.scramble,
   receive,
   throwTime:pass&&a.id===match.offense*TEAM_SIZE?pass.elapsed:undefined,
   kickTime:match.phase==='kick'&&a.id===match.carrier?match.ball.elapsed:undefined,
   tackle:contactRole?{time:match.phaseTime,side:contactRole==='carrier'?-contactSide:contactSide,role:contactRole}:null
  });
  if(watchingReplay)return;
  const injured=match.phase==='dead'&&isUnavailable(game,a.team,a.playerId);if(injured){const r=v.mesh.userData;v.mesh.position.y=-.30;v.mesh.rotation.x=v.mesh.rotation.z=0;r.upperBody.rotation.x=-.12;r.legs[0].rotation.x=.9;r.knees[0].rotation.x=-1.7;r.legs[1].rotation.x=-.2;r.knees[1].rotation.x=-.75;}
  const slump=(diveMove&&motion?.carrier===a.id) ? .62 : slideTime!=null?THREE.MathUtils.smoothstep(slideTime,0,.21)*(1-THREE.MathUtils.smoothstep(slideTime,.87,1.23)):contactRole?THREE.MathUtils.smoothstep(match.phaseTime,.13,.64):0;
  const labelHeight=m.userData.profile.heightYards*(1-.67*slump)+.38;
  const p=new THREE.Vector3(m.position.x,labelHeight+m.position.y,m.position.z).project(camera);v.tag.hidden=state==='menu'||!!celebration||p.z<0||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1||(match.weather?.kind==='snow'&&Math.hypot(a.x-camera.position.x,a.z-camera.position.z)>26);v.tag.className='nameTag'+(a.id===match.control?' you':a.id===match.selected&&match.offense===0?' selected':'')+(a.blocking!=null?' blocking':'');v.tag.textContent=(a.id===match.control?'★ '+playerName+' / ':!match.specialTeams&&a.id===match.selected&&match.offense===0?'['+(a.id%TEAM_SIZE)+'] ':'')+(a.team===1&&!net&&a.id===match.carrier?botName(16)+' / ':'')+a.shortName+' #'+a.jerseyNumber+(a.specialRole?' · '+a.specialRole:'')+(injured?' · SIDELINE':a.backupFor?' · SUB':a.blocking!=null?' · BLOCK':'');if(a.team===1&&!net&&a.id===match.carrier)v.tag.insertAdjacentHTML('afterbegin',rivalIcon);if(!v.tag.hidden){v.tag.style.left=(p.x+1)*innerWidth/2+'px';v.tag.style.top=(-p.y+1)*innerHeight/2+'px'}
 });
 if(match.placeKick){const p=match.placeKick;for(const id of [p.kicker,p.holder]){const a=match.actors[id],m=actorViews[id].mesh;animatePlayer(m,a,time,{holdingKick:id===p.holder,kickTime:id===p.kicker&&match.ball?.placeKick?Math.max(0,match.ball.elapsed+.30):undefined});}}
 const carrier=match.actors[match.carrier];if(match.phase==='dead'&&match.passResult?.kind==='incomplete'){const r=match.passResult,t=match.phaseTime;ball.position.set(r.x,.14+Math.max(0,r.y-.14)*Math.exp(-t*6)+Math.abs(Math.sin(t*10))*.35*Math.exp(-t*3),r.z);ball.rotation.set(.3,t*3,Math.PI/3);}else if(pass){
  const along=pass.elapsed/pass.duration;
  const physicsWeight=THREE.MathUtils.smoothstep(pass.elapsed,.19,.36);
  const thrower=actorViews[match.offense*TEAM_SIZE].mesh;
  thrower.userData.ballGrip.getWorldPosition(passOrigin);
  ball.position.set(pass.x,pass.y,pass.z).lerp(passOrigin,1-physicsWeight);
  flightDirection.set(pass.to.x-pass.from.x,passSlope(pass,along),pass.to.z-pass.from.z).normalize();
  ball.quaternion.setFromUnitVectors(spiralAxis,flightDirection);ball.rotateZ(Math.max(0,pass.elapsed-.19)*35);
  }else if(receiving?.secured){
  const m=actorViews[receiving.id].mesh;
  ball.position.copy(m.userData.catchBall);
  const horizontal=Math.cos(result.arrivalPitch);
  flightDirection.set(Math.sin(result.arrivalYaw)*horizontal,-Math.sin(result.arrivalPitch),Math.cos(result.arrivalYaw)*horizontal);
  const carrying=new THREE.Quaternion().setFromEuler(new THREE.Euler(.25,m.rotation.y,Math.PI/3));
  ball.quaternion.setFromUnitVectors(spiralAxis,flightDirection);
  ball.rotateZ(result.spiral);
  ball.quaternion.slerp(carrying,receiving.tuck);
 }else if(match.ball){ball.position.set(match.ball.x,match.ball.y,match.ball.z);ball.rotation.set(time*9,0,Math.PI/4)}else if(match.placeKick){ball.position.set(match.placeKick.from.x,.28,match.placeKick.from.z);ball.rotation.set(.12,0,Math.PI/2);}else{const m=actorViews[match.carrier].mesh;m.updateMatrixWorld(true);m.userData.ballGrip.getWorldPosition(ball.position);if(carryLeft>0){m.userData.leftBallGrip.getWorldPosition(passOrigin);ball.position.lerp(passOrigin,carryLeft);}ball.rotation.set(.25,m.rotation.y+(carrier.role==='QB'&&!RUN_PLAYS[match.play]&&!match.scramble?Math.PI/2:0),Math.PI/3)}
 if(playArt)playArt.visible=state==='playing'&&!watchingReplay;
 if(watchingReplay){ring.visible=scrimmage.visible=firstDown.visible=kickGuide.visible=false;return;}
 if(celebration&&!touchdownDive)renderCelebration();
 ring.visible=state!=='menu'&&!celebration&&!match.placeKick;ring.position.set(match.actors[match.control].x,.085,match.actors[match.control].z);ring.scale.setScalar(carrier.juke>0?1.25:1);scrimmage.visible=firstDown.visible=state!=='menu'&&!celebration&&match.phase!=='kick'&&!match.returnPlay&&!match.placeKick;
}
function updateCamera(dt,snapNow=false){if(game.phase==='dead'&&game.passResult&&game.passResult.kind!=='complete'&&!celebration){const r=game.passResult,d=game.viewDirection??direction(game.offense),fit=Math.max(1,.8/camera.aspect);camera.position.lerp(new THREE.Vector3(r.x+8*fit,12*fit,r.z-d*15*fit),snapNow?1:Math.min(1,dt*4));camera.lookAt(r.x,1,r.z);camera.updateMatrixWorld();return;}if(game.placeKick&&!celebration){
 const p=game.placeKick,d=p.direction,fit=Math.max(1,.8/camera.aspect),b=game.ball;
 const resolved=!!b?.finished,flying=!!b?.placeKick&&!resolved;
 const target=resolved?new THREE.Vector3(0,1.8,p.goalZ):flying?new THREE.Vector3(b.x,Math.max(2,b.y),b.z):new THREE.Vector3(0,3,p.goalZ);
 const pos=resolved?new THREE.Vector3(2*fit,5.8*fit,p.goalZ-d*14*fit):flying?new THREE.Vector3(b.x+6*fit,Math.max(8,b.y+5)*fit,b.z-d*14*fit):new THREE.Vector3(p.from.x+1.5*fit,6.5*fit,p.from.z-d*15*fit);
 camera.position.lerp(pos,snapNow?1:Math.min(1,dt*(resolved?9:5)));camera.lookAt(target);camera.updateMatrixWorld();return;
}if(game.phase==='kick'&&!celebration){const b=game.ball,fit=Math.max(1,1.25/camera.aspect),d=game.viewDirection??direction(b.receivingTeam);camera.position.lerp(new THREE.Vector3(b.x*.6+18*fit,24*fit,b.z-d*24*fit),snapNow?1:Math.min(1,dt*5));camera.lookAt(b.x,Math.max(1,b.y*.45),b.z);camera.updateMatrixWorld();return}if(celebration){const a=game.actors[celebration.actor],yaw=celebration.yaw,fit=Math.max(1,(celebration.id==='backflip'?.75:.55)/camera.aspect)*(celebration.id==='backflip'?1.45:1),offset=new THREE.Vector3(3.4*fit,2.9*fit,-5*fit).applyAxisAngle(new THREE.Vector3(0,1,0),yaw),pos=new THREE.Vector3(a.x,0,a.z).add(offset);camera.position.lerp(pos,snapNow?1:Math.min(1,dt*6));camera.lookAt(a.x,celebration.id==='backflip'?1.6:1.05,a.z);camera.updateMatrixWorld();return}const a=game.actors[game.control],d=(game.viewDirection??direction(game.offense)),fit=Math.max(1,1.25/camera.aspect);
 if(cameraMode===0&&game.twoPointTry==='active'){
  const focus=game.ball??game.actors[game.carrier];
  const centered=game.phase==='ready',x=centered?0:focus.x*.58,z=game.line;
  camera.position.lerp(new THREE.Vector3(x,14*fit,z-d*23*fit),snapNow?1:Math.min(1,dt*6));
  camera.lookAt(x,.8,z+d*4.3);
  camera.updateMatrixWorld();
  return;
 }
 const position=cameraMode===0?new THREE.Vector3(a.x*.75,17*fit,a.z-d*21*fit):cameraMode===1?new THREE.Vector3(a.x+3.1*fit,4.8*fit,a.z-d*8.5*fit):new THREE.Vector3(39*fit,42*fit,a.z+15),target=cameraMode===1?new THREE.Vector3(a.x,1.3,a.z+d*5):new THREE.Vector3(a.x*.6,0,a.z+d*8);camera.position.lerp(position,snapNow?1:Math.min(1,dt*5));camera.lookAt(target);camera.updateMatrixWorld()}
function replayAvailable(){
 return !!replayRecorder.latest()&&(
  state==='finished'||(state==='celebrating'&&!celebration?.preview)||
  (state==='playing'&&['ready','dead','placekick-aim'].includes(game.phase))
 );
}
function openReplay(){
 if(activeReplay||!replayAvailable())return;
 activeReplay={clip:replayRecorder.latest(),time:0,running:true,side:false,models:new Map()};
 $('replaySeek').max=activeReplay.clip.duration;
 $('replaySeek').value='0';
 $('replayResult').textContent=activeReplay.clip.event;
 $('replayPause').textContent='Pause';
 $('replayAngle').textContent='Sideline view';
 $('replayPanel').hidden=false;
 document.body.classList.add('isReplaying');
 for(const {mesh,tag} of views){mesh.visible=false;tag.hidden=true;}
 broadcast.suspend();resetInput();$('closeReplay').focus();
}
function closeReplay(restore=true){
 if(!activeReplay)return;
 for(const view of activeReplay.models.values())releaseActorView(view);
 activeReplay=null;
 document.body.classList.remove('isReplaying');
 $('replayPanel').hidden=true;
 if(restore){
  updateCamera(1,true);updateActors(poseTime);
  if(state==='playing')broadcast.resume(game);
  if(replayAvailable())$('replayButton').focus({preventScroll:true});
 }
}
function renderReplay(dt){
 const replay=activeReplay,{clip}=replay;
 if(replay.running)replay.time=Math.min(clip.duration,replay.time+dt*Number($('replaySpeed').value));
 if(replay.time>=clip.duration){replay.running=false;$('replayPause').textContent='Watch again';}
 $('replaySeek').value=replay.time;
 $('replayTime').textContent=replay.time.toFixed(1)+' / '+clip.duration.toFixed(1)+' s';
 const match=replayAt(clip,replay.time);
 const activeViews=match.actors.map(a=>{
  const key=[a.id,a.playerId,a.role,a.jerseyNumber].join(':');
  if(!replay.models.has(key))replay.models.set(key,makeActorView(a,false));
  return replay.models.get(key);
 });
 for(const {mesh} of replay.models.values())mesh.visible=false;
 const target=match.ball||match.actors[match.carrier],d=match.viewDirection??direction(match.offense),fit=Math.max(1,1.1/camera.aspect);
 const height=Math.min(12,(target.y??0)*.55);
 if(replay.side)camera.position.set(37*fit,12*fit+height,target.z+7);
 else camera.position.set(target.x*.75+7*fit,12*fit+height,target.z-d*18*fit);
 camera.lookAt(target.x,Math.max(.8,height),target.z);camera.updateMatrixWorld();
 updateActors(match.time,match,activeViews,true);
 officiating.update(game,poseTime,0,{visible:false});
 weatherScene.update(game.weather,match.time,camera,park,{active:true,reducedMotion:reducedCrowdMotion.matches});
 focusShadows(target.x,target.z,43);
 renderer.render(scene,camera);frameRecovery.frameSucceeded();
}
$('replayButton').onclick=openReplay;
$('closeReplay').onclick=()=>closeReplay();
$('replayPause').onclick=()=>{
 if(!activeReplay)return;
 if(activeReplay.time>=activeReplay.clip.duration)activeReplay.time=0;
 activeReplay.running=!activeReplay.running;
 $('replayPause').textContent=activeReplay.running?'Pause':'Play';
};
$('replaySeek').oninput=()=>{
 if(!activeReplay)return;
 activeReplay.time=Number($('replaySeek').value);activeReplay.running=false;
 $('replayPause').textContent='Play';
};
$('replayAngle').onclick=()=>{
 if(!activeReplay)return;
 activeReplay.side=!activeReplay.side;
 $('replayAngle').textContent=activeReplay.side?'End zone view':'Sideline view';
};
function frame(now){requestAnimationFrame(frame);if(document.hidden||graphicsLost){last=now;return}const dt=Math.min((now-last)/1000,.06);last=now;net?.frame(now);
 if(activeReplay){
  if(net&&!replayAvailable()){closeReplay();}
  else{renderReplay(dt);return;}
 }
 $('replayButton').hidden=!replayAvailable();
 if(state==='creator')return;
 if(state==='playing'){
  seasonSaveTime+=dt;if(seasonSaveTime>=3){seasonSaveTime=0;saveSeasonGame();}
  if(game.phase==='placekick-aim'&&game.offense===0){const ax=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),pw=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);if(ax||pw){getKickDraft();setKickAim(kickDraft.aim+ax*dt*.65,kickDraft.power+pw*dt*.35);}}
  if(!net){accumulator+=dt;while(accumulator>=1/120){const before=game.touchdownSerial||0,d=(game.viewDirection??direction(game.offense)),x=((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.x)*(-d),z=((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-touch.z)*d;step(game,{x,z,sprint:!!keys.ShiftLeft||!!keys.ShiftRight||touch.sprint},1/120);accumulator-=1/120;
   if((game.touchdownSerial||0)>before){beginCelebration(false);break}
   if(game.ended){finish();break}
  }
  }if(renderedOffense!==game.offense)actors();hud();
 }else accumulator=0;
 if(state==='playing'||state==='finished'||(state==='celebrating'&&!celebration?.preview))broadcast.observe(game);
 if(state==='celebrating'){celebration.elapsed+=dt;$('celebrationProgress').style.width=Math.max(0,100*(1-celebration.elapsed/CELEBRATION_DURATION))+'%';if(!net&&celebration.elapsed>=CELEBRATION_DURATION)endCelebration();}
 if(!['menu','studio','stadium'].includes(state))updateCamera(dt);
 if(state!=='paused')poseTime+=dt;
 if(state==='playing'||state==='finished'||(state==='celebrating'&&!celebration?.preview))replayRecorder.record(game,poseTime);
 if(state==='studio')renderStudio(poseTime);else if(state==='stadium')renderStadiumTour();else{ball.visible=true;updateActors(poseTime);}animateStadium(world,poseTime,game,reducedCrowdMotion.matches);weatherScene.update(game.weather,poseTime,camera,park,{active:['playing','paused','celebrating','finished'].includes(state),reducedMotion:reducedCrowdMotion.matches});const focus=game.actors[game.control];
 officiating.update(game,poseTime,state==='paused'?0:dt,{
  visible:state!=='studio'&&state!=='stadium'&&!celebration?.preview,
  reducedMotion:reducedCrowdMotion.matches
 });
 if(state==='studio')focusShadows(0,35,11);
 else if(state==='stadium'||cameraMode===2)focusShadows(0,0,65);
 else if(state==='menu')focusShadows(0,35,31);
 else focusShadows(game.ball?.x??focus.x,game.ball?.z??focus.z,43);
 renderer.render(scene,camera);frameRecovery.frameSucceeded();
}
function celebrationButtons(){return CELEBRATIONS.map((c,i)=>`<button type="button" data-celebration="${c.id}" aria-pressed="${(celebration?.id||favoriteCelebration)===c.id}"><span>${c.icon}</span><b>${c.name}</b><kbd>${i+1}</kbd></button>`).join('')}
function celebrationMenu(){
 $('celebrationChoices').innerHTML=celebrationButtons();$('celebrationChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>chooseCelebration(b.dataset.celebration));
 $('favoriteDescription').textContent=celebrationById(favoriteCelebration).detail;
}
function chooseCelebration(id){
 const c=celebrationById(id);favoriteCelebration=c.id;try{localStorage.setItem(CELEBRATION_KEY,c.id)}catch{}
 if(net&&celebration&&!celebration.preview){net.event('celebration',{id:c.id});return}if(celebration){celebration.id=c.id;celebration.elapsed=0;celebrationUI()}else celebrationMenu();
}
function celebrationUI(){
 const c=celebrationById(celebration.id),a=game.actors[celebration.actor];
 $('celebrationTitle').textContent=c.name.toUpperCase();$('celebrationPlayer').textContent=(celebration.preview?'PRACTICE · ':a.team===0?'TOUCHDOWN! · ':'CPU TOUCHDOWN · ')+a.name+' #'+a.jerseyNumber;
 $('celebrationLiveChoices').innerHTML=celebrationButtons();$('celebrationLiveChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>chooseCelebration(b.dataset.celebration));
 $('celebrationHint').textContent=celebration.preview?'Try all five. Your choice saves for touchdowns.':'Press 1–5 or tap a move. The game clock is paused.';
 $('endCelebration').textContent=celebration.preview?'BACK TO SETUP ↗':game.ended?'SEE FINAL SCORE ↗':game.pendingTry&&game.offense===0?'CHOOSE 1 OR 2 ↗':'CONTINUE ↗';
 $('celebrationPanel').hidden=false;document.body.classList.add('isCelebrating');
}
function beginCelebration(preview){
 if(preview)broadcast.suspend();
 const actor=preview?0:game.carrier,id=preview||game.offense===0?favoriteCelebration:CELEBRATIONS[((game.touchdownSerial||1)-1)%5].id;
 celebration={actor,id,preview,elapsed:0,yaw:game.actors[actor].yaw};state='celebrating';resetInput();accumulator=0;
 $('menu').hidden=true;$('overlay').hidden=true;$('hud').hidden=preview;celebrationUI();updateCamera(1,true);sound(660,.18);hud();
}
function clearCelebration(){
 const mesh=views[celebration?.actor]?.mesh;
 if(mesh)celebrationJoints(mesh,celebration.id,CELEBRATION_DURATION);
 celebration=null;$('celebrationPanel').hidden=true;document.body.classList.remove('isCelebrating');}
function endCelebration(){
 if(net&&celebration&&!celebration.preview){net.event('skipCelebration');return}
 const preview=celebration?.preview;clearCelebration();resetInput();accumulator=0;
 if(preview){$('menu').hidden=false;$('hud').hidden=true;load();return}
 if(game.ended){finish();return}state='playing';updateCamera(1,true);hud();
}
$('previewCelebration').onclick=()=>beginCelebration(true);$('endCelebration').onclick=endCelebration;
function renderCelebration(){
 const a=game.actors[celebration.actor],m=views[celebration.actor].mesh,p=celebrationPose(celebration.id,celebration.elapsed),offset=new THREE.Vector3(p.x,p.y,p.z).applyAxisAngle(new THREE.Vector3(0,1,0),celebration.yaw);
 m.position.set(a.x+offset.x,offset.y,a.z+offset.z);m.rotation.set(p.rx,celebration.yaw+p.ry,p.rz);
 celebrationJoints(m,celebration.id,celebration.elapsed,p);for(let i=0;i<2;i++){m.userData.arms[i].rotation.set(...p.arms[i]);m.userData.legs[i].rotation.set(...p.legs[i]);}
 if(p.ball.hand){m.updateMatrixWorld(true);m.userData.ballGrip.getWorldPosition(ball.position);}
 else{const b=new THREE.Vector3(p.ball.x,Math.max(.13,p.ball.y-.11),p.ball.z).applyAxisAngle(new THREE.Vector3(0,1,0),celebration.yaw);ball.position.set(a.x+b.x,b.y,a.z+b.z);}
 ball.rotation.set(p.ball.rx,celebration.yaw+p.ball.ry,p.ball.rz);
}
function showTeamPlaybook(yards){
 const speed=game.actors[0].traits?.speed;
 const conversion=game.twoPointTry==='active';
 if(conversion&&playSection==='kick')playSection='picks';
 const key=[playerTeam.id,speed,game.down,yards,playSection,conversion].join(':');
 if(key===playbookKey)return;
 playbookKey=key;
 const book=teamPlaybook(playerTeam.id,speed),picks=recommendedPlays(book,game.down,yards);
 const shortPasses=conversion?GOAL_LINE_PLAYS.filter(play=>play.tryOnly):[];
 const selections={
  picks:conversion?GOAL_LINE_PLAYS:picks.map(playById),
  all:[...shortPasses,...OFFENSE_PLAYS.filter(play=>!conversion||play.kind!=='kick')],
  pass:[...shortPasses,...book.passCalls.map(playById)],
  run:[...new Set([...book.runCalls,'qbDraw','qbSneak','qbPower','qbSweep'])].map(playById),
  kick:OFFENSE_PLAYS.filter(play=>play.kind==='kick')
 };
 $('teamPlaybookTitle').textContent=conversion?'Goal-Line Playbook':playerTeam.shortName+' Playbook';
 $('teamPlaybookSummary').textContent=conversion?'One play from the 2-yard line':book.style+' · '+OFFENSE_PLAYS.length+' plays';
 const filters=[['picks',conversion?'Goal Line':'Team Picks'],['all','All'],['pass','Pass'],['run','Run']];
 if(!conversion)filters.push(['kick','Kick']);
 $('playFilters').innerHTML=filters.map(([kind,name])=>`<button type="button" data-section="${kind}" aria-pressed="${kind===playSection}">${name} <span>${selections[kind].length}</span></button>`).join('');
 $('playFilters').querySelectorAll('button').forEach(button=>button.onclick=()=>{
  playSection=button.dataset.section;showTeamPlaybook(yards);
  $('playFilters').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
 });
 $('plays').innerHTML=selections[playSection].map(p=>`<button type="button" data-play="${p.id}" data-kind="${p.kind}" aria-label="Select ${p.name}" aria-pressed="false" aria-description="${p.detail}"><span class="playHeading"><b>${p.name}</b>${p.key?`<kbd>${p.key}</kbd>`:''}</span><canvas width="456" height="252" aria-hidden="true"></canvas><small>${p.detail}</small></button>`).join('');
 $('plays').scrollTop=0;
 for(const button of $('plays').children){
  const play=playById(button.dataset.play);
  drawPlayDiagram(button.querySelector('canvas'),play,conversion);
  button.onclick=()=>selectPlay(play.id);
 }
 updatePlaySelection();
}
function buildControls(){
 $('defensivePlays').innerHTML=DEFENSIVE_PLAYS.map(p=>`<button type="button" data-defense="${p.id}" aria-label="Call ${p.name}" aria-pressed="false"><span class="playHeading"><kbd>${p.key}</kbd><b>${p.name}</b></span><small>${p.detail}</small></button>`).join('');
 for(const button of $('defensivePlays').children)button.onclick=()=>callDefense(button.dataset.defense);
 $('targets').innerHTML=PASS_TARGETS.map(id=>`<button data-target="${id}" aria-label="Select pass target ${id}"><kbd>${id}</kbd><strong>Receiver</strong><small>OPEN</small></button>`).join('');$('targets').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(state==='playing')net?net.event('target',{target:+b.dataset.target}):selectReceiver(game,+b.dataset.target);hud()});
}
function callDefense(id){
 if(state!=='playing'||game.offense===0||game.phase!=='ready')return;
 if(net)net.event('defense',{play:id});else chooseDefense(game,id);
 hud();
}
function selectedPlay(){
 return queuedPlay&&queuedPlay.personnelVersion===game.personnelVersion?queuedPlay.play:null;
}
function updatePlaySelection(){
 const play=selectedPlay();
 const cards=$('plays'),old=cards.querySelector('[aria-pressed="true"]');
 const next=play?cards.querySelector(`[data-play="${play.id}"]`):null;
 if(old!==next){
  old?.setAttribute('aria-pressed','false');
  next?.setAttribute('aria-pressed','true');
 }
 const status=$('snapStatus');
 const message=play?play.name+' selected. Press Space or tap Snap Ball.':'Choose a play, then press Space or tap Snap Ball.';
 if(status.textContent!==message)status.textContent=message;
 status.classList.toggle('hasPlay',!!play);
}
function selectPlay(id){
 if(state!=='playing'||game.offense!==0||game.phase!=='ready')return;
 const play=playById(id);
 if(!play||(game.twoPointTry==='active'?play.kind==='kick':play.tryOnly))return;
 queuedPlay={play,personnelVersion:game.personnelVersion,viewingField:true};
 updatePlaySelection();
 hud();
 $('action').focus({preventScroll:true});
}
$('changePlay').onclick=()=>{
 if(state!=='playing'||game.offense!==0||game.phase!=='ready'||!selectedPlay())return;
 queuedPlay.viewingField=false;
 hud();
 const choice=$('plays').querySelector('[aria-pressed="true"]')||$('playFilters').querySelector('[aria-pressed="true"]');
 choice?.focus();
};
function cycleCamera(){cameraMode=(cameraMode+1)%3;$('cameraView').textContent=['BROADCAST V','PLAYER CAM V','SIDELINE V'][cameraMode];if(state==='studio')renderStudio(poseTime);else if(state==='stadium')renderStadiumTour();else if(state!=='menu')updateCamera(1,true)}
function getKickDraft(){const p=game.placeKick;if(!p){kickDraft=null;return;}if(!kickDraft||kickDraft.id!==p.id||game.offense!==0)kickDraft={id:p.id,aim:p.aim,power:p.power};return kickDraft;}
function setKickAim(aim,power){if(state!=='playing'||game.offense!==0||game.phase!=='placekick-aim')return;const draft=getKickDraft();draft.aim=Math.max(-1,Math.min(1,aim));draft.power=Math.max(.15,Math.min(1,power));aimPlaceKick(game,draft.aim,draft.power);if(net&&performance.now()-lastKickAimSent>120){lastKickAimSent=performance.now();net.event('kickAim',{aim:draft.aim,power:draft.power});}updateKickUI();}
function updateKickUI(){
 const p=game.placeKick,visible=state==='playing'&&!!p&&!celebration;$('kickPanel').hidden=!visible;$('kickPanel').classList.toggle('compact',game.phase!=='placekick-aim');document.body.classList.toggle('isPlaceKicking',visible);kickGuide.visible=visible&&game.phase==='placekick-aim';if(!p){kickDraft=null;return;}const draft=getKickDraft(),own=game.offense===0,aiming=game.phase==='placekick-aim',preview={from:p.from,goalZ:p.goalZ,...kickVelocity(p.direction,draft.aim,draft.power,game.weather)},cross=goalCrossing(preview),good=kickIsGood(preview);
 $('kickWind').textContent=game.weather?.kind==='wind'?windLabel(game.weather,p.direction)+' · AIM INTO THE WIND. THE GUIDE SHOWS THE DRIFT.':'';
 $('kickMode').textContent=(game.practiceKicks?'PRACTICE · ':'')+(p.kind==='extraPoint'?'EXTRA POINT · 1 POINT':'FIELD GOAL · 3 POINTS');$('kickDistance').textContent=p.distance;
 $('kickPersonnel').textContent=[['K',p.kicker],['H',p.holder],['LS',p.longSnapper]].filter(([,id])=>Number.isInteger(id)).map(([role,id])=>{const a=game.actors[id];return role+' · '+a.name+' #'+a.jerseyNumber;}).join('  /  ');
 $('kickAim').value=Math.round(draft.aim*100);$('kickPower').value=Math.round(draft.power*100);$('kickAimValue').textContent=Math.abs(draft.aim)<.025?'CENTER':Math.round(Math.abs(draft.aim)*100)+'% '+(draft.aim<0?'LEFT':'RIGHT');$('kickPowerValue').textContent=Math.round(draft.power*100)+'%';$('kickAim').disabled=$('kickPower').disabled=!own||!aiming;
 $('kickFeedback').textContent=aiming?(good?'ON TARGET · CLEAR THE CROSSBAR':cross.y<=GOALPOST.crossbar+KICK_CLEARANCE+1e-6?(draft.power>=.99?'TOO FAR · TRY FROM CLOSER':'MORE POWER · THIS KICK IS SHORT'):'AIM BETWEEN THE POSTS'):game.phase==='placekick-flight'?'WATCH THE BALL…':game.event;$('kickFeedback').style.color=good?'#bdf167':'#f2ba72';$('kickConfirm').disabled=!aiming||!own;$('kickConfirm').textContent=aiming?(own?'KICK · SPACE':'OPPONENT IS AIMING'):game.phase==='placekick-flight'?'KICK IN THE AIR':game.event.includes('GOOD!')?'GOOD!':'NO GOOD';
 if(kickGuide.visible){const points=[];for(let i=0;i<36;i++){const point=kickPosition(preview,cross.time*i/35);points.push(new THREE.Vector3(point.x,Math.max(.08,point.y),point.z));}kickGuide.geometry.setFromPoints(points);kickGuide.material.color.setHex(good?0xbdf167:0xf2ba72);}
}
function updateTryChoice(){
 const panel=$('tryChoice');
 const visible=state==='playing'&&game.phase==='dead'&&game.pendingTry&&!celebration;
 if(visible===!panel.hidden)return;
 panel.hidden=!visible;
 if(!visible)return;
 const own=game.offense===0;
 $('tryTitle').textContent=own?'How will you finish the drive?':'Waiting for '+cpuTeam.shortName;
 $('tryOptions').hidden=!own;
 $('tryWaiting').hidden=own;
 if(own)$('tryKick').focus({preventScroll:true});
}
function doTry(choice){
 if(state!=='playing'||!game.pendingTry||game.phase!=='dead'||game.offense!==0)return;
 if(net){net.event('tryChoice',{choice});return;}
 if(chooseTry(game,choice)){
  hud();
  updateCamera(1,true);
  const next=choice==='kick'?$('kickAim'):$('playFilters').querySelector('[aria-pressed="true"]');
  next?.focus({preventScroll:true});
 }
}
$('tryKick').onclick=()=>doTry('kick');
$('tryTwo').onclick=()=>doTry('two');
function doFieldGoal(){if(state==='playing'&&game.offense===0&&game.twoPointTry!=='active'){if(game.phase==='ready'){selectPlay('fieldGoal');return;}if(net)net.event('fieldGoal');else beginPlaceKick(game);hud();updateCamera(1,true);}}
function doPlaceKick(){if(state!=='playing'||game.offense!==0||game.phase!=='placekick-aim')return;const draft=getKickDraft();if(net)net.event('placeKick',{aim:draft.aim,power:draft.power});else strikePlaceKick(game,draft.aim,draft.power);hud();updateCamera(1,true);}
$('kickAim').oninput=()=>{const draft=getKickDraft();if(draft)setKickAim(Number($('kickAim').value)/100,draft.power);};$('kickPower').oninput=()=>{const draft=getKickDraft();if(draft)setKickAim(draft.aim,Number($('kickPower').value)/100);};$('kickConfirm').onclick=doPlaceKick;
$('practiceKick').onclick=()=>{if(net)return;saveSeasonGame();seasonFixtureId=null;$('seasonReturn').hidden=true;clearCelebration();newMatch();practicePlaceKicks(game);state='playing';resetInput();accumulator=0;poseTime=0;lastEvent='';$('menu').hidden=true;$('hud').hidden=false;$('overlay').hidden=true;hud();broadcast.start(game);updateCamera(1,true);updateActors(0);};
$('cameraView').onclick=cycleCamera;
function doPunt(){if(state==='playing'&&game.offense===0&&game.twoPointTry!=='active'){if(game.phase==='ready'){selectPlay('punt');return;}if(net)net.event('punt');else punt(game);hud()}}
const runnerShortcuts={KeyC:'spin',KeyX:'stiffArm',KeyZ:'hurdle',KeyG:'dive'};
function doRunnerMove(kind){
 if(state!=='playing')return;
 const jumping=kind==='hurdle',available=jumping?canHurdle(game):canUseRunnerMove(game,kind);
 if(!available)return;
 if(net)net.event(kind);
 else if(jumping?hurdle(game):runnerMove(game,kind))hud();
}
for(const kind of Object.values(runnerShortcuts))$(kind).onclick=()=>doRunnerMove(kind);
function doAction(){
 if(state!=='playing')return;
 if(game.phase==='placekick-aim'){doPlaceKick();return;}
 const calling=game.phase==='ready'&&game.offense===0;
 const play=calling?selectedPlay():null;
 if(calling&&game.twoPointTry==='active'&&!play)return;
 if(play){
  if(net)net.event('play',{play:play.id});
  else snap(game,play.id);
 }else if(net)net.event('action');
 else action(game);
 hud();
}
 $('start').onclick=()=>start();$('pause').onclick=pause;$('restart').onclick=()=>start();$('resume').onclick=()=>{if(state==='finished'){if(net)net.leave();else if(seasonFixtureId)showSeasonHub();else start();}else{state=resumeState;broadcast.resume(game);resetInput();$('overlay').hidden=true}};$('choose').onclick=()=>{if(net){net.leave();return}saveSeasonGame();seasonFixtureId=null;state='menu';resetInput();$('menu').hidden=false;$('hud').hidden=true;$('overlay').hidden=true;newMatch();actors();menu();camera.position.set(-2.7,2.8,30.5);camera.lookAt(1.3,1.45,35);camera.updateMatrixWorld()};$('action').onclick=doAction;$('fieldGoal').onclick=doFieldGoal;$('punt').onclick=doPunt;$('switch').onclick=()=>{if(state==='playing'){if(net)net.event('switch');else switchDefender(game);}hud()};
 window.addEventListener('keydown',e=>{
  if(activeReplay){if(!e.repeat&&['Escape','KeyI'].includes(e.code)){e.preventDefault();closeReplay();}return;}
  if(e.code==='KeyI'&&replayAvailable()&&!e.repeat){e.preventDefault();openReplay();return;}
  if(state==='celebrating'){if(/^Digit[12345]$/.test(e.code)&&!e.repeat){e.preventDefault();chooseCelebration(CELEBRATIONS[+e.code.at(-1)-1].id)}if(e.code==='Escape'){e.preventDefault();pause()}return}if(state!=='playing')return;
  if(game.pendingTry&&game.phase==='dead'&&game.offense===0){
   if(!e.repeat&&(e.code==='Digit1'||e.code==='Digit2')){
    e.preventDefault();doTry(e.code==='Digit1'?'kick':'two');return;
   }
   if(e.code==='Space'&&$('tryOptions').contains(document.activeElement))return;
  }
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.repeat)return;if(game.phase==='ready'){const defending=game.offense!==0,play=defending?defenseForKey(e.code):playForKey(e.code);if(play){e.preventDefault();if(defending)callDefense(play.id);else selectPlay(play.id);return;}}if(e.code==='Escape')pause();if(e.code==='Space')doAction();if(runnerShortcuts[e.code]){e.preventDefault();doRunnerMove(runnerShortcuts[e.code]);}if(e.code==='KeyP')doPunt();if(e.code==='KeyF')doFieldGoal();if(e.code==='KeyE'){if(net)net.event('switch');else switchDefender(game);}if(e.code==='KeyV')cycleCamera();if(game.phase==='placekick-aim')return;if(/^Digit[12345]$/.test(e.code)&&game.offense===0&&game.phase==='live'&&hasPassingOption(game)){const n=+e.code.at(-1);if(net)net.event('target',{target:n});else selectReceiver(game,n)}});window.addEventListener('keyup',e=>keys[e.code]=false);window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 const sprint=$('sprint');sprint.onpointerdown=e=>{e.preventDefault();sprint.setPointerCapture(e.pointerId);touch.sprint=true};sprint.onpointerup=sprint.onpointercancel=()=>touch.sprint=false;
 const stick=$('stick');let stickId=null;stick.onpointerdown=e=>{e.preventDefault();stick.setPointerCapture(e.pointerId);stickId=e.pointerId;moveStick(e)};function moveStick(e){if(e.pointerId===stickId)Object.assign(touch,readJoystick(stick,e))}stick.onpointermove=moveStick;stick.onpointerup=stick.onpointercancel=()=>{stickId=null;touch.x=touch.z=0;$('stickKnob').style.transform=''};
 creators=setupCreators({getData:()=>{try{creations=readCreations(localStorage);}catch{}return creations;},getTeam:()=>playerTeam,commit(next,options={}){const previousVenue=JSON.stringify([playerTeam,cpuTeam]);let saved;try{saved=saveCreations(localStorage,next);}catch{throw Error('Could not save on this browser. Your previous creations are unchanged.');}creations=saved;remoteCreations=null;renderedTraitKey='';for(const id of Object.keys(customNumbers))if(id.startsWith('club-')||creations.players.some(p=>p.team===id))delete customNumbers[id];playerTeam=resolveTeam(options.team||playerTeam.id,creations)||teamById(DEFAULT_TEAM_ID);cpuTeam=resolveTeam(cpuTeam.id,creations)||teamById(DEFAULT_OPPONENT_ID);if(cpuTeam.id===playerTeam.id)cpuTeam=TEAMS.find(t=>t.id!==playerTeam.id);selectTeam(playerTeam);saveCustom();if(previousVenue===JSON.stringify([playerTeam,cpuTeam])){newMatch();actors();menu();}else load();state='creator';},onSelectTeam(id){if(playerTeam.id===id)return;const t=resolveTeam(id,creations);if(!t)return;selectTeam(t);if(cpuTeam.id===t.id)cpuTeam=teamById(DEFAULT_OPPONENT_ID);if(cpuTeam.id===t.id)cpuTeam=teamById(DEFAULT_TEAM_ID);saveCustom();load();},onOpen(){broadcast.suspend();state='creator';resetInput();},onClose(){if(state==='creator')state='menu';},onSpotlight(id){if(net)return;openStudio();$('studioPlayer').value=id;studioAthlete();}});

 function saveSeasonGame(){if(seasonFixtureId&&!net&&!game.ended)seasonClub?.saveGame(seasonFixtureId,game);}
 function showSeasonHub(){if(net)return;saveSeasonGame();broadcast.suspend();clearCelebration();seasonFixtureId=null;state='menu';resetInput();$('menu').hidden=false;$('hud').hidden=true;$('overlay').hidden=true;$('seasonReturn').hidden=true;menu();camera.position.set(-2.7,2.8,30.5);camera.lookAt(1.3,1.45,35);camera.updateMatrixWorld();seasonClub.open();}
 seasonClub=setupSeasonClub({teams:TEAMS,getTeam:()=>playerTeam,getDifficulty:()=>difficulty,onPlay({season,fixture,snapshot}){
  if(net)return false;const oldVenue=playerTeam.id+'|'+cpuTeam.id+'|'+homeSide;selectTeam(teamById(season.teamId));cpuTeam=teamById(fixture.home===season.teamId?fixture.away:fixture.home);homeSide=fixture.home===season.teamId?0:1;difficulty=season.difficulty;if(oldVenue!==playerTeam.id+'|'+cpuTeam.id+'|'+homeSide)load();else menu();
  const valid=snapshot&&snapshot.actors?.length===22&&Array.isArray(snapshot.scores)&&snapshot.scores.length===2&&!snapshot.ended&&['ready','live','flight','dead','kick','placekick-aim','placekick-flight'].includes(snapshot.phase)&&snapshot.actors.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.z));
  start(true,{fixtureId:fixture.id,weather:fixture.weather,snapshot:valid?snapshot:null});
 }});
 $('openSeason').onclick=showSeasonHub;$('seasonReturn').onclick=showSeasonHub;
 $('weatherPractice').onclick=()=>{if(net)return;saveSeasonGame();const kind=$('practiceWeather').value;start(true,{weather:normalizeWeather({kind,windX:5.4,windZ:-.8}),practice:true});if(kind==='wind'){practicePlaceKicks(game);actors();hud();updateCamera(1,true);}};
 window.addEventListener('pagehide',saveSeasonGame);
 window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(state==='studio')renderStudio(poseTime);else if(state==='stadium')renderStadiumTour();else if(state!=='menu')updateCamera(1,true)});buildControls();
 if(ultimate){
  playerTraitsEnabled=true;
  numbers=selectedRoster().offense.map(p=>p.number);
  for(const id of ['openSeason','openPlayerCreator'])$(id).closest('section').hidden=true;
  for(const id of ['traitChoices','classicChoice','tryHill','fantasyClub','editRoster'])$(id).style.display='none';
 }
 load();requestAnimationFrame(frame);
 ultimate?.mount(()=>{if(state==='menu'){numbers=selectedRoster().offense.map(p=>p.number);newMatch();actors();menu();}});
 if(document.modelContext?.registerTool){try{document.modelContext.registerTool({name:'configure_touchdown_rush',description:'Choose teams, home team, quarterback jersey number, lighting and difficulty. The home team sets the NFL venue. The original stadium names also select lighting presets.',inputSchema:{type:'object',properties:{home:{type:'string',enum:['your-team','opponent']},stadium:{type:'string',enum:[...STADIUMS,...VENUE_LIGHTING].map(s=>s.name)},team:{type:'string',enum:TEAMS.map(t=>t.name)},opponent:{type:'string',enum:TEAMS.map(t=>t.name)},jerseyNumber:{type:'integer',minimum:0,maximum:99},difficulty:{type:'string',enum:Object.keys(DIFFICULTIES)}},required:['stadium','team','opponent','jerseyNumber','difficulty'],additionalProperties:false},execute(input){if(state!=='menu')throw Error('Return to the football menu first');const p=[...STADIUMS,...VENUE_LIGHTING].findIndex(s=>s.name===input.stadium),t=TEAMS.find(t=>t.name===input.team),c=TEAMS.find(t=>t.name===input.opponent),next=captainNumber(customNumbers[t?.id]||realNumbers(t?.id||playerTeam.id),input.jerseyNumber);if(p<0||!t||!c||t.id===c.id||normalizeDifficulty(input.difficulty)!==input.difficulty)throw Error('Choose two different teams and valid football settings');park=p%STADIUMS.length;if(input.home)homeSide=input.home==='opponent'?1:0;classicHill=false;selectTeam(t);cpuTeam=c;numbers=next;customNumbers[t.id]=next.slice();difficulty=input.difficulty;saveCustom();load();return{stadium:STADIUMS[park].name,venue:homeVenue([t,c][homeSide])?.name||STADIUMS[park].name,team:t.name,opponent:c.name,homeTeam:[t,c][homeSide].name,jerseyNumber:numbers[0],difficulty,playersPerTeam:TEAM_SIZE}}})}catch{}}

function friendInput(){if(activeReplay||state!=='playing'||game.phase==='placekick-aim')return {};const d=game.viewDirection??direction(game.offense);return {x:((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.x)*(-d),z:((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-touch.z)*d,sprint:!!(keys.ShiftLeft||keys.ShiftRight||touch.sprint)};}
net=connectMatch({game:footballId,input:friendInput,ready:()=>({lineup:ultimate?.lineup(),team:playerTeam.id,customTeam:playerTeam.custom?playerTeam:null,createdPlayers:creations.players.filter(p=>p.team===playerTeam.id),homeSide,numbers:numbers.slice(),celebration:favoriteCelebration,difficulty,injuries,classicHill,playerTraits:playerTraitsEnabled}),onWaiting:data=>{$('openSeason').closest('section').hidden=true;$('weatherPractice').closest('section').hidden=true;$('openStadiumTour').hidden=true;$('practiceKick').hidden=true;$('practiceInjury').hidden=true;const host=data.players.find(p=>p.seat===0);if(data.seat===1){difficulty=normalizeDifficulty(host?.config?.difficulty);$('homeTeam').disabled=true;$('homeCrowdNote').textContent='The inviting friend chooses the home stadium.';playerTraitsEnabled=host?.config?.playerTraits!==false;$('traitChoices').querySelectorAll('button').forEach(b=>b.disabled=true);$('traitSettingNote').textContent='The inviting friend chooses the trait setting for both teams.';injuries=host?.config?.injuries!==false;$('injuryChoices').querySelectorAll('button').forEach(b=>b.disabled=true);$('injurySettingNote').textContent='The friend who sent the invitation chooses the injury setting.';menu();}else renderDifficultyOptions();document.querySelector('#menu .badge').textContent='11V11 · FRIEND MATCH';document.querySelector('label[for=opponent]').textContent='FRIEND CHOOSES THEIR TEAM';if(park!==data.track){park=data.track;load()}$('stadiums').querySelectorAll('button').forEach(b=>b.disabled=true);$('opponent').disabled=true;},onRoom:data=>{if(!remoteStarted){park=data.track;netHomeId=data.match.homeTeamId;const you=data.players.find(p=>p.you),other=data.players.find(p=>!p.you);remoteCreations=restoreCreations({teams:data.players.map(p=>p.config.customTeam).filter(Boolean),players:data.players.flatMap(p=>p.config.createdPlayers||[])});playerTeam=resolveTeam(you.config.team,remoteCreations);classicHill=playerTeam.id==='miami-dolphins'&&you.config.classicHill===true;cpuTeam=resolveTeam(other.config.team,remoteCreations);numbers=you.config.numbers||selectedRoster().offense.map(p=>p.number);load();start(true);remoteStarted=true;game=data.match;actors();}else game=data.match;if(renderedOffense!==game.offense)actors();if(data.celebration){if(!celebration)beginCelebration(false);celebration.id=celebrationById(data.celebration.id).id;celebration.elapsed=data.celebration.elapsed;celebrationUI();}else if(celebration&&!celebration.preview){clearCelebration();state='playing';updateCamera(1,true);}if(data.status==='countdown'){game.event='BOTH FRIENDS READY';game.detail='Your match starts in '+Math.max(1,Math.ceil((data.startAt-data.now)/1000))+'…';}if(game.ended&&!data.celebration&&state!=='finished'){finish();$('resume').textContent='BACK TO LOBBY';}$('restart').hidden=true;},onClosed:()=>{closeReplay(false);$('replayButton').hidden=true;broadcast.suspend();state='paused';resetInput();clearCelebration();}});

$('fantasyClub').onclick=()=>window.parent.postMessage({type:'archerbox:fantasy'},location.origin);
