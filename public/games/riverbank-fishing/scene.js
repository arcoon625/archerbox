import * as T from '../../vendor/three.module.js';
import {buildAvatar} from '../../avatar/models.js?v=gameemotes1';
import {readSavedLook} from '../../avatar/catalog.js?v=emotes1';
import {ZONES,SPECIES} from './rules.js?v=river1';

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
function waterTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;
 const ctx=c.getContext('2d'),random=rng(35);
 ctx.fillStyle='#93c5b9';ctx.fillRect(0,0,256,256);
 for(let i=0;i<480;i++){
  const x=random()*256,y=random()*256,l=3+random()*35;
  ctx.strokeStyle=i%4===0?'#f1f8d06b':i%4===1?'#354e5b24':'#dff1d538';
  ctx.lineWidth=i%5===0?1.8:1;
  ctx.beginPath();ctx.moveTo(x-l/2,y);ctx.quadraticCurveTo(x,y-2-random()*3,x+l/2,y+1);ctx.stroke();
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(2.8,2.1);texture.anisotropy=4;
 return texture;
}
function fishModel(species,size=.95){
 const root=new T.Group(),body=surface(species.color,.36,.22),fin=surface(species.fin,.48),back=surface(species.back,.56);
 const dark=paint(0x19232b),eyes=paint(0xf6e6b3);
 const eel=species.id===9,pike=[5,7,10,13].includes(species.id);
 const length=(eel?1.55:pike?1.22:.94)*size,height=(eel?.18:pike?.26:.39)*size,depth=.24*size;
 oval(root,body,0,0,0,length,height,depth);
 oval(root,back,-length*.05,height*.42,0,length*.77,height*.62,depth*.94);
 oval(root,body,length*.63,height*.02,0,length*.48,height*.81,depth*.84);
 for(const side of [-1,1]){
  oval(root,eyes,length*.66,height*.25,side*depth*.78,.078*size,.076*size,.033*size);
  oval(root,dark,length*.68,height*.25,side*(depth*.78+.025*size),.034*size,.043*size,.018*size);
  const pectoral=oval(root,fin,length*.21,-height*.46,side*depth*.82,.26*size,.093*size,.048*size);
  pectoral.rotation.x=side*.29;pectoral.rotation.z=.36;
  for(let i=0;i<3;i++){
   const stripe=oval(root,i%2?body:back,(.13-i*.30)*length,.04*height,side*(depth*.95-i*.02*size),.052*size,height*(.64-i*.09),.025*size);
   stripe.rotation.z=-.3;
  }
 }
 const dorsal=oval(root,fin,-length*.12,height*.83,0,.24*size,.14*size,.051*size);
 dorsal.rotation.z=-.42;
 const tail=new T.Group();tail.position.x=-length*.83;root.add(tail);
 for(const side of [-1,1]){
  const lobe=oval(tail,fin,-length*.23,side*height*.57,0,length*.31,height*.42,.057*size);
  lobe.rotation.z=side*-.48;
 }
 return {root,tail};
}
function makeShore(root){
 const grass=matte(0x668b53),wildGrass=matte(0x4a7148),bright=matte(0x8fa35a),soil=matte(0x776345);
 const sand=matte(0xba9e6a),wood=surface(0x795038,.87),woodLight=surface(0x996b49,.82);
 const black=surface(0x303d3e,.52,.25),stone=surface(0x829087,.9);
 box(root,grass,0,-.35,12,59,.7,30);
 box(root,soil,0,-.46,-2.45,59,.63,1.6);
 box(root,sand,0,-.039,-.88,59,.085,2.8);
 box(root,sand,0,-.026,7.5,31,.09,2.55);
 box(root,sand,0,-.014,12,3.5,.092,22);
 box(root,grass,-39,-.15,-36,24,.38,94);
 box(root,grass,39,-.15,-36,24,.38,94);
 box(root,grass,0,-.2,-85,82,.42,9);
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
 const random=rng(781);
 for(let i=0;i<54;i++){
  const x=(random()-.5)*57,z=-3.18-random()*1.3;
  if(Math.abs(x)<4.4)continue;
  oval(root,stone,x,-.07,z,.22+random()*.46,.16+random()*.29,.23+random()*.32).rotation.y=random()*6;
 }
 const reeds=new T.InstancedMesh(CONE,wildGrass,165),sprigs=new T.InstancedMesh(CONE,bright,165);
 const transform=new T.Object3D();
 for(let i=0;i<165;i++){
  const side=i%2?1:-1,z=-.8-random()*78,x=z>-3?side*(4.7+random()*23):side*(25.8+random()*3);
  transform.position.set(x,.09+random()*.25,z);transform.rotation.z=(random()-.5)*.42;
  transform.scale.set(.026+random()*.032,.21+random()*.8,.028);transform.updateMatrix();
  reeds.setMatrixAt(i,transform.matrix);
  transform.position.x+=.14;transform.scale.y*=.72;transform.updateMatrix();sprigs.setMatrixAt(i,transform.matrix);
 }
 root.add(reeds,sprigs);
 const pine=new T.InstancedMesh(CONE,matte(0x38624c),126);
 const trunks=new T.InstancedMesh(DRUM,wood,42);
 for(let i=0;i<42;i++){
  const side=i%2?1:-1,x=side*(21.7+random()*22),z=-86+random()*113,h=3.1+random()*5.7;
  transform.rotation.set(0,0,0);transform.position.set(x,h*.27,z);transform.scale.set(.18,h*.54,.18);transform.updateMatrix();trunks.setMatrixAt(i,transform.matrix);
  for(let j=0;j<3;j++){
   transform.position.y=h*(.53+j*.19);transform.scale.set(h*(.22-j*.045),h*.5,h*(.22-j*.045));transform.updateMatrix();
   pine.setMatrixAt(i*3+j,transform.matrix);
  }
 }
 root.add(pine,trunks);
 for(let i=0;i<19;i++){
  const x=-112+i*13,z=-108-random()*52;
  oval(root,matte(i%3===0?0x608681:i%3===1?0x688d85:0x759788),x,2,z,18+random()*15,8+random()*24,22+random()*18);
 }
 return {wood,woodLight,black,stone};
}
function makeWater(root,shore){
 const map=waterTexture(),float=paint(0xffd28d);
 for(const [index,zone] of ZONES.entries()){
  const layer=new T.Mesh(new T.PlaneGeometry(55,zone.start-zone.end),
   new T.MeshStandardMaterial({color:zone.color,map,roughness:.27,metalness:.18}));
  layer.rotation.x=-Math.PI/2;layer.position.set(0,-.19,(zone.start+zone.end)/2);root.add(layer);
  const side=index%2===0?-1:1,x=side*(index===0?7.2:12.4);
  board(root,zone.name,x,1.7,zone.center,4.55,0,zone.color);
  for(const dx of [-1.96,1.96])cylinder(root,shore.wood,x+dx,.65,zone.center,.075,1.6);
  if(index>0)for(const bx of [-22,-16,-10,-4,4,10,16,22]){
   oval(root,float,bx,.054,zone.start,.23,.15,.23);
   cylinder(root,shore.black,bx,-.04,zone.start,.19,.10);
  }
 }
 return map;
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
 for(let i=0;i<5;i++){
  const x=-2+i;
  const pole=surface([0x9f7951,0x647051,0xa1b9b9,0x7a6c9a,0xcba059][i],.48,.32);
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
 for(let i=0;i<4;i++){
  const x=-2.21+i*1.48,z=-1.02,rad=.12+i*.043;
  beam(area,stone,[x-.4,.35,z],[x+.4,.35,z],.049);
  for(const side of [-1,1]){
   const end=cylinder(area,black,x+side*.30,.35,z,rad,.18);end.rotation.z=Math.PI/2;
   const disk=cylinder(area,band,x+side*.403,.35,z,rad*.63,.013);disk.rotation.z=Math.PI/2;
  }
 }
}
function makeBase(root,shore){
 const {wood,woodLight,stone}=shore;
 const base=new T.Group();base.position.set(0,0,15);root.add(base);
 const glass=new T.MeshBasicMaterial({color:0x9ce5d8,transparent:true,opacity:.17,depthWrite:false});
 const water=new T.MeshBasicMaterial({color:0x66b7a9,transparent:true,opacity:.72});
 const light=paint(0xc7ffe7);
 box(base,stone,0,.08,3.7,13.7,.16,8.5).receiveShadow=true;
 box(base,wood,0,3.62,4.1,14,.26,8.3).castShadow=true;
 for(const x of [-6.75,6.75])for(const z of [.15,7.95])box(base,wood,x,1.83,z,.22,3.52,.22);
 board(base,'FISH BASE',0,3.03,-.03,6.2,Math.PI,'#d5f4df');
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
 return slots;
}
function makeAngler(root){
 const angler=buildAvatar(readSavedLook());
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
export function createScene(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.09,230);
 scene.background=new T.Color(0xbdd8d5);scene.fog=new T.FogExp2(0xbdd8d5,.0105);
 scene.add(new T.HemisphereLight(0xe5fcff,0xa5a073,2.08));
 const sunlight=new T.DirectionalLight(0xffedc7,2.25);sunlight.position.set(-28,53,17);sunlight.castShadow=true;
 Object.assign(sunlight.shadow.camera,{left:-34,right:34,top:38,bottom:-38,far:111});sunlight.shadow.mapSize.set(1024,1024);sunlight.shadow.normalBias=.058;
 scene.add(sunlight);
 const island=new T.Group();scene.add(island);
 const shore=makeShore(island),water=makeWater(island,shore);makeShop(island,shore);makeTraining(island,shore);
 const tanks=makeBase(island,shore),exhibits=new Map();
 const {angler,rod,shaft,tip,weights}=makeAngler(scene);
 const castRoot=new T.Group();scene.add(castRoot);castRoot.visible=false;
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
 const eye=new T.Vector3(),look=new T.Vector3(),nextEye=new T.Vector3(),nextLook=new T.Vector3(),tipPos=new T.Vector3();
 let initialized=false,haul=null;
 renderer.shadowMap.needsUpdate=true;
 function setFish(entries){
  const ids=new Set(entries.map(e=>e.id));
  for(const [id,fish] of exhibits)if(!ids.has(id)){
   exhibits.delete(id);fish.root.removeFromParent();
   const materials=new Set();fish.root.traverse(mesh=>{if(mesh.isMesh)materials.add(mesh.material);});
   materials.forEach(material=>material.dispose());
  }
  entries.forEach((entry,i)=>{
   let view=exhibits.get(entry.id);
   if(!view){view=fishModel(SPECIES[entry.species],entry.trophy?.82:.7);exhibits.set(entry.id,view);}
   if(view.root.parent!==tanks[i])tanks[i].add(view.root);
  });
 }
 function showCatch(entry){
  if(haul){
   haul.root.removeFromParent();haul.root.traverse(o=>{if(o.isMesh)o.material.dispose();});
  }
  if(!entry){haul=null;return;}
  haul=fishModel(SPECIES[entry.species],entry.trophy?.66:.53);haul.root.name='Landed fish';
  haul.root.position.set(0,-.615,.63);angler.userData.elbows[1].add(haul.root);
 }
 function size(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 function draw({player,cast,phase,yaw,pitch,lifting,reeling,outfit},now,dt){
  const time=now/1000;
  water.offset.set((time*.023)%1,(time*.012)%1);
  const onPier=Math.abs(player.x)<3.5&&player.z>=-2.15&&player.z<=3.3;
  angler.position.set(player.x,onPier?.171:0,player.z);angler.rotation.y=player.heading;
  angler.userData.animate(time,player.moving);
  angler.userData.rig.position.y=player.moving?Math.abs(Math.sin(time*13))*.055:0;
  rod.visible=!lifting;
  for(const weight of weights)weight.visible=lifting;
  shaft.color.setHex([0x9b7d58,0x71915d,0xb5dbd4,0x9982bc,0xd7b45f][outfit]);
  if(lifting){
   const curl=.78+Math.sin(time*13)*.24;
   for(let i=0;i<2;i++){angler.userData.arms[i].rotation.x=-curl*.54;angler.userData.elbows[i].rotation.x=-curl*1.5;}
  }else{
   angler.userData.arms[1].rotation.x=cast?-1.12:reeling?-.81:-.34;
   angler.userData.elbows[1].rotation.x=cast?-.51+Math.sin(time*6)*.06:reeling?-.43:-.16;
   angler.userData.elbows[0].rotation.x=0;
  }
  for(const [id,fish] of exhibits){
   fish.root.position.set(Math.sin(time*.76+id)*.34,.48+Math.sin(time*1.8+id)*.08,Math.cos(time*.9+id)*.23);
   fish.root.rotation.y=Math.sin(time*.76+id+1.55)*1.44;
   fish.tail.rotation.y=Math.sin(time*8+id)*.38;
  }
  if(haul){haul.root.rotation.z=.14*Math.sin(time*10);haul.tail.rotation.y=Math.sin(time*13)*.38;}
  castRoot.visible=!!cast;
  if(cast){
   tip.getWorldPosition(tipPos);
   const progress=clamp((now-cast.start)/570,0,1),arc=Math.sin(progress*Math.PI)*3.6;
   bobber.position.set(T.MathUtils.lerp(tipPos.x,cast.x,progress),
    T.MathUtils.lerp(tipPos.y,phase==='bite'?-.14:.009+Math.sin(time*5)*.08,progress)+arc,
    T.MathUtils.lerp(tipPos.z,cast.z,progress));
   ripple.visible=progress>=1;
   ripple.position.set(cast.x,-.176,cast.z);
   ripple.scale.setScalar(.37+((time*(phase==='bite'?2.2:.77))%1)*(phase==='bite'?1.42:.58));
   ripple.material.opacity=phase==='bite'?.88:.38;
   const end=bobber.position;
   for(let i=0;i<linePositions.count;i++){
    const t=i/(linePositions.count-1);
    linePositions.setXYZ(i,T.MathUtils.lerp(tipPos.x,end.x,t),T.MathUtils.lerp(tipPos.y,end.y,t)-Math.sin(t*Math.PI)*.55,T.MathUtils.lerp(tipPos.z,end.z,t));
   }
   linePositions.needsUpdate=true;
  }
  const distance=camera.aspect<.8?10.9:9.4;
  nextEye.set(player.x+Math.sin(yaw)*distance,4.24+pitch*3.7,player.z+Math.cos(yaw)*distance);
  nextLook.set(player.x-Math.sin(yaw)*11,.64-pitch*5.2,player.z-Math.cos(yaw)*11);
  if(!initialized){eye.copy(nextEye);look.copy(nextLook);initialized=true;}
  const blend=1-Math.exp(-Math.max(.014,dt)*9);
  eye.lerp(nextEye,blend);look.lerp(nextLook,blend);
  camera.position.copy(eye);camera.lookAt(look);
  renderer.render(scene,camera);
 }
 size();
 return {draw,size,setFish,showCatch};
}
