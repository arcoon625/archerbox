import {Vector3,Quaternion,MathUtils} from '../../vendor/three.module.js';

export const CATCH_SETTLE_SECONDS=.36;
const clamp=MathUtils.clamp;
const smooth=(value,from,to)=>MathUtils.smoothstep(value,from,to);
const target=new Vector3(),carry=new Vector3(),wrist=new Vector3(),glove=new Vector3();
const aim=new Vector3(),bend=new Vector3(),upper=new Vector3(),forearm=new Vector3(),rest=new Vector3();
const shoulderRotation=new Quaternion(),elbowRotation=new Quaternion(),inverse=new Quaternion();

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

// Preserve the ball at impact, let it travel with the hands, then settle
// into the existing running grip. All offsets here only affect the models.
export function animateCatch(root,rig,receive){
 const {x,y,z,reach,tuck=0,secured=false}=receive;
 const effort=reach*(1-tuck);
 if(secured){
  rig.ballGrip.getWorldPosition(carry);
  target.set(x,y,z).lerp(carry,tuck);
 }else target.set(x,y,z);
 const dx=target.x-root.position.x,dz=target.z-root.position.z,gap=Math.hypot(dx,dz);
 if(gap>.06){
  const desired=Math.atan2(-dx,-dz)-root.rotation.y;
  root.rotation.y+=Math.atan2(Math.sin(desired),Math.cos(desired))*.82*effort*smooth(gap,.08,.60);
  const lean=clamp(gap-.41,0,.89)*effort;
  root.position.x+=dx/gap*lean;root.position.z+=dz/gap*lean;
 }
 const relativeY=target.y-root.position.y;
 const height=rig.profile.heightYards;
 const hop=clamp(relativeY-height*.90,0,.56)*effort;
 const scoop=clamp((height*.66-relativeY)*.57,0,.37)*effort;
 root.position.y+=hop;
 rig.upperBody.position.y-=scoop;
 rig.upperBody.rotation.x-=scoop*.87;
 rig.upperBody.rotation.z+=.13*effort;
 rig.head.rotation.x+=clamp((height*.86-relativeY)*.68,-.35,.53)*effort;
 for(let i=0;i<2;i++){
  rig.legs[i].position.y-=scoop*.45;
  rig.legs[i].rotation.x+=hop*(i===0?1.38:-.5)+scoop*.78;
  rig.knees[i].rotation.x-=hop*.69+scoop*1.8;
 }
 root.updateMatrixWorld(true);
 for(const side of [-1,1]){
  const i=side===-1?0:1;
  // Put the gloves on opposite sides of the football, even on a low pass.
  const palmGap=(.103+.07*(1-reach))*side;
  glove.set(target.x+Math.cos(root.rotation.y)*palmGap,target.y-.023,target.z-Math.sin(root.rotation.y)*palmGap);
  reachWithHand(rig.arms[i],rig.elbows[i],rig.hands[i],glove,side,secured?effort:reach);
 }
 if(secured)rig.catchBall.copy(target);
}

export function catchPresentation(match){
 const result=match.passResult;
 if(!result||!Number.isFinite(result.caughtAt)||!['live','dead'].includes(match.phase))return null;
 const secured=result.kind!=='incomplete';
 const id=result.kind==='interception'?result.defender:result.receiver;
 if(secured&&match.carrier!==id)return null;
 const age=match.playTime-result.caughtAt+(match.phase==='dead'?match.phaseTime:0);
 if(age<0||age>=CATCH_SETTLE_SECONDS)return null;
 const athlete=match.actors[id],tuck=smooth(age,.05,CATCH_SETTLE_SECONDS);
 return {id,secured,age,tuck,reach:secured?1:1-tuck,
  x:result.x+(athlete.x-result.anchorX),y:result.y,z:result.z+(athlete.z-result.anchorZ)};
}

export function approachCatch(actor,pass){
 const gap=Math.hypot(actor.x-pass.x,actor.z-pass.z),along=pass.elapsed/pass.duration;
 const reach=(1-smooth(gap,.92,2.85))*(1-smooth(pass.y,2.65,3.75))*smooth(along,.45,.62);
 return reach>.01?{x:pass.x,y:pass.y,z:pass.z,reach}:null;
}
