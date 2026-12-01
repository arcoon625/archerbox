import * as THREE from '../../vendor/three.module.js';
import {coveredVenue} from './nfl-venues.js?v=realvenue1';
import {hangingRibbon,venueSigns} from './stadium-displays.js?v=realvenue1';

const Z_AXIS=new THREE.Vector3(0,0,1);
const meter=(color,metalness=.17)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.73});

function canopy(root,name,rx,rz,surface,material,{ellipse=false,nx=20,nz=24}={}){
 const positions=[],indices=[];
 for(let row=0;row<=nz;row++){
  const v=row/nz*2-1,span=ellipse?Math.sqrt(Math.max(.002,1-v*v)):1;
  for(let col=0;col<=nx;col++){
   const u=(col/nx*2-1)*span;
   positions.push(rx*u,surface(u,v),rz*v);
   if(row<nz&&col<nx){const i=row*(nx+1)+col;indices.push(i,i+nx+1,i+1,i+1,i+nx+1,i+nx+2);}
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);
 geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,material);mesh.name=name;root.add(mesh);
}

function span(box,material,start,end,width,depth=width){
 const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),delta=b.clone().sub(a);
 const rotation=new THREE.Quaternion().setFromUnitVectors(Z_AXIS,delta.clone().normalize());
 const mid=a.add(b).multiplyScalar(.5);
 box(material,mid.x,mid.y,mid.z,width,depth,delta.length()*1.012,rotation);
}

function roofShape(structure){
 switch(structure){
  case 'dallas': return {name:'Twin roof arches',rx:92,rz:112,y:(x,z)=>32+17*(1-z*z)+6*(1-x*x)};
  case 'petals': return {name:'Eight-petal roof',rx:96,rz:114,ellipse:true,y:(x,z)=>36+22*(1-(x*x+z*z)*.63)+2*Math.cos(8*Math.atan2(z,x))*Math.min(1,Math.hypot(x,z)*2)};
  case 'sofi': return {name:'Translucent SoFi canopy',rx:103,rz:113,ellipse:true,y:(x,z)=>36+17*(1-.7*z*z-.45*x*x)};
  case 'allegiant': return {name:'Dark Allegiant canopy',rx:95,rz:112,ellipse:true,y:(x,z)=>35+18*(1-.66*z*z-.69*x*x)};
  case 'asymmetric': return {name:'Angular glass roof',rx:90,rz:110,y:(x,z)=>34+29*(1-Math.abs(x+.26)*.78)-8*Math.abs(z)};
  case 'gable': return {name:'Gabled roof',rx:88,rz:109,y:(x)=>33+30*(1-Math.abs(x))};
  case 'warehouse': return {name:'Steel warehouse roof',rx:91,rz:113,y:(x)=>37+12*(1-Math.abs(x))};
  case 'round': return {name:'Circular Superdome roof',rx:104,rz:122,ellipse:true,y:(x,z)=>34+23*(1-.82*(x*x+z*z))};
  default: return {name:'Retractable steel roof',rx:92,rz:109,y:(x,z)=>33+19*(1-x*x)+4*(1-z*z)};
 }
}

function buildRoof(root,venue,box,materials){
 const type=venue.structure,{name,rx,rz,y,ellipse=false}=roofShape(type);
 const {trim,frame,glass,lit,brick}=materials;
 const dark=type==='allegiant';
 const panels=meter(dark?0x59646e:type==='asymmetric'?0xc1d7e4:0xb3c6d8,.02);
 panels.side=THREE.DoubleSide;panels.emissive.setHex(dark?0x141919:0x476078);panels.emissiveIntensity=dark?.17:.37;
 if(type==='sofi'){panels.transparent=true;panels.opacity=.78;panels.depthWrite=false;}
 canopy(root,name,rx,rz,y,panels,{ellipse});
 const roofPoint=(x,z)=>[x*rx,y(x,z)-.52,z*rz];
 const lengthwise=type==='dallas'||type==='allegiant'||type==='sofi';
 for(const one of lengthwise?[-.77,-.43,-.31,.31,.43,.77]:[-.78,-.56,-.33,0,.33,.56,.78]){
  const limit=ellipse?Math.sqrt(1-one*one)*.99:1;
  for(let i=0;i<18;i++){
   const a=limit*(i/9-1),b=limit*((i+1)/9-1);
   span(box,frame,roofPoint(one,a),roofPoint(one,b),type==='dallas'&&Math.abs(one)===.31?.96:.46,.70);
  }
 }
 for(let j=-7;j<=7;j++){
  const v=j/7*.87,limit=ellipse?Math.sqrt(1-v*v)*.98:1;
  const sections=12;
  for(let i=0;i<sections;i++){
   const a=limit*(i/sections*2-1),b=limit*((i+1)/sections*2-1);
   span(box,trim,roofPoint(a,v),roofPoint(b,v),.34,.37);
  }
  for(const x of [-.62,-.38,.38,.62])if(Math.abs(x)<limit){
   const p=roofPoint(x,v);box(lit,p[0],p[1]-.48,p[2],4.7,.20,.46);
  }
 }
 if(type==='sofi')return;
 // Close the upper seating bowl with suites and clerestory windows.
 for(const side of [-1,1]){
  for(let z=-84;z<=84;z+=12){
   const sideX=ellipse?Math.min(73,rx*Math.sqrt(1-((Math.abs(z)+6)/rz)**2)*.98):73;
   const top=y(sideX/rx,z/rz),height=Math.max(7.5,top-26);
   box(type==='warehouse'?brick:glass,side*sideX,26+height/2,z,.35,height,11.96);
   box(frame,side*(sideX-.26),26+height/2,z-5.97,.5,height,.32);
   box(trim,side*(sideX-.3),26+height*.51,z,.55,.23,12.05);
   box(frame,side*(sideX-.18),23.4,z,1.72,5.1,12.02);
   for(const dz of [-4,-.05,3.9]){
    box(glass,side*(sideX-1.08),23.89,z+dz,.19,2.85,3.68);
    box(lit,side*(sideX-1.18),25.46,z+dz,.10,.08,2.85);
   }
  }
 }
 const endZ=type==='allegiant'?96:103;
 const masonry=type==='gable'||type==='warehouse';
 for(const side of [-1,1]){
  const wallZ=side*endZ;
  const extent=ellipse?40:72;
  for(let x=-extent;x<=extent;x+=8){
   const top=y(x/rx,wallZ/rz)-.4,h=Math.max(9,top-17);
   box(masonry?brick:glass,x,17+h/2,wallZ,7.92,h,.30);
   box(frame,x-3.98,17+h/2,wallZ-.24*side,.28,h,.33);
   if(masonry){
    for(let row=0;row<3;row++)box(glass,x,20.7+row*h*.29,wallZ-.28*side,4.8,.21*h,.31);
   }else{
    for(let row=1;row<=3;row++)box(trim,x,17+row*h/4,wallZ-.33*side,8.01,.16,.39);
   }
  }
 }
}

function buildOpenStadium(root,venue,box,materials){
 const type=venue.structure,{trim,frame,glass,lit,brick}=materials;
 const horizontalRoof=(x,z,w,d,y=28)=>box(trim,x,y,z,w,.63,d);
 if(['hardrock','canopy','seattle','wing'].includes(type)){
  for(const side of [-1,1]){
   if(type==='seattle'||type==='wing'){
    const steep=type==='seattle',rx=steep?21:15;
    const meshRoot=new THREE.Group();meshRoot.position.x=side*(steep?55:61);
    const skin=meter(0xe0e7e5);skin.side=THREE.DoubleSide;
    const y=(u,v)=>25+(steep?11:5)*(1-v*v)-side*3*u;
    canopy(meshRoot,steep?'Lumen sideline arch':'Angled sideline roof',rx,66,y,skin,{nx:4});
    root.add(meshRoot);
    for(let i=-6;i<6;i++){
     const x=meshRoot.position.x-side*(rx-.3),v=i/6,next=(i+1)/6;
     span(box,frame,[x,y(-side,v)-.25,v*66],[x,y(-side,next)-.25,next*66],.52,.75);
    }
   }else{
    horizontalRoof(side*58,0,type==='hardrock'?37:25,133,30);
    horizontalRoof(0,side*80,type==='hardrock'?128:105,20,30);
    for(const z of [-59,59])box(frame,side*70,16,z,2.2,32,2.2);
    for(const z of [-45,-15,15,45])box(lit,side*47,29.59,z,3.5,.21,6.5);
   }
  }
 }
 if(type==='seattle'){
  // The visibly steep north-end seating tower peeks above the bowl.
  for(let j=0;j<9;j++)box(frame,0,21+j*.67,-93-j*.59,35.2,.74,.72);
  box(frame,0,28.35,-97,36.2,3.25,.75);
 }
 if(type==='suites'){
  box(brick,63,28,0,13,26,132);
  for(let floor=0;floor<6;floor++){
   const y=18+3.95*floor;
   box(glass,56.2,y,0,.48,2.6,128);
   box(trim,55.8,y-1.49,0,1.29,.35,132);
   for(let z=-61;z<64;z+=5.1)box(frame,55.75,y,z,.20,2.9,.18);
  }
  box(trim,62,41.3,0,17.5,.65,133);
 }
 if(type==='atrium'||type==='columns'||type==='lighthouse'){
  const center=type==='lighthouse'?30:0,w=type==='columns'?118:type==='atrium'?85:35,z=-105,h=type==='columns'?25:31;
  box(type==='columns'?trim:brick,center,h/2,z,w,h,9);
  box(trim,center,h,z+2,w+2.4,.64,7.8);
  for(let dx=-w/2+4;dx<w/2;dx+=5.8){
   box(type==='columns'?frame:glass,center+dx,h*.65,z+4.56,4.7,h*.42,.43);
   box(trim,center+dx-2.8,h*.65,z+4.98,type==='columns'?1.7:.3,h*.45,.65);
  }
  if(type==='lighthouse'){
   const tower=new THREE.Mesh(new THREE.CylinderGeometry(2,3.8,29,14),trim);
   tower.name='Gillette Stadium lighthouse';tower.position.set(34,24,-90);root.add(tower);
   box(glass,34,39.5,-90,4.05,3.3,4.05);box(lit,34,41.2,-90,3.55,.54,3.55);box(frame,34,41.7,-90,4.50,.39,4.50);
  }
 }
 if(['corners','metlife','decks','split','city','arrowhead','ridge','river'].includes(type)){
  const corners=['corners','metlife','city'].includes(type);
  const tall=type==='arrowhead'||type==='ridge'?28:type==='river'?23:26;
  for(const side of [-1,1]){
   if(corners||type==='decks'){
    for(const behind of [-1,1]){
     const x=side*(corners?39:31),z=behind*87;
     box(frame,x,tall-4,z,corners?21:16,9,4);
     box(glass,x,tall-2,z-behind*2.08,corners?19:14,3.8,.48);
     box(trim,x,tall+.7,z,corners?21.6:16.5,.30,5);
    }
   }else{
    const color=type==='arrowhead'?brick:frame;
    box(color,side*62,tall-4,0,13.8,8.0,124);
    box(trim,side*57,tall,0,12.2,.44,128);
    for(let z=-56;z<60;z+=5.6)box(glass,side*54.95,tall-3.1,z,.24,2.45,4.15);
   }
  }
 }
}

function pirateShip(root,box,materials){
 const {frame,trim,brick}=materials,wood=meter(0x4c2218,0),cloth=meter(0xd1b89a,0),flag=meter(0xa71426,0);
 cloth.side=flag.side=THREE.DoubleSide;
 const outline=new THREE.Shape();
 outline.moveTo(-16,2.4);outline.quadraticCurveTo(-14,-2.8,-8,-3.4);outline.lineTo(9,-3.4);
 outline.quadraticCurveTo(15,-2.9,19,3.0);outline.lineTo(12,1.85);outline.lineTo(-9,1.8);outline.lineTo(-10,3.65);outline.closePath();
 const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:5.1,bevelEnabled:true,bevelSize:.33,bevelThickness:.33,bevelSegments:1,curveSegments:7}),wood);
 hull.name='Buccaneer Cove pirate ship';hull.position.set(-13,16.4,-83.8);root.add(hull);
 box(brick,-12,10.7,-81,41,4.6,6.8);box(wood,-12,13.07,-81,42,.29,7.15);
 for(const x of [-24,-15,-5]){
  const top=x===-15?33:30;
  span(box,wood,[x,17,-81],[x+.32,top,-81],.25);
  span(box,wood,[x-3.8,top-3.9,-81],[x+3.8,top-3.9,-81],.15);
  box(cloth,x,top-6.0,-80.89,6.75,4.05,.106);
  box(flag,x+1.26,top-.61,-80.91,2.45,1.1,.104);
 }
 for(let x=-25;x<=-2;x+=4.4)box(frame,x,17.2,-78.57,1.62,.72,.21);
 box(trim,-13,18.34,-78.5,26.9,.25,.28);
}

function memorialTorch(root,box,materials){
 const {frame}=materials;
 const steel=meter(0x868487,.47),flame=new THREE.MeshBasicMaterial({color:0xffa335});
 for(const [above,r1,r2,length,m] of [[2,2.3,3.4,5,frame],[8.4,2.05,1.15,8,steel],[14.1,3.1,1.6,3.8,steel],[17.2,.35,1.64,3.5,flame]]){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,length,14),m);
  mesh.position.set(27,14+above,-88);mesh.name='Al Davis Memorial Torch';root.add(mesh);
 }
 for(let i=0;i<7;i++){
  const a=i*2*Math.PI/7;
  span(box,steel,[27+1.55*Math.cos(a),16,-88+1.55*Math.sin(a)],[27+3*Math.cos(a),28.5,-88+3*Math.sin(a)],.19);
 }
}

export function addVenueArchitecture(root,venue,{box,boardMaterial,ribbonMaterial,index,teamColor}){
 const type=venue.structure;
 const trim=meter(type==='columns'?0xc7baaa:type==='allegiant'?0x8999a8:0xc6ced2);
 const frame=meter(type==='allegiant'?0x293039:0x52616d,.55);
 const glass=meter(type==='dallas'?0x7396ac:0x415f79,.42);
 glass.emissive.setHex(index===1?0x2f486b:0x183f57);glass.emissiveIntensity=index===1?.43:.16;
 const lit=new THREE.MeshBasicMaterial({color:0xdfeef9,toneMapped:false});
 const brick=meter(['gable','warehouse','atrium'].includes(type)?0x875546:teamColor);
 const materials={trim,frame,glass,lit,brick};
 const covered=coveredVenue(venue);
 if(covered)buildRoof(root,venue,box,materials);
 else buildOpenStadium(root,venue,box,materials);
 const signs=[];
 for(const side of [-1,1]){
  const yaw=side>0?Math.PI:0;
  const z=side*(type==='pirate'&&side<0?88:92.75);
  const x=type==='pirate'&&side<0?19:0,y=type==='pirate'&&side<0?32.4:38.65;
  box(frame,x,y,z,43.75,4.26,.5);
  if(type==='pirate'&&side<0)for(const brace of [-11,11])box(frame,x+brace,26.5,z,.42,9.1,.54);
  signs.push({x,y,z:z-side*.27,w:43.4,h:4.0,yaw});
  // A lower sign stays visible from behind the goal line during play.
  box(frame,0,3.54,side*66.50,24.5,2.62,.22);
  for(const brace of [-10.9,10.9])box(frame,brace,2.56,side*67,.28,2.1,1.04);
  signs.push({y:3.54,z:side*66.379,w:24,h:2.45,yaw});
 }
 if(type==='seattle')signs.push({y:28.35,z:-96.609,w:35.7,h:2.95});
 if(type==='dallas'){
  box(frame,0,35,0,12.8,10.8,61.7);
  for(const side of [-1,1]){
   const yaw=side>0?Math.PI/2:-Math.PI/2;
   const signY=39.3,x=side*6.445;
   const screen=new THREE.Mesh(new THREE.PlaneGeometry(25.4,8.15),boardMaterial);
   screen.name='Center-hung Cowboys video board';
   screen.position.set(x,34.2,0);screen.rotation.y=yaw;root.add(screen);
   signs.push({x:x+side*.013,y:signY,w:43.4,h:2.3,yaw});
   for(const z of [-21.75,21.75]){
    const wing=new THREE.Mesh(new THREE.PlaneGeometry(15.9,1.9),ribbonMaterial);
    wing.position.set(x,34.2,z);wing.rotation.y=yaw;root.add(wing);
   }
   for(const z of [-25,25])span(box,frame,[side*6.1,40.2,z],[side*19,51,z],.16);
   const endPanel=new THREE.Mesh(new THREE.PlaneGeometry(11.8,8.2),boardMaterial);
   endPanel.name='Center-hung Cowboys end screen';endPanel.position.set(0,34.2,side*30.88);
   endPanel.rotation.y=side>0?0:Math.PI;root.add(endPanel);
  }
 }else if(type==='sofi'||type==='petals'){
  const sofi=type==='sofi',rx=sofi?17:50,rz=sofi?52:71,y=sofi?36:34,h=sofi?6.0:4.35;
  const screen=hangingRibbon(ribbonMaterial,rx,rz,y,h,sofi);
  screen.name=sofi?'SoFi Infinity Screen':'Mercedes-Benz Halo Board';root.add(screen);
  const band=hangingRibbon(frame,rx+.16,rz+.16,y+h/2+.13,.32,true);root.add(band);
  for(let i=0;i<14;i++){
   const angle=i/14*2*Math.PI,x=rx*Math.cos(angle),z=rz*Math.sin(angle);
   span(box,frame,[x,y+h/2,z],[x*1.08,y+h/2+12,z*1.08],.14);
  }
 }else if(type==='allegiant')memorialTorch(root,box,materials);
 else if(type==='pirate')pirateShip(root,box,materials);
 root.add(venueSigns(venue,signs));
}
