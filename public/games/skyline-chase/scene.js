import {playerName} from '../../avatar/player-name.js'
import * as T from '../../vendor/three.module.js';
import {avatarSlot} from '../../avatar/world-avatar.js?v=playavatar1';
import {SAFE_Z,surface} from './rules.js?v=citycrew1';

const cube=new T.BoxGeometry(1,1,1);
const sphere=new T.SphereGeometry(1,12,8);
const limb=new T.CylinderGeometry(1,.78,1,10);
const wheel=new T.CylinderGeometry(1,1,1,16);
const ring=new T.RingGeometry(.76,1,32);
const material=color=>new T.MeshLambertMaterial({color});
const paint=color=>new T.MeshBasicMaterial({color});
const object=(root,geo,mat,x,y,z,w,h,d)=>{
 const mesh=new T.Mesh(geo,mat);
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);root.add(mesh);
 return mesh;
};
const box=(root,mat,x,y,z,w,h,d)=>object(root,cube,mat,x,y,z,w,h,d);
const ball=(root,mat,x,y,z,w,h,d)=>object(root,sphere,mat,x,y,z,w,h,d);
const panel=(root,text,x,y,z,width,color,bg='#122632')=>{
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
 const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,144);
 ctx.fillStyle=color;ctx.font='900 77px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(text,384,76,727);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(width,width*.1875),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
 mesh.position.set(x,y,z);root.add(mesh);
 return mesh;
};

function facadeTexture(base,windowColor,seed){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,128,256);
 ctx.strokeStyle='#20283343';ctx.lineWidth=.65;
 for(let y=1;y<256;y+=5.5){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);for(let x=(Math.floor(y/5.5)%2)*5;x<128;x+=10){ctx.moveTo(x,y);ctx.lineTo(x,y+5.5);}ctx.stroke();}
 ctx.fillStyle='#0e1c2634';
 for(let i=0;i<2000;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  ctx.fillRect(seed&127,(seed>>>8)&255,(seed%3)+1,1);
 }
 for(let y=8;y<252;y+=22)for(let x=8;x<122;x+=27){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  ctx.fillStyle='#17222e';ctx.fillRect(x,y,18,13);
  ctx.fillStyle=seed%6<2?windowColor:'#324651';ctx.fillRect(x+2,y+2,14,9);
  ctx.fillStyle='#dce9f02a';ctx.fillRect(x+4,y+3,2,7);
  ctx.fillStyle='#091521';ctx.fillRect(x+8,y+1,1,10);
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return new T.MeshLambertMaterial({map:texture});
}

function asphalt(color){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#a0a0a0';ctx.fillRect(0,0,256,256);
 let seed=76432;
 for(let i=0;i<19000;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  ctx.fillStyle=i%3===0?'#e6ded83b':'#15191d2d';
  ctx.fillRect(seed&255,(seed>>>13)&255,(seed%5===0?2:1),1);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(13,27);map.anisotropy=8;
 return new T.MeshLambertMaterial({color,map});
}

function skyline(root,theme){
 const buildingMats=[facadeTexture('#526976','#ffd394',3),facadeTexture('#405261','#ffc278',9),
  facadeTexture('#76727d','#aff4fe',8)];
 const topMat=material(0x243947),dummy=new T.Object3D();
 for(let style=0;style<buildingMats.length;style++){
  const buildings=new T.InstancedMesh(cube,buildingMats[style],36);
  const caps=new T.InstancedMesh(cube,topMat,36);
  for(let i=0;i<36;i++){
   const row=Math.floor(i/12),side=i%2?1:-1,col=Math.floor((i%12)/2);
   const x=side*(33+row*14+style*2.9),z=-66+col*24+style*7;
   const h=8+((i*17+style*19)%27),w=7+(i%5),d=9+(i%4);
   dummy.position.set(x,h/2-.35,z);dummy.scale.set(w,h,d);dummy.updateMatrix();buildings.setMatrixAt(i,dummy.matrix);
   dummy.position.y=h-.22;dummy.scale.set(w+.35,.48,d+.35);dummy.updateMatrix();caps.setMatrixAt(i,dummy.matrix);
  }
  root.add(buildings,caps);
 }
 for(const side of [-1,1])for(let i=0;i<8;i++){
  const x=(i-3.5)*14.5,z=side*(63+(i%3)*6),h=12+((i*17)%23);
  box(root,buildingMats[i%3],x,h/2,z,13,h,11);
  box(root,topMat,x,h+.18,z,13.4,.36,11.4);
  if(i%2)box(root,topMat,x+2,h+1.2,z,3.5,2.3,4.5);
 }
 const sun=ball(root,paint(theme.roof<0?0xffdfaa:0xc2f3ff),-80,47,-140,7,7,7);
 sun.material.fog=false;
}

function makeStreet(root,map){
 const {theme}=map;
 const street=asphalt(theme.street),paving=material(0x657782),curb=material(0x90a0a0);
 const dark=material(0x243644),pale=material(0xd3d7ce),amber=paint(theme.trim),cyan=paint(0x66f6d3);
 const roofWall=facadeTexture(theme.roof<0?'#7f514b':'#495b67','#ffd285',28);
 const roofTop=asphalt(theme.wall),steel=material(0x455e6f);
 const safePads=[];
 box(root,street,0,-.24,0,49,.48,108).receiveShadow=true;
 box(root,dark,0,-.52,0,400,.4,350);
 for(const side of [-1,1]){
  box(root,paving,side*21.65,-.13,0,5.1,.27,102).receiveShadow=true;
  box(root,curb,side*18.95,-.05,0,.21,.1,102);
  box(root,amber,side*.36,.014,0,.052,.018,83);
  for(let z=-39;z<=40;z+=10){
   box(root,steel,side*20.7,2.45,z,.11,4.9,.11);
   box(root,steel,side*19.89,4.9,z,1.7,.13,.14);
   box(root,amber,side*19.14,4.81,z,.35,.13,.37);
   box(root,paving,side*22,.75,z+2,2.1,1.5,.31);
   box(root,dark,side*20.45,.008,z+3,.51,.018,.8);
   for(let slat=0;slat<5;slat++)box(root,steel,side*20.45,.022,z+2.67+slat*.15,.42,.015,.025);
  }
  const joints=material(0x65717a);
  for(let z=-48;z<49;z+=2.8)box(root,joints,side*21.4,.012,z,4.7,.011,.028);
  for(let n=-4;n<=4;n++){
   box(root,pale,n*2.75,.015,side*40,.78,.024,2.8);
   box(root,steel,n*5.2,1.2,side*51,.15,2.4,.17);
  }
  box(root,steel,0,2.27,side*51,44,.13,.16);
  const stationZ=side*54;
  box(root,steel,0,1.92,stationZ,19,3.84,2.7).castShadow=true;
  box(root,dark,0,3.8,side*53.6,21,.42,4);
  for(const x of [-7.5,-4.5,4.5,7.5]){
   box(root,pale,x,1.87,side*52.62,2.21,1.75,.04);
   box(root,roofWall,x,1.87,side*52.58,2.02,1.54,.04);
   box(root,steel,x,1.87,side*52.54,.08,1.54,.04);
  }
  const pad=material(0x295d5b);
  safePads.push({side,mat:pad});
  box(root,pad,0,.016,side*47.5,38,.026,7);
  box(root,cyan,0,.039,side*SAFE_Z,40,.044,.17);
  box(root,cyan,0,.035,side*46.8,40,.03,.04);
  for(const x of [-17,17]){
   box(root,steel,x,2.1,side*46,.25,4.2,.31);
   box(root,cyan,x,3.83,side*46,.31,.36,.36);
  }
  const board=panel(root,side<0?'NORTH TRANSIT':'SOUTH TRANSIT',0,4.73,side*49,10,'#c7fff3');
  if(side>0)board.rotation.y=Math.PI;
 }
 for(let z=-39;z<40;z+=6.5)box(root,pale,0,.014,z,.13,.018,2.35);
 for(const deck of map.decks){
  const mid=(deck.a+deck.b)/2,d=deck.b-deck.a;
  const walls=box(root,deck.kind==='roof'?roofWall:steel,deck.x,deck.h/2-.05,mid,deck.w,deck.h-.1,d);
  walls.castShadow=walls.receiveShadow=true;
  const cap=box(root,roofTop,deck.x,deck.h-.07,mid,deck.w,.14,d);
  cap.castShadow=cap.receiveShadow=true;
  for(const x of [-1,1])box(root,dark,deck.x+x*(deck.w/2-.15),deck.h-.024,mid,.1,.048,d-.2);
  for(const z of [deck.a+.12,deck.b-.12])box(root,amber,deck.x,deck.h+.014,z,deck.w-.35,.025,.12);
  if(deck.kind==='roof')for(const x of [-1,1])for(let z=deck.a+1;z<deck.b;z+=2.5){
   box(root,amber,deck.x+x*(deck.w/2+.02),deck.h-.5,z,.053,.041,.5);
  }
  for(const side of [-1,1]){
   const x=deck.x+side*(deck.w/2-.38);
   for(let z=deck.a+1.5;z<deck.b-1;z+=3.4){
    box(root,steel,x,deck.h+.075,z,.52,.15,.72);
    for(let l=0;l<4;l++)box(root,dark,x,deck.h+.153,z-.24+l*.15,.34,.018,.045);
   }
  }
 }
 for(const ramp of map.ramps){
  const length=Math.hypot(ramp.end-ramp.entry,ramp.h);
  const slab=box(root,roofTop,ramp.x,ramp.h/2-.12,(ramp.entry+ramp.end)/2,ramp.w,.24,length);
  slab.castShadow=slab.receiveShadow=true;
  slab.rotation.x=-Math.atan(ramp.h/(ramp.end-ramp.entry));
  for(const side of [-1,1]){
   const stripe=box(root,amber,ramp.x+side*(ramp.w/2-.25),ramp.h/2+.025,(ramp.entry+ramp.end)/2,.085,.04,length);
   stripe.rotation.x=slab.rotation.x;
  }
 }
 for(const o of map.barriers){
  const block=box(root,o.h<1?steel:roofTop,o.x,o.h/2,o.z,o.w,o.h,o.d);
  block.castShadow=block.receiveShadow=true;
  box(root,amber,o.x,o.h-.09,o.z+o.d/2+.01,o.w-.18,.12,.045);
  box(root,amber,o.x,o.h-.09,o.z-o.d/2-.01,o.w-.18,.12,.045);
  for(const x of [-1,1])box(root,dark,o.x+x*(o.w/2-.13),o.h+.007,o.z,.12,.013,o.d);
  if(o.h>1.3)for(let x=o.x-o.w/2+.23;x<o.x+o.w/2-.13;x+=.39){
   box(root,steel,x,o.h/2,o.z+o.d/2+.018,.055,o.h-.17,.042);
   box(root,steel,x,o.h/2,o.z-o.d/2-.018,.055,o.h-.17,.042);
  }
 }
 for(const side of [-1,1]){
  for(const x of [-1,1])box(root,steel,map.zip.x+x*2.1,map.zip.y+1.2,side*map.zip.z,.21,2.4,.22);
  box(root,cyan,map.zip.x,map.zip.y+2.36,side*map.zip.z,4.4,.16,.2);
  panel(root,'ZIPLINE',map.zip.x,map.zip.y+2.95,side*map.zip.z,3.45,'#abffe7').rotation.y=side>0?0:Math.PI;
 }
 box(root,cyan,map.zip.x,map.zip.y+2.29,0,.085,.085,map.zip.z*2);
 panel(root,theme.roof<0?'SIGNAL MARKET':'HARBOR EXCHANGE',-22,7,-6,8,'#ffdd9f').rotation.y=Math.PI/2;
 const backdrop=material(theme.roof<0?0x795441:0x405565),trim=material(theme.roof<0?0x8d4330:0x417878);
 for(let i=0;i<6;i++){
  const side=i%2?1:-1,x=side*23.65,z=-36+i*14;
  box(root,backdrop,x,1.08,z,1.7,2.16,3.07);
  box(root,trim,x,2.3,z,2.5,.24,3.57);
  box(root,pale,x-side*.863,1.36,z,.035,.62,2.25);
  box(root,dark,x-side*.894,1.35,z,.031,.44,1.83);
  for(const offset of [-1.38,1.38])box(root,steel,x-side*.97,1.05,z+offset,.12,2.1,.13);
 }
 const carColors=[material(0x506b76),material(0xaaa29a),material(0x864e43)];
 const carGlass=material(0x29404d),tire=material(0x202125),headlight=paint(0xf4e6bf),tail=paint(0xc45746);
 for(let i=0;i<3;i++){
  const x=i%2?-24.9:24.9,z=[32,-17,-35][i],car=carColors[i];
  box(root,car,x,.64,z,1.87,.64,4.07).castShadow=true;
  box(root,car,x,1.18,z+.13,1.65,.62,2.03).castShadow=true;
  box(root,carGlass,x,1.2,z-.895,1.35,.44,.037);
  box(root,carGlass,x,1.2,z+1.156,1.36,.44,.04);
  for(const side of [-1,1]){
   box(root,carGlass,x+side*.843,1.19,z+.15,.037,.39,1.72);
   for(const end of [-1,1]){
    const t=object(root,wheel,tire,x+side*.84,.33,z+end*1.29,.351,.28,.351);
    t.rotation.z=Math.PI/2;
   }
   box(root,headlight,x+side*.66,.709,z-2.055,.30,.125,.037);
   box(root,tail,x+side*.66,.709,z+2.055,.27,.125,.037);
  }
 }
 return safePads;
}

function makeSkater(root,index){
 const group=new T.Group(),body=new T.Group();group.add(body);root.add(group);
 const colors=[0xcaa25b,0x478478,0x75688d,0xb9684c,0x577e9d,0x9c6f8b];
 const skins=[0xb67e5c,0xe7bf97,0x875b4a,0xc99168,0xe1ae83,0x6e463d];
 const cloth=material(colors[index%colors.length]),skin=material(skins[index%skins.length]);
 const dark=material(0x202a36),white=material(0xe9f0e8),scarf=material(0x5cffe6);
 ball(body,cloth,0,1.18,0,.282,.399,.173);
 ball(body,cloth,0,1.37,0,.318,.157,.167);
 box(body,dark,0,.87,0,.43,.12,.32);
 ball(body,skin,0,1.58,0,.105,.15,.104);
 ball(body,skin,0,1.77,-.015,.156,.202,.148);
 ball(body,dark,0,1.894,.018,.169,.115,.151);
 ball(body,skin,0,1.756,-.152,.033,.043,.048);
 for(const side of [-1,1]){
  ball(body,skin,side*.145,1.767,.008,.03,.062,.025);
  ball(body,white,side*.048,1.796,-.15,.032,.016,.012);
  ball(body,dark,side*.048,1.796,-.160,.011,.011,.009);
 }
 box(body,scarf,0,1.47,.045,.23,.08,.218);
 box(body,dark,0,1.19,.184,.31,.43,.118);
 for(const side of [-1,1])box(body,dark,side*.111,1.36,-.127,.037,.3,.036);
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const arm=new T.Group();arm.position.set(side*.283,1.432,0);body.add(arm);
  ball(arm,cloth,side*.018,-.073,0,.101,.13,.103);
  object(arm,limb,cloth,side*.036,-.156,0,.088,.24,.084);
  const elbow=new T.Group();elbow.position.set(side*.032,-.27,0);arm.add(elbow);arms.push({arm,elbow});
  ball(elbow,cloth,0,-.007,0,.077,.081,.076);
  object(elbow,limb,cloth,0,-.116,0,.074,.235,.076);
  ball(elbow,skin,0,-.263,-.02,.064,.088,.057);
  const leg=new T.Group();leg.position.set(side*.15,.85,0);body.add(leg);legs.push(leg);
  ball(leg,dark,0,-.052,0,.124,.127,.124);
  object(leg,limb,dark,0,-.236,0,.108,.43,.115);
  ball(leg,dark,0,-.425,0,.087,.102,.092);
  const shin=new T.Group();shin.position.y=-.43;leg.add(shin);leg.userData.shin=shin;
  object(shin,limb,dark,0,-.158,0,.083,.317,.088);
  ball(shin,dark,0,-.32,-.055,.092,.081,.153);
  box(shin,white,0,-.377,-.055,.18,.044,.29);
 }
 const disk=object(group,ring,paint(index===0?0xffe4a2:0x66eed4),0,.041,0,.56,.56,1);
 disk.rotation.x=-Math.PI/2;
 const trail=box(body,scarf,.06,1.29,.28,.105,.035,.27);
 const ringMat=disk.material;
 const outfit=avatarSlot(body,{scale:.9,turn:Math.PI});
 let stride=0;
 return {setLook:outfit.setLook,pose(p,time,dt,local){
  group.position.set(p.x,p.y,p.z);
  group.rotation.y=Math.atan2(-p.dx,-p.dz);
  const hunter=p.role==='hunter';
  cloth.color.set(hunter?(local?0xc78b52:0xb45646):colors[index%colors.length]);
  scarf.color.set(hunter?0xcc8767:0x77c5ae);
  ringMat.color.set(local?0xffe4a2:hunter?0xff755d:0x66eed4);
  group.visible=p.state!=='caught'||p.flash>0;
  const running=p.state==='running'||p.state==='hunting';
  const speed=running?Math.min(1,Math.hypot(p.vx,p.vz)/8):0;
  stride+=dt*(speed*12+2);
  body.position.y=p.slide?-.53:Math.abs(Math.sin(stride))*.065*speed;
  body.rotation.x=p.slide?-.8:p.zip?-.13:p.dashTime?.24:speed*.11;
  body.rotation.z=p.wall?Math.sin(time*9)*.15:0;
  const swing=Math.sin(stride)*speed*.84;
  for(let i=0;i<2;i++){
   const {arm,elbow}=arms[i];
   arm.rotation.x=p.zip?-2.62:p.flash?-1.22:p.slide?-.87:(i===0?swing:-swing)*.79;
   elbow.rotation.x=p.zip?-.22:-.47-speed*.33;
   legs[i].rotation.x=p.slide?-1.05:p.grounded?(i===0?-swing:swing):i===0?-.8:.42;
   legs[i].userData.shin.rotation.x=p.slide?.73:p.grounded?Math.max(.04,(i===0?-swing:swing)*.71):.66;
  }
  if(outfit.equipped)outfit.animate(time,speed>.1,{arms:arms.map(part=>part.arm),elbows:arms.map(part=>part.elbow),legs});
  trail.rotation.x=Math.sin(time*12+index)*.26-speed*.13;
 }};
}

function shadowMaterial(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,4,32,32,32);
 gradient.addColorStop(0,'#1318239c');gradient.addColorStop(1,'#13182300');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
}

export function makeScene(canvas,labelLayer){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.1,250);
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 scene.add(new T.HemisphereLight(0xe1f4ff,0x7b6c74,1.75));
 const sun=new T.DirectionalLight(0xffe0be,2.1);sun.position.set(-40,50,26);scene.add(sun);
 sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-52,right:52,top:66,bottom:-66,near:.5,far:139});
 sun.shadow.normalBias=.08;
 const actors=Array.from({length:14},(_,i)=>makeSkater(scene,i));
 const shadowMat=shadowMaterial(),shadowGeo=new T.PlaneGeometry(1,1);
 const shadows=actors.map(()=>{const m=object(scene,shadowGeo,shadowMat,0,0,0,1.45,1.12,1);m.rotation.x=-Math.PI/2;return m;});
 const fx=new T.Group();scene.add(fx);
 const rings=Array.from({length:24},()=>{const r=object(fx,ring,paint(0xffad75),0,0,0,1,1,1);r.rotation.x=-Math.PI/2;return r;});
 const shots=Array.from({length:14},()=>ball(fx,paint(0xffa46c),0,0,0,.25,.25,.63));
 const cameraGoal=new T.Vector3(),look=new T.Vector3(),lookGoal=new T.Vector3(),labelPosition=new T.Vector3();
 const labels=[];
 let stage,pads,theme,initialized=false;
 function size(){
  const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
 }
 function load(map){
  initialized=false;
  if(theme===map.theme)return;
  if(stage){
   const geos=new Set(),mats=new Set();
   stage.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(o.geometry&&o.geometry!==cube&&o.geometry!==sphere&&o.geometry!==wheel)geos.add(o.geometry);
    if(o.material)mats.add(o.material);
   });
   geos.forEach(g=>g.dispose());mats.forEach(m=>{m.map?.dispose();m.dispose();});scene.remove(stage);
  }
  theme=map.theme;
  stage=new T.Group();scene.add(stage);
  scene.background=new T.Color(map.theme.sky);scene.fog=new T.FogExp2(map.theme.fog,.012);
  renderer.shadowMap.needsUpdate=true;
  skyline(stage,map.theme);pads=makeStreet(stage,map);initialized=false;
 }
 function draw(g,time,dt,yaw,preview,seat=0){
  const player=g.actors[seat];
  for(const [i,a] of actors.entries()){
   const p=g.actors[i],shadow=shadows[i];a.pose(p,time,dt,i===seat);
   shadow.visible=p.state!=='caught';
   shadow.position.set(p.x,surface(g.map,p.x,p.z)+.06,p.z);
  }
  for(const pad of pads)pad.mat.color.set(pad.side===g.dir?0x27796b:0x395c69);
  for(const [i,mesh] of rings.entries()){
   const tag=g.tags[i];mesh.visible=!!tag;
   if(tag){mesh.position.set(tag.x,tag.y,tag.z);const r=tag.kind==='swipe'?2.1*(1-tag.t/.29):1.45*(1-tag.t/.55);mesh.scale.setScalar(Math.max(.2,r));}
  }
  for(const [i,mesh] of shots.entries()){
   const shot=g.shots[i];mesh.visible=!!shot;
   if(shot){mesh.position.set(shot.x,shot.y,shot.z);mesh.rotation.y=Math.atan2(shot.dx,shot.dz);}
  }
  if(preview){
   cameraGoal.set(12+Math.sin(time*.35)*4,11.7,49);
   lookGoal.set(-3,1,-19);
  }else{
   const radius=camera.aspect<.8?10.3:8.9;
   cameraGoal.set(player.x+Math.sin(yaw)*radius,player.y+(camera.aspect<.8?7.5:5.5),player.z+Math.cos(yaw)*radius);
   lookGoal.set(player.x-Math.sin(yaw)*8,player.y+1.2,player.z-Math.cos(yaw)*8);
   const deck=g.map.decks.find(d=>Math.abs(cameraGoal.x-d.x)<d.w/2+.4&&cameraGoal.z>d.a&&cameraGoal.z<d.b);
   if(deck)cameraGoal.y=Math.max(cameraGoal.y,deck.h+.65);
  }
  if(!initialized){camera.position.copy(cameraGoal);look.copy(lookGoal);initialized=true;}
  const blend=1-Math.exp(-Math.max(dt,.008)*11);
  camera.position.lerp(cameraGoal,blend);look.lerp(lookGoal,blend);camera.lookAt(look);
  renderer.render(scene,camera);
  for(const p of g.actors){
   const visible=!preview&&p.state!=='caught';
   let label=labels[p.id];
   if(!label&&visible){label=labels[p.id]=document.createElement('span');label.className='cityName';labelLayer.append(label);}
   if(!label)continue;
   labelPosition.set(p.x,p.y+2.17,p.z).project(camera);
   label.hidden=!visible||Math.abs(labelPosition.x)>1||Math.abs(labelPosition.y)>1||Math.abs(labelPosition.z)>1;
   if(!label.hidden){
    const caption=p.id===seat?playerName:p.name
    label.style.border=p.id===seat?'1px solid #ffe4a2':''
    if(label.textContent!==caption)label.textContent=caption;
    label.classList.toggle('away',p.online===false);
    label.style.left=(.5+labelPosition.x*.5)*canvas.clientWidth+'px';
    label.style.top=(.5-labelPosition.y*.5)*canvas.clientHeight+'px';
   }
  }
 }
 size();
 return {load,draw,size,setLooks(looks){actors.forEach((actor,i)=>actor.setLook(i<looks.length?looks[i]:{cpuId:i}));},snap(){initialized=false;}};
}
