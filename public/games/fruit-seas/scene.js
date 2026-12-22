import {tag as playerTag} from '../../avatar/bot.js'
import {botAvatar,botName} from '../../avatar/bot.js'
import {animateGameEmote} from '../../multiplayer/game-emotes.js?v=gameemotes1';
import * as T from '../../vendor/three.module.js';
import {createPlayer} from './player.js?v=gameemotes1';
import {ISLANDS,PLACES,BUILDINGS,FRUITS,target} from './rules.js?v=outer20';
const mat=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const materials=new Map();const m=c=>{if(!materials.has(c))materials.set(c,mat(c));return materials.get(c);};
function mesh(p,geo,material,x=0,y=0,z=0){const o=new T.Mesh(geo,typeof material==='string'?m(material):material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
const box=(p,w,h,d,ma,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),ma,x,y,z);
const sphere=(p,r,ma,x=0,y=0,z=0)=>mesh(p,new T.SphereGeometry(r,12,8),ma,x,y,z);
const cyl=(p,r1,r2,h,ma,x=0,y=0,z=0,n=12)=>mesh(p,new T.CylinderGeometry(r1,r2,h,n),ma,x,y,z);
const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o;};
function label(text,color='#f8eed1',width=512){const canvas=document.createElement('canvas');canvas.width=width;canvas.height=88;const c=canvas.getContext('2d');c.fillStyle='#102c35df';c.beginPath();c.roundRect(4,4,width-8,80,16);c.fill();c.strokeStyle='#dbbc7255';c.lineWidth=2;c.stroke();c.fillStyle=color;c.font='600 28px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(text,width/2,43,width-30);const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;const o=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));o.scale.set(width/100,.88,1);return o;}
function beam(p,a,b,r,color){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],o=cyl(p,r,r,Math.hypot(dx,dy,dz),color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,8);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz).normalize());return o;}
function plankTexture(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#ad8458';x.fillRect(0,0,256,256);for(let i=0;i<8;i++){x.fillStyle=i%2?'#ffffff09':'#27130419';x.fillRect(i*32,0,31,256);x.strokeStyle='#30201640';x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32,256);x.stroke();for(let j=0;j<5;j++){x.strokeStyle='#452c1418';x.beginPath();x.moveTo(i*32+j*6,0);x.bezierCurveTo(i*32+j*6+4,100,i*32+j*6-3,170,i*32+j*6,256);x.stroke();}}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
export function weapon(id='cutlass'){
 const root=new T.Group(),steel=mat('#cbd9d8',.22,.8),brass=mat('#bc964e',.3,.75),wood=m('#65452f'),leather=m('#352e2b');
 if(id==='cutlass'){cyl(root,.06,.07,.33,leather,0,.08);box(root,.5,.07,.13,brass,0,.27);const s=new T.Shape();s.moveTo(-.06,0);s.quadraticCurveTo(-.14,.9,.23,1.13);s.quadraticCurveTo(.04,.7,.1,0);s.closePath();mesh(root,new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.015,bevelThickness:.01,steps:1,bevelSegments:1}),steel,0,.29,-.018);const guard=mesh(root,new T.TorusGeometry(.23,.025,6,16,Math.PI),brass,-.02,.08);guard.rotation.z=-Math.PI/2;}
 else if(id==='slingshot'){cyl(root,.055,.08,.5,wood,0,.1);beam(root,[0,.3,0],[-.23,.63,0],.055,wood);beam(root,[0,.3,0],[.23,.63,0],.055,wood);beam(root,[-.23,.63,0],[0,.43,-.15],.012,'#dab47b');beam(root,[.23,.63,0],[0,.43,-.15],.012,'#dab47b');box(root,.14,.09,.03,leather,0,.43,-.15);}
 else if(id==='trident'){const ice=mat('#a3e9ee',.15,.4);cyl(root,.035,.045,1.65,'#355a6d',0,.55);for(let i=-1;i<=1;i++){cyl(root,.025,.045,.45,ice,i*.19,1.5);mesh(root,new T.ConeGeometry(.06,.19,6),ice,i*.19,1.82);}box(root,.45,.065,.07,ice,0,1.28);}
 else {const long=id==='sniper',barrel=cyl(root,long?.055:.075,long?.065:.085,long?1.4:.7,steel,0,.2,long?.72:.4);barrel.rotation.x=Math.PI/2;box(root,.13,.16,long?1.05:.42,wood,0,.1,.22);const grip=box(root,.12,.35,.15,wood,0,-.06,-.02);grip.rotation.x=.3;cyl(root,.10,.1,.06,brass,0,.16,.07);if(long){box(root,.16,.27,.45,wood,0,.08,-.45);const scope=cyl(root,.09,.09,.5,'#263b3d',0,.38,.3);scope.rotation.x=Math.PI/2;cyl(root,.1,.1,.06,brass,0,.37,.54).rotation.x=Math.PI/2;}else {box(root,.07,.13,.12,brass,.10,.24,.11);box(root,.05,.20,.05,steel,.08,.28,-.02).rotation.x=-.5;}}
 return root;
}
function person(kind,index=0){
 const root=new T.Group(),skin=['#c58b62','#986345','#dfad85','#714c36'][index%4],shirt=({player:'#e9e0cb',bandit:'#8a4b45',smuggler:'#ab8857',marine:'#ecebe0',ember:'#aa4c34',storm:'#74618f'})[kind]||'#234752',pants=kind==='marine'?'#294c75':kind==='player'?'#253d4a':'#343a39';
 const rig=kind==='player'?group(root):root;
 const torso=mesh(rig,new T.CylinderGeometry(.30,.24,.72,12),shirt,0,1.36);torso.scale.z=.67;box(rig,.13,.68,.43,kind==='marine'?'#466d96':kind==='ember'?'#573430':kind==='storm'?'#3a315d':'#344747',-.23,1.38);box(rig,.13,.68,.43,kind==='marine'?'#466d96':kind==='ember'?'#573430':kind==='storm'?'#3a315d':'#344747',.23,1.38);box(rig,.57,.09,.36,'#634a33',0,1.02);box(rig,.13,.11,.04,mat('#cdb27b',.3,.6),0,1.02,.2);
 const headPartsStart=rig.children.length;
 const head=sphere(rig,.25,skin,0,2.02);head.scale.set(.9,1.1,.9);cyl(rig,.10,.11,.18,skin,0,1.78);sphere(rig,.07,skin,0,2.01,.23).scale.set(.5,.65,1);for(const side of [-1,1]){sphere(rig,.04,'#f5edda',side*.09,2.08,.205).scale.z=.4;sphere(rig,.022,'#28332f',side*.09,2.08,.223);sphere(rig,.055,skin,side*.232,2.01);box(rig,.10,.025,.035,'#44352a',side*.10,2.15,.22);}box(rig,.13,.018,.025,'#754d3c',0,1.91,.23);
 if(kind==='pirate'){const brim=mesh(root,new T.SphereGeometry(.43,3,4), '#393a33',0,2.32);brim.scale.set(1,.28,1);sphere(rig,.30,'#303c38',0,2.30);sphere(rig,.20,'#614736',0,1.85,.07).scale.y=.65;box(rig,.08,.05,.02,'#d9c38c',0,2.37,.29);}
 else if(kind==='marine'){cyl(rig,.25,.25,.12,'#f4f1db',0,2.25);box(rig,.45,.04,.36,'#35577a',0,2.2,.13);box(rig,.13,.15,.03,'#c3a368',0,1.46,.23);}
 else if(kind==='ember'||kind==='storm'){const hood=sphere(rig,.27,kind==='ember'?'#6d352d':'#49365d',0,2.22);hood.scale.y=.65;for(const side of [-1,1]){const gem=mesh(root,new T.OctahedronGeometry(.10),'#ffffff',side*.37,1.67);gem.material=mat(kind==='ember'?'#ffba62':'#d7b8f7',.25,.4);}box(rig,.43,.64,.1,kind==='ember'?'#68342c':'#443653',0,1.2,-.20);}
 else {const cap=sphere(rig,.255,kind==='player'?'#ca8950':'#773a37',0,2.22);cap.scale.set(1,.5,1);const tail=box(rig,.12,.4,.05,kind==='player'?'#ca8950':'#773a37',.22,2.08,-.16);tail.rotation.z=-.4;}
 let headRig;
 if(kind==='player'){
  const face=rig.children.slice(headPartsStart).filter(part=>part.position.y>=1.85);
  headRig=group(rig,0,2.02);
  for(const part of face)headRig.attach(part);
 }
 if(kind!=='player'&&kind!=='pirate'){
  const cover=rig.children.slice(headPartsStart).filter(part=>part.position.y>=1.85)
  cover.forEach(part=>part.visible=false)
  const portrait=botAvatar(index,null,true)
  portrait.position.y=.27;portrait.scale.setScalar(.9);rig.add(portrait)
 }
 const legs=[],arms=[],elbows=[],hands=[];for(const s of [-1,1]){const leg=group(rig,s*.16,1.01);cyl(leg,.13,.11,.43,pants,0,-.22);const knee=group(leg,0,-.43);cyl(knee,.10,.085,.39,pants,0,-.18);box(knee,.24,.28,.36,'#3a3029',0,-.45,.06);legs.push(leg);const arm=group(rig,s*.38,1.64);cyl(arm,.105,.09,.34,shirt,0,-.16);sphere(arm,.095,shirt,0,-.32);const forearm=group(arm,0,-.34);cyl(forearm,.085,.07,.27,skin,0,-.12);hands.push(sphere(forearm,.08,skin,0,-.28));elbows.push(forearm);arm.rotation.z=s*-.1;arms.push(arm);}
 const hold=group(arms[1],0,-.65,.05);hold.rotation.x=Math.PI*.55;const blade=weapon(kind==='marine'?'flintlock':'cutlass');hold.add(blade);if(kind==='marine')hold.rotation.x=Math.PI*.85;if(kind==='ember'||kind==='storm'){blade.visible=false;const orb=sphere(hold,.18,mat(kind==='ember'?'#ffb168':'#c7a4f1',.2,.3),0,.3);orb.material.emissive.set(kind==='ember'?'#ff601d':'#9772ef');orb.material.emissiveIntensity=.8;}
 if(headRig)root.userData={rig,headRig,arms,elbows,hands,legs,emoteSkin:skin,emoteForearmLength:.31};
 return {root,legs,arms,hold,weapon:blade,weaponId:'cutlass'};
}
function palm(p,x,z,scale=1){const r=group(p,x,0,z);r.scale.setScalar(scale);for(let j=0;j<5;j++){const log=cyl(r,.16-j*.015,.2-j*.015,1,'#8a7550',j*j*.035,.5+j*.85,0,8);log.rotation.z=-j*.08;}for(let i=0;i<7;i++){const a=i*Math.PI*2/7,leaf=new T.Shape();leaf.moveTo(0,0);leaf.quadraticCurveTo(.8,1.8,0,3.7);leaf.quadraticCurveTo(-.65,1.5,0,0);const o=mesh(r,new T.ShapeGeometry(leaf),new T.MeshStandardMaterial({color:i%2?'#497e55':'#648c58',side:T.DoubleSide,roughness:.9}),.6,4.5,0);o.rotation.set(-Math.PI/2+.15,0,a);o.rotateX(.3);}sphere(r,.18,'#746241',.5,4.2,.1);}
function house(p,b,color,roof){const r=group(p,b.x,0,b.z);box(r,b.w,.4,b.d,'#8e927f',0,.1);box(r,b.w-.3,3.6,b.d-.3,color,0,2);for(const x of [-1,1]){box(r,.14,3.8,.16,'#7a654a',x*(b.w/2-.1),2,b.d/2);box(r,.14,3.8,.16,'#7a654a',x*(b.w/2-.1),2,-b.d/2);}box(r,b.w,.2,b.d,'#e1c69b',0,3.83);const ro=mesh(r,new T.ConeGeometry(Math.hypot(b.w,b.d)*.58,2.4,4),roof,0,5);ro.rotation.y=Math.PI/4;for(const s of [-1,1]){box(r,1.2,1.4,.07,'#33505b',s*(b.w*.30),2.25,b.d/2+.02);box(r,1.32,.10,.12,'#e8d9b7',s*(b.w*.30),2.25,b.d/2+.1);box(r,.08,1.45,.12,'#e8d9b7',s*(b.w*.30),2.25,b.d/2+.1);}box(r,1.3,2.3,.1,'#604e38',0,1.37,b.d/2+.04);sphere(r,.055,'#dcb36d',.38,1.4,b.d/2+.12);if(b.w>7){box(r,b.w, .14,2,roof,0,2.9,b.d/2+.7);for(const s of [-1,1])cyl(r,.07,.09,2.7,'#d7be91',s*(b.w/2-.2),1.4,b.d/2+1.4);box(r,b.w, .18,1.8,'#b69e72',0,.12,b.d/2+.8);}}
function fruitModel(p,id,x=0,y=0,z=0){const g=group(p,x,y,z),color=id==='slow'?'#a785c9':'#8ad6e5';const ball=sphere(g,.36,mat(color,.35,.15),0,0);ball.scale.set(1,1.1,1);for(let j=0;j<5;j++){const ring=mesh(g,new T.TorusGeometry(.16,.018,4,16),id==='slow'?'#e3c3ed':'#e4ffff',Math.sin(j*1.3)*.20,Math.cos(j*1.3)*.2,.24);ring.rotation.y=j*.5;}cyl(g,.04,.04,.23,'#67654b',0,.43);const leaf=sphere(g,.13,'#547c4f',.1,.50);leaf.scale.set(1.7,.3,.7);return g;}
function boat(p,x,z,rot=0){const r=group(p,x,-.05,z);r.rotation.y=rot;const hull=sphere(r,1,'#614a32');hull.scale.set(1.2,.65,2.8);box(r,2,.12,3.8,'#c7a572',0,.3);for(let i=-1;i<=1;i++)box(r,2.05,.12,.30,'#81694b',0,.48,i*1.1);cyl(r,.06,.08,5.5,'#745c40',0,2.7);const sail=mesh(r,new T.PlaneGeometry(2.9,3.5),new T.MeshStandardMaterial({color:'#f1dfb0',side:T.DoubleSide,roughness:1}),0,3.3,.05);sail.rotation.y=.12;beam(r,[-1.5,5.1,0],[1.5,5.1,0],.05,'#745c40');return r;}
export function createWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new T.Scene();scene.background=new T.Color('#a4d9e4');scene.fog=new T.Fog('#a4d9e4',80,230);const camera=new T.PerspectiveCamera(48,1,.1,400);
 scene.add(new T.HemisphereLight('#ecf5e7','#617d75',2.5));const sun=new T.DirectionalLight('#fff3ce',3.2);sun.position.set(-35,65,35);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:160});sun.shadow.normalBias=.035;scene.add(sun);scene.add(sun.target);
 const seaGeo=new T.PlaneGeometry(650,650,64,64);seaGeo.rotateX(-Math.PI/2);const water=mesh(scene,seaGeo,mat('#218c9f',.27,.28),-10,-.65,10);water.castShadow=false;water.receiveShadow=false;
 const foam=new T.Group();scene.add(foam);const woodMat=mat('#d4b48a');woodMat.map=plankTexture();
 for(const [id,i] of Object.entries(ISLANDS)){cyl(scene,i.r,i.r+2,2.1,'#c9b182',i.x,-1.3,i.z,64);cyl(scene,i.r-.25,i.r, .15,'#e2cf9a',i.x,-.18,i.z,64);cyl(scene,i.r-3,i.r-2,.13,i.landmark?'#'+new T.Color(i.color).lerp(new T.Color('#567951'),.56).getHexString():i.theme==='volcano'?'#615951':i.theme==='storm'?'#8b8b9b':i.theme==='fort'?'#a9b4a1':'#91a16b',i.x,-.08,i.z,64);const r=mesh(foam,new T.RingGeometry(i.r+.5,i.r+1.2,64),new T.MeshBasicMaterial({color:'#e4f5da',transparent:true,opacity:.28,side:T.DoubleSide}),i.x,-.3,i.z);r.rotation.x=-Math.PI/2;
 // Main walking path and cobblestone harbor plaza.
 box(scene,id==='town'?6:3,.035,id==='town'?39:26,id==='town'?'#c2b99b':'#c5b780',i.x,.04,i.z+3);if(id==='town'){box(scene,34,.04,4,'#c2b99b',0,.05,7);for(let k=0;k<60;k++){const x=(k%6)*.8-2,z=Math.floor(k/6)*1.7-5;box(scene,.72,.018,1.5,k%3?'#c8c3a9':'#b9b39d',x,.075,z);}}
 const islandLabel=label(i.name.toUpperCase(), '#ffe8aa',id==='starter'?430:470);islandLabel.position.set(i.x,10,i.z-12);scene.add(islandLabel);
 }
 for(let i=0;i<13;i++){const a=i*2.399;const starter=i<7,cx=starter?-72:0,cz=starter?35:0,r=starter?20:23;palm(scene,cx+Math.cos(a)*r,cz+Math.sin(a)*r,.8+(i%3)*.14);}
 BUILDINGS.forEach((b,i)=>house(scene,b,['#b9c6ac','#d9c49a','#b5d2c4','#d1b19b','#bbc2ae','#c5c9bc','#c5c9bc','#9b7960','#9b7960','#b4b2c7','#b4b2c7'][i]||'#e3d4b1',['#6b8067','#546d68','#a9674e','#7e8872','#626e76','#426c8a','#426c8a','#6c4234','#6c4234','#5d5475','#5d5475'][i]||Object.values(ISLANDS)[5+Math.floor((i-11)/2)].color));
 for(const [x,z] of [[-72,30],[-83,24],[-60,20],[15,-19],[-15,-20]]){for(let j=0;j<3;j++){const rock=mesh(scene,new T.DodecahedronGeometry(.8+j*.14,0),'#8d9885',x+j*.8,.3,z+j*.4);rock.scale.set(1,.7,1);} }
 for(let i=0;i<14;i++){const x=-82+(i%5)*4,z=18+Math.floor(i/5)*4;const bush=sphere(scene,.85,'#738f58',x,.5,z);bush.scale.set(1,.8,1);}
 // Docks, mooring ropes, and boats.
 const dock=box(scene,11,.25,3,woodMat,-47,.12,43);for(let j=0;j<5;j++)for(const s of [-1,1]){cyl(scene,.13,.17,2,'#79694b',-52+j*2.7,.1,43+s*1.65);sphere(scene,.17,'#d7c69b',-52+j*2.7,1.1,43+s*1.65);}box(scene,3,.25,9,woodMat,0,.12,26);for(const s of [-1,1])for(let j=0;j<3;j++)cyl(scene,.13,.17,2,'#79694b',s*1.65,.1,22+j*4);const boats=[boat(scene,-39,43,Math.PI/2),boat(scene,4,28)];
 for(const [x,z] of [[-78,40],[-76,39],[8,7],[-8,7],[-48,42]]){const barrel=cyl(scene,.42,.36,.95,'#866444',x,.5,z,12);for(const yy of [.2,.76])cyl(scene,.43,.43,.06,'#484e46',x,yy,z,12);barrel.rotation.z=.03;}
 // Camp tents, flags, and an abandoned watchtower give the bandit grounds a silhouette.
 for(const [x,z] of [[-78,18],[-59,29],[-4,-20]]){const tent=mesh(scene,new T.ConeGeometry(2.7,3.2,3),'#b6a77f',x,1.4,z);tent.rotation.y=.5;box(scene,1,1.5,.04,'#4a5043',x,.75,z+1.3);}
 for(const [x,z,c] of [[-70,43,'#e5b762'],[-12,8,'#e4bc74'],[12,8,'#8fd0cf']]){cyl(scene,.045,.065,5,'#6d6247',x+2,2.5,z);const flag=mesh(scene,new T.PlaneGeometry(1.6,1),'#ffffff',x+2.8,4.35,z);flag.material=new T.MeshStandardMaterial({color:c,side:T.DoubleSide});}
 const merchants=[];for(const p of PLACES){if(p.kind==='boat')continue;const model=person(p.kind==='quest'?'pirate':'player',p.id==='captain'?1:2);model.root.position.set(p.x,.1,p.z);scene.add(model.root);const text=label(p.kind==='quest'?'!  '+p.name:p.kind==='weapons'?'WEAPON SHOP':'FRUIT SHOP',p.kind==='quest'?'#ffe49c':'#ecf0d9',p.kind==='quest'?400:320);text.position.set(p.x,4.2,p.z);scene.add(text);merchants.push({p,model,text});}
 const weaponSign=label('THE BRASS BARREL', '#ffdfa1',440);weaponSign.position.set(-12,4.4,6.1);scene.add(weaponSign);const fruitSign=label('FRUIT EMPORIUM','#acf1de',420);fruitSign.position.set(12,4.4,6.1);scene.add(fruitSign);
 for(let i=0;i<3;i++){const w=weapon(['slingshot','flintlock','sniper'][i]);w.position.set(-14+i*2,1.3,6.6);w.rotation.z=.3;scene.add(w);}box(scene,7,1,1,'#6e6650',-12,.5,6.4);box(scene,7,1,1,'#6e6650',12,.5,6.4);fruitModel(scene,'slow',10.5,1.5,6.5);fruitModel(scene,'glacier',13,1.5,6.5);for(let j=2;j<FRUITS.length;j++){const f=FRUITS[j],display=fruitModel(scene,f.id,9.2+(j-2)*1.8,1.4,5.8);display.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.set(f.color);}});display.scale.setScalar(.6);}
 // Each new island has its own skyline, ferry, and combat ground.
 for(const id of Object.keys(ISLANDS).slice(2)){const i=ISLANDS[id],x=i.x,z=i.z;box(scene,3,.25,9,woodMat,x,.12,z+26);for(const side of [-1,1])for(let j=0;j<3;j++)cyl(scene,.13,.17,2,'#79694b',x+side*1.65,.1,z+22+j*4);boat(scene,x+4,z+28);cyl(scene,.07,.09,6,'#71624b',x+3,3,z+16);const flag=mesh(scene,new T.PlaneGeometry(2,1.3),new T.MeshStandardMaterial({color:i.color,side:T.DoubleSide}),x+4,5.2,z+16);
 if(i.landmark)for(const side of [-1,1]){
  const u=x+side*16,v=z-16;
  switch(i.landmark){
   case 'grove':for(let k=0;k<6;k++)palm(scene,u+side*Math.sin(k)*3,v+k*5,1+k*.16);break;
   case 'tower':for(let k=0;k<5;k++)cyl(scene,2-k*.2,2.2-k*.2,2,k%2?i.color:'#e3dcc5',u,k*2+1,v,10);
    cyl(scene,0,2,3,i.color,u,11.5,v,10);break;
   case 'ruins':for(let k=-1;k<=1;k++)cyl(scene,.85,1,7,'#dad1af',u+k*3,3.5,v,8);
    box(scene,10,1.3,3,i.color,u,7.5,v);break;
   default:for(let k=-2;k<=2;k++){
    const shard=mesh(scene,new T.OctahedronGeometry(1),i.color,u+k*1.8,2,v);
    shard.scale.set(1.4,10-Math.abs(k)*3,1.6);shard.rotation.z=-k*.17;
   }
   if(i.landmark==='crown')mesh(scene,new T.TorusGeometry(6,.5,10,48),'#ffd785',x,9,z-24);
  }
 }
 if(id==='marine'){for(const side of [-1,1]){box(scene,1.1,3,30,'#a0a997',x+side*22,1.5,z-2);for(let j=0;j<10;j++)box(scene,1.3,.65,1.4,'#b9bda8',x+side*22,3.2,z-15+j*3);const tower=cyl(scene,2.3,2.5,7,'#b4baa9',x+side*18,3.4,z-15,12);cyl(scene,2.7,2.7,.4,'#677d83',x+side*18,7,z-15,12);for(let j=0;j<6;j++){const a=j*Math.PI/3;box(scene,.65,.8,.7,'#b4baa9',x+side*18+Math.sin(a)*2.2,7.6,z-15+Math.cos(a)*2.2);}box(scene,2,.6,1.6,'#755c40',x+side*14,.6,z+11);const cannon=cyl(scene,.32,.43,2.3,mat('#344746',.35,.6),x+side*14,1.1,z+11);cannon.rotation.x=Math.PI/2;}const sign=label('MARINE FORT · LV. 20','#cfebf2',480);sign.position.set(x,5,z+12);scene.add(sign);}
 if(id==='ember'){const mountain=mesh(scene,new T.ConeGeometry(7,11,10),'#544f4c',x,5,z-24);const crater=cyl(scene,2,1.4,.35,mat('#df7940',.4),x,10.4,z-24,12);for(let j=0;j<8;j++){const a=j*2.4,rock=mesh(scene,new T.DodecahedronGeometry(1.3),'#5c554d',x+Math.cos(a)*19,.6,z+Math.sin(a)*18);rock.scale.y=1.8;}for(const side of [-1,1]){cyl(scene,.3,.4,3,'#523e32',x+side*8,1.5,z+10);mesh(scene,new T.ConeGeometry(.55,1.5,7),mat('#f5a65a',.4),x+side*8,3.7,z+10);}}
 if(id==='storm'){box(scene,8,.1,36,'#aaa9b9',x,.07,z-1);for(const side of [-1,1]){for(let j=0;j<4;j++){const crystal=mesh(scene,new T.OctahedronGeometry(1),'#b3a2d1',x+side*(11+j%2*5),2,z+10-j*8);crystal.scale.set(.7,2.5,.7);}for(let j=0;j<3;j++){cyl(scene,.45,.65,6,'#b4b6c6',x+side*9,3,z-14-j*4,10);cyl(scene,.8,.8,.3,'#76728c',x+side*9,6,z-14-j*4,10);}}box(scene,21,.65,3,'#77718b',x,6.5,z-19);const spire=mesh(scene,new T.OctahedronGeometry(2.5),mat('#c3a4e0',.28,.35),x,10,z-24);spire.scale.y=2;}
 }
 // Distant uninhabited islets and sail silhouettes.
 for(const [x,z,r] of [[43,72,6],[-104,-57,6],[-105,-5,6],[110,-92,5]]){cyl(scene,r,r+1,2.2,'#aeb886',x,-1,z,24);palm(scene,x,z,1.3);}boat(scene,43,-24,.9);
 const player=createPlayer(person('player'));scene.add(player.root);playerTag(player.root,null,2.85);
 const friendRing=mesh(scene,new T.RingGeometry(.67,.8,32),new T.MeshBasicMaterial({color:'#96f1e0',side:T.DoubleSide,transparent:true,opacity:.75,toneMapped:false}),0,.09);
 friendRing.rotation.x=-Math.PI/2;friendRing.visible=false;
 let crewmate=null,friendTag=null,friendName='',friendLook=null,friendWalk=0,friendX=0,friendZ=0;
 const enemies=[];function makeEnemy(e,i){const model=person(e.type,i);scene.add(model.root);const text=label(botName(i)+" · "+e.name,ISLANDS[e.island].color,520);text.scale.set(3.6,.58,1);scene.add(text);const ring=mesh(scene,new T.RingGeometry(.77,.9,32),new T.MeshBasicMaterial({color:'#e0ab55',transparent:true,opacity:.8,side:T.DoubleSide}),0,.08,0);ring.rotation.x=-Math.PI/2;const warning=mesh(scene,new T.RingGeometry(2.3,2.7,32),new T.MeshBasicMaterial({color:e.type==='storm'?'#bb85ee':'#ef7656',transparent:true,opacity:.6,side:T.DoubleSide}));warning.rotation.x=-Math.PI/2;warning.visible=false;return {...model,text,ring,warning,lastX:0,lastZ:0};}
 const playerRing=mesh(scene,new T.RingGeometry(.65,.72,32),new T.MeshBasicMaterial({color:'#fff0b3',side:T.DoubleSide,transparent:true,opacity:.6,toneMapped:false}),0,.08);playerRing.rotation.x=-Math.PI/2;
 const shots=new T.Group(),ice=new T.Group(),effects=new T.Group();scene.add(shots,ice,effects);const shotPool=[],icePool=[],floaters=[],areaPool=[];
 const freezeShell=mesh(scene,new T.SphereGeometry(55,32,16),new T.MeshBasicMaterial({color:'#ac9fe3',wireframe:true,transparent:true,opacity:.045,depthWrite:false}),0,0,0);freezeShell.visible=false;
 const clockHand=group(scene);for(let i=0;i<12;i++){const tick=box(clockHand,.12,.02,.7,'#d6c8ff',Math.sin(i*Math.PI/6)*6,.02,Math.cos(i*Math.PI/6)*6);tick.rotation.y=i*Math.PI/6;}clockHand.visible=false;
 let lastX=-72,lastZ=49,walkPhase=0,look=new T.Vector3(-72,1.5,35),width=0,height=0,avatarCheck=0;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();}}
 function updateModel(model,phase,moving,swing=0){model.legs[0].rotation.x=moving?Math.sin(phase)*.65:0;model.legs[1].rotation.x=moving?-Math.sin(phase)*.65:0;model.arms[0].rotation.x=moving?-Math.sin(phase)*.35:0;model.arms[1].rotation.x=swing?-.9+Math.sin(swing/.28*Math.PI)*1.4:moving?Math.sin(phase)*.35:-.2;model.arms[1].rotation.z=swing?-1.1:0;}
 function changeWeapon(model,id){
  if(model.weaponId===id)return;
  model.hold.remove(model.weapon);
  model.weapon.traverse(part=>{if(part.isMesh)part.geometry.dispose();});
  model.weapon=weapon(id);model.hold.add(model.weapon);model.weaponId=id;
  model.hold.rotation.x=id==='cutlass'||id==='trident'?Math.PI*.55:1.05;
 }
 function drawCrew(g,dt){
  const actor=g.actors?.find(a=>a.id!==g.seat);
  const visible=!!actor&&actor.island===g.island;
  friendRing.visible=visible;
  if(!visible){if(crewmate)crewmate.root.visible=false;if(friendTag)friendTag.visible=false;return;}
  friendLook=g.friendLook;
  if(!crewmate){crewmate=createPlayer(person('player',1),{readLook:()=>friendLook});scene.add(crewmate.root);}
  crewmate.refresh();crewmate.root.visible=true;
  if(g.friendName!==friendName){
   if(friendTag){scene.remove(friendTag);friendTag.material.map.dispose();friendTag.material.dispose();}
   friendName=g.friendName;friendTag=label(friendName,'#a9f5e2',360);scene.add(friendTag);
  }
  const moving=Math.hypot(actor.x-friendX,actor.z-friendZ)>.004;
  friendX=actor.x;friendZ=actor.z;
  if(moving)friendWalk+=dt*10;
  crewmate.root.position.set(actor.x,.1+actor.y,actor.z);crewmate.root.rotation.y=actor.yaw;
  crewmate.animate(g.time,moving);updateModel(crewmate,friendWalk,moving,actor.swing);
  const trident=actor.fruit==='glacier'&&actor.cooldowns[1]>11&&actor.swing>0;
  changeWeapon(crewmate,trident?'trident':actor.weapon);
  if(!['cutlass','trident'].includes(crewmate.weaponId)){crewmate.arms[1].rotation.x=-1.05;crewmate.arms[1].rotation.z=-.08;}
  animateGameEmote(crewmate.avatar||crewmate.baseModel,'friend',actor.swing<=0);
  friendTag.visible=true;friendTag.position.set(actor.x,3.65+actor.y,actor.z);
  friendRing.position.set(actor.x,.09,actor.z);
 }
 function render(g,{yaw=0,zoom=15,intro=false,dt=.016,powerTrident=false}={}){
 resize();avatarCheck+=dt;if(avatarCheck>.75){avatarCheck=0;player.refresh();}const time=g.time;sun.position.set(g.x-35,65,g.z+35);sun.target.position.set(g.x,0,g.z);water.material.color.set(g.freeze>0?'#467eaa':'#218c9f');const pos=seaGeo.attributes.position;for(let j=0;j<pos.count;j++)pos.setY(j,Math.sin(pos.getX(j)*.12+time*.7)*.09+Math.cos(pos.getZ(j)*.16-time*.6)*.07);pos.needsUpdate=true;
 const walked=Math.hypot(g.x-lastX,g.z-lastZ)>.003;lastX=g.x;lastZ=g.z;if(walked)walkPhase+=dt*10;player.root.position.set(g.x,.1+g.y,g.z);player.root.rotation.y=g.yaw;player.animate(time,walked);updateModel(player,walkPhase,walked,g.swing);changeWeapon(player,powerTrident?'trident':g.weapon);if(!['cutlass','trident'].includes(player.weaponId)){player.arms[1].rotation.x=-1.05-(g.swing>0?.1*Math.sin(g.swing/.32*Math.PI):0);player.arms[1].rotation.z=-.08;}animateGameEmote(player.avatar||player.baseModel,'you',g.swing<=0);playerRing.position.set(g.x,.08,g.z);
 drawCrew(g,dt);
 const chosen=target(g),seen=g.actors?new Map(g.enemies.map(e=>[e.id,e])):null;
 for(const e of g.enemies)if(e.island===g.island&&!enemies[e.id])enemies[e.id]=makeEnemy(e,e.id);
 for(let i=0;i<enemies.length;i++){
  if(!enemies[i])continue;
  const model=enemies[i],e=seen?seen.get(i):g.enemies[i];
  if(!e){model.root.visible=model.text.visible=model.ring.visible=model.warning.visible=false;continue;}
  const visible=e.hp>0&&e.island===g.island;model.root.visible=visible;model.text.visible=visible&&Math.hypot(g.x-e.x,g.z-e.z)<27;model.ring.visible=visible&&(e.id===chosen?.id||e.state==='windup');model.root.position.set(e.x,.1,e.z);model.root.rotation.y=e.yaw;const moving=Math.hypot(e.x-model.lastX,e.z-model.lastZ)>.002;model.lastX=e.x;model.lastZ=e.z;updateModel(model,time*7+i,moving&&g.freeze<=0,e.state==='windup'?.15:0);model.text.position.set(e.x,3.05,e.z);model.text.material.color.set(e.frost>0?'#86e2ff':e.slow>0||g.freeze>0?'#b9a1ff':'#ffffff');model.ring.position.set(e.x,.08,e.z);model.ring.material.color.set(e.state==='windup'?'#ef7856':e.frost>0?'#98e9ff':'#e5be69');model.ring.scale.setScalar(e.state==='windup'?1+(.7-e.timer)*.7:1);model.root.scale.setScalar(e.hit>0?1.02:1);model.warning.visible=visible&&e.state==='windup'&&['ember','storm'].includes(e.type)&&e.casts%2===1;model.warning.position.set(e.aimX,.12,e.aimZ);model.warning.material.opacity=.35+Math.sin(time*12)*.2;}
 const allShots=[...g.projectiles,...g.enemyShots];for(let i=0;i<allShots.length;i++){let o=shotPool[i];if(!o){o=sphere(shots,.14,mat('#eddfbf',.3,.4));shotPool.push(o);}const p=allShots[i];o.visible=true;o.position.set(p.x,1.5,p.z);o.material.color.set(({slow:'#c6a6e8',frost:'#b7f2f5',stone:'#a7a28e',fireball:'#ffad54',sand:'#e4ca7b',ember:'#ff9a43',spark:'#c7a2fa',lead:'#f3db9e'})[p.kind]||'#ffe4a1');o.material.emissive.copy(o.material.color);o.material.emissiveIntensity=['fireball','ember','spark','frost'].includes(p.kind)?.75:0;o.scale.setScalar(['fireball','ember','slow'].includes(p.kind)?2.6:['frost','spark','sand'].includes(p.kind)?1.7:1);}for(let i=allShots.length;i<shotPool.length;i++)shotPool[i].visible=false;
 for(let j=0;j<g.areas.length;j++){const a=g.areas[j];let o=areaPool[j];if(!o){o=new T.Group();const ring=mesh(o,new T.TorusGeometry(1,.06,6,48),new T.MeshBasicMaterial({transparent:true,opacity:.75,toneMapped:false}));ring.rotation.x=-Math.PI/2;for(let n=0;n<9;n++){const shard=mesh(o,new T.ConeGeometry(.12,2,4),new T.MeshBasicMaterial({transparent:true,opacity:.6,toneMapped:false}));const angle=n*Math.PI*2/9;shard.position.set(Math.sin(angle),.6,Math.cos(angle));}effects.add(o);areaPool.push(o);}const color=FRUITS.find(f=>f.id===a.fruit)?.color||({flame:'#ff742e',sandstorm:'#e5cc8a',thunder:'#c3a7ff',gravity:'#d09be5',lightning:'#d0bbff'})[a.kind];o.visible=true;o.position.set(a.x,.15,a.z);o.scale.set(a.radius,1,a.radius);o.rotation.y=time*(a.kind==='gravity'?-1:1);o.children.forEach((p,n)=>{p.material.color.set(color);if(n){p.position.y=.8+Math.sin(time*6+n)*.3;p.scale.y=['thunder','lightning'].includes(a.kind)?3:1;}});}for(let j=g.areas.length;j<areaPool.length;j++)areaPool[j].visible=false;
 for(let i=0;i<g.icebergs.length;i++){let o=icePool[i];if(!o){const root=new T.Group(),iceMat=new T.MeshStandardMaterial({color:'#9bdfeb',roughness:.13,metalness:.28,transparent:true,opacity:.88});const shard=mesh(root,new T.ConeGeometry(2.1,5,6),iceMat,0,1.5);shard.rotation.z=Math.PI;for(const side of [-1,1]){const s=mesh(root,new T.ConeGeometry(.7,2.5,5),iceMat,side*1.1,2,.1);s.rotation.z=side*.3;}ice.add(root);icePool.push(root);o=root;}const b=g.icebergs[i];o.visible=true;o.position.set(b.x,Math.max(0,b.left/(b.duration||.9)*20),b.z);o.rotation.y=b.left*2;o.children.forEach(shard=>shard.material.color.set(b.kind==='meteor'?'#d99962':'#9bdfeb'));o.scale.setScalar(b.kind==='meteor'?1.3:1);}for(let i=g.icebergs.length;i<icePool.length;i++)icePool[i].visible=false;
 for(const f of floaters){f.life-=dt;f.o.position.y+=dt*.85;f.o.material.opacity=Math.min(1,f.life);if(f.life<=0){effects.remove(f.o);f.o.material.map.dispose();f.o.material.dispose();}}for(let i=floaters.length-1;i>=0;i--)if(floaters[i].life<=0)floaters.splice(i,1);
 freezeShell.visible=g.freeze>0;freezeShell.position.set(g.x,0,g.z);freezeShell.rotation.y=time*.03;clockHand.visible=g.freeze>0;clockHand.position.set(g.x,.08,g.z);clockHand.rotation.y=-g.freeze*.3;
 foam.children.forEach((o,i)=>o.material.opacity=.23+Math.sin(time+i)*.08);boats.forEach((o,i)=>{o.position.y=-.05+Math.sin(time+i)*.06;o.rotation.z=Math.sin(time*.5+i)*.015;});
 const distance=intro?33:zoom,angle=intro?-.55:yaw;const desired=new T.Vector3(g.x+Math.sin(angle)*distance, intro?22:distance*.62+3,g.z+Math.cos(angle)*distance);const focus=new T.Vector3(g.x,intro?1:1.3+g.y*.4,g.z+(intro?-7:0));camera.position.lerp(desired,1-Math.exp(-dt*(intro?2:9)));look.lerp(focus,1-Math.exp(-dt*10));camera.lookAt(look);renderer.render(scene,camera);
 }
 function burst(e){if(!['hit','ice','kill','hurt','impact'].includes(e.kind))return;const o=label(e.text,e.kind==='ice'?'#b7f4ff':e.kind==='hurt'?'#ffa992':e.kind==='kill'?'#ffe5a0':'#fff0ce',e.kind==='kill'?520:200);o.scale.multiplyScalar(e.kind==='kill'?.6:.7);o.position.set(e.x,3.3,e.z);effects.add(o);floaters.push({o,life:1.5});if(floaters.length>30){const old=floaters.shift();effects.remove(old.o);old.o.material.map.dispose();old.o.material.dispose();}}
 function mini(canvas,g){const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.fillStyle='#173f4b';c.fillRect(0,0,w,h);const xy=(x,z)=>[(x+205)/410*w,(z+205)/400*h];c.strokeStyle='#acc7b833';c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.moveTo(0,i*h/4);c.lineTo(w,i*h/4);c.stroke();c.beginPath();c.moveTo(i*w/4,0);c.lineTo(i*w/4,h);c.stroke();}for(const [id,i] of Object.entries(ISLANDS)){const [x,y]=xy(i.x,i.z);c.fillStyle=g.level<i.level?'#8b9978':'#c9c28b';c.beginPath();c.ellipse(x,y,i.r/410*w,i.r/400*h,0,0,Math.PI*2);c.fill();c.fillStyle='#1f4845';c.beginPath();c.ellipse(x,y,(i.r-4)/410*w,(i.r-4)/400*h,0,0,Math.PI*2);c.fill();c.font='600 '+Math.max(7,w/70)+'px system-ui';c.textAlign='center';c.fillStyle='#f3e5b8';c.fillText(i.short,x,y-5,w*.16);if(g.level<i.level){c.font=Math.max(6,w/78)+'px system-ui';c.fillText('LEVEL '+i.level,x,y+10);}}for(const p of PLACES){const[x,y]=xy(p.x,p.z);c.fillStyle=p.kind==='quest'?'#ffd477':p.kind==='boat'?'#e1ebe4':p.kind==='fruits'?'#c59ceb':'#e69a6d';c.beginPath();c.arc(x,y,2.5,0,Math.PI*2);c.fill();}const partner=g.actors?.find(a=>a.id!==g.seat);if(partner){const[fx,fy]=xy(partner.x,partner.z);c.fillStyle='#8cebdc';c.beginPath();c.arc(fx,fy,4,0,Math.PI*2);c.fill();}const[x,y]=xy(g.x,g.z);c.fillStyle='#ffffff';c.beginPath();c.arc(x,y,4.5,0,Math.PI*2);c.fill();c.strokeStyle='#fff8c6';c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.stroke();}
 return {render,burst,mini,refreshAvatar:()=>player.refresh(),dispose:()=>{player.dispose();crewmate?.dispose();renderer.dispose();}};
}
