import * as THREE from '../vendor/three.module.js';
import {buildAvatar,disposeAvatar} from './models.js?v=gameemotes1';

export function renderGamePortrait(look){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.03,25);
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.1;
 scene.add(new THREE.HemisphereLight(0xe8f1ff,0x9c8472,2));
 const key=new THREE.DirectionalLight(0xffedd9,2.55);
 key.position.set(2,5,5);
 const fill=new THREE.DirectionalLight(0xb9ddff,1.1);
 fill.position.set(-4,3,-2);
 scene.add(key,fill);
 let model;
 function capture(bounds,width,height,angle,lift){
  const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  const aspect=width/height,radius=Math.hypot(size.x,size.z)*.5;
  const distance=Math.max(size.y*.56,radius/aspect)/Math.tan(THREE.MathUtils.degToRad(camera.fov/2))+radius*.42;
  renderer.setSize(width,height,false);
  camera.aspect=aspect;
  camera.position.set(center.x+Math.sin(angle)*distance,center.y+lift,center.z+Math.cos(angle)*distance);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  return renderer.domElement.toDataURL('image/png');
 }
 try{
  model=buildAvatar(look);
  scene.add(model);
  model.userData.animate(1.2,false);
  model.userData.shadow.visible=false;
  const full=capture(new THREE.Box3().setFromObject(model),236,264,-.34,.36);
  const {rig,headRig,pet}=model.userData;
  for(const part of rig.children)part.visible=part===headRig;
  if(pet)pet.visible=false;
  const headBounds=new THREE.Box3().setFromObject(headRig);
  headBounds.max.y=Math.min(headBounds.max.y,2.48);
  const face=capture(headBounds,92,92,-.16,.025);
  return {face,full};
 }finally{
  if(model)disposeAvatar(model);
  renderer.dispose();
  renderer.forceContextLoss();
 }
}
