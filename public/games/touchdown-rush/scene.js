import * as THREE from '../../vendor/three.module.js';
import {GOALPOST} from './kicking.js?v=placekicks1';
import {makeStadiumBowl,updateStadiumBowl} from './stadium.js?v=realvenue1';
import {makeSideline} from './sideline.js?v=sidelinedetail1';
import {makeField} from './field.js?v=realvenue1';
import {homeVenue} from './nfl-venues.js?v=realvenue1';
export const STADIUMS=[{name:'Sunday Field',tag:'SUNSHINE & GRASS',sky:0xb6d4e3,grass:0x3c8247,accent:0x284e74},{name:'Friday Lights',tag:'NIGHT GAME',sky:0x111c32,grass:0x286b49,accent:0x7c86b8},{name:'Harbor Stadium',tag:'BY THE WATER',sky:0xb7dce5,grass:0x41816d,accent:0x2c7789}];
export const UNIFORMS=[{name:'Royal Blue',color:0x3a80c2,css:'#3a80c2'},{name:'Crimson',color:0xc94f56,css:'#c94f56'},{name:'Gold',color:0xd3a244,css:'#d3a244'}];
function print(text,color='#f4f0de',bg=null,w=512,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=color;x.font='900 '+Math.round(h*.7)+'px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h*.54,w*.95);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map,transparent:!bg,side:THREE.DoubleSide,depthWrite:!!bg})}
export function makeStadium(index,teams=[{name:'Cowboys',color:0x003594},{name:'Chiefs',color:0xe31837}],homeIndex=0,rosters=[]){
 const root=new THREE.Group(),home=teams[homeIndex===1?1:0],venue=homeVenue(home);
 const cfg=venue?{...STADIUMS[index],turf:venue.turf}:STADIUMS[index];
 const mat=(color,metalness=0,roughness=.85)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const white=mat(0xf2f0d9),metal=mat(0xaab5bc,.7,.35),dark=mat(cfg.accent),yellow=mat(0xf4c551,.3,.35);
 const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;root.add(o);return o};
 const box=(x,y,z,w,h,d,m)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const ground=add(new THREE.PlaneGeometry(230,250),mat(!venue&&index===2?0x46777a:0x63715e),0,-.08,0);ground.rotation.x=-Math.PI/2;
 const field=makeField(cfg,home);root.add(field);
 for(const side of [-1,1]){const z=side*GOALPOST.z,h=GOALPOST.crossbar,w=GOALPOST.halfWidth;box(0,.03,z,53.3,.04,.2,white);const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,z+side*2),new THREE.Vector3(0,h*.65,z+side*2),new THREE.Vector3(0,h,z+side),new THREE.Vector3(0,h,z)]);add(new THREE.TubeGeometry(curve,24,.105,10,false),yellow,0,0,0);const bar=add(new THREE.CylinderGeometry(.075,.075,w*2,10),yellow,0,h,z);bar.rotation.z=Math.PI/2;for(const x of [-w,w])add(new THREE.CylinderGeometry(.075,.075,GOALPOST.uprightHeight,10),yellow,x,h+GOALPOST.uprightHeight/2,z);box(0,1,z+side*2,.6,2,.6,mat(cfg.accent));}
 const bowl=makeStadiumBowl(index,cfg,teams,homeIndex,venue),sidelines=makeSideline(teams,homeIndex,rosters);root.add(bowl,sidelines.group);
 // Low sideline yard placards, instead of traffic cones on every ten yards.
 for(const side of [-1,1])for(let z=-40;z<=40;z+=10){
  box(side*28.5,.28,z,.35,.55,1.05,mat(0xf07821));
  const label=add(new THREE.PlaneGeometry(.95,.48),print(z===0?'50':String(50-Math.abs(z)),'#171b19','#f28225',128,64),side*28.3,.32,z);label.rotation.y=side<0?Math.PI/2:-Math.PI/2;
 }
 const downMarker=new THREE.Group();downMarker.name='Live down marker';root.add(downMarker);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.3,8),mat(0xff7429));pole.position.y=1.15;downMarker.add(pole);
 const downFace=new THREE.Mesh(new THREE.BoxGeometry(.13,.65,.65),mat(0x17211d));downFace.position.y=2.25;downMarker.add(downFace);
 const downText=new THREE.Mesh(new THREE.PlaneGeometry(.52,.52),print('1','#ff8a3a','#111c17',128,128));downText.position.set(-.076,2.25,0);downText.rotation.y=-Math.PI/2;downMarker.add(downText);downMarker.position.set(28.1,0,30);
 // Silhouettes beyond the end stands establish the setting of each park.
 const skyline=new THREE.Group();skyline.name='Stadium surroundings';root.add(skyline);
 const architecture=index===1?[0x263849,0x33465b,0x263448]:index===2?[0x799699,0x8ba7a7,0x6b8890]:[0xb2b5a5,0x9dada2,0x8da995];
 const blocks=[],windows=[],city=venue?.urban??index===1;
 for(let i=0;i<(city?31:22);i++){
  const x=(i-(city?15:10.5))*8.8,z=-117-(i%4)*9.2;
  const height=city?13+(i*7%13)*2.6:index===2?5+(i*6%15)*1.6:5+(i*7%9)*1.1;
  blocks.push({x,y:height/2,z,w:5.7+i%4*.9,h:height,d:7.7+i%3,color:architecture[i%3]});
  if(index===1){
   for(let row=3;row<height-2;row+=3.4)for(const offset of [-1.9,0,1.9]){
    if((i+row+offset)%5<1)continue;
    windows.push({x:x+offset,y:row,z:z+3.87+i%3*.5,w:.93,h:1.06,d:.031,color:(row+i)%4<1?0xc9b989:0x8299b2});
   }
  }
 }
 for(const [data,m] of [[blocks,new THREE.MeshStandardMaterial({roughness:.89})],[windows,new THREE.MeshBasicMaterial({toneMapped:false})]]){
  if(!data.length){m.dispose();continue;}
  const many=new THREE.InstancedMesh(new THREE.BoxGeometry(),m,data.length),pose=new THREE.Object3D();
  data.forEach(({x,y,z,w,h,d,color},i)=>{pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();many.setMatrixAt(i,pose.matrix);many.setColorAt(i,new THREE.Color(color));});
  many.computeBoundingSphere();skyline.add(many);
 }
 if(venue?.structure==='ridge'){
  const heights=[19,27,21,33,43,34,49,31,43,55,42,34,42,28,34,17];
  const peaks=[],caps=[];
  for(let i=0;i<heights.length-1;i++){
   const x=-174+i*23,z=-153,h=heights[i],next=heights[i+1];
   peaks.push(x,0,z,x+23,0,z,x,h,z, x,h,z,x+23,0,z,x+23,next,z);
   if(h>40&&h>=next)caps.push(x-7,h-9,z+.04,x+11,h-9,z+.04,x,h,z+.04);
  }
  for(const [verts,color] of [[peaks,0x7890a0],[caps,0xe5e9eb]]){
   const geom=new THREE.BufferGeometry();
   geom.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geom.computeVertexNormals();
   const ridge=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide}));
   skyline.add(ridge);
  }
 }
 if(venue?.water||(!venue&&index===2)){
  const water=add(new THREE.PlaneGeometry(272,149),mat(0x467f95,.25,.34),0,-.061,-149);water.rotation.x=-Math.PI/2;
  const dock=mat(0x9d9b87),pilings=mat(0x596869),sail=new THREE.MeshStandardMaterial({color:0xeaece0,side:THREE.DoubleSide,roughness:.85});
  for(const x of venue?[]:[-79,-46,48,78]){
   box(x,.12,-122,2.8,.24,28,dock);
   for(const z of [-115,-125,-134])box(x,.36,z,.22,.72,.23,pilings);
   const boat=add(new THREE.SphereGeometry(1,10,6),white,x+3.7,.18,-127);boat.scale.set(1.1,.37,3.15);
   box(x+3.7,2.81,-127,.06,5.6,.06,metal);
   for(const side of [-1,1]){
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute([0,.65,0,0,5.8,0,0,.65,side*2.65],3));geom.computeVertexNormals();
    add(geom,sail,x+3.7,0,-127);
   }
  }
 }
 root.userData={bowl,field,sidelines,downMarker,downText,downValue:1,homeIndex,venue};updateStadiumBowl(bowl,0);return root;
}
export function animateStadium(root,time,game,reducedMotion=false){
 updateStadiumBowl(root?.userData.bowl,time,game,reducedMotion);if(!root||!game)return;const d=root.userData;d.sidelines.update(time,game,reducedMotion);d.downMarker.position.z=Math.max(-50,Math.min(50,game.line));
 if(d.downValue!==game.down){d.downText.material.map.dispose();d.downText.material.dispose();d.downText.material=print(String(game.down),'#ff8a3a','#111c17',128,128);d.downValue=game.down;}
}
export {makePlayer,animatePlayer,celebrationJoints,playerEnvironment} from './players.js?v=divingplays1';
export function makeBall(){
 const g=new THREE.Group(),leather=new THREE.MeshStandardMaterial({color:0x814323,roughness:.88}),white=new THREE.MeshStandardMaterial({color:0xf3ecdc,roughness:.8}),dark=new THREE.MeshStandardMaterial({color:0x422416,roughness:.95});
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#888888';ctx.fillRect(0,0,128,128);for(let y=0;y<128;y+=4)for(let x=0;x<128;x+=4){ctx.fillStyle='#bbbbbb';ctx.beginPath();ctx.arc(x+(y%8?2:0),y,1.4,0,Math.PI*2);ctx.fill();}const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.NoColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(3,3);leather.bumpMap=map;leather.bumpScale=.006;}
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.22,32,20),leather);ball.scale.set(1,1,1.75);g.add(ball);
 for(const phi of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const points=[];for(let i=0;i<=32;i++){const a=.06+i/32*(Math.PI-.12);points.push(new THREE.Vector3(Math.cos(phi)*Math.sin(a)*.221,Math.sin(phi)*Math.sin(a)*.221,Math.cos(a)*.386));}g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.0025,5,false),dark));}
 for(let i=0;i<8;i++){const lace=new THREE.Mesh(new THREE.BoxGeometry(.11,.013,.013),white);lace.position.set(0,.223,(i-3.5)*.031);g.add(lace);}const seam=new THREE.Mesh(new THREE.BoxGeometry(.016,.014,.27),white);seam.position.y=.224;g.add(seam);g.scale.setScalar(.41);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
export function dispose(root){root.userData.disposed=true;const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{o.userData.disposed=true;if(o.isInstancedMesh)o.dispose();if(o.geometry)gs.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ms.add(m);for(const key of ['map','bumpMap','normalMap','roughnessMap'])if(m[key])ts.add(m[key])}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>{t.userData.disposed=true;t.dispose()})}
