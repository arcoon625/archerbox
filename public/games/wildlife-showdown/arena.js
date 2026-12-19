import * as T from '../../vendor/three.module.js';
import {activeAnimal} from './rules.js?v=fossils1';
import {createAnimal,poseAnimal} from './animal-models.js?v=fossils1';
import {ANIMAL_ATTACKS,turnPose} from './animal-motion.js?v=fossils1';

const TAU=Math.PI*2;
const white=new T.Color(0xffffff);
const OUTER=2.47;
const duration=1500;
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
const stone=[0x788680,0x869286,0x616f6d,0x9b9a81,0x62705b];
const moss=[0x4c694a,0x5c7958,0x71885d,0x728457];
const leaf=[0x486753,0x4f735a,0x66805c,0x758c60,0x8e9665];
const lightGold=0xffdfab;
const rangedEffects=new Set(['wave','wind','stars','echo','surge','reed']);
const groundEffects=new Set(['quake','dust','water','stomp','club','surge','reed']);
const sliceEffects=new Set(['slashes','ice','sickle','sweep','kick','blitz','zigzag','chomp','headbutt']);
function seeded(){
 let n=107131;
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
function mesh(scene,geometry,material){
 const o=new T.Mesh(geometry,material);scene.add(o);return o;
}
function material(color,extra={}){return new T.MeshStandardMaterial({color,roughness:.93,...extra});}
function instances(scene,geometry,rows,shadow=false){
 const batch=new T.InstancedMesh(geometry,material(0xffffff),rows.length),o=new T.Object3D(),tone=new T.Color();
 rows.forEach(({pos,size,angle,color},i)=>{
  o.position.set(...pos);o.scale.set(...size);o.rotation.set(...(angle||[0,0,0]));o.updateMatrix();
  batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,tone.set(color));
 });
 batch.castShadow=shadow;batch.receiveShadow=true;scene.add(batch);
}
function floorTexture(){
 const c=document.createElement('canvas');c.width=c.height=768;
 const g=c.getContext('2d'),rnd=seeded();
 g.fillStyle='#797960';g.fillRect(0,0,768,768);
 for(let i=0;i<14000;i++){
  const pal=['#535747','#5d624b','#677158','#85866d','#a19d80','#9b9568'];
  const size=.4+rnd()*4,posX=rnd()*768,posY=rnd()*768;
  g.globalAlpha=.17+rnd()*.44;g.fillStyle=pal[i%pal.length];g.beginPath();
  g.ellipse(posX,posY,size,size*(.4+rnd()*.8),rnd()*TAU,0,TAU);g.fill();
 }
 g.globalAlpha=1;
 g.translate(384,384);
 g.strokeStyle='#5d6758';g.lineWidth=6;
 for(const r of [123,176,283,306]){g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();}
 g.strokeStyle='#b7ad82';g.lineWidth=2;
 for(const r of [118,180,287,309]){g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();}
 for(let i=0;i<32;i++){
  g.save();g.rotate(i/32*TAU);
  g.strokeStyle=i%4===0?'#cfb98e':'#8c8c70';g.lineWidth=i%4===0?3:2;
  g.beginPath();g.moveTo(286,-4);g.lineTo(302,0);g.lineTo(286,4);g.stroke();
  if(i%4===0){g.beginPath();g.moveTo(195,0);g.lineTo(224,-13);g.lineTo(250,0);g.lineTo(224,13);g.closePath();g.stroke();}
  g.restore();
 }
 g.strokeStyle='#555b4d99';g.lineWidth=2;
 for(let i=0;i<26;i++){
  const a=i/26*TAU,r=60+rnd()*220;
  const x=Math.cos(a)*r,y=Math.sin(a)*r;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*17+8,y+Math.sin(a)*22);
  g.lineTo(x+Math.cos(a)*31-11,y+Math.sin(a)*38+7);g.stroke();
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return texture;
}
function world(scene){
 const rnd=seeded(),rand=(a,b)=>a+rnd()*(b-a),pick=colors=>colors[Math.floor(rnd()*colors.length)];
 scene.background=new T.Color(0xa8c3b5);scene.fog=new T.FogExp2(0xa7c0ad,.033);
 const hemisphere=new T.HemisphereLight(0xecf6ff,0xa3987d,1.08);scene.add(hemisphere);
 const sunlight=new T.DirectionalLight(lightGold,2.48);sunlight.position.set(-4.9,8,4.2);
 sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
 Object.assign(sunlight.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:1,far:22});
 sunlight.shadow.bias=-.0004;sunlight.shadow.normalBias=.025;
 scene.add(sunlight);
 const rimLight=new T.DirectionalLight(0xc5dbed,1.05);rimLight.position.set(2.5,5,-6);scene.add(rimLight);
 const ground=mesh(scene,new T.PlaneGeometry(164,160),material(0x485e47));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.45;
 const rim=mesh(scene,new T.CylinderGeometry(5.99,6.31,.52,72),material(0x6f7466));rim.position.y=-.27;
 const surface=mesh(scene,new T.CircleGeometry(5.95,80),material(0xffffff,{map:floorTexture()}));surface.rotation.x=-Math.PI/2;surface.receiveShadow=true;
 const rocks=[],trees=[],canopies=[],pillars=[],gold=[],grass=[];
 for(let i=0;i<62;i++){
  const angle=i/62*TAU,r=rand(6.0,7.45),x=Math.cos(angle)*r,z=Math.sin(angle)*r;
  if(z>3.6&&Math.abs(x)<4.3)continue;
  rocks.push({pos:[x,rand(-.19,.11),z],size:[rand(.23,.78),rand(.28,.65),rand(.32,.91)],angle:[rand(-.2,.2),rand(0,TAU),rand(-.23,.23)],color:pick(stone)});
 }
 for(let i=0;i<76;i++){
  const a=rand(0,TAU),r=rand(8.4,39.5),x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(z>2.5&&Math.abs(x)<9)continue;
  const h=rand(2.2,8.3),w=rand(.1,.31);
  trees.push({pos:[x,h*.34-.4,z],size:[w,h*.80,w],angle:[rand(-.1,.1),a,rand(-.1,.1)],color:0x676758});
  for(let j=0;j<3;j++){
   const rad=h*(.21-j*.041);
   canopies.push({pos:[x+rand(-.25,.25),h*(.50+j*.17),z],size:[rad,h*.44,rad],angle:[0,a+j*.4,0],color:pick(leaf)});
  }
 }
 for(let i=0;i<15;i++){
  const x=-31+i*4.4,z=rand(-31,-23);
  rocks.push({pos:[x,1.5,z],size:[rand(4,7),rand(4.3,9),rand(3.3,6)],angle:[.1,i*.9,.25],color:pick(stone)});
 }
 for(const [x,z,high] of [[-5.4,-3.15,2.6],[5.4,-3.15,2.6],[-3.35,-5.25,3.3],[3.35,-5.25,3.3],[0,-6.11,2.05]]){
  for(let i=0;i<5;i++){
   const w=i===0?.86:i===4?.68:.48;
   pillars.push({pos:[x,i*high/5-.28,z],size:[w,high/5+.04,w],angle:[0,i*.05+.09,0],color:pick(stone)});
  }
  gold.push({pos:[x,high-.45,z],size:[.20,.46,.20],angle:[.15,0,.12],color:0xd0b778});
 }
 for(let i=0;i<215;i++){
  const a=rand(0,TAU),r=rand(5.95,16.0),x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(z>4.2&&Math.abs(x)<3.4)continue;
  const s=rand(.15,.54);
  grass.push({pos:[x,-.34+s*.46,z],size:[s*.60,s*1.4,s*.60],angle:[0,a,rand(-.38,.38)],color:pick(moss)});
 }
 instances(scene,new T.IcosahedronGeometry(1,1),rocks);
 instances(scene,new T.CylinderGeometry(.7,1,1,12),trees);
 instances(scene,new T.ConeGeometry(1,1,8),canopies);
 instances(scene,new T.BoxGeometry(1,1,1),pillars);
 instances(scene,new T.OctahedronGeometry(1),gold);
 instances(scene,new T.ConeGeometry(1,1,5),grass);

 const particles=new Float32Array(65*3);
 for(let i=0;i<particles.length;i+=3){particles[i]=rand(-9,9);particles[i+1]=rand(.25,5);particles[i+2]=rand(-12,3);}
 const dustGeometry=new T.BufferGeometry();dustGeometry.setAttribute('position',new T.BufferAttribute(particles,3));
 const dust=new T.Points(dustGeometry,new T.PointsMaterial({color:0xf4dda0,size:.044,transparent:true,opacity:.54,depthWrite:false}));
 scene.add(dust);return dust;
}
function shadowMap(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),gradient=g.createRadialGradient(64,64,6,64,64,64);
 gradient.addColorStop(0,'#050a08bb');gradient.addColorStop(.48,'#050a0866');gradient.addColorStop(1,'#050a0800');
 g.fillStyle=gradient;g.fillRect(0,0,128,128);
 return new T.CanvasTexture(c);
}
function fighterEffects(scene){
 const map=shadowMap(),shadowGeometry=new T.PlaneGeometry(2.8,1.95);
 return [0,1].map(()=>{
  const shadow=mesh(scene,shadowGeometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  const guard=mesh(scene,new T.SphereGeometry(1,30,20),new T.MeshBasicMaterial({color:0x99ecd7,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
  const circle=mesh(scene,new T.RingGeometry(.89,1,56),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const orb=mesh(scene,new T.SphereGeometry(1,20,16),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const burst=new T.Group();scene.add(burst);
  const geom=new T.OctahedronGeometry(1);
  const bits=Array.from({length:19},()=>mesh(burst,geom,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false})));
  const sweeps=Array.from({length:3},()=>mesh(burst,new T.TorusGeometry(.91,.037,7,26,Math.PI*.92),
   new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
  return {shadow,guard,circle,orb,burst,bits,sweeps};
 });
}
function showEffects(fx,rig,attack,move,t,wasHit,sig,index,targetX){
 const {shadow,guard,circle,orb,burst,bits,sweeps}=fx,{x,z}=rig.root.position;
 shadow.position.set(x,.019,z);shadow.material.opacity=rig.root.visible?.84:0;
 guard.visible=move==='guard'&&t>.16&&t<.77;
 guard.position.set(x,.98,z);guard.scale.set(1.54,1.46,1.34);
 guard.material.opacity=(wasHit?.26:.14)*Math.sin(Math.PI*clamp((t-.16)/.61));
 const p=clamp((t-.46)/.39),open=move&&move!=='guard'&&t>.46&&t<.85;
 const effect=attack.custom&&!sig?'dust':attack.effect;
 circle.visible=!!open;
 orb.visible=!!open&&sig&&['wave','shadow','stars','echo','headbutt'].includes(effect);
 burst.visible=!!open;
 if(!open)return;
 const strength=sig?1.16:.71,fade=(1-p)*strength;
 const direction=index===0?1:-1,range=rangedEffects.has(effect);
 const shock=groundEffects.has(effect);
 const xHit=range?T.MathUtils.lerp(x,targetX,.28+p*.65):(x+targetX)/2+direction*.14;
 burst.position.set(xHit,shock?.19:.83,z*.42);
 circle.position.set(xHit,shock?.073:.82,z*.61);
 circle.scale.setScalar((.37+p*(effect==='stomp'?2.36:1.19))*strength);
 circle.rotation.set(shock?-Math.PI/2:.06,shock?0:direction*Math.PI/2,.1);
 circle.material.color.set(attack.color);circle.material.opacity=fade*(shock?.70:.38);
 if(orb.visible){
  orb.position.set(T.MathUtils.lerp(x,targetX,.22+p*.72),.86,z*.53);
  orb.scale.setScalar((.20+p*.38)*strength);orb.material.color.set(attack.color);orb.material.opacity=fade*.66;
 }
 bits.forEach((bit,i)=>{
  const a=i*2.39996,power=strength*(.19+p*(.44+(i%5)*.24));
  bit.material.color.set(attack.color).lerp(white,i%4===0?.45:.06);
  bit.material.opacity=fade;
  bit.position.set(Math.cos(a)*power+direction*p*.25,shock?Math.max(0,Math.sin(Math.PI*p)*(.26+i%4*.15)):Math.sin(a)*power*.68,Math.sin(a*.91)*power*.47);
  bit.rotation.set(a+p*4,p*3,a);
  const s=(1-p*.56)*strength*(i%4*.018+.037);
  const spray=['water','surge','reed'].includes(effect);
  bit.scale.set(s,effect==='ice'?s*3.8:spray?s*2.25:s,['wind','blitz','zigzag'].includes(effect)?s*3.9:s);
 });
 sweeps.forEach((arc,i)=>{
  const ripples=['echo','surge','stomp','club','reed'].includes(effect);
  arc.visible=sliceEffects.has(effect)||ripples||(sig&&effect==='wind');
  arc.material.color.set(attack.color);arc.material.opacity=fade*.91;
  if(ripples){
   arc.position.set(direction*(i-1)*(.26+p*.48),effect==='echo'?.72:i*.09,.05);
   arc.rotation.set(effect==='echo'?0:-Math.PI/2,effect==='echo'?direction*Math.PI/2:0,p*1.4+i*2.1);
  }else{
   const flat=effect==='sweep'||effect==='zigzag';
   const vertical=effect==='kick'||effect==='sickle';
   arc.position.set(direction*(i-.9)*.23,(i-1)*(vertical?.29:.18),.11);
   arc.rotation.set(flat?1.46:vertical?.21:.48+i*.21,direction*(.65+i*.21),direction*(-1.36+p*2.45+i*.37));
  }
  arc.scale.setScalar(strength*(.78+p*.51+(ripples?i*.21:0)));
 });
}

// The scene follows the same resolved turn in solo and friend games.
export function createArena(host,{onReady,onDone,onUnavailable}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.08,115);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio||1));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.domElement.setAttribute('aria-hidden','true');
 host.append(renderer.domElement);
 const dust=world(scene),effects=fighterEffects(scene),cache=[new Map(),new Map()];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let data=null,clip=null,lastFrame=0,frameId=0,lastSize='',shown=false,broken=false;
 function rigFor(index,id){
  if(!cache[index].has(id)){
   const rig=createAnimal(id);
   scene.add(rig.root);cache[index].set(id,rig);
  }
  return cache[index].get(id);
 }
 function update(battle,seat){
  const last=battle.log[0];
  const next=battle.id===data?.battle.id&&last&&last.round>data.battle.round-1;
  if(next&&!reduced.matches&&!broken){
   clip={entry:last,start:performance.now()};
   lastFrame=0;
  }else if(battle.id!==data?.battle.id){
   clip=null;
  }
  data={battle,seat};
  return !!clip;
 }
 function resize(){
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return false;
  const key=w+'x'+h;
  if(key!==lastSize){lastSize=key;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  return true;
 }
 function tick(now){
  if(broken)return;
  frameId=requestAnimationFrame(frame);
  if(!data||!host.isConnected||document.hidden||!resize()||now-lastFrame<27)return;
  lastFrame=now;
  const {battle,seat}=data;
  const p=clip?clamp((now-clip.start)/duration):0;
  const entry=clip?.entry,t=reduced.matches?0:now*.001;
  const shots=[seat,1-seat].map((player,index)=>{
   const id=entry?.animals[player]??activeAnimal(battle,player).id;
   const rig=rigFor(index,id),move=entry?.moves[player];
   const special=move==='signature'?ANIMAL_ATTACKS.get(id).name:'';
   const pose=entry?turnPose(id,move,p,entry.damage[1-player]>0,entry.fainted[player]):{};
   const direction=index===0?1:-1,mid=entry?.moves[1-player]==='guard'?3.9:1.62;
   rig.root.position.set(-direction*(OUTER-(pose.go||0)*mid+(pose.flinch||0)*.28),0,
    (index===0?.18:-.18)+(pose.go||0)*direction*.29+(special==='zigzag'?Math.sin(p*4*Math.PI)*(pose.effort||0)*.52:0));
   const tailSpin=special==='sweep'||special==='club';
   rig.root.rotation.y=direction*(Math.PI/2-.30)+(tailSpin?0:(pose.twist||0)*.08);
   pose.anger=move&&move!=='guard'?Math.sin(Math.PI*clamp(p*1.25))*(move==='signature'?1.15:.8):0;
   pose.special=special;
   pose.impact=Math.sin(Math.PI*clamp((p-.30)/.40));
   if(!entry&&activeAnimal(battle,player).hp===0)pose.fall=1;
   poseAnimal(rig,pose,t);
   return {rig,move,id,player};
  });
  for(const [index,team] of cache.entries())for(const [id,model] of team)if(shots[index].id!==id)model.root.visible=false;
  shots.forEach(({rig,move,id,player},index)=>{
   showEffects(effects[index],rig,ANIMAL_ATTACKS.get(id),move,p,(entry?.damage[1-player]||0)>0,move==='signature',index,shots[1-index].rig.root.position.x);
  });
  const narrow=Math.max(0,1.8-camera.aspect);
  const pulse=entry?Math.sin(Math.PI*clamp((p-.23)*1.73)):0;
  camera.position.set(Math.sin(t*.16)*.24,3.08+narrow*.4-pulse*.21,8.9+narrow*4.0-pulse*.36);
  camera.lookAt(0,1.14+pulse*.25,0);
  const zoom=1+clamp((camera.aspect-1.45)*.29,0,.45)-pulse*.13;
  if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
  dust.rotation.y=t*.026;
  renderer.render(scene,camera);
  if(!shown){shown=true;onReady();}
  if(clip&&p===1){clip=null;onDone();}
 }
 function fail(){
  if(broken)return;
  broken=true;clip=null;cancelAnimationFrame(frameId);
  onUnavailable();onDone();
 }
 function frame(now){try{tick(now);}catch{fail();}}
 renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();fail();});
 window.addEventListener('pagehide',()=>{
  cancelAnimationFrame(frameId);renderer.dispose();
 },{once:true});
 frameId=requestAnimationFrame(frame);
 return {update,hide(){data=null;clip=null;}};
}
