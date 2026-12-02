import {Vector3,Quaternion,MathUtils} from '../../vendor/three.module.js';

export const CATCH_SETTLE_SECONDS=.43;
const clamp=MathUtils.clamp;
const smooth=(value,from,to)=>MathUtils.smoothstep(value,from,to);
const target=new Vector3(),chest=new Vector3(),carry=new Vector3(),wrist=new Vector3(),glove=new Vector3();
const aim=new Vector3(),bend=new Vector3(),upper=new Vector3(),forearm=new Vector3(),rest=new Vector3();
const shoulderRotation=new Quaternion(),elbowRotation=new Quaternion(),inverse=new Quaternion();
export const catchTuck=age=>smooth(age,.17,CATCH_SETTLE_SECONDS);

function reachWithHand(arm,elbow,hand,point,side,reach){
 wrist.copy(point);
 arm.parent.worldToLocal(wrist);
 aim.copy(wrist).sub(arm.position);
 const upperLength=elbow.position.length(),lowerLength=hand.position.length();
 const distance=clamp(aim.length(),.04,upperLength+lowerLength-.006);
 aim.normalize();
 if(aim.lengthSq()<.01)aim.set(0,-1,0);
 bend.set(side*.64,-1,.29).addScaledVector(aim,-bend.dot(aim));
 if(bend.lengthSq()<.001)bend.set(0,0,1).addScaledVector(aim,-aim.z);
 bend.normalize();
 const along=(upperLength**2+distance**2-lowerLength**2)/(2*distance);
 upper.copy(aim).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upperLength**2-along**2)));
 forearm.copy(aim).multiplyScalar(distance).sub(upper);
 shoulderRotation.setFromUnitVectors(rest.copy(elbow.position).normalize(),upper.normalize());
 inverse.copy(shoulderRotation).invert();
 elbowRotation.setFromUnitVectors(rest.copy(hand.position).normalize(),forearm.applyQuaternion(inverse).normalize());
 arm.quaternion.slerp(shoulderRotation,reach);
 elbow.quaternion.slerp(elbowRotation,reach);
 hand.rotation.x=MathUtils.lerp(hand.rotation.x,.16,reach);
 hand.rotation.z=MathUtils.lerp(hand.rotation.z,side*.30,reach);
}

// Ja'Marr Chase vs. the Rams (2023): reach back across the direction of travel.
// https://www.nfl.com/videos/chase-reaches-against-his-momentum-on-hands-catch-for-a-first-down
// USA Football: track the pass with the eyes and absorb it toward the body.
// https://blogs.usafootball.com/blog/7859/principles-of-catching-the-football
export function animateCatch(root,rig,receive){
 const {x,y,z,reach,age=0,tuck=0,secured=false,look=reach,dive=0}=receive;
 const absorb=secured?smooth(age,.018,.19):0;
 const effort=reach*(1-.28*absorb)*(1-tuck);
 target.set(x,y,z);
 const dx=x-root.position.x,dz=z-root.position.z,gap=Math.hypot(dx,dz);
 const yawError=Math.atan2(-dx,-dz)-root.rotation.y;
 const turn=gap>.06?Math.atan2(Math.sin(yawError),Math.cos(yawError)):0;
 const tracking=look*smooth(gap,.06,.44)*(1-tuck);
 const turnBack=smooth(Math.abs(turn),.7,2.55);
 // The head spots the ball while the legs are still following the route.
 // The shoulders turn next. The hips only need to follow on the widest reach.
 if(secured){
  rig.ballGrip.getWorldPosition(carry);
  chest.set(.08,.53,-.32);
  rig.upperBody.localToWorld(chest);
  target.lerp(chest,absorb).lerp(carry,tuck);
 }
 root.rotation.y+=turn*turnBack*.59*effort;
 rig.upperBody.rotation.y+=turn*(.49-.16*turnBack)*tracking;
 rig.head.rotation.y+=clamp(turn,-1.05,1.05)*tracking*(1-.38*reach);
 if(gap>.06){
  const lean=clamp(gap-.41,0,.88)*effort*(1-.46*absorb);
  root.position.x+=dx/gap*lean;root.position.z+=dz/gap*lean;
 }
 const relativeY=target.y-root.position.y;
 const height=rig.profile.heightYards;
 const hop=clamp(relativeY-height*.90,0,.56)*effort*(1-dive);
 const scoop=clamp((height*.66-relativeY)*.57,0,.37)*effort*(1-dive);
 root.position.y+=hop;
 rig.upperBody.position.y-=scoop;
 rig.upperBody.rotation.x-=scoop*.87+Math.sin(Math.PI*absorb)*.13;
 rig.upperBody.rotation.z-=Math.sign(turn)*(.12+.14*turnBack)*effort;
 rig.head.rotation.x+=clamp((height*.86-relativeY)*.68,-.35,.53)*look*(1-tuck);
 for(let i=0;i<2;i++){
  rig.legs[i].position.y-=scoop*.45;
  rig.legs[i].rotation.x+=hop*(i===0?1.38:-.5)+scoop*.78;
  rig.knees[i].rotation.x-=hop*.69+scoop*1.8;
 }
 root.updateMatrixWorld(true);
 const shoulderYaw=root.rotation.y+rig.upperBody.rotation.y;
 const grip=secured?1-smooth(tuck,.58,1):reach;
 for(const side of [-1,1]){
  const i=side===-1?0:1;
  const palmGap=(.10+.09*(1-reach))*side;
  glove.set(target.x+Math.cos(shoulderYaw)*palmGap,target.y-(relativeY>height*.65?.025:.08),target.z-Math.sin(shoulderYaw)*palmGap);
  const release=i===0?smooth(tuck,.27,.76):0;
  reachWithHand(rig.arms[i],rig.elbows[i],rig.hands[i],glove,side,grip*(1-release));
 }
 if(secured)rig.catchBall.copy(target);
}

export function catchPresentation(match,extraTime=0){
 const result=match.passResult;
 if(!result||!Number.isFinite(result.caughtAt)||!['live','dead'].includes(match.phase))return null;
 const secured=result.kind!=='incomplete';
 const id=result.kind==='interception'?result.defender:result.receiver;
 if(secured&&match.carrier!==id)return null;
 const age=match.playTime-result.caughtAt+(match.phase==='dead'?match.phaseTime+extraTime:0);
 if(age<0||age>=CATCH_SETTLE_SECONDS)return null;
 const athlete=match.actors[id],tuck=catchTuck(age);
 const diving=result.diving===true,follow=diving?smooth(age,.09,.26):1;
 return {id,secured,age,tuck,reach:secured?1:1-tuck,dive:diving?1-smooth(age,.38,secured?.81:.61):0,
  x:result.x+(athlete.x-result.anchorX)*follow,y:result.y,z:result.z+(athlete.z-result.anchorZ)*follow};
}

export function approachCatch(actor,pass){
 const gap=Math.hypot(actor.x-pass.x,actor.z-pass.z),along=pass.elapsed/pass.duration;
 const look=(1-smooth(gap,1.55,5.5))*smooth(along,.31,.54);
 const reach=(1-smooth(gap,.92,2.85))*(1-smooth(pass.y,2.65,3.75))*smooth(along,.45,.62);
 const dive=smooth(along,.73,.91)*(1-smooth(pass.y,1.12,1.61))*smooth(gap,1.3,1.71)*(1-smooth(gap,2.05,2.60));
 return look>.01||reach>.01||dive>.01?{x:pass.x,y:pass.y,z:pass.z,look,reach,dive}:null;
}
