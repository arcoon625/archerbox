import * as THREE from '../vendor/three.module.js';

export const EMOTES=[
 {id:'take-l',name:'Take the L',duration:3.2},
 {id:'wave',name:'Wave',duration:2.6},
 {id:'dance',name:'Dance',duration:3.5},
 {id:'double-flex',name:'Double Flex',duration:2.8},
 {id:'dab',name:'Dab',duration:2.0},
 {id:'robot',name:'Robot',duration:3.2},
 {id:'victory-jump',name:'Victory Jump',duration:2.8},
 {id:'bow',name:'Bow',duration:2.4},
 {id:'facepalm',name:'Facepalm',duration:2.8},
 {id:'slow-clap',name:'Slow Clap',duration:3.0},
 {id:'air-guitar',name:'Air Guitar',duration:3.5},
 {id:'spin',name:'Spin',duration:2.4},
 {id:'salute',name:'Salute',duration:2.5},
 {id:'cheer',name:'Cheer',duration:2.9},
 {id:'moonwalk',name:'Moonwalk',duration:3.4}
];
const byId=new Map(EMOTES.map(emote=>[emote.id,emote]));
const {PI,sin,cos,max,abs}=Math;
const smooth=value=>value*value*(3-2*value);
function signMesh(){
 const shape=new THREE.Shape();
 shape.moveTo(-.065,.02);shape.lineTo(.19,.02);shape.lineTo(.19,.125);
 shape.lineTo(.049,.125);shape.lineTo(.049,.357);shape.lineTo(-.065,.357);shape.closePath();
 const geometry=new THREE.ExtrudeGeometry(shape,{
  depth:.027,bevelEnabled:true,bevelThickness:.011,bevelSize:.008,bevelSegments:2
 });
 const material=new THREE.MeshStandardMaterial({color:'#e4f77f',roughness:.42,metalness:.11});
 const sign=new THREE.Mesh(geometry,material);
 sign.name='Foam L sign';
 sign.castShadow=true;
 sign.visible=false;
 return sign;
}

export function createEmotePlayer(avatar){
 const {rig,arms,elbows,legs,headRig}=avatar.userData;
 const base=rig.position.clone(),turn=rig.rotation.y,hand=new THREE.Vector3();
 const limbs=[...arms,...elbows,...legs];
 let emote=null,start=0,sign=null,weight=0;
 function reset(){
  rig.position.copy(base);rig.rotation.set(0,turn,0);
  for(const limb of limbs)limb.rotation.set(0,0,0);
  headRig.rotation.set(0,0,0);
  if(sign)sign.visible=false;
 }
 function stop(){
  if(!emote)return;
  emote=null;reset();
 }
 function play(id,now=performance.now()/1000){
  if(!byId.has(id))return false;
  emote=byId.get(id);start=now;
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
 function update(now){
  if(!emote)return false;
  const t=max(0,now-start),p=t/emote.duration;
  if(p>=1){stop();return false;}
  reset();
  weight=smooth(Math.min(1,t/.27,(emote.duration-t)/.31));
  const beat=sin(t*8),bounce=beat*beat;
  switch(emote.id){
   case 'take-l':
    arm(1,-.8,1.69,-.42);arm(0,-.29-beat*.36,-.56,-.3);
    body(beat*.19,.082*bounce,0,beat*.13,-beat*.075);
    feet(-max(0,beat)*.65,-max(0,-beat)*.65,.12);
    if(!sign){sign=signMesh();rig.add(sign);}
    if(weight>.15){
     elbows[1].localToWorld(hand.set(0,-.37,.045));rig.worldToLocal(hand);
     sign.position.copy(hand);sign.rotation.z=.09+beat*.11;
     sign.scale.setScalar(weight);sign.visible=true;
    }
    break;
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
