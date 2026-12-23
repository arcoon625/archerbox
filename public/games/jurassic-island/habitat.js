import * as T from '../../vendor/three.module.js';
import {makeDinosaur} from './dinosaurs.js?v=feet1';
import {park} from './park.js?v=walk1';
import {createAnimal,poseAnimal} from '../wildlife-showdown/animal-models.js';
import {createTour} from './tour.js?v=parks1';
export function habitat(canvas,visit){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,160);
 scene.background=new T.Color(0x9be0ed);scene.fog=new T.FogExp2(0xb5e3df,.017);
 scene.add(new T.HemisphereLight(0xfff7dc,0x9fbda4,2));
 const sun=new T.DirectionalLight(0xffedbc,2.3);sun.position.set(-10,17,8);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.04;scene.add(sun);
 const cube=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1),round=new T.CylinderGeometry(1,1,1,64),materials=new Map();
 function add(parent,geo,color,x,y,z,w,h,d){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}));
  const o=new T.Mesh(geo,materials.get(color));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
 }
 const box=(...a)=>add(scene,cube,...a),water=add(scene,round,0x30b5c1,0,-1,0,100,.6,100);
 add(scene,round,0xf1cd88,0,-.55,0,15,.8,15);
 const turf=add(scene,round,0x94bc55,0,-.24,0,13.9,.47,13.9);
 add(scene,round,0xeac78a,0,0,0,11,.02,11);
 const grass=add(scene,round,0x90ba52,0,.01,0,9,.04,9);
 let seed=73;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const palms=[];
 function palm(x,z,h){
  const start=scene.children.length;
  box(0x91603c,x,h/2,z,.32,h,.32);
  for(let k=0;k<7;k++){
   const a=k*6.28/7;
   const leaf=add(scene,stone,k%2?0x28784c:0x5caa49,x+Math.cos(a)*1.04,h,z+Math.sin(a)*1.04,1.65,.23,.56);
   leaf.rotation.order='YXZ';leaf.rotation.y=-a;leaf.rotation.z=-.2+rand()*.55;
  }
  palms.push({x,z,parts:scene.children.slice(start)});
 }
 for(let j=0;j<36;j++){
  const a=j*Math.PI/18,x=Math.sin(a),z=Math.cos(a);
  add(scene,new T.ConeGeometry(6+rand()*7,9+rand()*24,7),j%2?0x438e7c:0x498177,x*48,-1,z*48,1,1,1);
  add(scene,stone,0xffffff,x*37,10+rand()*8,z*37,6,1.2,3);
  if(j%3===1)palm(x*12.6,z*12.6,3+rand()*3);
  if(j%2===0)add(scene,stone,0x718572,x*12,.3,z*12,1.3,rand()*1.6,1);
  box(0x674533,x*9,.73,z*9,.21,1.5,.21);
  const b=a+Math.PI/36;
  for(const h of [.48,1.1])box(0x996441,Math.sin(b)*8.96,h,Math.cos(b)*8.96,1.61,.15,.1).rotation.y=b;
  for(let k=0;k<3;k++){
   const r=6+rand()*2.6;
   add(scene,stone,k===0?0xf7c74b:0x529441,x*r,.14,z*r,.26,.16+rand()*.33,.26);
  }
 }
 const upgrades=[];
 for(let k=0;k<3;k++){
  const group=new T.Group();scene.add(group);upgrades.push(group);
  group.position.set([-5,5,0][k],0,[-4,-4,-7][k]);
  if(k===0)add(group,round,0x54c9df,0,.04,0,2,.05,1.5);
  if(k===1)for(let j=0;j<5;j++)add(group,stone,0x75867c,rand()*2,0,rand()*2,1,1+rand(),1);
  if(k===2){for(const x of [-2,2])add(group,cube,0x865533,x,1.6,0,.2,3.2,.2);add(group,cube,0xe06440,0,3.3,0,5,.3,3)}
 }
 const egg=new T.Group();scene.add(egg);
 add(egg,round,0x93623d,0,.18,0,2,.3,2);
 for(let i=0;i<22;i++)add(egg,stone,0xd6a555,1.7*Math.cos(i),.4,1.7*Math.sin(i),.47,.24,.47);
 add(egg,new T.SphereGeometry(1,32,24),0xffe5ac,0,1.78,0,1.15,1.62,1.15);
 for(let i=0;i<55;i++){
  const y=rand()*1.8-.9,r=Math.sqrt(1-y*y)*1.14,s=.07+rand()*.13;
  add(egg,stone,0xa37849,Math.cos(i)*r,1.78+y*1.62,Math.sin(i)*r,s,s,s);
 }
 const guests=[];
 for(let i=0;i<18;i++){
  const p=new T.Group();scene.add(p);guests.push(p);
  add(p,cube,[0xff643e,0x407abb,0xffd33f,0xf1ede4][i%4],0,.74,0,.39,.55,.25);
  add(p,stone,[0xf4bb84,0x995639,0xca865e][i%3],0,1.19,0,.23,.26,.23);
  add(p,stone,0x48372d,0,1.35,0,.25,.15,.24);
  for(const x of [-.11,.11])add(p,cube,0x28465c,x,.26,0,.15,.48,.19);
 }
 const models=[],sizes=[1,1.9,1,1.3,.65,.87,1.45,1.7,1.8,2.1];
 let tour,walking=false;
 const rigs=[];
 function modelFor(i){
  if(!models[i]){
   if(i<6)models[i]=makeDinosaur(park[i].id);
   else{rigs[i]=createAnimal(park[i].id);models[i]=rigs[i].root}
  }
  return models[i];
 }
 function pose(i,t,x,z,side=1,growth=1){
  const m=models[i],wave=Math.sin(t*.31+i),yaw=side*(1.95+wave*.32);
  m.scale.setScalar(sizes[i]*growth);
  if(rigs[i]){
   poseAnimal(rigs[i],{effort:.22,anger:t%13<1?.5:0},t);
   m.position.set(x+wave,walking?.1:0,z);m.rotation.y=yaw;
  }else{
   m.userData.pose({x:x+wave,z,yaw,speed:.22,walk:t*.46,id:i,roar:growth<1||t%13<1?1:0},t);
   if(walking)m.position.y=.1;
  }
 }
 set.position=()=>tour?.position()||{x:0,z:10,yaw:0};
 set.friends=(room,host)=>tour.friends(room,host);
 set.walk=(on,i,g,seat)=>{
  walking=on;drag=null;
  if(on){tour??=createTour(canvas,visit,modelFor,pose);tour.start(i,g,seat)}
  else tour.stop();
 };
 let selected=0,model,turn=.2,drag=null,birth=-100;
 canvas.onpointerdown=e=>{if(walking)tour.look(e);else drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(walking&&canvas.hasPointerCapture(e.pointerId))tour.look(e);else if(drag!==null){turn+=(e.clientX-drag)*.007;drag=e.clientX}};
 canvas.onlostpointercapture=()=>{drag=null;tour?.release()};
 function set(i,g,hatch=false){
  selected=i;turn=.25;
  if(model)model.visible=false;
  egg.visible=!g.levels[i];model=null;
  if(!egg.visible){
   scene.add(modelFor(i));
   model=models[i];model.visible=true;
  }
  birth=hatch?performance.now()/1000:-100;
  upgrades.forEach((o,n)=>o.visible=g.levels[i]>n+1);
  guests.forEach((o,n)=>o.visible=n<g.levels.reduce((a,b)=>a+b,0)*2);
  grass.material.color.set([0x93bd58,0x9bac49,0xa6c978,0xbba871,0x7bb96b,0xcc9b57,0xb6b566,0x8fb95c,0xc39660,0x7bb6a1][i]);
 }
 function resize(){
  const w=innerWidth,h=innerHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 resize();window.addEventListener('resize',resize);
 let rendered=-100;
 renderer.setAnimationLoop(ms=>{
  if(document.hidden||ms-rendered<30)return;
  rendered=ms;
  const t=ms/1000,a=t-birth;
  if(walking){
   models.forEach(m=>m.visible=false);
   renderer.render(...tour.draw(ms));return;
  }
  if(model)pose(selected,t,0,0,1,Math.min(1,.05+a*1.4));
  egg.rotation.z=Math.sin(t*3)*.06;
  guests.forEach((p,i)=>{if(p.visible){const b=i*2.4+t*.12;p.position.set(Math.sin(b)*10,.06+Math.abs(Math.sin(t*5+i))*.07,Math.cos(b)*10);p.rotation.y=b+1.57}});
  const r=Math.max(15,16/camera.aspect)*(innerHeight<530?1.18:1);
  for(const p of palms){const visible=p.x*Math.sin(turn)+p.z*Math.cos(turn)<9;for(const o of p.parts)o.visible=visible}
  camera.position.set(Math.sin(turn)*r,r*.46,Math.cos(turn)*r);
  camera.lookAt(0,1.9-r*(innerWidth<731&&innerHeight>530?.105:.065),0);
  renderer.render(scene,camera);
 });
 return set;
}
