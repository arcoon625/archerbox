import * as THREE from '../vendor/three.module.js';

import {EMOTES,emoteById} from './emote-list.js?v=gameemotes1';
export {EMOTES};
const {PI,sin,cos,max,abs}=Math;
const smooth=value=>value*value*(3-2*value);
const down=new THREE.Vector3(0,-1,0);

function foreheadHand(color){
 const hand=new THREE.Group();
 hand.name='Forehead L hand';
 const skin=new THREE.MeshStandardMaterial({color,roughness:.77});
 function finger(name,x,y,length,radius,rotation=0){
  const piece=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,5,12),skin);
  piece.name=name;piece.position.set(x,y,0);piece.rotation.z=rotation;
  piece.castShadow=true;hand.add(piece);
 }
 finger('Palm',0,.035,.038,.042);
 finger('Raised index finger',-.028,.132,.091,.018);
 finger('Outward thumb',.052,.070,.072,.019,Math.PI/2);
 for(let i=0;i<3;i++)finger('Curled finger',-.003+i*.023,.053,.025,.019);
 hand.visible=false;
 return hand;
}

export function createEmotePlayer(avatar){
 const {rig,arms,elbows,legs,headRig}=avatar.userData;
 const base=rig.position.clone(),turn=rig.rotation.y;
 const reach=new THREE.Vector3(),out=new THREE.Vector3(),wrist=new THREE.Vector3(),bend=new THREE.Vector3();
 const shoulderTurn=new THREE.Quaternion(),elbowTurn=new THREE.Quaternion();
 const fist=avatar.userData.hands?.[1];
 const lowerLength=avatar.userData.emoteForearmLength??.305;
 const limbs=[...arms,...elbows,...legs];
 let emote=null,start=0,gesture=null,weight=0;
 function reset(){
  rig.position.copy(base);rig.rotation.set(0,turn,0);
  for(const limb of limbs)limb.rotation.set(0,0,0);
  headRig.rotation.set(0,0,0);
  if(gesture){gesture.visible=false;if(fist)fist.visible=true;}
 }
 function stop(){
  if(!emote)return;
  emote=null;reset();
 }
 function play(id,now=performance.now()/1000){
  const next=emoteById(id);
  if(!next)return false;
  emote=next;start=now;
  return true;
 }
 // At rest the upper arms and forearms point down. Negative pitch raises the hands forward.
 function arm(index,pitch,roll,bend=0,yaw=0){
  arms[index].rotation.set(pitch*weight,yaw*weight,roll*weight);
  elbows[index].rotation.x=bend*weight;
 }
 function body(x,y,z,yaw=0,lean=0,bow=0){
  rig.position.set(base.x+x*weight,base.y+y*weight,base.z+z*weight);
  rig.rotation.set(bow*weight,turn+yaw*weight,lean*weight);
 }
 function feet(left,right,width=0){
  legs[0].rotation.set(left*weight,0,-width*weight);
  legs[1].rotation.set(right*weight,0,width*weight);
 }
 function holdForeheadL(){
  const upper=arms[1],forearm=elbows[1],upperLength=-forearm.position.y;
  // Bend the elbow outward while keeping the wrist next to the eyebrow.
  wrist.set(.165,.031,.23).add(headRig.position);
  reach.copy(wrist).sub(upper.position);
  const distance=Math.min(reach.length(),upperLength+lowerLength-.012);
  reach.normalize();
  out.set(1,.25,0).addScaledVector(reach,-out.dot(reach)).normalize();
  const along=(upperLength**2-lowerLength**2+distance**2)/(2*distance);
  bend.copy(reach).multiplyScalar(along).addScaledVector(out,Math.sqrt(max(0,upperLength**2-along**2)));
  shoulderTurn.setFromUnitVectors(down,out.copy(bend).normalize());
  upper.quaternion.slerp(shoulderTurn,weight);
  elbowTurn.copy(shoulderTurn).invert();
  out.copy(reach).multiplyScalar(distance).sub(bend).normalize().applyQuaternion(elbowTurn);
  elbowTurn.setFromUnitVectors(down,out);
  forearm.quaternion.slerp(elbowTurn,weight);
  if(weight<.84)return;
  if(!gesture){gesture=foreheadHand(avatar.userData.look?.skin||avatar.userData.emoteSkin||'#e4b78c');rig.add(gesture);}
  forearm.localToWorld(wrist.set(0,-lowerLength,.017));rig.worldToLocal(wrist);
  gesture.position.copy(wrist);
  gesture.rotation.set(-.06,0,-.10);
  gesture.visible=true;
  if(fist)fist.visible=false;
 }
 function update(now){
  if(!emote)return false;
  const t=max(0,now-start),p=t/emote.duration;
  if(p>=1){stop();return false;}
  reset();
  weight=smooth(Math.min(1,t/.27,(emote.duration-t)/.31));
  const beat=sin(t*8),bounce=beat*beat;
  switch(emote.id){
   case 'take-l':{
    const step=Math.max(0,t-.29)/.46;
    const side=Math.floor(step)%2===0?1:-1;
    const kick=Math.sin((step%1)*PI)**1.45;
    arm(0,-.37+.44*side*kick,-.64,-.62);
    body(-side*kick*.12,.095*kick,0,.12*side*kick,.095*side*kick,-.045);
    feet(side<0?-kick*.77:.08*kick,side>0?-kick*.77:.08*kick,.08);
    legs[side>0?1:0].rotation.z+=side*.54*kick*weight;
    headRig.rotation.y=.13*side*kick*weight;
    holdForeheadL();
    break;
   }
   case 'wave':
    arm(1,-.4,1.23+beat*.21,-1.46);body(0,0,0,0,-.028);
    headRig.rotation.z=-.11*weight;
    break;
   case 'dance':
    arm(0,-.68+beat*.62,-.61,-.65);arm(1,-.68-beat*.62,.61,-.65);
    body(beat*.17,bounce*.085,0,beat*.30,-beat*.08);
    feet(beat*.51,-beat*.51,.16);
    break;
   case 'double-flex':
    arm(0,-.23,-1.43,-1.51);arm(1,-.23,1.43,-1.51);
    // With arms extended to the sides, local elbow yaw lifts the fists.
    for(const [i,elbow] of elbows.entries()){
     elbow.rotation.x=-.29*weight;
     elbow.rotation.z=(i===0?-1:1)*1.62*weight;
    }
    body(0,.035,0,beat*.13,0,-.07);
    break;
   case 'dab':
    arm(0,-.42,-1.59,-.18);arm(1,-1.20,.48,-1.82,-.76);
    body(0,.055,0,.30,.15);
    headRig.rotation.set(.34*weight,-.45*weight,-.22*weight);
    break;
   case 'robot':{
    const click=Math.round(beat*2)*.5;
    arm(0,-1.06+click*.45,-.43,-1.14);arm(1,-1.06-click*.45,.43,-1.14);
    body(click*.16,.05,0,click*.28,click*.07);
    feet(click*.3,-click*.3,.09);
    headRig.rotation.y=-click*.44*weight;
    break;
   }
   case 'victory-jump':{
    const lift=max(0,sin(p*PI*3))**1.7;
    arm(0,-1.55-lift*1.04,-.32,-.30);arm(1,-1.55-lift*1.04,.32,-.30);
    body(0,lift*.42,0,.18*lift);feet(-lift*.31,lift*.22,.05);
    break;
   }
   case 'bow':
    arm(0,.24,-.21,-.20);arm(1,.24,.21,-.20);
    body(0,.055,-.07,0,0,sin(PI*p)*.36);
    headRig.rotation.x=.24*weight*sin(PI*p);
    break;
   case 'facepalm':
    arm(1,-1.42,.27,-1.55,-1.03);
    body(0,.028,0,0,.048,.06);
    headRig.rotation.set(.19*weight,-.10*weight,.04*weight);
    break;
   case 'slow-clap':{
    const open=(1+cos(t*5.5))*.5;
    arm(0,-.99,-.12-open*.28,-1.36,-1.06+open*.62);
    arm(1,-.99,.12+open*.28,-1.36,1.06-open*.62);
    headRig.rotation.x=.09*weight*open;
    break;
   }
   case 'air-guitar':
    arm(0,-1.11,-.58,-1.37,-.24);arm(1,-.84+beat*.38,.22,-1.32,.67);
    body(beat*.10,.049,0,-.16,beat*.073,-.10);
    feet(-.1,.16,.19);
    headRig.rotation.x=(.13+bounce*.17)*weight;
    break;
   case 'spin':
    arm(0,-.31,-1.0,-.35);arm(1,-.31,1.0,-.35);
    body(0,.14*sin(PI*p),0,0,.07);
    rig.rotation.y=turn+2*PI*smooth(p);
    feet(beat*.18,-beat*.20,.09);
    break;
   case 'salute':
    arm(1,-.92,.9,-1.28,.65);
    elbows[1].rotation.z=-.72*weight;
    headRig.rotation.x=-.075*weight;
    break;
   case 'cheer':
    arm(0,-2.42-beat*.34,-.48,-.36);arm(1,-2.42+beat*.34,.48,-.36);
    body(beat*.11,.105*bounce,0,beat*.14,beat*.065);
    feet(beat*.25,-beat*.25,.09);
    break;
   case 'moonwalk':
    arm(0,beat*.40,-.23,-.45);arm(1,-beat*.40,.23,-.45);
    body(-.36*sin(p*PI),.045*bounce,-.29*sin(PI*p),-.84,0,-.045);
    feet(beat*.59,-beat*.59,.06);
    break;
  }
  return true;
 }
 return {play,update,stop};
}

export function mountEmoteButtons(list,onPlay){
 for(const emote of EMOTES){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=emote.name;
  button.addEventListener('click',()=>onPlay(emote));
  list.append(button);
 }
}
