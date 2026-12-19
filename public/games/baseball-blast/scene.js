import * as THREE from '../../vendor/three.module.js';
import {avatarSlot} from '../../avatar/world-avatar.js?v=playavatar1';
import {makeBallpark} from './ballpark.js?v=ballpark1';
import {rng} from './rules.js';
export const STADIUMS=[{name:'Sandlot Field',tag:'AFTERNOON SUN',unlock:0,sky:0xb7d3e1,grass:0x5b904f,trim:0x3c6d4b},{name:'Harbor Park',tag:'BY THE WATER',unlock:1,sky:0xb3d9e4,grass:0x549575,trim:0x2d677c},{name:'Neon Stadium',tag:'UNDER THE LIGHTS',unlock:3,sky:0x142139,grass:0x3f7953,trim:0x38679b}];
function fieldTexture(kind){
 const canvas=Object.assign(document.createElement('canvas'),{width:256,height:256}),g=canvas.getContext('2d'),random=rng(5816);
 g.fillStyle=kind==='grass'?'#c2c9b4':'#cbb9a5';g.fillRect(0,0,256,256);
 for(let i=0;i<7200;i++){
  const x=random()*256,y=random()*256,w=.4+random()*1.5;
  g.fillStyle=random()<.53?'#38442e24':'#fff7de42';
  g.fillRect(x,y,w,kind==='grass'?.9+random()*3:w);
 }
 for(let i=0;i<36;i++){
  const x=random()*256,y=random()*256,r=6+random()*14;
  const haze=g.createRadialGradient(x,y,0,x,y,r);
  haze.addColorStop(0,i%2?'#53473822':'#fff3cf36');haze.addColorStop(1,'#00000000');
  g.fillStyle=haze;g.fillRect(x-r,y-r,2*r,2*r);
 }
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 return map;
}
function fieldStrip(inner,outer,mat,y=.005){
 const p=[],ids=[],uvs=[],segments=80;
 for(let i=0;i<=segments;i++){
  const a=-Math.PI/4+i/segments*Math.PI/2;
  for(const r of [inner,outer]){
   const x=Math.sin(a)*r,z=-Math.cos(a)*r;
   p.push(x,y,z);uvs.push(x/6,z/6);
  }
 }
 for(let i=0;i<segments;i++){const n=i*2;ids.push(n,n+2,n+1,n+1,n+2,n+3);}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 g.setIndex(ids);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;
 return mesh;
}

export function makeStadium(index){
 const cfg=STADIUMS[index],root=new THREE.Group();
 const mat=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const turf=fieldTexture('grass'),clay=fieldTexture('dirt');
 const dirt=mat(0xb78658),white=mat(0xeee7d5),dark=mat(cfg.trim),silver=mat(0x98a8a8,.4,.65),grass=mat(cfg.grass);
 dirt.map=clay;grass.map=turf;
 const add=(g,m,x=0,y=0,z=0,parent=root)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
 const box=(x,y,z,w,h,d,m,parent=root)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,parent);
 const ground=add(index===1?new THREE.CircleGeometry(120,128):new THREE.PlaneGeometry(430,430),mat(index===2?0x253b35:0x7b9b6c),0,-.06,index===1?-20:-95);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 const stripeMaterials=[.91,1.19].map(tone=>{
  const m=mat(new THREE.Color(cfg.grass).multiplyScalar(tone));m.map=turf;return m;
 });
 for(let r=0;r<99;r+=8)root.add(fieldStrip(r,Math.min(99,r+8),stripeMaterials[Math.floor(r/8)%2]));
 const track=mat(index===2?0x9f795f:0xa57a58);track.map=clay;
 root.add(fieldStrip(99,105,track,.011));
 const infield=add(new THREE.CircleGeometry(28,64),dirt,0,.016,-19.4);infield.rotation.x=-Math.PI/2;infield.castShadow=false;
 const diamond=box(0,.02,-19.4,26.3,.025,26.3,grass);diamond.rotation.y=Math.PI/4;diamond.castShadow=false;
 const strip=(x1,z1,x2,z2,w=.11,color=white,y=.045)=>{const m=box((x1+x2)/2,y,(z1+z2)/2,w,.024,Math.hypot(x2-x1,z2-z1),color);m.rotation.y=Math.atan2(x2-x1,z2-z1);return m};
 for(const side of [-1,1]){strip(0,0,side*74.25,-74.25);strip(0,0,side*19.4,-19.4,1.55,dirt,.025);strip(side*19.4,-19.4,0,-38.8,1.55,dirt,.025)}
 for(const [x,z]of [[19.4,-19.4],[0,-38.8],[-19.4,-19.4]]){const base=box(x,.105,z,.65,.13,.65,white);base.rotation.y=Math.PI/4}
 const homeGeo=new THREE.BufferGeometry();homeGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.3,.056,-.3,.3,.056,-.3,.3,.056,.06,0,.056,.36,-.3,.056,.06],3));homeGeo.setIndex([0,2,1,0,3,2,0,4,3]);homeGeo.computeVertexNormals();add(homeGeo,white);
 add(new THREE.CylinderGeometry(2.2,2.8,.28,40),dirt,0,.16,-18.44);box(0,.31,-18.44,.65,.045,.17,white);
 for(const side of [-1,1]){const x=side*1.15;strip(x-.6,-1,x+.6,-1);strip(x-.6,1,x+.6,1);strip(x-.6,-1,x-.6,1);strip(x+.6,-1,x+.6,1);const circle=add(new THREE.RingGeometry(1.2,1.25,40),white,side*7,.027,3);circle.rotation.x=-Math.PI/2}
 const ballpark=makeBallpark(root,index,cfg.name);
 if(index===0){
  const random=rng(48219),bark=mat(0x776755),roofs=[mat(0x625450),mat(0x756a62),mat(0x8c6a53)];
  const foliage=[mat(0x57784c),mat(0x688354),mat(0x748856)],siding=[mat(0xc8b593),mat(0xa68b70),mat(0xb5ad93)];
  const window=mat(0x526158),roofGeo=new THREE.ConeGeometry(6.4,2.55,4),leafGeo=new THREE.IcosahedronGeometry(1,2);
  for(let i=0;i<17;i++){
   const a=(i/16-.5)*Math.PI*.94,r=145+random()*9,x=Math.sin(a)*r,z=-Math.cos(a)*r,h=5.1+random()*2.0;
   box(x,h*.50,z,9,h,8,siding[i%3]);
   const roof=add(roofGeo,roofs[i%3],x,h+1.12,z);roof.rotation.y=Math.PI/4;
   box(x-.7,h+1.4,z-.93,.69,1.6,.73,roofs[i%3]);
   for(const dx of [-2.60,0,2.60]){
    box(x+dx,h*.69,z+4.024,1.19,1.08,.060,white);
    box(x+dx,h*.69,z+4.061,.94,.87,.05,window);
   }
   const tx=x+5.9+random()*5,tz=z+random()*8-4,th=5+random()*4;
   add(new THREE.CylinderGeometry(.22,.49,th,9),bark,tx,th*.48,tz);
   for(let cluster=0;cluster<7;cluster++){
    const angle=cluster*2.39996,w=1.46+random()*1.33,radius=1.23+random()*1.24;
    const crown=add(leafGeo,foliage[cluster%3],tx+Math.sin(angle)*radius,th+random()*2+.38,tz+Math.cos(angle)*radius);
    crown.scale.set(w,w*.84+random()*.69,w*.93);
    crown.rotation.y=angle;
   }
  }
 }
 if(index===1){const water=add(new THREE.PlaneGeometry(410,350),mat(0x5eafbd,.26,.3),0,-.25,-105);water.rotation.x=-Math.PI/2;add(new THREE.CylinderGeometry(3,5,34,24),white,-109,16,-134);add(new THREE.CylinderGeometry(3.1,3.1,4,24),mat(0xc46545),-109,18,-134);add(new THREE.ConeGeometry(4,4,24),dark,-109,35,-134);for(let i=0;i<5;i++){box(-75+i*34,.7,-161,18,1.4,5,white);box(-75+i*34,3.2,-162,5,4,3,dark);box(-75+i*34,7,-162,.12,10,.12,silver)}for(let i=0;i<9;i++)box(109+i%2*13,4+i%3,-140-i*9,12,8+i%3*2,10,white)}
 if(index===2){const tower=mat(0x283c54),window=mat(0xa1c2e6,.2,.4);window.emissive=new THREE.Color(0x78a9d6);window.emissiveIntensity=.6;for(let i=0;i<22;i++){const a=(i/21-.5)*Math.PI*.92,r=154,x=Math.sin(a)*r,z=-Math.cos(a)*r,h=18+i%7*8;box(x,h/2,z,9,h,10,tower);for(let y=3;y<h-1;y+=4)for(const dx of [-2,0,2])box(x+dx,y,z+5.05,1.1,1.8,.04,window)}const pts=[];for(let i=0;i<120;i++){const a=i*2.39996;pts.push(Math.cos(a)*170,45+i%40,Math.sin(a)*170-70)}root.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pts,3)),new THREE.PointsMaterial({color:0xd6e6f2,size:.17})))}
 root.updateMatrixWorld(true);const batches=new Map();root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.type==='BoxGeometry'){if(!batches.has(o.material.uuid))batches.set(o.material.uuid,[]);batches.get(o.material.uuid).push(o)}});for(const group of batches.values())if(group.length>=5){const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),group[0].material,group.length);batch.castShadow=true;batch.receiveShadow=true;group.forEach((o,i)=>{const p=o.geometry.parameters;batch.setMatrixAt(i,o.matrixWorld.clone().multiply(new THREE.Matrix4().makeScale(p.width,p.height,p.depth)));o.parent.remove(o);o.geometry.dispose()});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch)}
 root.userData={ballpark};return root;
}
export function makePlayer(color,role='fielder'){
 const root=new THREE.Group(),blue=new THREE.MeshStandardMaterial({color,roughness:.6}),white=new THREE.MeshStandardMaterial({color:0xe7e2d4,roughness:.8}),skin=new THREE.MeshStandardMaterial({color:0xe3b993,roughness:.88}),dark=new THREE.MeshStandardMaterial({color:0x283b43,roughness:.75}),leather=new THREE.MeshStandardMaterial({color:0xa47746,roughness:.8});
 const mesh=(g,m,x,y,z,parent=root)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o};const box=(x,y,z,w,h,d,m,parent=root)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,parent);
 box(0,1.1,0,.58,.67,.36,white);for(const x of [-.21,-.07,.07,.21])box(x,1.1,-.185,.012,.65,.008,blue);box(0,.8,0,.6,.09,.38,dark);box(0,1.39,0,.6,.11,.4,blue);
 const head=new THREE.Group();root.add(head);
 mesh(new THREE.SphereGeometry(.23,20,14),skin,0,1.73,0,head).scale.y=1.08;
 mesh(new THREE.SphereGeometry(.241,20,12,0,Math.PI*2,0,Math.PI*.48),blue,0,1.77,0,head);
 box(0,1.78,-.21,.33,.035,.22,blue,head);
 for(const x of [-.075,.075])mesh(new THREE.SphereGeometry(.018,8,6),dark,x,1.74,-.224,head);
 const avatar=avatarSlot(head,{scale:.77,y:1.73-1.95*.77,turn:Math.PI,headOnly:true});
 const arms=[],legs=[];for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.38,1.32,0);root.add(arm);mesh(new THREE.CapsuleGeometry(.09,.25,5,10),blue,0,-.14,0,arm);mesh(new THREE.CapsuleGeometry(.075,.2,5,10),skin,0,-.34,0,arm);mesh(new THREE.SphereGeometry(.08,10,8),skin,0,-.5,0,arm);arms.push(arm);const leg=new THREE.Group();leg.position.set(side*.17,.78,0);root.add(leg);mesh(new THREE.CapsuleGeometry(.11,.35,5,10),white,0,-.24,0,leg);box(0,-.58,0,.23,.17,.36,dark,leg);legs.push(leg)}
 const glove=mesh(new THREE.SphereGeometry(.17,14,10),leather,-.38,.8,-.08);glove.scale.set(.8,1.2,.5);const seams=mesh(new THREE.TorusGeometry(.11,.009,5,14),dark,-.38,.8,-.17);seams.scale.y=1.2;
 const batPivot=new THREE.Group();batPivot.position.set(.28,1.2,-.1);root.add(batPivot);const bat=mesh(new THREE.CylinderGeometry(.075,.035,1.08,16),leather,.15,.55,.18,batPivot);bat.rotation.x=.45;const grip=mesh(new THREE.CylinderGeometry(.039,.039,.27,12),dark,.15,.1,0,batPivot);grip.rotation.x=.45;batPivot.rotation.z=-.7;batPivot.visible=role==='batter';if(role==='batter'){arms[1].rotation.x=-.7;arms[0].rotation.x=-.5;glove.visible=false;seams.visible=false}root.userData={arms,legs,batPivot,teamMaterial:blue,setLook:avatar.setLook};return root;
}
export function makeBall(){const root=new THREE.Group(),ball=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),new THREE.MeshStandardMaterial({color:0xfffae9,roughness:.6,emissive:0xeee5c5,emissiveIntensity:.18}));root.add(ball);const red=new THREE.MeshStandardMaterial({color:0xc94c3e});for(const side of [-1,1]){const points=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*2;points.push(new THREE.Vector3(side*.09+Math.sin(a*2)*.025,Math.cos(a)*.139,Math.sin(a)*.139))}const seam=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),64,.007,5,true),red);root.add(seam)}return root}
export function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.isInstancedMesh)o.dispose();for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ms.add(m);if(m.map)ts.add(m.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}
