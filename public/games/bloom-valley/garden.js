import * as T from '../../vendor/three.module.js';
import {crops,isLocked,progress} from './rules.js';

const tau=Math.PI*2,cream=0xfff1cb,oak=0xa95627,green=0x399441,lime=0x90d638;
export function makeGarden(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.2,120);
 scene.background=new T.Color(0x94dfff);scene.fog=new T.FogExp2(0xbceaff,.024);
 const sun=new T.DirectionalLight(0xffefbf,2.32),sky=new T.HemisphereLight(0xfffbff,0xffdfbd,1.92);
 sun.position.set(-8,15,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:45});
 sun.shadow.normalBias=.035;scene.add(sky,sun,sun.target);
 let seed=3348;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,12,8),stone=new T.DodecahedronGeometry(1,0);
 const log=new T.CylinderGeometry(1,1,1,10),spire=new T.ConeGeometry(1,1,9),root=new T.CylinderGeometry(1,.14,1,9);
 const mat=new T.MeshLambertMaterial({flatShading:true});
 const dummy=new T.Object3D();
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 // Bundle every repeated shape into a single drawing pass for the scenery or bed.
 let parts=new Map();
 function add(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix();
  if(!parts.has(shape))parts.set(shape,[]);
  parts.get(shape).push([dummy.matrix.clone(),color]);
 }
 function flush(g){
  for(const [shape,items] of parts){
   const model=new T.InstancedMesh(shape,mat,items.length);
   items.forEach(([m,color],i)=>{model.setMatrixAt(i,m);model.setColorAt(i,new T.Color(color))});
   model.castShadow=model.receiveShadow=true;g.add(model)
  }
  parts.clear()
 }
 const box=(...args)=>add(cube,...args),orb=(...args)=>add(round,...args),rock=(...args)=>add(stone,...args);
 const pole=(color,x,y,z,r,h)=>add(log,color,x,y,z,r,h,r);
 const positions=Array.from({length:12},(_,i)=>[(i%4-1.5)*2.52,(Math.floor(i/4)-1)*2.52]);
 function fence(x,z,side,n){
  for(let k=0;k<=n;k++){
   const a=x+(side?0:k*1.25),b=z+(side?k*1.25:0);
   box(cream,a,.46,b,.18,.97,.18);
   box(0xffdda0,a,.97,b,.225,.09,.225);
   if(k<n)for(const y of [.28,.67])box(0xffedc3,a+(side?0:.625),y,b+(side?.625:0),side?.09:1.25,.135,side?1.25:.09)
  }
 }
 function tree(x,z,h){
  pole(oak,x,h*.31,z,.16*h/3,h*.62);
  for(let k=0;k<4;k++){
   const a=k*2.1;rock([0x4baf49,0x74bb39,0x2c9148,0x8acd37][k],x+Math.sin(a)*.19*h,h*(k===3?.94:.7),z+Math.cos(a)*.19*h,h*.35,h*.34,h*.36)
  }
  for(let j=0;j<9;j++)orb(0xf24f29,x+Math.cos(j*2.4)*h*.38,.74*h+random()*.63,z+Math.sin(j*2.4)*h*.38,.15,.16,.15)
 }
 function bloom(x,y,z,color,r){
  for(let j=0;j<5;j++)orb(color,x+Math.sin(j*tau/5)*r,y,z+Math.cos(j*tau/5)*r,r*.76,.045,r*.76);
  orb(0xffb929,x,y+.033,z,r*.63,.05,r*.63)
 }
 box(0x87c944,0,-.5,1,80,1,18);
 box(0x50c8e5,0,-.27,-11,80,.28,6);
 box(0x81bc48,0,-.61,-24,90,1.2,20);
 for(let k=0;k<65;k++){
  box(0xc3f7ee,random()*31-15,-.119,-8-random()*5.7,.18+random(),.018,.07);
  if(k<30)rock(0xb0b9a4,random()*30-15,0,-7.9,.25+random()*.45,.35,.5)
 }
 for(let j=0;j<60;j++){
  const x=random()*60-30,z=-14-random()*11;
  rock(j%2?0x55b593:0x66b884,x,0,z-11,6,3+random()*10,7);
  if(j<28)tree(x,z,2+random()*4)
 }
 for(let k=0;k<15;k++){
  const z=-7.8-k*.44;
  box(k%2?oak:0xc57939,0,.2,z,2.6,.19,.43);
  if(k%3===0)for(const s of [-1,1])pole(oak,s*1.16,.37,z,.09,1.2)
 }
 for(const s of [-1,1])box(oak,s*1.16,.88,-10.7,.1,.1,6.4);
 box(0xe5b771,0,.011,-6.5,2.3,.03,3);
 box(0xe5b771,0,.012,4.8,32,.03,1.6);
 for(const s of [-1,1]){
  box(0xe5b771,s*5.9,.016,-.4,1.2,.04,10.7);
  fence(s<0?-10.3:1.55,-5.2,false,7);
  fence(s*8.9,-5.2,true,8);
  for(let j=0;j<7;j++)tree(s*(9.3+random()*3),j*2-6,2.3+random()*3);
  for(let j=0;j<7;j++){
   const x=s*(1.9+j*1.06);
   rock(j%2?0x5fb335:0x418d3a,x,.38,-5.95,.83,.69,.76)
  }
 }
 for(let j=0;j<720;j++){
  const x=random()*19-9.5,z=random()*14-7.4;
  if(Math.abs(x)<5.2&&z>-3.89&&z<4)continue;
  if(Math.abs(z-4.8)<.8||Math.abs(Math.abs(x)-5.9)<.59){
   rock(j%3?0xf1ce8e:0xd99e55,x,.038,z,.05+random()*.14,.012,.06);
  }else if(j%4===0)bloom(x,.13,z,[0xff697b,0xffee70,cream,0xbc70ff][j%5%4],.092);
  else for(const s of [-1,1])add(spire,j%2?0x5fb431:0xabdf44,x,.1,z,.055,.23,.06,0,0,.43*s)
 }
 // Fruit stall with a scalloped awning, produce crates and two cart wheels.
 flush(scene);
 const cart=group(scene,-7.25,0,-1.1);cart.rotation.y=.57;
 for(const s of [-1,1]){
  box(oak,s*1.48,1.25,0,.13,2.5,.15);
  orb(0x653821,s*1.22,.43,.57,.45,.45,.098);orb(0xf5b65e,s*1.22,.43,.67,.29,.29,.053)
 }
 box(0xab5d31,0,.85,0,3.35,.84,1.15);
 for(let j=-4;j<=4;j++){
  const col=j%2?cream:0xff4940;
  box(col,j*.42,2.65,0,.425,.14,2.05,.24);
  orb(col,j*.42,2.36,1,.215,.26,.09);
  box(0xd68a47,j*.36,.88,.59,.34,.7,.06);
  for(let m=0;m<3;m++)orb(j<-1?0xf14e30:j<2?0xffbd28:0x8ac338,j*.34,1.35+random()*.13,m*.31-.33,.2,.19,.19)
 }
 flush(cart);
 const mill=group(scene,6.95,0,-5.95);mill.rotation.y=-.37;
 add(new T.CylinderGeometry(.85,1.33,4.2,12),cream,0,2.1,0,1,1,1);
 add(spire,0xd94330,0,4.76,0,1.42,1.83,1.42);pole(0xffbd3f,0,5.75,0,.14,.37);
 box(oak,0,.72,1.22,.9,1.5,.14);orb(0xe4a349,.23,.72,1.33,.07,.07,.07);
 for(const s of [-1,1])box(0x38617c,s*.55,2,1,.38,.63,.18);
 flush(mill);
 const blades=group(mill,0,3.55,1.25);
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2;
  box(oak,Math.sin(a)*1.14,Math.cos(a)*1.14,0,.13,2.3,.12,0,0,-a);
  box(cream,Math.sin(a)*1.46+.24*Math.cos(a),Math.cos(a)*1.46-.24*Math.sin(a),0,.45,1.6,.08,0,0,-a);
  for(let k=0;k<4;k++){const h=.72+k*.49;box(0xd49756,Math.sin(a)*h+.24*Math.cos(a),Math.cos(a)*h-.24*Math.sin(a),.05,.47,.05,.06,0,0,-a)}
 }
 orb(0x783b25,0,0,.1,.25,.25,.2);flush(blades);
 const field=group(scene),plants=[];
 for(const [x,z] of positions){
  box(0x64371f,x,.09,z,2.3,.25,2.3);box(0x824628,x,.23,z,2.09,.15,2.09);
  for(let j=0;j<50;j++)rock(j%3?0x945434:0x723b24,x+random()*2-1,.304,z+random()*2-1,.045+random()*.073,.038,.06);
  for(const s of [-1,1]){
   box(0xd88749,x+s*1.11,.21,z,.155,.36,2.35);box(0xdf9555,x,.21,z+s*1.11,2.1,.36,.155);
   for(const t of [-1,1]){
    box(0xb76b39,x+s*1.09,.27,z+t*1.09,.21,.42,.21);
    pole(0x72472e,x+s*1.09,.49,z+t*1.09,.035,.025)
   }
  }
  const g=group(scene,x,.31,z);plants.push(g)
 }
 flush(field);
 function leaf(x,y,z,a,r=.35){
  orb(Math.cos(a*2)>0?green:lime,x+Math.sin(a)*r*.6,y,z+Math.cos(a)*r*.6,r*.36,r*.18,r,.47,a)
 }
 function plantModel(id,kind){
  const color=kind===2?0xffc91b:kind===3?0x69fffa:crops[id].color;
  const tint=k=>kind===3?[0x5bf7ef,0xb064ef,0xff50be,0xffd644][k%4]:color;
  for(let j=0;j<7;j++)leaf(0,.13,0,j*tau/7,.49);
  if(id===0){
   for(const [x,z] of [[-.39,-.26],[.36,-.29],[0,.36]]){
    add(root,color,x,.26,z,.25,.73,.25);
    orb(color,x,.61,z,.245,.12,.245);
    for(let k=0;k<5;k++)orb(k%2?lime:green,x+Math.sin(k*1.26)*.12,.87,z+Math.cos(k*1.26)*.12,.072,.32,.09,.46,k*1.26)
   }
  }else if([1,2,4].includes(id)){
   for(let j=0;j<6;j++){
    const x=Math.sin(j*tau/6)*.51,z=Math.cos(j*tau/6)*.51,h=(id===2?1.07:.65)-.18*Math.cos(j*tau/6);
    pole(green,x,h*.5,z,.044,h);leaf(x,h*.7,z,j,.28);
    if(id===4){
     for(let k=0;k<4;k++)orb(tint(k),x+Math.sin(k*2)*.13,h+.13*(k%2),z+Math.cos(k*2)*.13,.137,.144,.137)
    }else{
     if(id===1){
      add(root,tint(j),x,h-.1,z,.208,.34,.208);
      orb(tint(j),x,h+.062,z,.209,.126,.209);
      for(let k=0;k<6;k++)orb(cream,x+.17*Math.sin(k*1.05),h+.01,z+.17*Math.cos(k*1.05),.025,.03,.025)
     }else orb(tint(j),x,h-.04,z,.25,.25,.25);
     for(let k=0;k<5;k++)leaf(x,h+.18,z,k*tau/5,.114)
    }
   }
  }else if([3,9,11].includes(id)){
   for(const [x,z,h] of [[-.37,.2,1.16],[.36,-.29,1.55]]){
    pole(green,x,h/2,z,.047,h);
    for(let j=0;j<5;j++)leaf(x,.36+j*.17,z,j*2.4);
    for(let j=0;j<12;j++){
     const a=j*tau/12;
     orb(id===11&&kind!==2?new T.Color().setHSL(j/12,.95,.56).getHex():tint(j),x+Math.sin(a)*.32,h+Math.cos(a)*.28,z-Math.cos(a)*.17,.115,.223,.1,-.52,0,-a)
    }
    orb(id===3?0x723623:0xffe675,x,h,z+.055,.278,.264,.155,-.52)
   }
  }else if(id===5||id===6){
   orb(color,0,.55,0,.69,.58,.69);
   for(let k=0;k<12;k++){
    const a=k*tau/12;
    orb(id===5&&!kind?0x288744:tint(k),Math.sin(a)*.38,.56,Math.cos(a)*.38,id===5?.105:.206,.56,.37,0,a)
   }
   pole(green,0,1.18,0,.08,.32);leaf(0,1.25,0,.7,.26)
  }else if(id===7||id===8){
   orb(color,0,.72,0,.47,.69,.47);
   for(let k=0;k<6;k++){
    const y=.32+k*.16,r=.465*Math.sqrt(1-((y-.72)/.69)**2);
    for(let j=0;j<9;j++){
     const a=j*tau/9+k*.35;
     rock(id===8?0xb9ed47:0xd58917,r*Math.sin(a),y,r*Math.cos(a),.105,id===8?.2:.087,.095,.25,a)
    }
    orb(k%2?green:lime,.18*Math.sin(k),1.52,.18*Math.cos(k),.12,.43,.1,.6,k)
   }
  }else{
   orb(color,0,.67,0,.53,.55,.53);orb(color,0,1.07,0,.32,.4,.32);
   pole(oak,0,1.5,0,.055,.3);leaf(0,1.55,0,1.7,.28);
   for(let k=0;k<5;k++){const a=k*tau/5;orb(cream,Math.sin(a)*.18,.76+Math.cos(a)*.18,.525,.073,.19,.043,0,0,-a)}
  }
  if(kind>=2)for(let j=0;j<11;j++)rock(0xfff6b5,Math.sin(j*2.4)*.81,.22+j*.135,Math.cos(j*2.4)*.81,.035,.091,.035)
 }
 const icons=positions.map(()=>''),scale=new T.Vector3();
 let width=0,height=0,phase=-1;
 const project=(x,y,z)=>{
  scale.set(x,y,z).project(camera);
  return [(1+scale.x)*width/2,(1-scale.y)*height/2]
 };
 const markers=positions.map(()=>({}));
 let wide=false;
 function fit(overview=wide){
  wide=overview;
  width=canvas.clientWidth;height=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio,1650/width));renderer.setSize(width,height,false);
  const tall=width<height*.97;
  camera.aspect=width/height;
  camera.position.set(0,wide?11:tall?18:13,wide?18:tall?10:15);
  camera.lookAt(0,0,.05);camera.updateMatrixWorld();
  const top=document.querySelector('header').getBoundingClientRect().bottom;
  const bottom=document.querySelector('footer').getBoundingClientRect().top;
  const free=Math.max(120,bottom-top-16);
  camera.clearViewOffset();camera.fov=45;camera.updateProjectionMatrix();
  const edge=project(5.1,.48,3.74)[0]-width/2;
  const upper=project(0,1.7,-3.56)[1],lower=project(0,.2,3.85)[1];
  const factor=wide?Math.max(edge/(width*.29),(lower-upper)/free*2.05):Math.max(edge/(width*.465),(lower-upper)/free);
  camera.fov=2*Math.atan(Math.tan(Math.PI/8)*factor)*180/Math.PI;
  camera.updateProjectionMatrix();
  const mid=(project(0,1.7,-3.56)[1]+project(0,.2,3.85)[1])/2;
  camera.setViewOffset(width,height,0,mid-(top+bottom)/2-(wide?height*.09:0),width,height);
  camera.updateProjectionMatrix();
  positions.forEach(([x,z],i)=>{
   const [cx,cy]=project(x,.33,z);
   const w=project(x+1.15,.33,z)[0]-project(x-1.15,.33,z)[0];
   const h=project(x,.33,z+1.15)[1]-project(x,.33,z-1.15)[1];
   Object.assign(markers[i],{cx,cy,w,h});
  })
 }
 const bees=[];
 for(let i=0;i<3;i++){
  const bee=group(scene);
  orb(0xffb818,0,0,0,.119,.116,.177);
  orb(0x362325,0,0,.115,.104,.098,.092);
  orb(0x38241d,0,0,-.03,.124,.118,.042);
  for(const s of [-1,1])orb(0xe5ffff,s*.092,.118,-.03,.079,.111,.04,0,0,-s*.6);
  flush(bee);bees.push(bee)
 }
 const motes=Array.from({length:55},()=>[random()*15-7.5,random(),random()*10-5]);
 const spark=new T.InstancedMesh(stone,new T.MeshBasicMaterial({color:0xfff68c}),motes.length);
 spark.frustumCulled=false;scene.add(spark);
 function draw(g,now,skyId){
  if(canvas.clientWidth!==width||canvas.clientHeight!==height)fit();
  let changed=false;
  if(phase!==skyId){
   phase=skyId;scene.background.set([0x94dfff,0x87bfd0,0xffce8e,0x374472][phase]);scene.fog.color.copy(scene.background);
   sky.intensity=[1.92,1.55,1.79,1.38][phase];sun.intensity=[2.32,1.45,2.45,1.36][phase];
   sun.color.set([0xffefbf,0xd0efff,0xffd273,0xb1caff][phase]);
   spark.material.color.set([0xfffca5,0xb8ecff,0xffee71,0xfff6bb][phase])
  }
  plants.forEach((obj,i)=>{
   const b=g.beds[i],f=b?progress(b,now):0,kind=f===1?b.kind:0;
   const signature=b?b.id+':'+kind:isLocked(g,i)?'weeds':'empty';
   if(icons[i]!==signature){
    icons[i]=signature;changed=true;
    for(const m of obj.children)m.dispose();
    obj.clear();
    if(b)plantModel(b.id,kind);
    else if(isLocked(g,i)){
     for(let j=0;j<8;j++)rock(j%2?0x929e82:0x829341,Math.sin(j*2)*.67,.1,Math.cos(j*3)*.65,.29,.15+j*.023,.26)
    }
    flush(obj);
   }
   const size=b?(.18+.82*Math.sqrt(f))*(kind===1?1.36:1):1;
   if(Math.abs(obj.scale.x-size)>.025||f===1&&obj.scale.x!==size){obj.scale.setScalar(size);changed=true}
  });
  const t=now/1000;blades.rotation.z=t*.42;
  bees.forEach((bee,k)=>{
   const a=t*.86+k*2.2;
   bee.position.set(Math.cos(a)*1.44+(k-1)*3,1.91+Math.sin(t*5+k)*.12,Math.sin(a)*2.32);
   bee.rotation.y=-a;bee.rotation.z=.21*Math.sin(t*9+k);bee.visible=phase!==1
  });
  motes.forEach(([x,a,z],i)=>{
   const rain=phase===1;
   dummy.position.set(x+Math.sin(t+a*20)*.32,rain?6-((t*2+a)%1)*6:1+a*2+Math.cos(t+a*6)*.63,z);
   const radius=rain?.018:.028+.018*Math.sin(t*4+i);
   dummy.scale.set(radius,rain?.23:radius,radius);dummy.rotation.set(0,0,rain?.13:0);dummy.updateMatrix();spark.setMatrixAt(i,dummy.matrix)
  });
  spark.instanceMatrix.needsUpdate=true;
  if(changed)renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,camera);
 }
 return {draw,fit,markers};
}
