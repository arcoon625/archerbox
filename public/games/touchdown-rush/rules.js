import {playerTraits,NEUTRAL_TRAITS,speedFactor,accuracyFactor,tackleFactor,catchReach,dropsPass,finishYards} from './traits.js?v=realism2026';
import {initMedical,startMedicalPlay,completeMedicalPlay,substituteUnit} from './injuries.js?v=injuries1';
import {teamRoster} from './rosters.js?v=injuries1';
import {normalizeWeather,rainSpread} from './weather.js?v=seasons1';
import {specialTeamUnit} from './personnel.js?v=specialists1';
import {RUN_PLAYS,SCRIMMAGE_PLAYS,GOAL_LINE_PLAYS,routePoint,runLane,playById,teamPlaybook,cpuPlay,OFFENSE_FORMATION} from './playbook.js?v=goalline1';
export {PLAYS,RUN_PLAYS,SCRIMMAGE_PLAYS,routePoint,runLane,playForKey,playById} from './playbook.js?v=goalline1';
import {REGULATION_SECONDS,gameClockRunning} from './clock.js?v=twopoint1';
import {GOALPOST,KICK_CLEARANCE,KICK_DROP,kickVelocity,kickPosition,goalCrossing,kickIsGood,kickDistance} from './kicking.js?v=tvclock1';
export {kickDistance} from './kicking.js?v=tvclock1';
import {DEFENSIVE_PLAYS,CPU_DEFENSE_CALL_SECONDS,defensiveAlignment,zoneTarget} from './defense.js?v=defense1';
export {DEFENSIVE_PLAYS,CPU_DEFENSE_CALL_SECONDS,defenseForKey} from './defense.js?v=defense1';
export const TEAM_SIZE=11;
export const PASS_TARGETS=[1,2,3,4,5];
export const JERSEYS=[12,7,21,11,88,26,72,65,56,68,77,8,24,31,18,44,27,90,53,59,22,33];
export const DIFFICULTIES={
 rookie:{name:'Rookie',detail:'MORE TIME · EASY PASSES',defenderSpeed:5.3,playerSpeed:8.8,cpuRunnerSpeed:5.9,reaction:.8,pursuit:.08,blockSlow:.32,catchRadius:3.7,interceptRadius:1.15,catchGrace:1,jukeDuration:.65,throwTime:2.2,teammateSpeed:7},
 pro:{name:'Pro',detail:'TIGHT COVERAGE · QB RUSH',defenderSpeed:7.2,playerSpeed:8,cpuRunnerSpeed:7.3,reaction:.3,pursuit:.32,blockSlow:.58,catchRadius:3.1,interceptRadius:1.8,catchGrace:.22,jukeDuration:.4,throwTime:1.7,teammateSpeed:6.7},
 allstar:{name:'All-Star',detail:'ELITE CPU · TOUGH TACKLES',defenderSpeed:8.1,playerSpeed:7.8,cpuRunnerSpeed:8.0,reaction:.12,pursuit:.58,blockSlow:.76,catchRadius:2.6,interceptRadius:2.25,catchGrace:.08,jukeDuration:.28,throwTime:1.35,teammateSpeed:6.5}
};
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const direction=team=>team===0?-1:1;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const hasPassingOption=g=>g.carrier===g.offense*TEAM_SIZE&&!RUN_PLAYS[g.play]&&!g.scramble?.committed;
const HURDLE_SECONDS=.62,HURDLE_STAMINA=22,HURDLE_HEIGHT=.84,HURDLE_CLEARANCE=.56;
const DIVE_TRAVEL_SECONDS=.38;
const DIVE_MOTION_SECONDS=.84;
const RUNNER_MOVES={
 dive:{duration:DIVE_MOTION_SECONDS,stamina:19,cooldown:1.9,label:'DIVING!',detail:'Reach forward with the ball. The play ends when you land.'},
 catchDive:{duration:DIVE_MOTION_SECONDS},
 spin:{duration:.58,stamina:18,cooldown:1.9,label:'SPIN MOVE!',detail:'Time your spin as a defender closes from in front.'},
 stiffArm:{duration:.53,stamina:20,cooldown:1.9,label:'STIFF-ARM!',detail:'Reach for a defender running beside you.'},
 breakTackle:{duration:.61,stamina:14,cooldown:1.8,label:'TACKLE BROKEN!',detail:'You pulled free. Keep running!'}
};
function controlsRunner(g,team){
 return (g.multiplayer?g.controls[team]:g.control)===g.carrier;
}
function runningWithBall(g,team){
 return !g.ended&&g.phase==='live'&&g.offense===team&&!hasPassingOption(g)&&controlsRunner(g,team);
}
function canStartRunnerMove(g,team,stamina){
 const runner=g.actors[g.carrier];
 return runningWithBall(g,team)&&!g.finishContact&&!activeDive(g)&&runner.stamina>=stamina&&runner.cooldown<=0&&!runner.hurdle;
}
export function hurdleProgress(actor){return actor.hurdle>0?clamp(1-actor.hurdle/HURDLE_SECONDS,0,1):null;}
export function hurdleHeight(actor){
 const progress=hurdleProgress(actor);
 return progress===null?0:4*HURDLE_HEIGHT*progress*(1-progress);
}
export function canHurdle(g,team=0){
 return canStartRunnerMove(g,team,HURDLE_STAMINA);
}
export function hurdle(g,team=0){
 if(!canHurdle(g,team))return false;
 const runner=g.actors[g.carrier];
 runner.hurdle=HURDLE_SECONDS;runner.stamina-=HURDLE_STAMINA;runner.cooldown=1.9;
 g.event='HURDLE!';g.detail='Keep running through the landing.';
 return true;
}
export function canUseRunnerMove(g,kind,team=0){
 return (kind==='spin'||kind==='stiffArm'||kind==='dive')&&canStartRunnerMove(g,team,RUNNER_MOVES[kind].stamina);
}
function activeDive(g,previousTime=g.playTime){
 const move=g.runnerMove;
 return g.phase==='live'&&move?.carrier===g.carrier&&['dive','catchDive'].includes(move.kind)&&previousTime-move.started<RUNNER_MOVES[move.kind].duration?move:null;
}
function startRunnerMove(g,kind,runner,defender,side,detail){
 const move=RUNNER_MOVES[kind];
 runner.stamina=Math.max(0,runner.stamina-move.stamina);
 runner.cooldown=Math.max(runner.cooldown,move.cooldown);
 g.runnerMove={kind,carrier:runner.id,defender:defender?.id??null,side,started:g.playTime};
 g.event=move.label;g.detail=detail||move.detail;
}
export function runnerMoveProgress(g,extraTime=0){
 const move=g.runnerMove;
 if(!move||!(g.phase==='live'||g.phase==='dead'))return null;
 const elapsed=g.playTime-move.started+(g.phase==='dead'?g.phaseTime+extraTime:0),duration=RUNNER_MOVES[move.kind].duration;
 return elapsed>=0&&elapsed<duration?elapsed/duration:null;
}
export function runnerMove(g,kind,team=0){
 if(!canUseRunnerMove(g,kind,team))return false;
 const runner=g.actors[g.carrier],sin=Math.sin(runner.yaw),cos=Math.cos(runner.yaw),finish=runner.traits?.finish??75;
 if(kind==='dive'){
  startRunnerMove(g,kind,runner,null,1);
  runner.juke=0;
  Object.assign(g.runnerMove,{dx:-sin*2.15,dz:-cos*2.15});
  return true;
 }
 let target=null,side=1,nearest=Infinity;
 for(const defender of g.actors){
  if(defender.team===team)continue;
  const x=defender.x-runner.x,z=defender.z-runner.z,gap=Math.hypot(x,z);
  const ahead=-sin*x-cos*z,lateral=cos*x-sin*z;
  const inReach=kind==='spin'?gap<2.65&&ahead>=gap*.36:
   gap<2.05+(finish-75)*.021&&ahead>=-.85&&Math.abs(lateral)>=gap*.50;
  if(!inReach||gap>=nearest||!tackleClear(g,defender,runner))continue;
  target=defender;nearest=gap;side=Math.sign(lateral)||1;
 }
 const detail=target?(kind==='spin'?'You slipped past ':'You pushed away ')+target.shortName+'.':null;
 startRunnerMove(g,kind,runner,target,side,detail);
 return true;
}
export function canBreakTackle(g,team=0){
 const contact=g.finishContact;
 return runningWithBall(g,team)&&!!contact?.breakWindow&&g.playTime-contact.started<contact.breakWindow;
}
function breakTackle(g,team){
 if(!canBreakTackle(g,team))return;
 const runner=g.actors[g.carrier],defender=g.actors[g.finishContact.defender];
 const dx=defender.x-runner.x,dz=defender.z-runner.z;
 const side=Math.sign(Math.cos(runner.yaw)*dx-Math.sin(runner.yaw)*dz)||1;
 g.finishContact=null;
 startRunnerMove(g,'breakTackle',runner,defender,side);
}
const statsFor=(g,team)=>g.statsByTeam?.[team]||(team===0?g.stats:null);
const addStat=(g,team,key,amount=1)=>{
 if(g.twoPointTry==='active'&&key!=='twoPointAttempts')return;
 const stats=statsFor(g,team);
 if(stats)stats[key]=(stats[key]||0)+amount;
};
const roundYards=n=>Math.round(n*10)/10;
export function createGame(difficulty='pro',options={}){
 const names=Array(TEAM_SIZE*2).fill('');
 if(!DIFFICULTIES[difficulty])difficulty='pro';
 const g={difficulty,actors:names.map((name,i)=>({id:i,name,team:i<TEAM_SIZE?0:1,x:0,z:0,vx:0,vz:0,yaw:0,moving:0,stamina:100,juke:0,cooldown:0,role:''})),offense:0,line:30,goal:20,down:1,scores:[0,0],clock:REGULATION_SECONDS,clockRunsBetweenPlays:false,overtime:false,phase:'ready',phaseTime:0,playTime:0,play:'deep',carrier:0,control:0,selected:1,ball:null,passResult:null,passSequence:0,event:'YOUR BALL',detail:'Pick a play. Gain 10 yards for a first down.',stats:{passes:0,passAttempts:0,incompletions:0,interceptions:0,interceptionsThrown:0,tackles:0,touchdowns:0},ended:false};
 if(options.teamIds)g.teamIds=options.teamIds.slice();
 g.weather=normalizeWeather(options.weather);g.teamNames=options.teamNames||['Dallas Cowboys','Kansas City Chiefs'];g.teamRosters=options.teamRosters||[teamRoster('dallas-cowboys'),teamRoster('kansas-city-chiefs')];g.offenseNumbers=options.offenseNumbers||[null,null];g.playerTraits=options.playerTraits!==false;initMedical(g,options);lineup(g);return g;
}
function setIdentity(g,a,plan,unit){
 const p=plan.player;Object.assign(a,{role:plan.role,name:p.name,shortName:p.shortName,playerId:p.id,position:plan.specialRole||p.position,depthSlot:plan.depthSlot,specialRole:plan.specialRole||null,unit,jerseyNumber:plan.number,backupFor:plan.backupFor||null,customProfile:p.customProfile||null,traits:g.playerTraits===false?{...NEUTRAL_TRAITS}:(p.customTraits||playerTraits(p.id,p.position))});
}
function assignPlayers(g){
 const defenseRoles=['DE','DT','DT','DE','LB','LB','LB','CB','CB','S','S'];
 g.specialTeams=null;g.runnerMove=null;g.personnelVersion=(g.personnelVersion||0)+1;
 for(const team of [0,1]){
  const unit=team===g.offense?'offense':'defense',plans=g.teamRosters[team][unit].map((p,i)=>({player:p,role:(unit==='offense'?OFFENSE_FORMATION[i].role:defenseRoles[i]),depthSlot:p.depthSlot,number:unit==='offense'?(g.offenseNumbers[team]?.[i]??p.number):p.number}));
  substituteUnit(g,team,plans).forEach((plan,i)=>{const a=g.actors[team*TEAM_SIZE+i];setIdentity(g,a,plan,unit);a.stamina=100;a.hurdle=a.juke=a.cooldown=a.moving=a.vx=a.vz=0;a.blocking=a.blockedBy=null;a.blockRemaining=a.blockCooldown=0;a.shedBlock=false;});
 }
}
function assignSpecialTeams(g,kind){
 assignPlayers(g);g.specialTeams={kind,kickingTeam:g.offense};
 for(const team of [0,1]){
  const kicking=team===g.offense;if(!kicking&&['fieldGoal','extraPoint'].includes(kind))continue;
  const plans=specialTeamUnit(g.teamRosters[team],kind,kicking).map(p=>({player:p,number:p.number,role:p.specialRole==='LS'?'C':p.position,depthSlot:p.depthSlot,specialRole:p.specialRole}));
  substituteUnit(g,team,plans).forEach((plan,i)=>setIdentity(g,g.actors[team*TEAM_SIZE+i],plan,'specialTeams'));
 }
}
const defenseCall=g=>g.defenseCalls?.[1-g.offense]||'man';
function alignDefense(g){
 const d=direction(g.offense),team=1-g.offense,call=defenseCall(g),front=g.defensiveFront??0;
 for(let slot=0;slot<TEAM_SIZE;slot++){
  const a=g.actors[team*TEAM_SIZE+slot],[x,depth]=defensiveAlignment(call,front,slot);
  const conversion=g.twoPointTry==='active';
  const closeDepth=slot<4?1.1:slot<7?Math.min(depth,3.4):Math.min(depth,9.5);
  const z=g.line+d*(conversion?closeDepth:depth);
  a.x=conversion&&slot<4?x*.84:x;
  a.z=conversion?z:call==='man'?z:clamp(z,-49,49);
  a.yaw=d<0?Math.PI:0;
 }
}
export function chooseDefense(g,play,team=0){
 if(g.ended||g.phase!=='ready'||team!==1-g.offense||!DEFENSIVE_PLAYS.some(call=>call.id===play))return false;
 g.defenseCalls??=['man','man'];
 g.defenseCalls[team]=play;
 alignDefense(g);
 return true;
}
export function lineup(g,carryClock=false){
 g.clockRunsBetweenPlays=carryClock;
 const d=direction(g.offense),o=g.offense*TEAM_SIZE;
 // Fronts vary between downs. Wide fronts leave room inside; pinched fronts
 // invite a cut outside. Every defender remains an ordinary, solid player.
 g.defensiveFront=(g.snapSerial||0)%4;
 for(let i=0;i<TEAM_SIZE;i++){
  const a=g.actors[o+i],{x,depth,role}=OFFENSE_FORMATION[i];
  a.x=x;a.z=g.line+d*depth;a.yaw=d<0?0:Math.PI;a.role=role;
 }
 alignDefense(g);
 assignPlayers(g);g.finishContact=null;g.tacklePose=null;g.qbSlide=false;g.finishAttempted=false;g.runFit=null;g.scramble=null;g.returnPlay=null;g.placeKick=null;g.passResult=null;
 g.carrier=o;g.control=g.offense===0?0:closestDefender(g);if(g.multiplayer){g.controls=[0,0];for(const team of [0,1])g.controls[team]=team===g.offense?o:closestDefender(g,team);g.control=g.controls[0];}g.selected=o+1;g.ball=null;g.playTime=0;g.phaseTime=0;g.phase='ready';
}
export function snap(g,play='deep'){
 if(g.phase!=='ready'||g.ended)return false;
 if(play==='punt')return punt(g);
 if(play==='fieldGoal')return beginPlaceKick(g);
 const call=playById(play);if(!call||call.tryOnly&&g.twoPointTry!=='active')return false;
 if(g.twoPointTry==='active')addStat(g,g.offense,'twoPointAttempts');
 startMedicalPlay(g);g.snapSerial=(g.snapSerial||0)+1;g.play=play;g.phase='live';g.playTime=g.phaseTime=0;g.passResult=null;g.finishContact=null;g.finishAttempted=false;
 if(RUN_PLAYS[play]){const plan=RUN_PLAYS[play];g.runFit={front:g.defensiveFront,readTime:g.defensiveFront%2?1.25:.65,lane:plan.lane};g.carrier=g.offense*TEAM_SIZE+plan.runner;const runner=g.actors[g.carrier];runner.x=(plan.startLane??plan.lane)*.55;runner.z=g.line-direction(g.offense)*(plan.startDepth??(plan.runner===0?5:3.8));runner.juke=play==='qbSneak'?.15:g.difficulty==='rookie'?.65:.35;if(g.multiplayer){g.controls[g.offense]=g.carrier;g.control=g.controls[0];}if(g.offense===0)g.control=g.carrier;g.event=plan.name.toUpperCase()+(plan.runner===0?' · QB KEEPER!':' · HANDOFF!');g.detail=g.offense===0?call.detail+'.'+' Shift to sprint · Space to juke.':'Touch the ball carrier and press Space to tackle.';}
 else {const plan=call;g.selected=g.offense*TEAM_SIZE+(plan.target||1);g.event=g.offense===0?(plan.new?plan.name.toUpperCase():'FIND YOUR RECEIVER'):'PLAY DEFENSE';g.detail=g.offense===0?(plan.new?plan.detail+'. ':'')+'1–5 select a receiver · Space to throw · Watch for the rush!':'Touch the ball carrier and press Space to tackle · E switches defender.'}
 return true;
}
// Arcade special teams: automatic catches put the player straight into the return.
export function punt(g){
 if(g.ended||g.twoPointTry==='active'||g.returnPlay||!['ready','live'].includes(g.phase)||g.carrier!==g.offense*TEAM_SIZE||(g.phase==='live'&&(RUN_PLAYS[g.play]||g.scramble?.committed)))return false;
 return kick(g,'punt');
}
export function kickoff(g){return g.ended?false:kick(g,'kickoff')}
export function chooseTry(g,choice,team=0){
 if(g.ended||!g.pendingTry||g.phase!=='dead'||g.offense!==team)return false;
 if(choice==='kick')return beginPlaceKick(g,'extraPoint');
 if(choice!=='two')return false;
 const d=direction(team);
 g.pendingTry=false;
 g.pendingKickoff=false;
 g.line=d*48;g.goal=d*50;g.down=1;g.play='deep';
 g.twoPointTry='active';
 lineup(g);
 g.event='TWO-POINT TRY';
 g.detail='One play from the 2-yard line. Reach the end zone for two points.';
 return true;
}
export function beginPlaceKick(g,kind='fieldGoal'){
 if(g.ended||g.twoPointTry==='active'||!['fieldGoal','extraPoint'].includes(kind))return false;
 if(kind==='fieldGoal'&&(g.returnPlay||!['ready','live'].includes(g.phase)||g.carrier!==g.offense*TEAM_SIZE||(g.phase==='live'&&(RUN_PLAYS[g.play]||g.scramble?.committed))))return false;
 if(kind==='extraPoint'&&(!g.pendingTry||g.phase!=='dead'))return false;
 const team=g.offense,d=direction(team),o=team*TEAM_SIZE;if(kind==='extraPoint')g.line=d*35;
 startMedicalPlay(g);assignSpecialTeams(g,kind);
 const from={x:kind==='extraPoint'?0:clamp(g.actors[g.carrier].x,-3.1,3.1),z:g.line-d*KICK_DROP};
 g.kickSequence=(g.kickSequence||0)+1;g.placeKick={id:g.kickSequence,kind,team,direction:d,kicker:o,holder:o+5,longSnapper:o+8,from,goalZ:d*GOALPOST.z,distance:kickDistance(g.line,d),aim:clamp(Math.atan2(d*from.x,Math.abs(d*GOALPOST.z-from.z))/.23,-1,1),power:.8};
 g.pendingTry=false;g.pendingKickoff=false;g.returnPlay=null;g.scramble=null;g.ball=null;g.carrier=o;g.phase='placekick-aim';g.phaseTime=0;
 for(const a of g.actors){a.blocking=a.blockedBy=null;a.blockRemaining=a.blockCooldown=a.moving=a.vx=a.vz=0;}
 for(let i=0;i<TEAM_SIZE;i++){const a=g.actors[o+i];a.x=(i-5)*1.5;a.z=g.line-d*.5;a.yaw=d<0?0:Math.PI;const b=g.actors[(1-team)*TEAM_SIZE+i];b.x=(i-5)*1.8;b.z=g.line+d*2;b.yaw=d<0?Math.PI:0;}
 Object.assign(g.actors[o],{x:from.x-2*d,z:from.z-d*2.6});Object.assign(g.actors[o+5],{x:from.x+d*.65,z:from.z-d*.25});Object.assign(g.actors[o+8],{x:from.x,z:g.line-d*.5});
 if(g.multiplayer){g.controls[team]=o;g.controls[1-team]=(1-team)*TEAM_SIZE;g.control=g.controls[0];}else g.control=team===0?o:(1-team)*TEAM_SIZE;
 g.event=kind==='extraPoint'?'EXTRA POINT · 1 POINT':'FIELD GOAL · 3 POINTS';g.detail=g.actors[o].name+' #'+g.actors[o].jerseyNumber+' is kicking. '+(team===0?'Aim between the posts. Set power, then press Space or KICK.':'Watch the kick. The CPU is lining it up.');return true;
}
export function aimPlaceKick(g,aim,power){if(g.phase!=='placekick-aim')return false;g.placeKick.aim=clamp(Number.isFinite(aim)?aim:g.placeKick.aim,-1,1);g.placeKick.power=clamp(Number.isFinite(power)?power:g.placeKick.power,.15,1);return true;}
export function strikePlaceKick(g,aim=g.placeKick?.aim,power=g.placeKick?.power){
 if(g.phase!=='placekick-aim'||g.ended)return false;aimPlaceKick(g,aim,power);const p=g.placeKick;
 g.ball={kind:p.kind,placeKick:true,from:{...p.from},goalZ:p.goalZ,...kickVelocity(p.direction,p.aim,p.power,g.weather),elapsed:-.32,x:p.from.x,y:.28,z:p.from.z};g.phase='placekick-flight';g.phaseTime=0;g.event='THE KICK IS UP!';g.detail=p.distance+' yards · Watch the ball clear the crossbar.';
 const stats=g.statsByTeam?.[g.offense]||(g.offense===0?g.stats:null);if(stats){const key=p.kind==='extraPoint'?'extraPointAttempts':'fieldGoalAttempts';stats[key]=(stats[key]||0)+1;}return true;
}
export function practicePlaceKicks(g){if(g.multiplayer)return false;g.practiceKicks=true;g.offense=0;g.line=-28;g.goal=-38;lineup(g);return beginPlaceKick(g);}
function finishMatch(g){
 if(g.practiceKicks||g.clock>0||g.pendingTry||g.twoPointTry==='active')return false;
 if(g.scores[0]===g.scores[1]){g.overtime=true;return false;}
 g.ended=true;g.phase='finished';g.clockRunsBetweenPlays=false;
 g.event=g.teamNames[g.scores[0]>g.scores[1]?0:1].toUpperCase()+' WIN!';
 g.detail='Final score: '+g.teamNames[0]+' '+g.scores[0]+' – '+g.teamNames[1]+' '+g.scores[1];
 return true;
}
function finishPlaceKick(g,good){
 completeMedicalPlay(g,'kick');
 const p=g.placeKick,extra=p.kind==='extraPoint',stats=g.statsByTeam?.[g.offense]||(g.offense===0?g.stats:null),cross=goalCrossing(g.ball);
 if(good){g.scores[g.offense]+=extra?1:3;if(stats){const key=extra?'extraPoints':'fieldGoals';stats[key]=(stats[key]||0)+1;}}
 g.event=good?(extra?'EXTRA POINT GOOD!':'FIELD GOAL GOOD!'):cross.y<=GOALPOST.crossbar+KICK_CLEARANCE+1e-6?'NO GOOD · SHORT':cross.x*(-p.direction)<0?'NO GOOD · WIDE LEFT':'NO GOOD · WIDE RIGHT';
 g.detail=(good?(extra?'One extra point!':'Three points! '+p.distance+'-yard field goal.'):'No points this time.')+(g.practiceKicks?' Try another kick in a moment.':extra||good?' Kickoff is next.':' The other team takes possession.');
 g.ball.finished=true;g.ball.y=Math.max(.15,g.ball.y);g.phase='dead';g.phaseTime=0;g.clockRunsBetweenPlays=false;g.pendingTry=false;g.pendingKickoff=extra||good;
 g.nextOffense=1-g.offense;const nextD=direction(g.nextOffense);g.nextLine=g.ball.from.z*nextD<-30?-nextD*30:clamp(g.ball.from.z,-49,49);g.nextDown=1;g.nextGoal=g.nextLine+nextD*10;finishMatch(g);
}
function stepPlaceKick(g,dt){
 const p=g.placeKick;if(g.phase==='placekick-aim'){if(!g.multiplayer&&g.offense===1&&g.phaseTime>1.8){const error=((g.down+g.scores[0]+g.scores[1])%5-2)*.035;strikePlaceKick(g,p.aim+error,Math.min(1,.68+p.distance*.003));}return;}
 const b=g.ball;b.elapsed+=dt;Object.assign(b,kickPosition(b,b.elapsed));
 const runup=clamp((b.elapsed+.32)/.32,0,1),a=g.actors[p.kicker];a.x=p.from.x-2*p.direction*(1-runup);a.z=p.from.z-p.direction*(2.6*(1-runup)+.45);a.moving=runup<1?6:0;
 if(b.elapsed>=0&&((b.z-b.goalZ)*p.direction>=0||b.y<=0||b.elapsed>6)){const good=(b.z-b.goalZ)*p.direction>=0&&kickIsGood(b);if(good)Object.assign(b,goalCrossing(b));finishPlaceKick(g,good);}
}
function kick(g,kind){
 g.finishContact=null;g.finishAttempted=false;g.clockRunsBetweenPlays=false;
 const team=g.offense,d=direction(team),receivingTeam=1-team,returner=receivingTeam*TEAM_SIZE+1,kicker=team*TEAM_SIZE;
 startMedicalPlay(g);assignSpecialTeams(g,kind);
 g.placeKick=null;g.scramble=null;g.pendingTry=false;g.twoPointTry=null;
 for(const a of g.actors){a.blocking=a.blockedBy=null;a.blockRemaining=a.blockCooldown=0;a.shedBlock=false;}
 if(kind==='kickoff'){g.line=-d*15;for(const a of g.actors){a.x=(a.id%TEAM_SIZE-5)*4;a.z=a.team===team?g.line-d*(a.id%2)*2:d*(25+(a.id%4)*5)}}
 const from=kind==='punt'?{x:g.actors[kicker].x,z:g.actors[kicker].z}:{x:0,z:g.line},to={x:kind==='punt'?clamp(from.x,-16,16):-8,z:kind==='punt'?g.line+d*45:d*47},r=g.actors[returner];r.x=to.x;r.z=clamp(to.z,-49,49);
 g.carrier=kicker;g.ball={kind,from,to,target:returner,receivingTeam,elapsed:0,duration:kind==='punt'?2.7:3.1,x:from.x,y:1,z:from.z};g.phase='kick';g.phaseTime=0;g.playTime=0;g.pendingKickoff=false;
 g.control=receivingTeam===0?returner:closestDefender(g);if(g.multiplayer){g.controls[receivingTeam]=returner;g.controls[team]=kicker;g.control=g.controls[0];}
 g.event=kind==='punt'?'PUNT!':'KICKOFF!';g.detail=g.actors[kicker].name+' #'+g.actors[kicker].jerseyNumber+' '+(kind==='punt'?'punts':'kicks')+' to '+r.name+' #'+r.jerseyNumber+'. Catch automatically — then sprint for the end zone!';return true;
}
function stepKick(g,dt){
 const b=g.ball,d=direction(g.offense);b.elapsed+=dt;const t=clamp(b.elapsed/b.duration,0,1);b.x=b.from.x+(b.to.x-b.from.x)*t;b.z=b.from.z+(b.to.z-b.from.z)*t;b.y=1+Math.sin(t*Math.PI)*(b.kind==='punt'?16:13);
 for(const a of g.actors){if(a.id===b.target)continue;const tx=clamp(b.to.x+(a.id%TEAM_SIZE-5)*2.5,-24,24),tz=a.team===g.offense?b.to.z-d*10:b.to.z+d*(5+(a.id%3)*2);move(a,tx,tz,a.team===g.offense?6:4.8,dt)}
 if(t<1)return;const kind=b.kind,receivingTeam=b.receivingTeam,returner=b.target,touchback=Math.abs(b.to.z)>=50;g.offense=receivingTeam;g.line=touchback?-direction(receivingTeam)*30:b.to.z;g.goal=g.line+direction(receivingTeam)*10;g.down=1;g.ball=null;g.playTime=g.phaseTime=0;
 if(touchback){completeMedicalPlay(g,'touchback');lineup(g);g.event='TOUCHBACK';g.detail=g.teamNames[receivingTeam]+' start at their 20-yard line.';finishMatch(g);return}
 g.carrier=returner;g.actors[returner].x=b.to.x;g.actors[returner].z=b.to.z;g.actors[returner].juke=1.1;g.phase='live';g.play='return';g.returnPlay={kind,start:b.to.z,team:receivingTeam};g.control=receivingTeam===0?returner:closestDefender(g);if(g.multiplayer){g.controls[receivingTeam]=returner;g.controls[1-receivingTeam]=closestDefender(g,1-receivingTeam);g.control=g.controls[0]}
 const stats=g.statsByTeam?.[receivingTeam]||(receivingTeam===0?g.stats:null);if(stats)stats.returns=(stats.returns||0)+1;g.event=kind==='punt'?'PUNT RETURN!':'KICK RETURN!';g.detail='Ball caught! Run it back · Shift to sprint · Space to juke. A return touchdown scores six!';
}
export function selectReceiver(g,n){if(!PASS_TARGETS.includes(n))return;g.selected=g.offense*TEAM_SIZE+n}
export function passRead(g,target){
 const q=g.actors[g.offense*TEAM_SIZE],r=g.actors[target];if(!r)return {risk:'COVERED',pressure:0};
 const opponents=g.actors.filter(a=>a.team!==g.offense),dx=r.x-q.x,dz=r.z-q.z,length=dx*dx+dz*dz;
 let coverage=Infinity,lane=Infinity,nearest=Infinity;
 for(const a of opponents){coverage=Math.min(coverage,distance(a,r));nearest=Math.min(nearest,distance(a,q));const t=length?((a.x-q.x)*dx+(a.z-q.z)*dz)/length:0;if(t>.15&&t<.95)lane=Math.min(lane,Math.hypot(a.x-q.x-dx*t,a.z-q.z-dz*t));}
 return {risk:coverage<2.2||lane<.95?'RISKY':coverage<4.5||lane<1.8?'COVERED':'OPEN',pressure:clamp((4.5-nearest)/3.4,0,1)};
}
const PASS_RELEASE_HEIGHT=1.65;
const passArc=b=>b.arc??clamp(1.2+distance(b.from,b.to)*.11,1.7,6.5);

export function passPosition(b,t){
 const arc=passArc(b);
 const y=b.targetHeight==null
  ?PASS_RELEASE_HEIGHT*(1-t)+Math.sin(t*Math.PI)*arc
  :PASS_RELEASE_HEIGHT+(b.targetHeight-PASS_RELEASE_HEIGHT)*t+4*arc*t*(1-t);
 return {x:b.from.x+(b.to.x-b.from.x)*t,z:b.from.z+(b.to.z-b.from.z)*t,y};
}

export function passSlope(b,t){
 const arc=passArc(b);
 return b.targetHeight==null
  ?-PASS_RELEASE_HEIGHT+Math.cos(t*Math.PI)*Math.PI*arc
  :b.targetHeight-PASS_RELEASE_HEIGHT+4*arc*(1-2*t);
}

function passGroundProgress(b){
 if(b.targetHeight==null)return 1;
 // The route lead is at t=1. An uncaught pass continues past it until it hits the turf.
 const curve=4*passArc(b),launchSlope=passSlope(b,0);
 return (launchSlope+Math.sqrt(launchSlope**2+4*curve*PASS_RELEASE_HEIGHT))/(2*curve);
}
export function throwPass(g,target=g.selected){
 if(g.phase!=='live'||!hasPassingOption(g)||!g.actors[target]||g.actors[target].team!==g.offense||!PASS_TARGETS.includes(target%TEAM_SIZE))return false;
 const a=g.actors[g.carrier],r=g.actors[target],d=direction(g.offense),rangeToReceiver=distance(a,r);
 const quick=playById(g.play)?.tryOnly;
 const duration=quick?clamp(.40+rangeToReceiver*.014,.58,1.03):clamp(.65+rangeToReceiver*.02,.8,1.35);
 const routeSpeed=(g.offense===0?7.2:DIFFICULTIES[g.difficulty].cpuRunnerSpeed)*speedFactor(r);
 const lead=routePoint(g.play,target%TEAM_SIZE,g.playTime+duration,routeSpeed);
 const idealTo=lead?{x:lead.x,z:clamp(g.line+d*lead.depth,-54,54)}:{x:r.x,z:clamp(r.z+d*routeSpeed*duration,-54,54)},read=passRead(g,target),moving=clamp((a.moving||0)/DIFFICULTIES[g.difficulty].playerSpeed,0,1),range=clamp((distance(a,idealTo)-28)/25,0,1);
 g.passSequence=(g.passSequence||0)+1;const seed=g.passSequence*11+g.down*13,spread=rainSpread(g.weather,(read.pressure*8+moving*2.1+range*3.2)*accuracyFactor(a)+Math.max(0,75-(a.traits?.accuracy??75))*.035*(.35+range));
 const to={x:idealTo.x+Math.sin(seed*3.71+1.2)*spread,z:idealTo.z+Math.cos(seed*5.13+.7)*spread*.6*d};
 const depth=(idealTo.z-a.z)*d;
 const highThrow=clamp((depth-12)/19,0,1);
 const variation=Math.sin(seed*2.17+.8)*.16;
 const lowThrow=g.passSequence%9===0?.36*(1-highThrow):0;
 const targetHeight=1.43+highThrow*.51+variation-lowThrow;
 g.ball={kind:'pass',id:g.passSequence,fromTeam:g.offense,from:{x:a.x,z:a.z},idealTo,to,pressure:read.pressure,spread,
  arc:clamp(.35+distance(a,to)*.068,.75,4.8),targetHeight,target,elapsed:0,duration,x:a.x,y:PASS_RELEASE_HEIGHT,z:a.z};
 addStat(g,g.offense,'passAttempts');g.scramble=null;g.passResult=null;g.phase='flight';g.phaseTime=0;g.event='BALL IN THE AIR';g.detail=read.pressure>.3?'PRESSURE! This throw may be off target.':read.risk==='RISKY'?'Risky throw — watch the defender in the passing lane!':'Watch your receiver make the catch.';return true;
}
function resolvePass(g,b,kind,point,receiver=null,defender=null,cause='ground',diving=false){
 if(b.resolved)return;b.resolved=true;const team=b.fromTeam??g.offense;
 g.passResult={id:b.id??g.passSequence,kind,fromTeam:team,receiver:receiver?.id??b.target,defender:defender?.id??null,cause:kind==='complete'?'caught':cause,x:point.x,y:point.y,z:point.z};
 const catcher=kind==='interception'?defender:receiver;
 if(catcher&&(kind!=='incomplete'||cause==='dropped')){
  const dx=b.to.x-b.from.x,dz=b.to.z-b.from.z;
  const dy=passSlope(b,b.elapsed/b.duration);
  Object.assign(g.passResult,{caughtAt:g.playTime,anchorX:catcher.x,anchorZ:catcher.z,arrivalTime:b.elapsed,arrivalYaw:Math.atan2(dx,dz),arrivalPitch:Math.atan2(-dy,Math.hypot(dx,dz)),spiral:Math.max(0,b.elapsed-.19)*35});
 }
 if(diving)g.passResult.diving=true;
 if(kind==='complete'){
  addStat(g,team,'passes');g.carrier=receiver.id;
  receiver.juke=diving?0:team===0?DIFFICULTIES[g.difficulty].catchGrace:.14;
  if(g.multiplayer){g.controls[team]=receiver.id;g.control=g.controls[0];}else if(team===0)g.control=receiver.id;
  g.ball=null;g.phase='live';g.phaseTime=0;
  if(diving){
   const x=point.x-receiver.x,z=point.z-receiver.z,gap=Math.hypot(x,z);
   const travel=clamp(1-.8/Math.max(.01,gap),0,.72);
   g.runnerMove={kind:'catchDive',carrier:receiver.id,defender:null,side:1,started:g.playTime,dx:x*travel,dz:z*travel};
  }
  g.event=diving?'DIVING CATCH!':'CAUGHT!';
  g.detail=diving?receiver.shortName+' laid out for the catch!':receiver.shortName+' caught it! '+(team===0?'You control the receiver now. Run for the end zone!':'Stop the receiver! E switches to the nearest defender.');
  return;
 }
 if(kind==='interception'){
  addStat(g,team,'interceptionsThrown');addStat(g,1-team,'interceptions');g.carrier=defender.id;
  if(g.multiplayer){g.controls[1-team]=defender.id;g.control=g.controls[0];}else if(defender.team===0)g.control=defender.id;
  endPlay(g,'interception');return;
 }
 addStat(g,team,'incompletions');g.carrier=team*TEAM_SIZE;endPlay(g,'incomplete');
}
function stepPass(g,dt,before){
 const b=g.ball,cfg=DIFFICULTIES[g.difficulty],ground=passGroundProgress(b);
 const from=b.elapsed/b.duration,to=Math.min((b.elapsed+dt)/b.duration,ground);
 const count=Math.max(1,Math.ceil((to-from)*Math.max(32,distance(b.from,b.to)/.5)));
 const catchRadius=g.difficulty==='rookie'?1.6:g.difficulty==='allstar'?1.15:1.35,swatRadius=Math.max(catchRadius,clamp(cfg.interceptRadius*.64,.72,1.35));
 for(let i=1;i<=count;i++){
  const t=from+(to-from)*i/count,fraction=dt?clamp((t-from)*b.duration/dt,0,1):1,p=passPosition(b,t);Object.assign(b,p);b.elapsed=t*b.duration;
  if(Math.abs(p.x)>=26.65||Math.abs(p.z)>=60){resolvePass(g,b,'incomplete',p,null,null,'bounds');return;}
  if(t<.18||p.y>2.7||p.y<.35)continue;
  let receiver=null,diving=false,defender=null,receiverDistance=Infinity,defenderDistance=Infinity,defenderSide=Infinity;
  for(const a of g.actors){const old=before[a.id],x=old.x+(a.x-old.x)*fraction,z=old.z+(a.z-old.z)*fraction,near=Math.hypot(x-p.x,z-p.z);
   if(a.team===g.offense){
    if(t<.55||!PASS_TARGETS.includes(a.id%TEAM_SIZE)||near>=receiverDistance)continue;
    const reach=catchReach(a,catchRadius);
    const canDive=a.id===b.target&&t>=.75&&p.y<=1.2&&near<=reach+.72&&passSlope(b,t)<0;
    if(near<=reach||canDive){receiver=a;receiverDistance=near;diving=near>reach;}
   }
   else if(a.blockedBy==null&&near<=swatRadius&&near<defenderDistance){defender=a;defenderDistance=near;const dx=b.to.x-b.from.x,dz=b.to.z-b.from.z;defenderSide=Math.abs((x-b.from.x)*dz-(z-b.from.z)*dx)/Math.max(.001,Math.hypot(dx,dz));}
  }
  if(defender&&(!receiver||defenderDistance+.18<receiverDistance)&&defenderSide<.48){if(defenderDistance<=.68){resolvePass(g,b,'interception',p,null,defender,'intercepted');return;}continue;}
  if(defender&&(!receiver||defenderDistance<receiverDistance+.35)){if(defenderDistance<=.9){resolvePass(g,b,'incomplete',p,receiver,defender,'brokenUp');return;}if(receiver)continue;}
  if(receiver){
   if(dropsPass(g,receiver,b))resolvePass(g,b,'incomplete',p,receiver,null,'dropped',diving);
   else resolvePass(g,b,'complete',p,receiver,null,'caught',diving);
   return;
  }
 }
 if(to>=ground)resolvePass(g,b,'incomplete',{...passPosition(b,ground),y:0},null,null,b.pressure>.2?'pressure':b.spread>.5?'offTarget':'ground');
}
export function closestDefender(g,team=0){const a=g.actors[g.carrier];return g.actors.filter(b=>b.team===team&&b.team!==g.offense).sort((b,c)=>distance(a,b)-distance(a,c))[0]?.id??0}
export function switchDefender(g,team=0){if(g.offense===team)return;const id=closestDefender(g,team);if(g.multiplayer){g.controls[team]=id;g.control=g.controls[0]}else g.control=id}
export function action(g,team=0){const control=g.multiplayer?g.controls[team]:g.control;
 if(g.phase==='placekick-aim'){if(g.offense===team)strikePlaceKick(g);return;}
 if(g.phase==='ready'){if(g.offense===team)snap(g,g.play);else if(!g.multiplayer&&team===0)callCpuOffense(g);return}
 if(g.phase!=='live')return;
 if(g.offense===team){
  if(g.finishContact)breakTackle(g,team);
  else if(hasPassingOption(g))throwPass(g);
  else if(!activeDive(g)){
   const a=g.actors[control];
   if(a.cooldown<=0){a.juke=Math.max(a.juke,DIFFICULTIES[g.difficulty].jukeDuration);a.cooldown=2.4;g.event='JUKE!';g.detail='A quick burst past the defense.';}
  }
  return;
 }
 const defender=g.actors[control],carrier=g.actors[g.carrier];
 if(defender.cooldown>0||distance(defender,carrier)>BODY_DISTANCE||hurdleHeight(carrier)>=HURDLE_CLEARANCE)return;
 if(!tackleClear(g,defender,carrier)){
  g.event='BLOCKED!';
  g.detail='Get around the blocker, then touch the ball carrier and press Space.';
  return;
 }
 if(carrier.juke>0){
  g.event='RUNNER DODGED';
  g.detail='Press Space when you make contact after the juke.';
  return;
 }
 defender.cooldown=.65;attemptTackle(g,defender);
}
function move(a,x,z,speed,dt){speed*=speedFactor(a);const dx=x-a.x,dz=z-a.z,l=Math.hypot(dx,dz);if(l<.08){a.moving=a.vx=a.vz=0;return}const amount=Math.min(l,speed*dt),oldX=a.x,oldZ=a.z;a.x=clamp(a.x+dx/l*amount,-25.3,25.3);a.z=clamp(a.z+dz/l*amount,-58,58);a.vx=(a.x-oldX)/dt;a.vz=(a.z-oldZ)/dt;a.yaw=Math.atan2(-dx,-dz);a.moving=amount/dt}
const BODY_DISTANCE=1.08,BLOCK_DISTANCE=1.28;
const isLineman=a=>['LT','LG','C','RG','RT'].includes(a.role);
function blockingUnit(g){const o=g.offense*TEAM_SIZE,protect=hasPassingOption(g)||(g.play==='qbDraw'&&g.playTime<.45);return g.actors.filter(a=>a.team===g.offense&&a.id!==g.carrier&&a.id!==o&&(a.id-o>=6||!protect));}
function releaseBlock(g,a){const b=g.actors[a.blockedBy];if(b?.blocking===a.id)b.blocking=null;a.blockedBy=null;a.blockRemaining=0;a.blockCooldown=1.1;a.shedBlock=true;}
function ageBlocks(g,dt){for(const a of g.actors){a.blockCooldown=Math.max(0,(a.blockCooldown||0)-dt);if(a.blockedBy==null)continue;a.blockRemaining-=dt;const b=g.actors[a.blockedBy];if(!b||b.team!==g.offense||b.id===g.carrier||distance(a,b)>BLOCK_DISTANCE+.35||a.blockRemaining<=0)releaseBlock(g,a);}}
// Sweep the entire movement segment against solid blocker bodies, then slide
// along contact. Even a long step cannot put a defender through a lineman.
function moveDefender(a,x,z,speed,dt,blockers){
 // Contact slows a defender but still permits lateral hand fighting and escape.
 if(a.blockedBy!=null)speed*=.38;
 const old={x:a.x,z:a.z};move(a,x,z,speed,dt);let px=old.x,pz=old.z,dx=a.x-px,dz=a.z-pz;
 for(let pass=0;pass<3;pass++){
  const length=dx*dx+dz*dz;if(length<1e-10)break;let hit=null,first=1;
  for(const b of blockers){const rx=px-b.x,rz=pz-b.z,c=rx*rx+rz*rz-BODY_DISTANCE**2,dot=rx*dx+rz*dz,disc=dot*dot-length*c;if(c<-.001||dot>=0||disc<0)continue;const t=(-dot-Math.sqrt(disc))/length;if(t>=0&&t<=first){first=t;hit=b;}}
  px+=dx*first;pz+=dz*first;if(!hit){dx=dz=0;break;}
  const nx=(px-hit.x)/BODY_DISTANCE,nz=(pz-hit.z)/BODY_DISTANCE;px+=nx*.001;pz+=nz*.001;dx*=1-first;dz*=1-first;const inward=Math.min(0,dx*nx+dz*nz);dx-=nx*inward;dz-=nz*inward;
 }
 a.x=clamp(px,-25.3,25.3);a.z=clamp(pz,-58,58);
}
function movePursuer(g,a,x,z,speed,dt,blockers){
 if(g.finishContact?.defender===a.id){
  const runner=g.actors[g.carrier],dx=a.x-runner.x,dz=a.z-runner.z,gap=Math.hypot(dx,dz);
  x=runner.x+(gap>.01?dx/gap*.8:.8);z=runner.z+(gap>.01?dz/gap*.8:0);
 }else if(g.runnerMove?.defender===a.id&&runnerMoveProgress(g)!=null){
  const move=g.runnerMove,runner=g.actors[move.carrier];
  if(move.kind==='spin')speed*=.42;
  else{
   const dx=a.x-runner.x,dz=a.z-runner.z,gap=Math.hypot(dx,dz);
   const awayX=gap>.01?dx:Math.cos(runner.yaw)*move.side;
   const awayZ=gap>.01?dz:-Math.sin(runner.yaw)*move.side;
   x=a.x+awayX*4;z=a.z+awayZ*4;
   speed=move.kind==='breakTackle'?3.6:3.1;
  }
 }
 moveDefender(a,x,z,speed,dt,blockers);
}
function blockAssignments(g,blockers,defenders){
 const targets=new Map(),used=new Set(),o=g.offense*TEAM_SIZE,d=direction(g.offense),carrier=g.actors[g.carrier];
 for(const b of blockers)if(b.blocking!=null){targets.set(b.id,g.actors[b.blocking]);used.add(b.blocking);}
 const ordered=[...blockers].sort((a,b)=>(a.id-o>=6?0:1)-(b.id-o>=6?0:1));
 for(const b of ordered){if(targets.has(b.id))continue;const k=b.id-o-6,preferred=defenders[[0,1,5,2,3][k]];let target;
  if(preferred&&!used.has(preferred.id)&&(hasPassingOption(g)||(carrier.z-g.line)*d<4))target=preferred;
  else target=defenders.filter(a=>!used.has(a.id)).sort((a,c)=>{const score=a=>distance(b,a)+distance(carrier,a)*.35+((a.z-carrier.z)*d<-1?35:0);return score(a)-score(c);})[0];
  if(target){targets.set(b.id,target);used.add(target.id);}
 }return targets;
}
function detour(a,target,blockers){
 const dx=target.x-a.x,dz=target.z-a.z,length=Math.hypot(dx,dz);if(length<.1)return target;const ux=dx/length,uz=dz/length;
 for(const b of blockers){const along=(b.x-a.x)*ux+(b.z-a.z)*uz,across=(b.x-a.x)*-uz+(b.z-a.z)*ux;if(along<0||along>Math.min(2.4,length)||Math.abs(across)>BODY_DISTANCE+.12)continue;const side=Math.abs(across)>.08?(across>0?-1:1):a.id%TEAM_SIZE%2?1:-1;return {x:clamp(b.x-uz*side*1.65,-24.5,24.5),z:clamp(b.z+ux*side*1.65,-57,57)};}return target;
}
function blockLeverage(b,a){const length=Math.max(.001,distance(a,b)),dx=(a.x-b.x)/length,dz=(a.z-b.z)/length;
 const front=-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz,defenderFront=Math.sin(a.yaw)*dx+Math.cos(a.yaw)*dz;
 return front>.35&&defenderFront>-.1?front:0;
}
function resolveBlocks(g,blockers,defenders,dt){
 // Both players give ground. A receiver cannot stonewall a defensive tackle.
 const mode=g.multiplayer||g.offense===0?g.difficulty:'pro';
 for(const b of blockers)if(b.blocking!=null){const a=g.actors[b.blocking],length=Math.max(.001,distance(a,b)),nx=(a.x-b.x)/length,nz=(a.z-b.z)/length;
  const drive=(hasPassingOption(g)?-.18:.1)+(isLineman(b)?.16:-.45)-(a.role==='DT'?.3:a.role==='DE'?.15:0)+(mode==='rookie'?.1:mode==='allstar'?-.12:0);
  const run=RUN_PLAYS[g.play],lane=runLane(g.play,g.playTime),seal=run&&isLineman(b)&&g.playTime<1.5&&Math.abs(b.x-lane)<6?Math.sign((b.x+a.x)/2-lane)*.85:0;
  for(const p of [a,b]){p.x=clamp(p.x+(nx*drive+seal)*dt,-25.3,25.3);p.z=clamp(p.z+nz*drive*dt,-58,58);}
 }
 // Offensive movement can also close a gap: settle overlap before tackles.
 for(let pass=0;pass<4;pass++)for(const b of blockers)for(const a of defenders){const dx=a.x-b.x,dz=a.z-b.z,length=Math.hypot(dx,dz);if(length>=BODY_DISTANCE)continue;const nx=length>.0001?dx/length:0,nz=length>.0001?dz/length:direction(g.offense),overlap=BODY_DISTANCE-length;
  b.x=clamp(b.x-nx*overlap*.45,-25.3,25.3);b.z=clamp(b.z-nz*overlap*.45,-58,58);a.x=clamp(a.x+nx*overlap*.55,-25.3,25.3);a.z=clamp(a.z+nz*overlap*.55,-58,58);}
 for(const b of blockers){if(b.blocking!=null)continue;const a=defenders.filter(a=>a.blockedBy==null&&!a.blockCooldown&&distance(a,b)<=BLOCK_DISTANCE&&blockLeverage(b,a)>0).sort((a,c)=>distance(a,b)-distance(c,b))[0];if(!a)continue;
  const variation=.84+(((b.id%TEAM_SIZE)*7+(a.id%TEAM_SIZE)*3+g.down*5)%7)*.055,leverage=blockLeverage(b,a),role=isLineman(b)?1:b.role==='TE'?.7:.5;
  b.blocking=a.id;a.blockedBy=b.id;a.blockRemaining=(hasPassingOption(g)?{rookie:2.1,pro:1.15,allstar:.8}:{rookie:1.5,pro:.8,allstar:.55})[mode]*variation*role*(.55+.45*leverage);
 }
 for(const b of blockers)if(b.blocking!=null){const a=g.actors[b.blocking];b.yaw=Math.atan2(b.x-a.x,b.z-a.z);a.yaw=Math.atan2(a.x-b.x,a.z-b.z);}
}
function tackleClear(g,a,carrier){
 const dx=carrier.x-a.x,dz=carrier.z-a.z,length=dx*dx+dz*dz;if(length<.001)return true;
 return !blockingUnit(g).some(b=>{const t=((b.x-a.x)*dx+(b.z-a.z)*dz)/length;return t>.05&&t<.95&&Math.hypot(b.x-a.x-dx*t,b.z-a.z-dz*t)<.57;});
}
function autoSlide(g,qb,defenders,d){
 if(!g.scramble?.committed||g.finishContact||(qb.z-g.line)*d<0||qb.vz*d<2||qb.hurdle>0||qb.juke>0)return false;
 const evading=runnerMoveProgress(g)!=null?g.runnerMove.defender:null;
 return defenders.some(defender=>{
  if(defender.id===evading||distance(defender,qb)>2.35)return false;
  const x=defender.x-qb.x,z=defender.z-qb.z,vx=defender.vx-qb.vx,vz=defender.vz-qb.vz;
  const closing=x*vx+z*vz;
  const ahead=closing<0?clamp(-closing/(vx*vx+vz*vz),0,.18):0;
  return Math.hypot(x+vx*ahead,z+vz*ahead)<=aiTackleReach(g,defender)&&tackleClear(g,defender,qb);
 });
}
const aiTackleReach=(g,defender)=>(g.offense===0&&g.difficulty==='allstar'?1.8:1.5)*tackleFactor(defender);
function stopTackle(g,defender){
 const carrier=g.actors[g.carrier],behindLine=(carrier.z-g.line)*direction(g.offense)<0;
 addStat(g,defender.team,'tackles');
 endPlay(g,hasPassingOption(g)||g.scramble&&behindLine?'sack':'tackle',defender);
 return true;
}
export function attemptTackle(g,defender){
 if(g.phase!=='live'||g.ended)return false;
 if(g.runnerMove?.defender===defender.id&&runnerMoveProgress(g)!=null)return false;
 if(g.finishContact){if(g.finishContact.defender===defender.id)return false;return stopTackle(g,defender);}
 if(activeDive(g))return stopTackle(g,defender);
 const carrier=g.actors[g.carrier],running=RUN_PLAYS[g.play]||g.scramble?.committed||g.passResult?.kind==='complete'||g.returnPlay;
 if(!g.finishAttempted&&running&&(carrier.z-g.line)*direction(g.offense)>=0){
  g.finishAttempted=true;const yards=finishYards(g,carrier,defender);
  const breakWindow=controlsRunner(g,g.offense)&&carrier.stamina>=RUNNER_MOVES.breakTackle.stamina&&(yards>0||carrier.moving>=2.5)
   ?clamp(.48+((carrier.traits?.finish??75)-75)*.009,.35,.68):0;
  if(yards||breakWindow){
   g.finishContact={carrier:carrier.id,defender:defender.id,fromZ:carrier.z,yards,started:g.playTime,breakWindow};
   g.event=breakWindow?'BREAK TACKLE!':'FIGHTING FOR YARDS!';
   g.detail=breakWindow?'Tap Space or the Break Tackle button to pull free.':carrier.shortName+' can drive for up to '+yards+' extra yards. Keep moving forward! A second defender can stop the run.';
   return false;
  }
 }
 return stopTackle(g,defender);
}
export function endPlay(g,reason,tackler=null){
 if(g.ended||g.phase==='dead')return;
 const medicalRevision=g.medical?.revision;
 g.finishContact=null;completeMedicalPlay(g,reason,tackler);
 const injuryTimeout=g.medical?.revision!==medicalRevision&&g.medical?.notice?.type==='injury';
 const a=g.actors[g.carrier],d=direction(g.offense);g.phase='dead';g.phaseTime=0;g.ball=null;a.hurdle=0;
 g.tacklePose=tackler&&(reason==='tackle'||reason==='sack')?{carrier:a.id,tackler:tackler.id}:null;
 g.qbSlide=reason==='slide';
 g.nextOffense=g.offense;g.nextLine=clamp(a.z,-49,49);g.nextDown=g.down+1;g.nextGoal=g.goal;
 if(g.twoPointTry==='active'){
  const good=reason==='touchdown';
  g.twoPointTry=good?'good':'failed';
  if(good){g.scores[g.offense]+=2;addStat(g,g.offense,'twoPointConversions');}
  g.pendingKickoff=true;
  g.nextOffense=1-g.offense;
  g.clockRunsBetweenPlays=false;
  g.event=good?'TWO-POINT CONVERSION GOOD!':'TWO-POINT TRY FAILED';
  g.detail=good?'Two points! Kickoff is next.':
   (reason==='incomplete'?'The pass fell incomplete. ':reason==='interception'?'The defense picked off the pass. ':'The offense fell short. ')+'Kickoff is next.';
  finishMatch(g);
  return;
 }
 const returnPlay=g.returnPlay;
 if(!returnPlay&&!['incomplete','interception','sack'].includes(reason)){
  const yards=roundYards((clamp(a.z,-50,50)-g.line)*d),caught=g.passResult?.kind==='complete';
  if(caught){addStat(g,g.offense,'passingYards',yards);addStat(g,g.offense,'receivingYards',yards);if(reason==='touchdown'){addStat(g,g.offense,'passingTouchdowns');addStat(g,g.offense,'receivingTouchdowns');}}
  else{addStat(g,g.offense,'rushingYards',yards);if(reason==='touchdown')addStat(g,g.offense,'rushingTouchdowns');}
 }if(reason==='sack')addStat(g,1-g.offense,'sacks');
 if(reason==='touchdown'){
  g.scores[g.offense]+=6;g.touchdownSerial=(g.touchdownSerial||0)+1;if(g.multiplayer)g.statsByTeam[g.offense].touchdowns++;else if(g.offense===0)g.stats.touchdowns++;g.event=g.offense===0?'TOUCHDOWN!':g.teamNames[1].toUpperCase()+' TOUCHDOWN';g.detail='Six points! After celebrating, choose the extra point or go for two.';g.nextOffense=1-g.offense;g.nextLine=g.nextOffense===0?30:-30;g.nextDown=1;g.nextGoal=g.nextLine+direction(g.nextOffense)*10;
  g.pendingTry=true;g.pendingKickoff=false;if(returnPlay){g.event=returnPlay.kind==='punt'?'PUNT RETURN TOUCHDOWN!':'KICK RETURN TOUCHDOWN!';const stats=g.statsByTeam?.[g.offense]||(g.offense===0?g.stats:null);if(stats)stats.returnTouchdowns=(stats.returnTouchdowns||0)+1;g.detail='All the way! '+Math.round(Math.abs(a.z-returnPlay.start))+' yards and six points. Choose the extra point or go for two.';}
 }else if(reason==='interception'){
  g.event='INTERCEPTED!';g.nextOffense=1-g.offense;g.nextDown=1;const newDirection=direction(g.nextOffense),touchback=a.z*newDirection<=-50;if(touchback)g.nextLine=-newDirection*30;g.nextGoal=g.nextLine+newDirection*10;g.detail=a.shortName+' intercepted the pass! '+g.teamNames[g.nextOffense]+' take over. '+(touchback?'Touchback — ball at their 20.':'First and ten at the catch spot.');
 }else if(reason==='incomplete'){
  g.nextLine=g.line;g.event='INCOMPLETE';const result=g.passResult;g.detail=result?.cause==='dropped'?g.actors[result.receiver].shortName+' could not hold onto the pass.':result?.cause==='brokenUp'?g.actors[result.defender].shortName+' knocked the pass away!':result?.cause==='bounds'?'The pass went out of bounds.':result?.cause==='pressure'?'The rush forced an off-target pass.':result?.cause==='offTarget'?'The throw missed the receiver.':'The ball hit the ground before a catch.';g.detail+=' No yards gained — ball back at the line.';
 }else if(reason==='dive'){
  g.event='DIVE COMPLETE';
  g.detail='Ball spotted where the dive ended. Choose your next play.';
 }else if(g.qbSlide){
  const yards=Math.round((a.z-g.line)*d);
  g.event='QB SLIDE!';
  g.detail=a.shortName+' slides feet-first for '+yards+' '+(yards===1?'yard':'yards')+'. The play ends at the slide.';
 }else{
  g.event=reason==='bounds'?'OUT OF BOUNDS':reason==='sack'?'SACKED!':'TACKLED';const yards=Math.round((a.z-g.line)*d);g.detail=(yards>=0?'Gained '+yards+' yards.':'Lost '+Math.abs(yards)+' yards.')+' Choose your next play.';
 }
 if(returnPlay&&reason!=='touchdown'){g.nextDown=1;g.nextGoal=g.nextLine+d*10;g.event='RETURN STOPPED';g.detail='A '+Math.max(0,Math.round((a.z-returnPlay.start)*d))+'-yard return. First and ten!';}
 if(!returnPlay&&!['touchdown','interception'].includes(reason)){
  if((g.nextLine-g.goal)*d>=-.05){g.nextDown=1;g.nextGoal=g.nextLine+d*10;g.event=g.qbSlide?'QB SLIDE · FIRST DOWN':reason==='dive'?'DIVE · FIRST DOWN!':'FIRST DOWN!';g.detail='A fresh set of four downs. Keep the drive alive!'}
  else if(g.nextDown>4){g.nextOffense=1-g.offense;g.nextDown=1;g.nextGoal=g.nextLine+direction(g.nextOffense)*10;g.event=reason==='incomplete'?'INCOMPLETE · TURNOVER ON DOWNS':g.qbSlide?'QB SLIDE · TURNOVER ON DOWNS':'TURNOVER ON DOWNS';g.detail='Four tries used. The other team takes the ball.'}
 }
 g.clockRunsBetweenPlays=!returnPlay&&!injuryTimeout&&g.nextOffense===g.offense&&(reason==='tackle'||reason==='sack'||reason==='dive'||g.qbSlide);
 g.returnPlay=null;
 finishMatch(g);
}
// Rate the best passing option with the same coverage and route checks the
// player sees. An escape lane scores its narrowest point, not just its exit.
function cpuReceiver(g,defenders,d,openOnly=false){
 const o=g.offense*TEAM_SIZE;
 let target=null,best=-Infinity;
 for(const slot of PASS_TARGETS){
  const r=g.actors[o+slot],depth=(r.z-g.line)*d,screen=g.play==='screen'&&slot===5;
  if(openOnly&&(depth<3&&!screen||passRead(g,r.id).risk!=='OPEN'))continue;
  const quality=Math.min(...defenders.map(a=>distance(a,r)))+depth*.12+(screen?6:0);
  if(quality>best){best=quality;target=r.id;}
 }
 return target;
}

function escapeLane(qb,defenders,d){
 let best=null;
 for(const side of [-1,1]){
  const x=clamp(qb.x+side*6.7,-21,21),z=qb.z-d*1.3;
  if(Math.abs(x-qb.x)<4)continue;
  let space=Infinity,upfield=Infinity;
  for(const a of defenders){
   const shield=a.blockedBy==null?0:1.1;
   for(const t of [.32,.64,1]){
    const lead=.54*t;
    const dx=qb.x+(x-qb.x)*t-a.x-a.vx*lead;
    const dz=qb.z+(z-qb.z)*t-a.z-a.vz*lead;
    space=Math.min(space,Math.hypot(dx,dz)+shield);
   }
   upfield=Math.min(upfield,Math.hypot(x-a.x,z+d*4-a.z)+shield);
  }
  if(space<1.85||upfield<1.4)continue;
  const score=space+Math.min(8,upfield)*.36;
  if(!best||score>best.score)best={x,z,score};
 }
 return best;
}

// Only solo CPU passers use this. They keep their passing options during the
// rollout, then become a regular runner once they commit upfield.
function cpuQuarterback(g,cfg,qb,defenders,d){
 const elapsed=g.playTime,athleticism=qb.traits?.speed??75;
 const willingRunner=athleticism>=83||(g.snapSerial+g.down)%3===0;
 if(g.scramble){
  const escape=g.scramble,age=elapsed-escape.since;
  const nearExit=Math.abs(qb.x-escape.x)<3.85;
  const runRoom=nearExit&&defenders.every(a=>a.blockedBy!=null||(a.z-qb.z)*d<1||Math.abs(a.x-escape.x)>3.1-(athleticism-75)*.045);
  if((qb.z-g.line)*d>=0||age>=.37&&runRoom&&willingRunner){
   escape.upfield=true;escape.committed=true;
   g.event='QB TAKES OFF!';
   g.detail=qb.shortName+' tucks the ball and runs. Close the lane and make the tackle!';
   return false;
  }
  if(Math.abs(qb.x-escape.x)<1.55||age>.76)escape.upfield=true;
  if(age>=.23&&elapsed>=escape.nextRead){
   escape.nextRead=elapsed+.11;
   const open=cpuReceiver(g,defenders,d,true);
   if(open!==null)return throwPass(g,open);
   const rush=defenders.some(a=>a.blockedBy==null&&distance(qb,a)<2.65);
   if(age>1.65||rush&&elapsed>=cfg.throwTime-.44)return throwPass(g,cpuReceiver(g,defenders,d));
  }
  return false;
 }
 const threatRadius=5.24+(athleticism-75)*.071+(willingRunner?.22:0);
 const threatened=elapsed>=Math.max(.56,cfg.throwTime*.42)&&defenders.some(a=>{
  const lead=a.blockedBy==null?.31:.13;
  const dx=a.x+a.vx*lead-qb.x,dz=a.z+a.vz*lead-qb.z;
  return Math.hypot(dx,dz)<threatRadius-(a.blockedBy==null?0:.55);
 });
 if(threatened){
  if(elapsed>=cfg.throwTime*.71){
   const open=cpuReceiver(g,defenders,d,true);
   if(open!==null)return throwPass(g,open);
  }
  const lane=escapeLane(qb,defenders,d);
  if(lane){
   g.scramble={x:lane.x,z:lane.z,since:elapsed,nextRead:elapsed+.23,upfield:false,committed:false};
   g.event='QB SCRAMBLE!';
   g.detail=qb.shortName+' escapes the pocket. Stay with the receivers or close the running lane.';
   return false;
  }
 }
 return elapsed>=cfg.throwTime&&throwPass(g,cpuReceiver(g,defenders,d));
}

function callCpuOffense(g){
 if(g.twoPointTry==='active'){
  const index=((g.touchdownSerial||0)+Math.floor(g.clock))%GOAL_LINE_PLAYS.length;
  snap(g,GOAL_LINE_PLAYS[index].id);
  return;
 }
 if(g.down===4){
  if(kickDistance(g.line,direction(g.offense))<=58)beginPlaceKick(g);
  else punt(g);
  return;
 }
 if(!g.teamIds){snap(g,SCRIMMAGE_PLAYS[(g.down+Math.floor(g.clock))%SCRIMMAGE_PLAYS.length].id);return;}
 const qb=g.actors[g.offense*TEAM_SIZE],book=teamPlaybook(g.teamIds[g.offense],qb.traits?.speed);
 const yards=(g.goal-g.line)*direction(g.offense);
 snap(g,cpuPlay(book,g.down,yards,g.clock));
}

export function step(g,input,dt){
 if(g.ended)return;
 g.phaseTime+=dt;
 if(gameClockRunning(g))g.clock=Math.max(0,g.clock-dt);
 if(['placekick-aim','placekick-flight'].includes(g.phase)){stepPlaceKick(g,dt);return;}
 if(g.phase==='kick'){stepKick(g,dt);return;}
 if(g.phase==='ready'||g.phase==='dead'){
  if(g.clock<=0&&finishMatch(g))return;
  if(g.phase==='ready'){
   if(!g.multiplayer&&g.offense===1&&g.phaseTime>=CPU_DEFENSE_CALL_SECONDS)callCpuOffense(g);
   return;
  }
  if(g.phaseTime<=2.5)return;
  if(g.practiceKicks){practicePlaceKicks(g);return;}
  if(g.pendingTry){
   if(!g.multiplayer&&g.offense===1){
    const margin=g.scores[1]-g.scores[0];
    const goForTwo=g.clock<=120&&[-5,-2,1].includes(margin);
    chooseTry(g,goForTwo?'two':'kick',1);
   }
   return;
  }
  if(g.pendingKickoff){kickoff(g);return;}
  g.offense=g.nextOffense;g.line=g.nextLine;g.down=g.nextDown;g.goal=g.nextGoal;
  lineup(g,g.clockRunsBetweenPlays===true);
  g.event=g.offense===0?'YOUR BALL':'DEFEND YOUR END ZONE';
  g.detail=g.offense===0?'Pick a play to snap the ball.':g.teamNames[1]+' are calling a play. Get ready!';
  return;
 }
 g.playTime+=dt;ageBlocks(g,dt);const cfg=DIFFICULTIES[g.difficulty],call=defenseCall(g),d=direction(g.offense),o=g.offense*TEAM_SIZE,f=(1-g.offense)*TEAM_SIZE,carrier=g.actors[g.carrier],blockers=blockingUnit(g),defenders=g.actors.slice(f,f+TEAM_SIZE),targets=blockAssignments(g,blockers,defenders),before=g.actors.map(a=>({x:a.x,z:a.z})),run=RUN_PLAYS[g.play];
 const dive=activeDive(g,g.playTime-dt);
 if(dive){
  const runner=g.actors[dive.carrier],elapsed=g.playTime-dive.started;
  const start=clamp((elapsed-dt)/DIVE_TRAVEL_SECONDS,0,1),end=clamp(elapsed/DIVE_TRAVEL_SECONDS,0,1);
  const advance=(1-start)**2-(1-end)**2;
  runner.x=clamp(runner.x+dive.dx*advance,-25.3,25.3);
  runner.z=clamp(runner.z+dive.dz*advance,-50,50);
  if(Math.hypot(dive.dx,dive.dz)>.01)runner.yaw=Math.atan2(-dive.dx,-dive.dz);
 }
 for(const a of g.actors){a.juke=Math.max(0,a.juke-dt);a.hurdle=Math.max(0,(a.hurdle||0)-dt);a.cooldown=Math.max(0,a.cooldown-dt);a.moving=0}
 for(const control of g.multiplayer?g.controls:[g.control]){if(control===dive?.carrier)continue;const user=g.actors[control],controls=typeof input==='function'?input(user.team):input;let ix=controls.x||0,iz=controls.z||0,l=Math.max(1,Math.hypot(ix,iz));ix/=l;iz/=l;const sprint=controls.sprint&&user.stamina>0&&Math.hypot(ix,iz)>.1;user.stamina=clamp(user.stamina+(sprint?-22:17)*dt,0,100);const speed=cfg.playerSpeed*(sprint?1.28:1)*(user.juke>0?1.2:1);
  if(user.team!==g.offense)movePursuer(g,user,user.x+ix*10,user.z+iz*10,speed,dt,blockers);
  else if(g.phase==='live'||g.offense===1){
   const runBoost=run&&user.id===g.carrier?1.06:1;
   const contactSlowdown=g.finishContact?.carrier===user.id ? .62 : 1;
   move(user,user.x+ix*10,user.z+iz*10,speed*runBoost*contactSlowdown,dt);
  }
 }
 for(const a of g.actors){
  if(a.id===dive?.carrier||(g.multiplayer?g.controls.includes(a.id):a.id===g.control))continue;
  if(a.team===g.offense){
   if(a.id===g.carrier&&(g.carrier!==o||run||g.scramble?.upfield)){if(g.play==='qbDraw'&&g.playTime<.45){move(a,0,g.line-d*5,3,dt);continue;}const near=[...defenders].filter(b=>b.blockedBy==null).sort((b,c)=>distance(a,b)-distance(a,c))[0];let tx=run&&(a.z-g.line)*d<5?runLane(g.play,g.playTime):a.x;if(near&&distance(a,near)<5)tx=clamp(a.x+(a.x>=near.x?5:-5),-22,22);move(a,tx,a.z+d*10,(g.offense===0?7.3:cfg.cpuRunnerSpeed)*(run?1.06:1),dt)}
   else if(a.id===o){
    if(g.scramble)move(a,g.scramble.x,g.scramble.z,cfg.cpuRunnerSpeed*.98,dt);
    else move(a,0,g.line-d*5,3,dt);
   }
   else if(targets.has(a.id)){
    const enemy=targets.get(a.id),k=a.id-o-6;
    if(a.blocking!=null){const length=Math.max(.01,distance(a,enemy));move(a,enemy.x-(enemy.x-a.x)/length*BODY_DISTANCE,enemy.z-(enemy.z-a.z)/length*BODY_DISTANCE,.65,dt);}
    else if(hasPassingOption(g)){const home=(k-2)*2.8;move(a,home+clamp(enemy.x-home,-.75,.75),g.line+d*.4,6.6,dt);}
    else{const ahead=(enemy.z-carrier.z)*d,tx=ahead>=-1?enemy.x:carrier.x+(k%3-1)*2.2,tz=ahead>=-1?enemy.z-d*1.1:carrier.z+d*4;move(a,tx,tz,cfg.teammateSpeed*(isLineman(a)?.92:1.02),dt);}
   }
   else {const k=a.id-o,speed=g.offense===0?7.2:cfg.cpuRunnerSpeed,route=routePoint(g.play,k,g.playTime,speed*speedFactor(a));let tx=[0,-21,21,-10,10,5][k],tz=g.line+d*Math.min(43,g.playTime*speed*speedFactor(a));if(k===5){tx=-6;tz=g.line+d*Math.min(14,g.playTime*4)}if(k===4)tz=g.line+d*Math.min(30,g.playTime*6.2);if(g.play==='slant'){tx=[0,7,-7,13,-4,6][k];tz=g.line+d*Math.min(27,g.playTime*6.6)}if(route){tx=route.x;tz=g.line+d*route.depth;}if(g.phase==='flight'&&g.ball?.target===a.id&&(g.ball.spread<.5||g.ball.elapsed>.22)){tx=g.ball.to.x;tz=g.ball.to.z}move(a,tx,tz,speed,dt)}
  }else{
   if(g.playTime<(g.offense===0?cfg.reaction:.28))continue;const k=a.id%TEAM_SIZE,predict=g.offense===0?cfg.pursuit:.25;let target;
   const blitz=call==='blitz'&&k<7,zone=call==='zone'&&k>=4;
   const pursuit={x:clamp(carrier.x+carrier.vx*predict,-24,24),z:carrier.z+carrier.vz*predict};
   if(g.phase==='flight')target=zone?zoneTarget(k,g.line,d,g.ball.to):g.ball.to;
   else if(blitz)target=pursuit;
   else if(run&&g.runFit&&g.playTime<g.runFit.readTime&&k<=6){
    const wide=g.runFit.front%2===1,pinch=g.runFit.front===2,lanes=wide?[-7,-3.8,3.8,7,10,4,-10]:[-6,-2,2,6,pinch?5:8,0,pinch?-5:-8];
    if(g.play==='qbSneak'&&wide)lanes[5]=g.runFit.front===1?1.2:-.8;
    target={x:lanes[k],z:g.line+d*(k<4?-.3:g.play==='qbSneak'&&wide&&k===5?6.5:4.5)};
   }
   else if(g.carrier!==o||g.scramble?.committed||(run&&g.playTime>.45)||k<4||(!zone&&g.playTime>4.2)||(zone&&(carrier.z-g.line)*d>1))target=pursuit;
   else if(zone)target=zoneTarget(k,g.line,d);
   else if(k>=9){const r=g.actors[o+(k===9?1:2)];target={x:r.x*.65,z:Math.max(-49,Math.min(49,r.z+d*7))};}
   else {const assignment={4:4,5:5,6:3,7:1,8:2},r=g.actors[o+assignment[k]];target={x:clamp(r.x+r.vx*predict,-24,24),z:r.z+d*(g.offense===0&&g.difficulty!=='rookie'?.6:2.2)}}
   const ds=g.offense===0?cfg.defenderSpeed:cfg.teammateSpeed,path=detour(a,target,blockers);movePursuer(g,a,path.x,path.z,ds,dt,blockers);
  }
 }
 resolveBlocks(g,blockers,defenders,dt);for(const a of g.actors){a.vx=(a.x-before[a.id].x)/dt;a.vz=(a.z-before[a.id].z)/dt;a.moving=Math.hypot(a.vx,a.vz);}
 if(g.phase==='flight'){stepPass(g,dt,before);return;}
 if((g.multiplayer||g.offense===0)&&hasPassingOption(g)&&(carrier.z-g.line)*d>.05){
  g.scramble={committed:true,upfield:true};
  g.event='QB TAKES OFF!';
  g.detail='Keep running. The QB slides automatically when a defender closes in.';
 }
 if(!g.multiplayer&&g.offense===1&&hasPassingOption(g)&&cpuQuarterback(g,cfg,carrier,defenders,d))return;
 const ballCarrier=g.actors[g.carrier];
 if(g.finishContact){const limit=g.finishContact.fromZ+d*g.finishContact.yards;if((ballCarrier.z-limit)*d>0)ballCarrier.z=limit;}
 if(ballCarrier.z*d>=50){endPlay(g,'touchdown');return}
 if(Math.abs(ballCarrier.x)>=25.25){endPlay(g,'bounds');return}
 if(!dive&&g.carrier===o&&autoSlide(g,ballCarrier,defenders,d)){endPlay(g,'slide');return;}
 if(g.finishContact){
  const c=g.finishContact,elapsed=g.playTime-c.started;
  if(elapsed>=.7||elapsed>=(c.breakWindow||0)&&(ballCarrier.z-c.fromZ)*d>=c.yards){
   stopTackle(g,g.actors[c.defender]);return;
  }
  if(g.event==='BREAK TACKLE!'&&!canBreakTackle(g,g.offense)){
   g.event='FIGHTING FOR YARDS!';
   g.detail='Keep driving forward.';
  }
 }
 if(ballCarrier.juke<=0&&hurdleHeight(ballCarrier)<HURDLE_CLEARANCE&&g.playTime>(g.play==='qbSneak'?.2:.5)){for(const a of defenders)if(!(g.multiplayer?g.controls.includes(a.id):a.id===g.control)&&distance(a,ballCarrier)<aiTackleReach(g,a)&&tackleClear(g,a,ballCarrier)){attemptTackle(g,a);if(g.phase==='dead')return;}}
 if(dive?.kind==='dive'&&g.playTime-dive.started>=DIVE_TRAVEL_SECONDS){endPlay(g,'dive');return;}
 if(g.playTime>22)endPlay(g,'tackle');
}
