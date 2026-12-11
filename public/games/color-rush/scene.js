import * as THREE from '../../vendor/three.module.js';
import {COLORS,SIZE,TILE,EDGE,cellCenter} from './rules.js';
export const ARENAS=[{name:'Prism Plaza',tag:'SUNNY & BRIGHT',sky:0xc1dddf,accent:0x42cdae},{name:'Neon Night',tag:'AFTER DARK',sky:0x111e36,accent:0x9481ff},{name:'Skyline Deck',tag:'ABOVE THE CLOUDS',sky:0xc5ddf2,accent:0xffb96c}];
export const AVATARS=[{name:'Mint',hex:'#48cfad'},{name:'Coral',hex:'#ff8d76'},{name:'Violet',hex:'#b392f4'},{name:'Gold',hex:'#f8c55e'}];
export function textMaterial(text,fg='#f6f3ea',bg='#172033'){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,256);ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 120px Arial';ctx.fillText(text,512,135,970);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide})}
export function makeTileMaterials(){return COLORS.map(c=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle=c.hex;ctx.fillRect(0,0,256,256);ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=5;ctx.strokeRect(8,8,240,240);ctx.fillStyle='rgba(255,255,255,.72)';ctx.font='bold 110px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.symbol,128,133);ctx.fillStyle='rgba(23,32,51,.15)';for(const [x,y]of [[20,20],[236,20],[20,236],[236,236]]){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill()}const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return{top:new THREE.MeshStandardMaterial({map,roughness:.5,metalness:.05}),side:new THREE.MeshStandardMaterial({color:c.hex,roughness:.6,metalness:.2})}})}
export function makeArena(index,tileMaterials){
 const root=new THREE.Group(),config=ARENAS[index],tiles=[];
 const dark=new THREE.MeshStandardMaterial({color:0x253747,roughness:.66,metalness:.3}),white=new THREE.MeshStandardMaterial({color:0xe4e6df,roughness:.75}),silver=new THREE.MeshStandardMaterial({color:0x9aaab0,metalness:.6,roughness:.35}),accent=new THREE.MeshStandardMaterial({color:config.accent,emissive:config.accent,emissiveIntensity:.6});
 const mesh=(g,m,x,y,z,parent=root)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
 const box=(x,y,z,w,h,d,m=dark,parent=root)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,parent);
 for(let i=0;i<SIZE*SIZE;i++){const p=cellCenter(i),group=new THREE.Group();group.position.set(p.x,0,p.z);root.add(group);const base=box(0,-.14,0,TILE-.06,.28,TILE-.06,tileMaterials[0].side,group),top=mesh(new THREE.PlaneGeometry(TILE-.08,TILE-.08),tileMaterials[0].top,0,.006,0,group);top.rotation.x=-Math.PI/2;group.userData={base,top,index:i};tiles.push(group)}
 // Open space below the tiles lets falling players actually drop out of the arena.
 for(const side of [-1,1]){box(side*(EDGE+.5),-.28,0,.65,.45,EDGE*2+1.7);box(0,-.28,side*(EDGE+.5),EDGE*2+1.7,.45,.65);box(side*(EDGE+.5),-.01,0,.08,.035,EDGE*2+1.6,accent);box(0,-.01,side*(EDGE+.5),EDGE*2+1.6,.035,.08,accent)}
 for(const x of [-10,10])for(const z of [-10,10]){box(x,2.8,z,.25,6,.25,silver);box(x,5.8,z,.65,.2,.65,accent)}
 for(const side of [-1,1]){box(side*13,-.8,0,3,.5,24,white);box(side*14.3,2.1,0,.25,5.3,.25,silver);box(side*13,4.9,0,3,.18,24,dark);for(let z=-10;z<=10;z+=2){box(side*13,0,z,1.8,.3,1.1,index===1?accent:white);box(side*13.6,.6,z,.2,1.2,1.1,dark)}}
 // Scoreboards face into the plaza and announce the same target as the HUD.
 const boards=[];for(const side of [-1]){box(0,5.4,side*13,9,3.3,.4,dark);const board=mesh(new THREE.PlaneGeometry(8.5,2.8),textMaterial('COLOR RUSH'),0,5.4,side*12.76);if(side===1)board.rotation.y=Math.PI;boards.push(board);for(const x of [-4,4])box(x,1.4,side*13,.18,5,.18,silver)}
 const backWall=box(0,-14,0,80,.5,80,new THREE.MeshStandardMaterial({color:index===1?0x101a2c:0x9dbfc0,roughness:1}));
 if(index===0){for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=26+(i%3)*5,x=Math.cos(a)*r,z=Math.sin(a)*r;const g=new THREE.Group();g.position.set(x,-5,z);g.rotation.y=-a;root.add(g);const h=9+i%4*3;box(0,h/2,0,5,h,5,white,g);for(let y=2;y<h;y+=2.2)box(0,y,2.53,3.8,.9,.05,index===0?silver:accent,g);box(0,h+.15,0,5.4,.3,5.4,accent,g)}const ring=mesh(new THREE.TorusGeometry(22,.12,8,100),accent,0,-6,0);ring.rotation.x=Math.PI/2;}
 if(index===1){for(let i=0;i<28;i++){const a=i/28*Math.PI*2,r=29+(i%3)*6,h=9+i%7*3,x=Math.cos(a)*r,z=Math.sin(a)*r;box(x,h/2-5,z,5,h,6,dark);for(let y=0;y<h-3;y+=2.4)for(const dx of [-1,1])box(x+dx,y,z+3.04,.6,.75,.02,accent)}const star=[];for(let i=0;i<170;i++){const a=i*2.3999,r=65+(i%7)*4;star.push(Math.cos(a)*r,20+i%31,Math.sin(a)*r)}root.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(star,3)),new THREE.PointsMaterial({color:0xd6e3ff,size:.12})))}
 if(index===2){const cloudMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.8});for(let i=0;i<27;i++){const a=i*2.3999,r=28+i%5*7;const cloud=mesh(new THREE.SphereGeometry(4+i%4,16,10),cloudMat,Math.cos(a)*r,-9+i%3,Math.sin(a)*r);cloud.scale.set(2.1,.34,1.1)}for(let i=0;i<18;i++){const a=i/18*Math.PI*2,h=15+i%5*7;box(Math.cos(a)*60,h/2-40,Math.sin(a)*60,8,h,8,silver)}}
 // Batch repeated architecture; tiles stay separate so they can change color and fall.
 root.updateMatrixWorld(true);const batches=new Map();root.traverse(o=>{if(o.isMesh&&o.geometry.type==='BoxGeometry'&&!tiles.includes(o.parent)){if(!batches.has(o.material.uuid))batches.set(o.material.uuid,[]);batches.get(o.material.uuid).push(o)}});
 for(const group of batches.values())if(group.length>4){const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),group[0].material,group.length);batch.castShadow=true;batch.receiveShadow=true;group.forEach((o,i)=>{const p=o.geometry.parameters;batch.setMatrixAt(i,o.matrixWorld.clone().multiply(new THREE.Matrix4().makeScale(p.width,p.height,p.depth)));o.parent.remove(o);o.geometry.dispose()});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch)}
 root.userData={tiles,boards};return root;
}
export function makeAvatar(color){
 const root=new THREE.Group(),rig=new THREE.Group(),headRig=new THREE.Group();
 root.add(rig);rig.rotation.y=Math.PI;rig.add(headRig);headRig.position.y=1.53;
 const paint=new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.15});
 const dark=new THREE.MeshStandardMaterial({color:0x233446,roughness:.62});
 const white=new THREE.MeshStandardMaterial({color:0xf2f0e6,roughness:.45});
 const skin=new THREE.MeshStandardMaterial({color:0xf2cba7,roughness:.84});
 const add=(g,m,x,y,z,parent=rig)=>{const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh};
 add(new THREE.BoxGeometry(.57,.62,.34),paint,0,.95,0);
 add(new THREE.BoxGeometry(.35,.26,.12),white,0,1.02,.19);
 add(new THREE.BoxGeometry(.2,.03,.015),dark,0,1.03,.26);
 add(new THREE.SphereGeometry(.255,20,14),skin,0,0,0,headRig).scale.y=1.08;
 add(new THREE.SphereGeometry(.26,20,12,0,Math.PI*2,0,Math.PI*.48),white,0,.03,0,headRig);
 add(new THREE.SphereGeometry(.26,20,10,Math.PI*1.22,Math.PI*.56,Math.PI*.35,Math.PI*.26),dark,0,0,0,headRig).rotation.y=Math.PI;
 const arms=[],elbows=[],hands=[],legs=[];
 for(const side of [-1,1]){
  const arm=new THREE.Group(),elbow=new THREE.Group(),leg=new THREE.Group();
  arm.position.set(side*.39,1.13,0);elbow.position.y=-.23;leg.position.set(side*.155,.65,0);
  rig.add(arm,leg);arm.add(elbow);
  add(new THREE.CapsuleGeometry(.09,.17,5,10),paint,0,-.087,0,arm);
  add(new THREE.CapsuleGeometry(.083,.074,5,10),paint,0,-.061,0,elbow);
  hands.push(add(new THREE.SphereGeometry(.10,12,8),skin,0,-.165,0,elbow));
  add(new THREE.CapsuleGeometry(.105,.25,5,10),dark,0,-.2,0,leg);
  add(new THREE.BoxGeometry(.23,.14,.36),white,0,-.54,.065,leg);
  arms.push(arm);elbows.push(elbow);legs.push(leg);
 }
 const shadow=add(new THREE.CircleGeometry(.45,20),new THREE.MeshBasicMaterial({color:0x172033,transparent:true,opacity:.16,depthWrite:false}),0,.012,0,root);
 shadow.rotation.x=-Math.PI/2;
 root.userData={rig,headRig,arms,elbows,hands,legs,shadow,emoteSkin:'#f2cba7',emoteForearmLength:.2};
 return root;
}
export function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ms.add(m);if(m.map)ts.add(m.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}
