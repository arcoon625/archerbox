import * as T from '../../vendor/three.module.js';
import {buildAvatar} from '../../avatar/models.js?v=gameemotes1';
import {readSavedLook} from '../../avatar/catalog.js?v=emotes1';
import {riverStations} from './shared-river.js?v=riverfriends1';
import {ZONES,SPECIES,RODS,WEIGHTS} from './rules.js?v=waters1';
import {makeFish} from './fish.js?v=waters1';
import {RIVER_END,WATER_LEVEL,riverBounds,bankHeight,groundTexture,addRiverBanks,addHills,addSky,makeRunningWater} from './river.js?v=waters1';

const CUBE=new T.BoxGeometry(1,1,1);
const SPHERE=new T.SphereGeometry(1,18,12);
const DRUM=new T.CylinderGeometry(1,1,1,14);
const CONE=new T.ConeGeometry(1,1,10);
const paint=color=>new T.MeshBasicMaterial({color});
const matte=color=>new T.MeshLambertMaterial({color});
const surface=(color,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function mesh(root,geometry,material,x,y,z,w=1,h=1,d=1){
 const result=new T.Mesh(geometry,material);
 result.position.set(x,y,z);result.scale.set(w,h,d);root.add(result);
 return result;
}
const box=(root,m,x,y,z,w,h,d)=>mesh(root,CUBE,m,x,y,z,w,h,d);
const oval=(root,m,x,y,z,w,h,d)=>mesh(root,SPHERE,m,x,y,z,w,h,d);
const cylinder=(root,m,x,y,z,r,h)=>mesh(root,DRUM,m,x,y,z,r,h,r);
const UP=new T.Vector3(0,1,0);
function beam(root,material,a,b,r){
 const from=new T.Vector3(...a),to=new T.Vector3(...b),direction=to.clone().sub(from);
 const mid=from.add(to).multiplyScalar(.5);
 const piece=cylinder(root,material,mid.x,mid.y,mid.z,r,direction.length());
 piece.quaternion.setFromUnitVectors(UP,direction.normalize());
 return piece;
}
function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function board(root,text,x,y,z,width,angle=0,accent='#d7ecdf'){
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=138;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#253a32';ctx.fillRect(0,0,640,138);
 ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.strokeRect(8,8,624,122);
 ctx.fillStyle=accent;ctx.font='800 69px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,74,589);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const sign=mesh(root,new T.PlaneGeometry(width,width*138/640),new T.MeshBasicMaterial({map}),x,y,z);
 sign.rotation.y=angle;
 return sign;
}
function makeShore(root){
 const lawn=groundTexture(),gravel=groundTexture(false);
 lawn.repeat.set(13,6);gravel.repeat.set(12,4);
 const grass=new T.MeshStandardMaterial({color:0x8fa276,map:lawn,roughness:.99});
 const sand=new T.MeshStandardMaterial({color:0xb9a482,map:gravel,roughness:.98});
 const wildGrass=matte(0x546e47),bright=matte(0x839355),soil=matte(0x776345);
 const wood=surface(0x795038,.87),woodLight=surface(0x996b49,.82);
 const black=surface(0x303d3e,.52,.25),stone=surface(0x829087,.9);
 box(root,grass,0,-.35,12,59,.7,30);
 box(root,soil,0,-.46,-2.45,59,.63,1.6);
 box(root,sand,0,-.039,-.88,59,.085,2.8);
 box(root,sand,0,-.026,7.5,31,.09,2.55);
 box(root,sand,0,-.014,12,3.5,.092,22);
 addRiverBanks(root);addHills(root);
 for(let i=0;i<17;i++){
  const z=-2+i*.32;
  box(root,i%3===0?wood:woodLight,0,.087,z,7,.17,.31);
 }
 for(const side of [-1,1]){
  for(const z of [-1.8,-.4,2.4]){
   box(root,wood,side*3.55,.39,z,.17,.84,.17);
   box(root,black,side*3.55,.782,z,.20,.067,.2);
  }
  box(root,wood,side*3.55,.54,.29,.108,.11,4.3);
 }
 board(root,'FISHING DOCK',0,2.72,-1.7,4);
 for(const x of [-1.87,1.87])box(root,wood,x,1.23,-1.72,.14,2.51,.13);
 const random=rng(781),transform=new T.Object3D();
 const rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),stone,124);
 for(let i=0;i<124;i++){
  const side=i%2?1:-1,front=i<46,distance=random()*1.11;
  const z=front?-2.98-random()*1.24:-3+random()*(RIVER_END+3);
  const {left,right}=riverBounds(z),edge=side<0?left:right;
  const x=front?side*(4.6+random()*22):edge+side*distance;
  const y=front?-.09:bankHeight(z,x,side,distance);
  transform.position.set(x,y,z);transform.rotation.set(random()*.8,random()*6,random()*.46);
  transform.scale.set(.18+random()*.52,.12+random()*.36,.18+random()*.58);transform.updateMatrix();rocks.setMatrixAt(i,transform.matrix);
  rocks.setColorAt(i,new T.Color([0x909d90,0xb7b3a2,0x8c938d,0xb2a392][i%4]));
 }
 root.add(rocks);
 const reeds=new T.InstancedMesh(CONE,wildGrass,270),sprigs=new T.InstancedMesh(CONE,bright,270);
 for(let i=0;i<270;i++){
  const side=i%2?1:-1,front=i<76,distance=1.05+random()*2.15;
  const z=front?-2.65+random()*.92:-3+random()*(RIVER_END+3);
  const {left,right}=riverBounds(z);
  const x=front?side*(4.4+random()*23):(side<0?left:right)+side*distance;
  const y=front?0:bankHeight(z,x,side,distance);
  transform.position.set(x,y+.17+random()*.15,z);transform.rotation.set(0,0,(random()-.5)*.52);
  transform.scale.set(.026+random()*.035,.24+random()*.62,.028);transform.updateMatrix();
  reeds.setMatrixAt(i,transform.matrix);
  transform.position.x+=.12;transform.scale.y*=.8;transform.updateMatrix();sprigs.setMatrixAt(i,transform.matrix);
 }
 root.add(reeds,sprigs);
 const branches=new T.ConeGeometry(1,1,13,4);
 const points=branches.getAttribute('position'),pointRandom=rng(6);
 for(let i=0;i<points.count;i++){
  const irregular=.83+pointRandom()*.3;points.setX(i,points.getX(i)*irregular);points.setZ(i,points.getZ(i)*irregular);
 }
 branches.computeVertexNormals();
 const pine=new T.InstancedMesh(branches,matte(0x476b52),216),trunks=new T.InstancedMesh(DRUM,wood,54);
 for(let i=0;i<54;i++){
  const side=i%2?1:-1,distance=3.8+random()*20,z=-3+random()*(RIVER_END+3),h=3.2+random()*6.3;
  const {left,right}=riverBounds(z),x=(side<0?left:right)+side*distance,y=bankHeight(z,x,side,distance);
  transform.rotation.set(0,random()*6,0);transform.position.set(x,y+h*.28,z);transform.scale.set(.15+h*.013,h*.56,.15+h*.013);
  transform.updateMatrix();trunks.setMatrixAt(i,transform.matrix);
  for(let j=0;j<4;j++){
   transform.position.y=y+h*(.42+j*.17);
   transform.scale.set(h*(.24-j*.043),h*(.51-j*.023),h*(.23-j*.042));
   transform.updateMatrix();pine.setMatrixAt(i*4+j,transform.matrix);
   pine.setColorAt(i*4+j,new T.Color([0x9bb69b,0x8fada1,0xaabd91,0x86a699][(i+j)%4]));
  }
 }
 root.add(pine,trunks);
 return {wood,woodLight,black,stone};
}
function makeRiverMarkers(root,shore){
 const float=surface(0xdeb486,.61),trim=matte(0xd8ddc6);
 for(const [index,zone] of ZONES.entries()){
  const side=index%2===0?-1:1,{left,right}=riverBounds(zone.center);
  const middle=(left+right)*.5,x=middle+side*(index===0?7.4:10.7);
  const width=4.55+index*.38;
  board(root,zone.name,x,1.55+index*.13,zone.center,width,0,zone.color);
  for(const direction of [-1,1])cylinder(root,shore.wood,x+direction*width*.44,.62+index*.06,zone.center,.064,1.64+index*.15);
  if(index>0){
   const range=riverBounds(zone.start);
   for(const fraction of [.14,.27,.4,.6,.73,.86]){
    const buoy=T.MathUtils.lerp(range.left,range.right,fraction);
    oval(root,float,buoy,-.085,zone.start,.225,.135,.204);
    cylinder(root,trim,buoy,-.03,zone.start,.112,.055);
   }
  }
 }
}
function makeShop(root,shore){
 const {wood,woodLight,black}=shore;
 const booth=new T.Group();booth.position.set(12,0,4.8);root.add(booth);
 const roof=matte(0x315f56),canvas=matte(0xc3cfab);
 box(booth,woodLight,0,.073,0,6.6,.15,5.7).receiveShadow=true;
 for(const x of [-3,3])for(const z of [-2.45,2.45])box(booth,wood,x,1.88,z,.29,3.65,.29).castShadow=true;
 box(booth,roof,0,3.54,-.14,7,.26,5.8).castShadow=true;
 box(booth,canvas,0,1.8,-2.38,5.5,3.1,.17);
 box(booth,woodLight,0,1.13,-1.65,4.9,.78,.78);
 box(booth,wood,0,1.55,-1.65,5.1,.14,.95);
 for(const [i,rod] of RODS.entries()){
  const x=-2.32+i*.64;
  const pole=surface(rod.color,.48,.32);
  beam(booth,pole,[x,.68,-2.14],[x+.25,3.1,-2.13],.038);
  cylinder(booth,black,x+.06,1.06,-2.12,.11,.17);
  for(const height of [1.65,2.14,2.66])oval(booth,black,x+.25*height/3,height,-2.065,.075,.038,.02);
 }
 board(booth,'ROD SHOP',0,3.13,2.72,5.03);
 board(booth,'RODS & REELS',-3.18,2.79,.1,3.1,-Math.PI/2);
}
function makeTraining(root,shore){
 const {wood,black,stone}=shore;
 const area=new T.Group();area.position.set(-12,0,4.8);root.add(area);
 const mat=surface(0x475a58,.88),band=paint(0xf2c786);
 box(area,stone,0,.059,0,6.9,.11,5.48).receiveShadow=true;
 box(area,mat,0,.13,0,5.75,.036,4.2);
 for(const side of [-1,1])box(area,band,side*2.81,.15,0,.037,.013,4.15);
 for(const x of [-2.72,2.72])box(area,wood,x,1.2,-1.93,.18,2.37,.18);
 board(area,'DUMBBELLS',0,2.21,-1.89,5.2);
 for(let i=0;i<WEIGHTS.length;i++){
  const x=-2.21+i%4*1.48,z=-1.02+Math.floor(i/4)*1.43,rad=.12+i*.024;
  beam(area,stone,[x-.4,.35,z],[x+.4,.35,z],.049);
  for(const side of [-1,1]){
   const end=cylinder(area,black,x+side*.30,.35,z,rad,.18);end.rotation.z=Math.PI/2;
   const disk=cylinder(area,band,x+side*.403,.35,z,rad*.63,.013);disk.rotation.z=Math.PI/2;
  }
 }
}
function makeBase(root,shore,{x=0,name='FISH BASE',shared=false,color='#d5f4df'}={}){
 const {wood,woodLight,stone}=shore;
 const base=new T.Group();base.position.set(x,0,15);base.scale.x=shared?.77:1;root.add(base);
 const glass=new T.MeshBasicMaterial({color:0x9ce5d8,transparent:true,opacity:.17,depthWrite:false});
 const water=new T.MeshBasicMaterial({color:0x66b7a9,transparent:true,opacity:.72});
 const light=paint(0xc7ffe7);
 box(base,stone,0,.08,3.7,13.7,.16,8.5).receiveShadow=true;
 box(base,wood,0,3.62,4.1,14,.26,8.3).castShadow=true;
 for(const x of [-6.75,6.75])for(const z of [.15,7.95])box(base,wood,x,1.83,z,.22,3.52,.22);
 board(base,name,0,3.03,-.03,shared?10:6.2,Math.PI,color);
 const slots=Array.from({length:10},(_,i)=>{
  const x=(i%5-2)*2.33,z=2.2+Math.floor(i/5)*3.15;
  const slot=new T.Group();slot.position.set(x,.22,z);base.add(slot);
  box(slot,woodLight,0,.06,0,2.04,.15,1.6);
  box(slot,water,0,.73,0,1.95,.045,1.52);
  box(slot,glass,0,.49,-.754,1.97,.8,.038);
  box(slot,glass,0,.49,.754,1.97,.8,.038);
  for(const side of [-1,1]){
   box(slot,glass,side*.986,.49,0,.038,.8,1.55);
   box(slot,light,side*.985,.87,0,.065,.036,1.58);
  }
  return slot;
 });
 return {base,slots,exhibits:new Map(),key:null};
}
function makeAngler(root,look){
 const angler=buildAvatar(look);
 angler.name='Riverbank angler';root.add(angler);
 const handle=surface(0x967655,.8),shaft=surface(0x73784d,.54,.18),reel=surface(0x41575c,.37,.42);
 const rod=new T.Group();rod.position.set(.014,-.28,.081);angler.userData.elbows[1].add(rod);
 beam(rod,handle,[0,0,-.10],[0,.08,.33],.047);
 beam(rod,shaft,[0,.079,.33],[0,.51,1.88],.024);
 cylinder(rod,reel,0,-.03,.32,.084,.078).rotation.z=Math.PI/2;
 for(const at of [.59,1.01,1.43,1.88]){
  const ring=mesh(rod,new T.TorusGeometry(.05,.011,6,11),reel,0,at*.276,at);
  ring.rotation.x=-.26;
 }
 const tip=new T.Object3D();tip.position.set(0,.509,1.879);rod.add(tip);
 const weights=angler.userData.elbows.map(hand=>{
  const weight=new T.Group();weight.position.set(0,-.29,.135);hand.add(weight);
  beam(weight,reel,[-.24,0,0],[.24,0,0],.044);
  for(const x of [-.155,.155])cylinder(weight,shaft,x,0,0,.114,.13).rotation.z=Math.PI/2;
  weight.visible=false;
  return weight;
 });
 return {angler,rod,shaft,tip,weights};
}
function castDisplay(root){
 const castRoot=new T.Group();root.add(castRoot);castRoot.visible=false;
 const bobber=new T.Group();castRoot.add(bobber);
 oval(bobber,paint(0xfc7654),0,.095,0,.22,.23,.22);
 oval(bobber,paint(0xffffdf),0,-.08,0,.19,.14,.19);
 cylinder(bobber,paint(0x3a5651),0,.355,0,.041,.20);
 const ripple=mesh(castRoot,new T.RingGeometry(.75,1,30),new T.MeshBasicMaterial({color:0xe9f8e1,transparent:true,opacity:.62,side:T.DoubleSide}),0,-.17,0);
 ripple.rotation.x=-Math.PI/2;
 const lineGeometry=new T.BufferGeometry(),linePositions=new T.Float32BufferAttribute(new Float32Array(17*3),3);
 lineGeometry.setAttribute('position',linePositions);
 const line=new T.Line(lineGeometry,new T.LineBasicMaterial({color:0xfdf0ce,opacity:.78,transparent:true}));
 line.frustumCulled=false;castRoot.add(line);
 return {castRoot,bobber,ripple,linePositions,tipPos:new T.Vector3()};
}
function drawAngler(visual,player,cast,phase,lifting,reeling,outfit,now){
 const {angler,rod,shaft,tip,weights,castRoot,bobber,ripple,linePositions,tipPos}=visual;
 const time=now/1000;
  const onPier=Math.abs(player.x)<3.5&&player.z>=-2.15&&player.z<=3.3;
  angler.position.set(player.x,onPier?.171:0,player.z);angler.rotation.y=player.heading;
  angler.userData.animate(time,player.moving);
  angler.userData.rig.position.y=player.moving?Math.abs(Math.sin(time*13))*.055:0;
  rod.visible=!lifting;
  for(const weight of weights)weight.visible=lifting;
  shaft.color.setHex(RODS[outfit].color);
  if(lifting){
   const curl=.78+Math.sin(time*13)*.24;
   for(let i=0;i<2;i++){angler.userData.arms[i].rotation.x=-curl*.54;angler.userData.elbows[i].rotation.x=-curl*1.5;}
  }else{
   angler.userData.arms[1].rotation.x=cast?-1.12:reeling?-.81:-.34;
   angler.userData.elbows[1].rotation.x=cast?-.51+Math.sin(time*6)*.06:reeling?-.43:-.16;
   angler.userData.elbows[0].rotation.x=0;
  }
  castRoot.visible=!!cast;
  if(cast){
   tip.getWorldPosition(tipPos);
   const progress=clamp((now-cast.start)/570,0,1),arc=Math.sin(progress*Math.PI)*3.6;
   bobber.position.set(T.MathUtils.lerp(tipPos.x,cast.x,progress),
    T.MathUtils.lerp(tipPos.y,phase==='bite'?WATER_LEVEL-.015:WATER_LEVEL+.13+Math.sin(time*5)*.065,progress)+arc,
    T.MathUtils.lerp(tipPos.z,cast.z,progress));
   ripple.visible=progress>=1;
   ripple.position.set(cast.x,WATER_LEVEL+.014,cast.z);
   ripple.scale.setScalar(.37+((time*(phase==='bite'?2.2:.77))%1)*(phase==='bite'?1.42:.58));
   ripple.material.opacity=phase==='bite'?.88:.38;
   const end=bobber.position;
   for(let i=0;i<linePositions.count;i++){
    const t=i/(linePositions.count-1);
    linePositions.setXYZ(i,T.MathUtils.lerp(tipPos.x,end.x,t),T.MathUtils.lerp(tipPos.y,end.y,t)-Math.sin(t*Math.PI)*.55,T.MathUtils.lerp(tipPos.z,end.z,t));
   }
   linePositions.needsUpdate=true;
  }
}
export function createScene(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.09,260);
 scene.background=new T.Color(0xbabfc0);scene.fog=new T.FogExp2(0xc8d4cb,.0086);
 addSky(scene);
 scene.add(new T.HemisphereLight(0xe5fcff,0xa5a073,2.08));
 const sunlight=new T.DirectionalLight(0xffedc7,2.25);sunlight.position.set(-28,53,17);sunlight.castShadow=true;
 Object.assign(sunlight.shadow.camera,{left:-34,right:34,top:38,bottom:-38,far:111});sunlight.shadow.mapSize.set(1024,1024);sunlight.shadow.normalBias=.058;
 scene.add(sunlight);
 const island=new T.Group();scene.add(island);
 const shore=makeShore(island),water=makeRunningWater(island,renderer,scene);
 makeRiverMarkers(island,shore);makeShop(island,shore);makeTraining(island,shore);
 const solo=makeBase(island,shore),bases=new Map([[-1,solo]]),friends=new Map();
 let ownSeat=-1;
 const local=makeAngler(scene,readSavedLook());
 Object.assign(local,castDisplay(scene));
 const {angler}=local;
 const eye=new T.Vector3(),look=new T.Vector3(),nextEye=new T.Vector3(),nextLook=new T.Vector3(),projected=new T.Vector3();
 let initialized=false,haul=null;
 renderer.shadowMap.needsUpdate=true;
 function setFish(entries,seat=ownSeat){
  const habitat=bases.get(seat);
  const key=entries.map(e=>e.id+'/'+e.species+'/'+Number(e.trophy)).join(',');
  if(!habitat||key===habitat.key)return;
  habitat.key=key;
  const {exhibits,slots}=habitat;
  const fishById=new Map(entries.map(e=>[e.id,e]));
  for(const [id,view] of exhibits){
   const fish=fishById.get(id);
   if(!fish||fish.species!==view.species||fish.trophy!==view.trophy){
    exhibits.delete(id);view.dispose();
   }
  }
  entries.forEach((entry,i)=>{
   let view=exhibits.get(entry.id);
   if(!view){
    view=makeFish(SPECIES[entry.species],entry.trophy?.65:.56);
    view.species=entry.species;view.trophy=entry.trophy;exhibits.set(entry.id,view);
   }
   if(view.root.parent!==slots[i])slots[i].add(view.root);
  });
 }
 function configureRoom(players,seat){
  ownSeat=seat;solo.base.visible=false;bases.delete(-1);
  for(const fish of solo.exhibits.values())fish.dispose();
  solo.exhibits.clear();
  for(const player of players){
   const [,,,station]=riverStations(player.seat,players.length);
   bases.set(player.seat,makeBase(island,shore,{
    x:station.x,name:player.you?'YOUR FISH BASE':player.name+'’s FISH BASE',shared:true,color:player.you?'#ffdb9e':'#d5f4df'
   }));
   if(player.you)continue;
   const visual=makeAngler(scene,player.config?.look);
   visual.angler.visible=false;
   const label=document.createElement('span');
   label.className='anglerName';label.textContent=player.name;label.hidden=true;
   document.getElementById('anglerNames').append(label);
   friends.set(player.seat,{...visual,...castDisplay(scene),label});
  }
  renderer.shadowMap.needsUpdate=true;
 }
 function showCatch(entry){
  haul?.dispose();
  if(!entry){haul=null;return;}
  haul=makeFish(SPECIES[entry.species],entry.trophy?.65:.52);haul.root.name='Landed fish';
  haul.root.position.set(0,-.615,.63);angler.userData.elbows[1].add(haul.root);
 }
 function size(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();water.resize(w,h);
 }
 function draw({player,cast,phase,yaw,pitch,lifting,reeling,outfit,remotes},now,dt){
  const time=now/1000;

  drawAngler(local,player,cast,phase,lifting,reeling,outfit,now);
  for(const [id,visual] of friends){
   const actor=remotes?.actors[id],active=actor?.alive;
   visual.angler.visible=!!active;
   visual.castRoot.visible=false;
   visual.label.hidden=!active;
   if(!active)continue;
   const line=actor.cast?{...actor.cast,z:ZONES[actor.cast.zone].center,start:remotes.received-actor.cast.age}:null;
   drawAngler(visual,actor,line,line?.phase,actor.lifting,actor.reeling,actor.rod,now);
  }
  for(const {exhibits} of bases.values())for(const [id,fish] of exhibits){
   fish.root.position.set(Math.sin(time*.76+id)*.34,.48+Math.sin(time*1.8+id)*.08,Math.cos(time*.9+id)*.23);
   fish.root.rotation.y=Math.sin(time*.76+id+1.55)*1.44;
   fish.swim(time+id);
  }
  if(haul){haul.root.rotation.z=.14*Math.sin(time*10);haul.swim(time*1.6,1.2);}
  const distance=camera.aspect<.8?10.9:9.4;
  nextEye.set(player.x+Math.sin(yaw)*distance,4.24+pitch*3.7,player.z+Math.cos(yaw)*distance);
  nextLook.set(player.x-Math.sin(yaw)*11,.64-pitch*5.2,player.z-Math.cos(yaw)*11);
  if(!initialized){eye.copy(nextEye);look.copy(nextLook);initialized=true;}
  const blend=1-Math.exp(-Math.max(.014,dt)*9);
  eye.lerp(nextEye,blend);look.lerp(nextLook,blend);
  camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
  for(const {angler,label} of friends.values()){
   if(!angler.visible)continue;
   projected.copy(angler.position);projected.y+=2.8;projected.project(camera);
   label.hidden=projected.z< -1||projected.z>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1;
   if(!label.hidden){
    label.style.left=((projected.x+1)*50)+'%';label.style.top=((1-projected.y)*50)+'%';
   }
  }
  water.update(camera,time);
  renderer.render(scene,camera);
 }
 size();
 return {draw,size,setFish,showCatch,configureRoom};
}
