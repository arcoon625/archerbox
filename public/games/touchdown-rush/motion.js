import {animateCatch} from './catch-motion.js?v=divingplays1';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=value=>{const t=clamp(value,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const line=new Set(['LT','LG','C','RG','RT','DT','DE']);
const defensiveStance=new Set(['LB','CB','S']);

function poseCurve(keys,time){
 const next=keys.findIndex(key=>key[0]>time);
 if(next<0)return keys.at(-1).slice(1);
 if(next===0)return keys[0].slice(1);
 const [start,...from]=keys[next-1],[end,...to]=keys[next],t=smooth((time-start)/(end-start));
 return from.map((value,i)=>mix(value,to[i],t));
}

function plantLeg(rig,i,ankleY,ankleZ,footAngle){
 const thigh=.43,shin=.40,dy=ankleY-rig.legs[i].position.y,dz=ankleZ;
 const reach=clamp(Math.hypot(dy,dz),.10,thigh+shin-.0001);
 const bend=Math.acos(clamp((reach**2-thigh**2-shin**2)/(2*thigh*shin),-1,1));
 const hip=Math.atan2(-dz,-dy)+Math.acos(clamp((thigh**2+reach**2-shin**2)/(2*thigh*reach),-1,1));
 rig.legs[i].rotation.set(hip,0,0);
 rig.knees[i].rotation.set(-bend,0,0);
 rig.ankles[i].rotation.set(footAngle-hip+bend,0,0);
}

const releasePose=[
 // Time, throwing shoulder pitch and spread, elbow bend, trunk turn and lean.
 [0,.30,-.32,1.43,-.08,-.06],
 [.085,-2.26,.64,.58,.36,.025],
 [.145,-3.22,.60,.81,.19,.005],
 [.205,-4.41,.29,.18,-.22,-.12],
 [.33,-4.83,-.48,.48,-.43,-.24],
 [.57,-6.09,.13,.44,0,-.04]
];

function throwPass(rig,time,run){
 const [shoulder,spread,elbow,twist,lean]=poseCurve(releasePose,time);
 const blend=1-smooth((time-.45)/.15),armPitch=time>.35?shoulder+2*Math.PI:shoulder;
 rig.arms[1].rotation.set(mix(rig.arms[1].rotation.x,armPitch,blend),-.18*blend,mix(rig.arms[1].rotation.z,spread,blend));
 rig.elbows[1].rotation.x=mix(rig.elbows[1].rotation.x,elbow,blend);
 rig.upperBody.rotation.y+=twist*blend;
 rig.upperBody.rotation.x=mix(rig.upperBody.rotation.x,lean,blend);
 rig.arms[0].rotation.x+=.54*blend;
 rig.elbows[0].rotation.x+=.32*blend;
 if(run<.28){
  plantLeg(rig,0,.16,-.21*smooth(time/.18)*blend,0);
  plantLeg(rig,1,.16,.17*smooth(time/.18)*blend,-.12*blend);
 }
}

function takeContact(root,rig,contact){
 const {time,side=1,role}=contact,wrap=smooth(time/.19),fall=smooth((time-.11)/.47),attacker=role==='tackler';
 const hip=mix(rig.upperBody.position.y,.82-.25*fall,wrap);
 rig.upperBody.position.y=hip;
 rig.upperBody.rotation.x=mix(rig.upperBody.rotation.x,-.29,wrap);
 rig.upperBody.rotation.y=mix(rig.upperBody.rotation.y,side*.30,wrap);rig.upperBody.rotation.z=side*.13*fall;
 rig.head.rotation.set(.17*wrap,-side*.11*wrap,0);
 for(let i=0;i<2;i++){
  rig.legs[i].position.y=hip-.015;
  plantLeg(rig,i,.16+.11*fall,i===0?-.23:.26,.30*fall);
  rig.arms[i].rotation.x=mix(rig.arms[i].rotation.x,attacker?1.29:i===1?.29:.81,wrap);
  rig.arms[i].rotation.z=mix(rig.arms[i].rotation.z,(i===0?-1:1)*(attacker?-.25:.32),wrap);
  rig.elbows[i].rotation.x=mix(rig.elbows[i].rotation.x,attacker?.91:i===1?1.65:.67,wrap);
 }
 root.rotation.x=-1.38*fall;
 root.rotation.z=side*.27*fall;
 root.position.y=root.scale.y*.21*fall;
}

function hurdleStride(rig,progress){
 const lift=Math.sin(Math.PI*progress);
 const land=Math.sin(Math.PI*smooth((progress-.72)/.28));
 rig.upperBody.rotation.x-=.24*lift+.13*land;
 rig.upperBody.rotation.z+=.095*lift;
 rig.head.rotation.x+=.14*lift;
 rig.arms[0].rotation.x=mix(rig.arms[0].rotation.x,1.04,lift);
 rig.elbows[0].rotation.x=mix(rig.elbows[0].rotation.x,.70,lift);
 const hips=[1.46,-.54],knees=[-1.06,-1.59];
 for(let i=0;i<2;i++){
  rig.legs[i].rotation.x=mix(rig.legs[i].rotation.x,hips[i],lift);
  rig.knees[i].rotation.x=mix(rig.knees[i].rotation.x,knees[i],lift);
  rig.ankles[i].rotation.x=mix(rig.ankles[i].rotation.x,i===0?-.10:.32,lift);
 }
}

function tuckBall(rig,index){
 const side=index===0?-1:1;
 rig.arms[index].rotation.set(.31,-.10*side,-.13*side);
 rig.elbows[index].rotation.x=1.64;
 rig.hands[index].rotation.set(-.09,.14*side,0);
}

function divePose(root,rig,extension,catching,landing){
 if(!catching){
  // The field coordinates follow the ball spot. Keep the hips behind the reach.
  const offset=1.52*extension;
  root.position.x+=Math.sin(root.rotation.y)*offset;
  root.position.z+=Math.cos(root.rotation.y)*offset;
 }
 root.rotateX(-1.34*extension);
 root.position.y+=(.36-.25*landing)*extension;
 rig.upperBody.rotation.x=mix(rig.upperBody.rotation.x,-.06,extension);
 rig.head.rotation.x=mix(rig.head.rotation.x,.43,extension);
 for(let i=0;i<2;i++){
  rig.legs[i].rotation.x=mix(rig.legs[i].rotation.x,i===0?-.17:.24,extension);
  rig.knees[i].rotation.x=mix(rig.knees[i].rotation.x,i===0?-.42:-.84,extension);
  rig.ankles[i].rotation.x=mix(rig.ankles[i].rotation.x,.34,extension);
  if(catching)continue;
  rig.arms[i].rotation.x=mix(rig.arms[i].rotation.x,i===1?2.72:2.26,extension);
  rig.arms[i].rotation.z=mix(rig.arms[i].rotation.z,i===1?.18:-.26,extension);
  rig.elbows[i].rotation.x=mix(rig.elbows[i].rotation.x,i===1?.14:.58,extension);
 }
}

function carrierMove(root,rig,{kind,progress,side},carryLeft){
 if(kind==='dive'){
  const extension=smooth(progress/.34)*(1-smooth((progress-.55)/.40));
  divePose(root,rig,extension,false,smooth((progress-.32)/.19));
  return;
 }
 if(kind==='catchDive')return;
 const peak=Math.sin(Math.PI*progress);
 if(kind==='spin'){
  const turn=smooth((progress-.06)/.86),plant=Math.sin(Math.PI*smooth(progress));
  root.rotation.y-=side*turn*2*Math.PI;
  rig.upperBody.rotation.y+=side*.46*peak;
  rig.upperBody.rotation.z-=side*.21*plant;
  rig.head.rotation.y-=side*.31*plant;
  const foot=side>0?0:1;
  rig.legs[foot].rotation.x-=.32*plant;
  rig.knees[foot].rotation.x-=.37*plant;
  rig.arms[0].rotation.x+=.37*peak;
  rig.elbows[0].rotation.x+=.42*peak;
 }else if(kind==='stiffArm'){
  const reach=smooth(progress/.30)*(1-smooth((progress-.60)/.40)),arm=side>0?1:0;
  if(carryLeft>0)tuckBall(rig,0);
  rig.arms[arm].rotation.set(mix(rig.arms[arm].rotation.x,.68,reach),side*.18*reach,mix(rig.arms[arm].rotation.z,side*1.12,reach));
  rig.elbows[arm].rotation.x=mix(rig.elbows[arm].rotation.x,.13,reach);
  rig.hands[arm].rotation.x=-.2*reach;
  rig.upperBody.rotation.y-=side*.27*reach;
  rig.upperBody.rotation.z-=side*.11*reach;
 }else{
  const rip=smooth(progress/.40)*(1-smooth((progress-.55)/.45));
  rig.upperBody.rotation.x-=.34*rip;
  rig.upperBody.rotation.y+=side*.63*rip;
  rig.upperBody.rotation.z-=side*.21*rip;
  rig.arms[0].rotation.x+=1.02*rip;
  rig.arms[0].rotation.z-=.58*rip;
  rig.elbows[0].rotation.x+=.5*rip;
  rig.legs[0].rotation.x+=.60*rip;
  rig.knees[0].rotation.x-=.45*rip;
 }
}

function fightForYards(rig,{side,defender}){
 rig.upperBody.rotation.x-=defender?.28:.22;
 rig.upperBody.rotation.z+=side*.13;
 if(defender){
  for(let i=0;i<2;i++){
   rig.arms[i].rotation.set(1.19,0,i===0?-.24:.24);
   rig.elbows[i].rotation.x=.81;
  }
 }else{
  rig.arms[0].rotation.x+=.50;
  rig.elbows[0].rotation.x+=.38;
 }
}

function stumble(rig,{kind,progress,side}){
 const recoil=Math.sin(Math.PI*progress);
 rig.upperBody.rotation.x+=(kind==='spin'?-.29:.43)*recoil;
 rig.upperBody.rotation.z+=side*.46*recoil;
 for(let i=0;i<2;i++){
  rig.arms[i].rotation.z+=(i===0?-1:1)*.57*recoil;
  rig.arms[i].rotation.x+=.33*recoil;
 }
 rig.knees[side>0?0:1].rotation.x-=.37*recoil;
}

function slideFeetFirst(root,rig,time){
 const down=smooth(time/.21),rise=smooth((time-.87)/.36);
 const blend=down*(1-rise),settle=smooth((time-.20)/.47);
 const glide=.85*(1-(1-clamp(time/.55,0,1))**2);
 root.position.x-=Math.sin(root.rotation.y)*glide;
 root.position.z-=Math.cos(root.rotation.y)*glide;
 const hip=mix(rig.upperBody.position.y,.38-.035*settle,blend);
 rig.upperBody.position.y=hip;
 rig.upperBody.rotation.x=mix(rig.upperBody.rotation.x,.43,blend);
 rig.head.rotation.x=mix(rig.head.rotation.x,-.19,blend);
 for(let i=0;i<2;i++){
  const hipPitch=i===0?1.53:1.69,knee=i===0?-.16:-.94;
  rig.legs[i].position.y=hip-.015;
  rig.legs[i].rotation.x=mix(rig.legs[i].rotation.x,hipPitch,blend);
  rig.knees[i].rotation.x=mix(rig.knees[i].rotation.x,knee,blend);
  rig.ankles[i].rotation.x=mix(rig.ankles[i].rotation.x,.11-hipPitch-knee,blend);
 }
 rig.arms[0].rotation.x=mix(rig.arms[0].rotation.x,-.30,blend);
 rig.arms[0].rotation.z=mix(rig.arms[0].rotation.z,-.40,blend);
}

export function animatePlayer(root,actor,time,context={}){
 const rig=root.userData;if(!rig.elbows)return;
 const speed=clamp(actor.moving||0,0,11),run=clamp(speed/8.4,0,1),id=actor.id||0;
 const stride=rig.stride??={time,phase:(time*1.25+id*.189)%1};
 stride.phase=(stride.phase+clamp(time-stride.time,0,.09)*(1.12+speed*.173))%1;
 stride.time=time;
 const duty=.56-.23*run;
 const wave=Math.sin(stride.phase*2*Math.PI),stance=context.ready&&(line.has(actor.role)||defensiveStance.has(actor.role));
 const hip=1.04-run*.167-(stance?.11:0)+Math.abs(wave)*.032*run+Math.sin(time*2.1+id)*.002*(1-run);
 rig.upperBody.position.set(wave*.023*run,hip,0);
 rig.upperBody.rotation.set(-run*.20-(stance?.26:0),wave*.115*run,actor.juke>0?Math.sin(time*10)*.14:-wave*.041*run);
 rig.head.rotation.set(run*.115,Math.sin(time*.65+id)*.031-wave*.06*run,wave*.023*run);
 for(let i=0;i<2;i++){
  const side=i===0?-1:1,phase=(stride.phase+i*.5)%1,contact=phase<duty;
  const swing=clamp((phase-duty)/(1-duty),0,1),drive=contact?phase/duty:smooth(swing);
  const footZ=(contact?mix(-.46,.36,drive):mix(.36,-.46,drive))*run+(stance?side*.12:0);
  const lift=contact?0:Math.sin(swing*Math.PI)*(.19+.11*run)*run;
  const footPitch=contact?-.30*smooth((drive-.70)/.30)*run:mix(-.30,.12,smooth(swing))*run;
  rig.legs[i].position.y=hip-.015;
  plantLeg(rig,i,.16+lift,footZ,footPitch);
  rig.arms[i].rotation.set((-footZ*1.25)+(stance?.54:.08),side*.065*run,side*(.075+.06*run));
  rig.elbows[i].rotation.set(.30+run*(.84+.23*Math.max(0,footZ))+(stance?.29:0),0,0);
  rig.hands[i].rotation.set(0,0,0);
 }
 if(context.blocking){
  rig.upperBody.rotation.x=-.25;
  for(let i=0;i<2;i++){
   rig.arms[i].rotation.set(1.24+Math.sin(time*15+i)*.12,0,i===0?-.18:.18);
   rig.elbows[i].rotation.x=.63;
   plantLeg(rig,i,.16,i===0?-.19:.17,0);
  }
 }
 if(context.holdingKick){
  rig.upperBody.position.y=.71;rig.upperBody.rotation.x=-.23;
  for(let i=0;i<2;i++){
   const side=i===0?-1:1;
   rig.legs[i].position.y=.695;
   plantLeg(rig,i,.16,side*.35,side===1?.68:0);
   rig.arms[i].rotation.set(.32,0,side*.16);rig.elbows[i].rotation.x=.30;
  }
 }
 if(context.carrier){
  tuckBall(rig,1);rig.upperBody.rotation.y-=.09;
 }
 if(context.quarterback){
  rig.arms[0].rotation.set(.32,0,.44);rig.arms[1].rotation.set(.33,0,-.38);
  rig.elbows[0].rotation.set(1.36,-.37,0);rig.elbows[1].rotation.set(1.42,.32,0);
 }
 const move=context.runnerMove,receive=context.receive;
 const catchDive=receive?.dive||(move?.kind==='catchDive'?1-smooth((move.progress-.46)/.5):0);
 if(catchDive>0){
  if(receive){
   const dx=receive.x-root.position.x,dz=receive.z-root.position.z;
   const turn=Math.atan2(-dx,-dz)-root.rotation.y;
   if(Math.hypot(dx,dz)>.3)root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*catchDive*(1-(receive.tuck??0));
  }
  const elapsed=receive?.age??(move?.progress??0)*.84;
  divePose(root,rig,catchDive,true,smooth((elapsed-.14)/.24));
 }
 if(receive)animateCatch(root,rig,receive);
 if(context.throwTime!==undefined)throwPass(rig,context.throwTime,run);
 if(context.kickTime!==undefined&&context.kickTime<.65){
  const kick=Math.sin(context.kickTime/.65*Math.PI);
  rig.legs[1].rotation.x=kick*1.42;rig.knees[1].rotation.x=-.15-kick*.2;rig.upperBody.rotation.x=kick*.10;
 }
 if(context.hurdle!=null)hurdleStride(rig,context.hurdle);
 if(context.grapple)fightForYards(rig,context.grapple);
 if(context.runnerMove)carrierMove(root,rig,context.runnerMove,context.carryLeft);
 if(context.stumble)stumble(rig,context.stumble);
 if(context.tackle&&move?.kind!=='dive'&&!catchDive)takeContact(root,rig,context.tackle);
 if(context.slideTime!=null)slideFeetFirst(root,rig,context.slideTime);
}
