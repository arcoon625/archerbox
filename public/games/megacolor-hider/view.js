import * as T from '../../vendor/three.module.js';
import {botAvatar} from '../../avatar/bot.js';
import {avatarSlot,readSavedLook} from '../../avatar/world-avatar.js?v=playavatar1';
import {scenery} from './scenery.js';
import {crosses,buildMap,clamp,clear} from './rules.js?v=party1';

const ball=new T.SphereGeometry(1,20,14),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,24);
const ink=0x201836,white=0xfffaff;
function part(parent,shape,color,x,y,z,a,b=a,c=a){
 const m=new T.Mesh(shape,color.isMaterial?color:new T.MeshStandardMaterial({color}));
 m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m;
}
function joint(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
// One paint suit per actor. Painting avoids noisy accessories revealing an otherwise perfect match.
function suit(parent,show=false){
 const root=joint(parent),rig=joint(root),mat=new T.MeshStandardMaterial({roughness:.5}),arms=[],legs=[],elbows=[];
 const headRig=joint(rig,0,1.92,0);
 part(rig,ball,mat,0,1.23,0,.45,.59,.32);
 part(headRig,ball,mat,0,0,0,.545,.5,.512);
 part(headRig,ball,ink,0,.006,.331,.496,.28,.235);
 for(const s of [-1,1]){
  part(headRig,ball,white,s*.155,.03,.555,.052,.111,.03);
  const arm=joint(rig,s*.421,1.525,0),leg=joint(rig,s*.2,.86,0),elbow=joint(arm,0,-.354,0);
  part(arm,ball,mat,0,-.144,0,.17,.277,.18);
  part(elbow,ball,mat,0,-.112,0,.148,.26,.158);
  part(elbow,ball,mat,0,-.32,.036,.177,.189,.177);
  part(leg,ball,mat,0,-.3,0,.19,.46,.19);
  part(leg,ball,mat,0,-.711,.054,.204,.157,.273);
  arms.push(arm);legs.push(leg);elbows.push(elbow);
 }
 if(show){
  part(headRig,cylinder,mat,0,.337,0,.5,.156,.5);
  part(headRig,ball,mat,0,.29,.347,.544,.065,.34);
  part(headRig,ball,mat,0,.383,0,.497,.187,.497);
  part(headRig,ball,white,0,.448,.44,.091,.084,.034);
  part(rig,ball,white,0,1.38,.272,.134,.134,.05);
  part(rig,ball,mat,0,1.38,.3,.069,.067,.036);
 }
 root.userData={rig,headRig,arms,legs,elbows,mat};
 return root;
}
function pose(model,style,walk,t){
 const {rig,headRig,arms,legs,elbows}=model.userData;
 rig.rotation.set(0,0,0);rig.position.set(0,walk?.064*Math.abs(Math.sin(t*11)):0,0);
 headRig.rotation.x=0;
 for(let i=0;i<2;i++){
  const s=i?1:-1,swing=walk?s*Math.sin(t*11)*.69:0;
  arms[i].rotation.set(-swing,0,s*.085);legs[i].rotation.set(swing,0,0);elbows[i].rotation.set(walk?-.42:0,0,0);
  if(style===1){arms[i].rotation.z=s*Math.PI/2;legs[i].rotation.z=s*.12}
  if(style===2){legs[i].rotation.x=-1.54;arms[i].rotation.x=-.74;rig.position.y=-.65}
  if(style===3){
   legs[i].rotation.x=-1.32;arms[i].rotation.set(-1.15,-s*.54,s*.05);elbows[i].rotation.x=-.58;
   rig.rotation.x=.78;rig.position.set(0,-.42,-.45);headRig.rotation.x=.43;
  }
  if(style===4){rig.rotation.x=1.57;rig.position.set(0,.55,-1.17);arms[i].rotation.z=s*.14}
  if(style===5){arms[i].rotation.z=s*2.33;elbows[i].rotation.z=s*.78;legs[i].rotation.z=-s*.071}
 }
}
function painter(group,color,x,z,scale,turn){
 const actor=suit(group,true);
 part(group,cylinder,new T.MeshBasicMaterial({color:0x301449,transparent:true,opacity:.22}),x,.012,z,.58*scale,.01,.42*scale);
 actor.userData.mat.color.set(color);actor.position.set(x,0,z);actor.rotation.y=turn;actor.scale.setScalar(scale);
 return actor;
}
function lobbyActors(scene){
 const group=joint(scene);
 const hero=painter(group,'#ff4288',0,0,1.06,-.2);
 const blue=painter(group,'#14d5fb',-1.48,-.61,.8,.52);
 const yellow=painter(group,'#ffb308',1.49,-.74,.83,-.46);
 const roller=joint(hero,-.94,1.68,.33);
 part(roller,cylinder,ink,0,0,0,.065,.64,.065);
 part(roller,cylinder,white,0,.54,0,.025,.62,.025);
 part(roller,cylinder,white,.2,.838,0,.022,.42,.022).rotation.z=1.57;
 part(roller,cylinder,0xff4387,-.24,.85,0,.197,1.05,.197).rotation.z=1.57;
 part(roller,cylinder,white,-.77,.85,0,.128,.04,.128).rotation.z=1.57;
 for(const x of [-.6,-.36,.04])part(roller,ball,0xff4387,x,.67,.024,.053,x===-.36?.19:.12,.06);
 return {group,tick(t){
  group.position.set(0,.035,3);
  pose(hero,0,false,t);hero.userData.arms[0].rotation.z=-1.97;hero.userData.arms[1].rotation.z=.23;
  roller.position.x=-1.12;roller.rotation.z=-.13;hero.userData.rig.position.y=.045*Math.sin(t*3);
  roller.position.y=1.72+.045*Math.sin(t*3);
  pose(blue,5,false,t);pose(yellow,1,false,t);
  blue.position.y=.09+.09*Math.sin(t*4);yellow.userData.headRig.rotation.z=.15*Math.cos(t*3);
 }};
}
export function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.08,125);
 const sun=new T.DirectionalLight(0xfff3db,2.25);sun.position.set(-9,22,11);
 const ambient=new T.HemisphereLight(0xfffaff,0xffcced,1.75);
 scene.add(ambient,sun);
 const low=window.archerGameSettings?.graphics==='low'||window.archerGameSettings?.performance;
 if(!low){
  // Only scenery casts real shadows. Reuse its shadow map between map changes.
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.045;
  Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.1,far:68});
  sun.shadow.camera.updateProjectionMatrix();
 }
 const maps3D=new Map(),lobby=lobbyActors(scene),actors=[];
 let current,level,w=0,h=0,yaw=0,pitch=.54,lastThumb=0;
 const thumbs=document.querySelectorAll('#maps canvas');
 function setMap(m){
  if(current)current.removeFromParent();
  if(!maps3D.has(m.id))maps3D.set(m.id,scenery(m));
  renderer.shadowMap.needsUpdate=true;
  level=m;current=maps3D.get(m.id);scene.add(current);
  const sky=[0xdec38a,0x79cfff,0xffe2d1,0xffbbbb,0x92dfff,0x79dcff,0x92ddff,0x8fdbff,0x71d8ff][m.id];
  scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,19,57);
  for(const obj of current.userData.objects)obj.visible=true;
 }
 function makeActor(id,player,local){
  const root=joint(scene),plain=joint(root),s=suit(root);
  const shadow=part(root,cylinder,new T.MeshBasicMaterial({color:0x341f58,transparent:true,opacity:.2}),0,.036,0,.52,.012,.39);
  const ring=part(root,new T.TorusGeometry(.56,.034,8,36),white,0,.06,0,1);
  ring.rotation.x=1.57;
  let avatar;
  if(local||player.look)avatar=avatarSlot(plain,{pets:false}).setLook(local?readSavedLook():player.look);
  if(!avatar){avatar=botAvatar(id+4);plain.add(avatar)}
  const flag=joint(root,0,2.93,0);
  part(flag,new T.ConeGeometry(.21,.38,5),0xff293c,0,0,0,1).rotation.x=Math.PI;
  root.scale.setScalar(.84);
  const label=document.createElement('span');label.className='friendTag';label.hidden=true;
  document.getElementById('hud').append(label);
  return {root,s,avatar,plain,shadow,ring,flag,label};
 }
 function resize(){
  if(w===innerWidth&&h===innerHeight)return;
  w=innerWidth;h=innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.5,Math.sqrt(1850000/(w*h))));
  renderer.setSize(w,h,false);
 }
 function thumbnail(){
  if(lastThumb>=thumbs.length)return;
  const saved=level,el=thumbs[lastThumb],id=lastThumb++;
  setMap(buildMap(id));lobby.group.visible=false;
  renderer.setViewport(0,0,148,82);renderer.setScissor(0,0,148,82);renderer.setScissorTest(true);
  cam.clearViewOffset();cam.aspect=148/82;cam.fov=36;cam.updateProjectionMatrix();
  cam.position.set(6.4,9,10);cam.lookAt(0,1,0);
  renderer.render(scene,cam);
  const ratio=renderer.getPixelRatio(),cw=Math.floor(148*ratio),ch=Math.floor(82*ratio);
  el.getContext('2d').drawImage(canvas,0,canvas.height-ch,cw,ch,0,0,el.width,el.height);
  renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
  setMap(saved);lobby.group.visible=true;
 }
 function render(g,t){
  resize();
  const menu=!g,waiting=g?.me.seek&&g.phase==='hide';
  lobby.group.visible=menu;
  if(menu&&lastThumb<thumbs.length)thumbnail();
  actors.forEach(a=>{a.root.visible=false;a.label.hidden=true});
  cam.clearViewOffset();cam.aspect=w/h;cam.fov=46;cam.updateProjectionMatrix();
  if(menu){
   lobby.tick(t);
   const portrait=w/h<.96;
   const radius=portrait?Math.max(9,6*h/w):Math.max(5.7,8.3*h/w);
   cam.position.set(Math.sin(t*.25)*.68,2.65,3+radius);
   cam.lookAt(0,1.33,3);
   cam.setViewOffset(w,h,portrait?0:w*.223,portrait?h*.196:-h*.11,w,h);
  }else{
   const me=g.watching||g.me;
   const length=clamp(h/w*5.7,8.35,12.6);
   cam.position.set(me.x+Math.sin(yaw)*length*Math.cos(pitch),1.04+length*Math.sin(pitch),me.z+Math.cos(yaw)*length*Math.cos(pitch));
   cam.lookAt(me.x,.98,me.z);cam.updateMatrixWorld();
   for(const p of g.players){
    if(p.x===undefined||p.found||waiting&&!p.seek||g.phase==='hide'&&p.seek&&!me.seek)continue;
    if(me.seek&&!p.seek&&!clear(level,me,p))continue;
    const local=p===g.me;
    const a=actors[p.id]??=makeActor(p.id,p,local),colored=p.color>=0;
    if(p.human&&!local&&p.seek===me.seek&&p!==me){
     const v=new T.Vector3(p.x,p.pose>=2&&p.pose<=4?1.56:2.64,p.z).project(cam);
     if(v.z>0&&v.z<1&&Math.abs(v.x)<.96&&Math.abs(v.y)<.95){
      a.label.hidden=false;a.label.style.left=(v.x+1)*50+'%';a.label.style.top=(1-v.y)*50+'%';
      if(a.label.textContent!==p.name)a.label.textContent=p.name;
     }
    }
    a.root.visible=true;a.root.position.set(p.x,0,p.z);a.root.rotation.y=p.angle;
    a.s.visible=colored;a.plain.visible=!colored;
    a.ring.visible=local||p.seek;a.ring.material.color.set(p.seek?0xff324d:0xffffff);
    a.flag.visible=p.seek&&!local;
    a.shadow.visible=!p.pose||local;
    if(colored)a.s.userData.mat.color.set(level.colors[p.color]);else a.avatar.userData.animate(t,p.walk);
    pose(colored?a.s:a.avatar,p.pose,p.walk,t);
   }
  }
  for(let i=0;i<current.userData.solids.length;i++){
   const b=current.userData.solids[i];
   current.userData.objects[i].visible=!crosses(menu?{x:0,z:3}:(g.watching||g.me),cam.position,b,.39);
  }
  renderer.render(scene,cam);
 }
 return {setMap,render,reset(){yaw=0;pitch=.54},turn(dx,dy){yaw-=dx*.009;pitch=clamp(pitch+dy*.006,.22,1.21)},get yaw(){return yaw}};
}
