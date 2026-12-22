import {playerName} from '../../avatar/player-name.js'
import * as T from '../../vendor/three.module.js';
import {makeCrowd} from '../breakaway-tag/crowd.js';
import {target,tally,timed,modes} from './rules.js?v=modes2';

const canvas=document.querySelector('canvas'),hud=document.querySelector('#hud').getContext('2d');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setSize(1320,780,false);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(25.5,1100/650,.1,120);
camera.position.set(0,22,29);camera.lookAt(0,.35,-.68);camera.updateMatrixWorld();
scene.background=new T.Color(0x122541);
scene.add(new T.HemisphereLight(0xfffaff,0xffdbba,1.65));
const sun=new T.DirectionalLight(0xfff4dc,2.1);
sun.position.set(-6,12,7);scene.add(sun);
const teams=[0x1764ea,0xf04a20],navy=0x122540,white=0xfffaf0;
function box(x,y,z,w,h,d,color){
 const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
 mesh.position.set(x,y,z);scene.add(mesh);return mesh;
}
const wood=document.createElement('canvas');wood.width=2048;wood.height=1024;
const ctx=wood.getContext('2d');
for(let j=0;j<52;j++)for(let i=-1;i<10;i++){
 const x=i*213+(j*73)%213,y=j*20;
 ctx.fillStyle='hsl(32 64% '+(64+Math.random()*11)+'%)';ctx.fillRect(x,y,213,20);
 ctx.strokeStyle='#7c441c66';ctx.strokeRect(x,y,213,20);
 for(let k=0;k<18;k++){
  ctx.fillStyle=k%2?'#fff5d52b':'#67260814';ctx.fillRect(x+Math.random()*100,y+Math.random()*20,Math.random()*110,1);
 }
}
ctx.lineWidth=8;ctx.strokeStyle='white';
for(let i=0;i<2;i++){
 ctx.fillStyle=i?'#ec461b':'#125ad5';
 const x=i?1730:64;
 ctx.fillRect(x,310,254,404);ctx.strokeRect(x,310,254,404);
 ctx.fillRect(64+i*960,60,960,25);ctx.fillRect(64+i*960,939,960,25);
 ctx.beginPath();ctx.arc(i?1730:318,512,140,0,7);ctx.stroke();
}
ctx.strokeRect(64,60,1920,904);ctx.fillStyle='#182d50';
ctx.beginPath();ctx.arc(1024,512,193,0,7);ctx.fill();ctx.stroke();
ctx.fillStyle='white';ctx.fillRect(1020,60,8,259);ctx.fillRect(1020,705,8,259);
ctx.font='italic 1000 148px system-ui';ctx.textAlign='center';ctx.fillText('8v8',1024,562);
const map=new T.CanvasTexture(wood);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
const floor=new T.Mesh(new T.PlaneGeometry(24.5,12.25),new T.MeshStandardMaterial({map,roughness:.56}));
floor.rotation.x=-Math.PI/2;scene.add(floor);
box(0,-.25,0,36,.45,23,navy);
const rows=[];
for(let j=0;j<4;j++){
 box(0,.27*j,-7-j,32,.6+j*.54,1,0x374863);
 for(const z of [-9.5,0,9.5])rows.push({side:1,x:7+j,y:.3+j*.54,z,firstRow:!j});
}
const crowd=makeCrowd(rows);crowd.root.rotation.y=Math.PI/2;scene.add(crowd.root);
for(const s of [-1,1])for(let i=0;i<10;i++){
 box(s*12.65,.53,i*1.25-5.6,.46,1.1,1.21,teams[+(s>0)]);
 box(s*12.65,1.1,i*1.25-5.6,.46,.065,1.21,white);
}
// Batch the jointed players by shape to keep the gym light on mobile GPUs.
function batch(geometry,max,mat=new T.MeshStandardMaterial({roughness:.68})){
 const m=new T.InstancedMesh(geometry,mat,max);m.frustumCulled=false;
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;
}
const oval=batch(new T.SphereGeometry(1,12,9),1100);
const tube=batch(new T.CylinderGeometry(1,.83,1,12),600);
const shadow=batch(new T.SphereGeometry(1,12,5),90,new T.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false}));
const ring=batch(new T.TorusGeometry(1,.055,6,40).rotateX(Math.PI/2),128,new T.MeshBasicMaterial());
const V=T.Vector3,dummy=new T.Object3D(),color=new T.Color(),up=new V(0,1,0),root=new T.Object3D();
function part(mesh,tint,x,y,z,w,h,d,axis){
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
 if(axis)dummy.quaternion.setFromUnitVectors(up,axis);else dummy.quaternion.identity();
 dummy.updateMatrix();dummy.matrix.premultiply(root.matrix);
 mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,color.set(tint));
}
function sphere(tint,x,y,z,w,h=w,d=w){part(oval,tint,x,y,z,w,h,d)}
function limb(a,b,r,tint){
 const axis=new V().subVectors(b,a),m=a.clone().lerp(b,.5);
 part(tube,tint,m.x,m.y,m.z,r,axis.length(),r,axis.normalize());
}
function ball(x,y,z,big=false){
 if(big){sphere(0xff573c,x,y,z,.39);return}
 sphere(0xea123c,x,y,z,.214);
 part(ring,0x95102c,x,y,z,.21,.21,.21);
}
const skins=[0x854526,0xf1b188,0xb97143,0x653522,0xd29465,0xffcda0];
const hair=[0x251914,0x402c25,0x18141a,0x633e29,0xae773f];
const motion=[];
function player(p,i,me,marked,t,g){
 const s=(p.team?-1:1)*(p.out?-1:1),shirt=p.out&&g.mode===7?0x72faff:teams[p.team],skin=skins[i%6],cut=hair[i%5];
 const prev=motion[i]??={x:p.x,z:p.z,step:0,pace:0};
 const dist=Math.hypot(p.x-prev.x,p.z-prev.z);
 prev.step+=Math.min(.9,dist*.083);prev.pace=dist>.1?1:prev.pace*.78;
 prev.x=p.x;prev.z=p.z;
 const run=Math.sin(prev.step)*prev.pace,reach=Math.max(0,(p.reload-.93)/.32);
 const hip=.93+(p.dash?-.21:Math.abs(run)*.065)+.012*Math.sin(t*.005+i);
 root.position.set(p.x/40,0,p.z/40);
 root.rotation.y=s*(1.13+reach*.35);root.updateMatrix();
 part(shadow,0x351f26,.06,.012,-.05,.49,.008,.32);
 if(me||p.guard||marked||p.flash)part(ring,p.guard?0x42ff9b:me?0xffed19:white,0,.025,0,.57,.57,.57);
 const lean=p.dash?.34:.09+reach*.09;
 const waist=new V(0,hip,0),chest=new V(0,hip+.5,lean);
 sphere(navy,0,hip-.02,0,.252,.165,.166);
 limb(waist,chest,.26,shirt);
 sphere(shirt,0,chest.y,lean,.315,.145,.198);
 sphere(white,0,hip+.02,0,.226,.044,.224);
 const y=hip+.83,z=lean+.064;
 limb(chest,new V(0,y,z),.095,skin);
 sphere(skin,0,y,z,.157,.204,.17);
 sphere(cut,0,y+.107,z-.022,.174,.123,.18);
 sphere(cut,0,y+.008,z-.114,.151,.16,.085);
 if(i%3===0)for(let k=-2;k<=2;k++)sphere(cut,k*.06,y+.196-Math.abs(k)*.024,z,.075);
 if(i%3===1)sphere(cut,0,y+.12,z-.226,.115);
 part(tube,me?0xffdc30:shirt,0,y+.067,z,.177,.049,.185);
 sphere(skin,0,y-.018,z+.163,.028,.04,.032);
 if(p.seat<0){
  const pop=[0x52fff1,0xfea2eb,0xe9fc75,0xc5a5ff][i%4]
  if(i%3===0)for(const side of [-1,1])sphere(pop,side*.18,y,z,.055,.09,.09)
  if(i%3===1){sphere(navy,0,y+.02,z+.15,.17,.056,.033);sphere(pop,0,y+.033,z+.18,.14,.012,.008)}
  if(i%3===2){sphere(pop,0,y+.17,z,.19,.114,.194);sphere(navy,0,y+.136,z+.149,.19,.025,.16)}
  sphere(pop,0,chest.y-.06,lean+.18,.093,.039,.014)
 }
 sphere(0x693830,0,y-.081,z+.157,.044,.009,.008);
 for(const a of [-1,1]){
  sphere(skin,a*.154,y,z,.032,.05,.032);
  sphere(0x201e24,a*.065,y+.01,z+.156,.015,.014,.012);
  const stride=a*run;
  const thigh=new V(a*.132,hip,0),knee=new V(a*.186,hip*.55,.138+stride*.19);
  const ankle=new V(a*.219,.104+Math.max(0,-stride)*.24,stride*.37-.046);
  limb(thigh,knee,.117,skin);sphere(skin,knee.x,knee.y,knee.z,.104);
  limb(thigh,thigh.clone().lerp(knee,.76),.148,navy);
  limb(knee,ankle,.092,skin);limb(ankle.clone().lerp(knee,.51),ankle,.089,white);
  sphere(shirt,ankle.x,ankle.y,ankle.z+.07,.106,.089,.184);
  sphere(white,ankle.x,ankle.y-.06,ankle.z+.07,.111,.043,.194);
  const shoulder=new V(a*.273,chest.y,lean);
  const forward=p.guard?1:a===-1?reach:0;
  const elbow=new V(a*.365,chest.y-.286+.29*forward,lean+.31*forward-stride*.112);
  const hand=new V(a*(.323-.174*forward),elbow.y+.1+.05*forward,elbow.z+.294);
  sphere(shirt,shoulder.x,shoulder.y,shoulder.z,.116);
  limb(shoulder,elbow,.089,skin);limb(shoulder,shoulder.clone().lerp(elbow,.58),.111,shirt);
  sphere(skin,elbow.x,elbow.y,elbow.z,.077);
  limb(elbow,hand,.076,skin);sphere(skin,hand.x,hand.y,hand.z,.085,.096,.084);
  if(!p.out&&a===-1&&(g.mode===6?g.holder===i:!p.reload&&!p.guard))ball(hand.x,hand.y+.107,hand.z+.108,g.effect==='Giant balls'||g.mode===6);
 }
}
function label(str,x,y,size,ink='white'){
 hud.fillStyle=ink;hud.textAlign='center';hud.font='900 '+size+'px system-ui';hud.fillText(str,x,y);
}
function panel(x,y,w,h,fill){
 hud.fillStyle=fill;hud.beginPath();hud.roundRect(x,y,w,h,10);hud.fill();
}
export function draw(g,seat,t){
 const me=g.actors.find(p=>p.seat===seat),mark=target(g,me),batches=[oval,tube,shadow,ring];
 for(const mesh of batches)mesh.count=0;
 const plates=[];
 hud.clearRect(0,0,1100,650);
 g.actors.forEach((p,i)=>{
  if(p.out&&g.mode!==3&&g.mode!==7)return;
  player(p,i,p===me,p===mark,t,g);
  if(p.king){
   part(tube,0xffbe00,0,1.99,.15,.185,.115,.185);
   for(const x of [-.13,0,.13])sphere(0xffe342,x,2.08,.15,.048,.095,.048);
  }
  if(p.out&&g.mode===7){
   for(const y of [.35,.9,1.42])part(ring,0x5aeaff,0,y,0,.48,.48,.48);
  }
  if(g.holder===i||p.king){
   const pos=new V(p.x/40,2.95,p.z/40).project(camera);
   const x=(1+pos.x)*550,y=(1-pos.y)*325;
   panel(x-37,y-17,74,23,'#251636');label(p.king?'KING':'HOT',x,y,16,'#ffdc42');
  }

  const at=new V(p.x/40,2.09,p.z/40).project(camera);
  const x=(at.x+1)*550;let y=(1-at.y)*325;
  {
   const text=p===me?playerName:p.name,size=p.seat<0?13:15;
   hud.font='900 '+size+'px system-ui';
   const w=hud.measureText(text).width+14;
   while(y>84&&plates.some(q=>Math.abs(x-q.x)<(w+q.w)/2&&Math.abs(y-q.y)<23))y-=23;
   plates.push({x,y,w});
   panel(x-w/2,y-25,w,22,p===me?'#ffeb44':p.seat<0?'#142445be':'#142445');
   label(text,x,y-9,size,p===me?'#122241':'white');
  }
  if(p===mark)label('▼',x,y-24,22);
 });
 root.position.set(0,0,0);root.rotation.y=0;root.updateMatrix();
 for(const q of g.towers||[]){
  if(!q.hp)continue;
  const x=q.x/40,z=q.z/40;
  for(let j=0;j<q.hp;j++){
   part(tube,teams[q.team],x,.25+.5*j,z,.51,.48,.51);
   part(ring,white,x,.48+.5*j,z,.5,.5,.5);
  }
  const pos=new V(x,2,z).project(camera);
  label((q===mark?'▼ ':'')+'♥'.repeat(q.hp),550*(1+pos.x),325*(1-pos.y),19,'#fff');
 }
 for(const b of g.balls){
  ball(b.x/40,1.32+(b.to!=null?2*Math.sin(Math.PI*b.eta/1.6):0),b.z/40,g.effect==='Giant balls');
  part(shadow,0x381e25,b.x/40,.015,b.z/40,.22,.009,.18);
 }
 for(const mesh of batches){
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 crowd.update(t/1000,{actors:[{tags:g.score[0]+g.score[1]}],phase:g.phase});
 renderer.render(scene,camera);
 panel(312,6,476,60,'#0e1b32');
 for(let i=0;i<2;i++){
  const x=i?603:319;
  panel(x,12,178,48,i?'#dc4017':'#165ace');
  label((i?'BLAZE':'SURF')+'  '+tally(g,i),x+89,46,27);
 }
 label(!timed(g)?(g.mode===8?'BASES':'LEFT'):g.time?Math.ceil(g.time)+'s':'OT',550,44,24);
 panel(204,592,692,47,'#0d1b32ee');
 const pass=g.balls.find(b=>b.to===g.actors.indexOf(me));
 const waiting=['BACK IN '+Math.ceil(me.out),'OUT • Spectating your team',g.mode===2&&me.out?'BACK WHEN '+g.actors[me.by].name+' IS OUT':'',pass?(me.guard?'PASS SECURED':pass.eta<.8?'CATCH NOW!':'PASS INCOMING…'):'WAIT FOR A TEAMMATE TO PASS'][g.mode];
 if(g.mode){
  panel(12,12,211,40,'#0d1b32ee');label(modes[g.mode],118,40,20);
 }
 if(g.effect||g.mode===6){
  panel(800,12,286,43,'#10213cee');
  label(g.effect?g.effect+' · '+Math.ceil(g.change)+'s':'Fuse · '+g.fuse.toFixed(1)+'s',943,41,21,'#ffe971');
 }
 const hint=g.mode===7?'FROZEN • A teammate can tag you free':g.mode===8?'BACK IN '+Math.ceil(me.out):waiting||'OUT • Spectating your team';
 label(me.out?hint:g.mode===6?(g.actors[g.holder]===me?'THROW NOW!':'Hot ball • '+g.actors[g.holder].name):me.guard?'CATCHING!':(me.team?'BLAZE':'SURF')+'   /   '+me.kos+' KOs     •     '+(me.reload?'RELOAD '+me.reload.toFixed(1):'THROW READY')+'     •     '+(me.cool?'DEFENSE '+me.cool.toFixed(1):'CATCH / DASH READY'),550,623,21,'#fff3bd');
}
