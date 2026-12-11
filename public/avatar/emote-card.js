import * as THREE from '../vendor/three.module.js';
import {itemById,validateLook} from './catalog.js?v=emotes1';
import {createEmotePlayer} from './emotes.js?v=gameemotes1';

function joint(parent,x,y,z=0){
 const part=new THREE.Group();
 part.position.set(x,y,z);
 parent.add(part);
 return part;
}

// Project the same animation rig onto a tiny canvas so it can run over any game.
export function createEmoteCard(canvas,look,color){
 const avatar=new THREE.Group(),rig=joint(avatar,0,0),headRig=joint(rig,0,1.95);
 const sides=[-1,1],arms=sides.map(side=>joint(rig,side*.41,1.5));
 const elbows=arms.map(arm=>joint(arm,0,-.305));
 const legs=sides.map(side=>joint(rig,side*.164,.84));
 avatar.userData={rig,headRig,arms,elbows,legs};
 const player=createEmotePlayer(avatar);
 const context=canvas.getContext('2d');
 const width=canvas.width,height=canvas.height;
 const camera=new THREE.OrthographicCamera(-1.36,1.36,1.48,-1.48,.1,18);
 camera.position.set(1.2,2.38,6);
 camera.lookAt(0,1.33,0);
 camera.updateMatrixWorld(true);
 const colors=validateLook(look);
 avatar.userData.emoteSkin=colors.skin;
 const skin=colors.skin,shirt=look?itemById(colors.shirt)?.color||skin:color;
 const pants=itemById(colors.bottom)?.color||'#556576';
 const hat=look?itemById(colors.head)?.color:null;
 const shoe=itemById(colors.shoes)?.accent||'#d2d7cd';
 const point=new THREE.Vector3();

 function project(part,x,y,z=0){
  point.set(x,y,z).applyMatrix4(part.matrixWorld).project(camera);
  return [(point.x*.5+.5)*width,(-point.y*.5+.5)*height,point.z];
 }
 function line(from,to,weight,color){
  context.strokeStyle=color;
  context.lineWidth=weight;
  context.lineCap='round';
  context.beginPath();context.moveTo(...from.slice(0,2));context.lineTo(...to.slice(0,2));context.stroke();
 }
 function dot([x,y],radius,color,yScale=1){
  context.fillStyle=color;
  context.beginPath();context.ellipse(x,y,radius,radius*yScale,0,0,Math.PI*2);context.fill();
 }
 function draw(time){
  if(!context||!player.update(time))return false;
  avatar.updateMatrixWorld(true);
  context.clearRect(0,0,width,height);
  dot(project(avatar,0,0),29,'#070f12a8',.25);
  const body=[
   ...legs.map(leg=>{
    const hip=project(leg,0,0),ankle=project(leg,0,-.68);
    return {depth:hip[2],draw(){line(hip,ankle,15,pants);line(project(leg,0,-.735,-.055),project(leg,0,-.735,.15),11,shoe);}};
   }),
   ...arms.map((arm,i)=>{
    const shoulder=project(arm,0,0),elbow=project(elbows[i],0,0),hand=project(elbows[i],0,-.27);
    return {depth:hand[2],draw(){line(shoulder,elbow,13,shirt);line(elbow,hand,11,skin);dot(hand,6,skin);}};
   })
  ];
  const chest=project(rig,0,1.37),waist=project(rig,0,.94);
  body.push({depth:chest[2],draw(){line(chest,waist,34,shirt);}});
  body.sort((a,b)=>b.depth-a.depth).forEach(part=>part.draw());
  const head=project(headRig,0,0);
  dot(head,17,skin,1.05);
  if(hat){const cap=project(headRig,0,.16,.02);dot(cap,18,hat,.48);}
  if(rig.getWorldDirection(point).z>0){
   for(const side of sides)dot(project(headRig,side*.095,.043,.22),1.7,'#172627',1.3);
   line(project(headRig,-.055,-.076,.22),project(headRig,.055,-.076,.22),2,'#344336');
  }
  const gesture=avatar.getObjectByName('Forehead L hand');
  if(gesture?.visible){
   const top=project(gesture,-.028,.18),corner=project(gesture,-.028,.066),end=project(gesture,.105,.066);
   line(top,corner,4,skin);line(corner,end,4,skin);
  }
  return true;
 }
 return {play:player.play,draw,dispose(){avatar.traverse(part=>{part.geometry?.dispose();part.material?.dispose();});}};
}
