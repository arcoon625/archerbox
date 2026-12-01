import * as THREE from '../../vendor/three.module.js';
import {SIDELINE} from './field.js?v=realvenue1';
import {fanLogoTexture} from './team-branding.js?v=creators1';
import {makeScoreboard,drawScoreboard} from './scoreboard.js?v=tvclock1';
import {createRibbon,sectionSigns} from './stadium-displays.js?v=realvenue1';
import {addVenueArchitecture} from './venue-architecture.js?v=realvenue1';
import {coveredVenue} from './nfl-venues.js?v=realvenue1';

// The stands and crowd are cosmetic. Instancing keeps thousands of spectators
// inexpensive, and the crowd's motion stays on the GPU rather than game actors.
const skinColors=[0x684531,0x8b5c3e,0xb17c55,0xcd9c78,0xe7bda0,0x794b34];
const hairColors=[0x211d1a,0x493121,0x735036,0xb59b63,0x8c8d89];
const material=(color,metalness=0,roughness=.85)=>new THREE.MeshStandardMaterial({color,metalness,roughness});

function merged(parts){
 const positions=[],normals=[],uvs=[],waves=[];
 for(const {geometry,matrix,wave=0} of parts){
  const g=(geometry.index?geometry.toNonIndexed():geometry.clone());g.applyMatrix4(matrix);
  positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);
  uvs.push(...g.attributes.uv.array);waves.push(...Array(g.attributes.position.count).fill(wave));g.dispose();
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setAttribute('crowdWave',new THREE.Float32BufferAttribute(waves,1));g.computeBoundingSphere();return g;
}

function fanGeometry(pose){
 const groups={shirt:[],skin:[],pants:[],shoes:[],hair:[],cap:[],logo:[]},geometries=[];
 const sphere=new THREE.SphereGeometry(1,6,4),detail=new THREE.SphereGeometry(1,5,3),hair=new THREE.SphereGeometry(1,6,3,0,Math.PI*2,0,Math.PI/2),tube=new THREE.CylinderGeometry(1,1,1,4,1,true),torso=new THREE.CylinderGeometry(1,.78,1,8,1,true),cube=new THREE.BoxGeometry(1,1,1);geometries.push(sphere,detail,hair,tube,torso,cube);
 const transform=new THREE.Object3D();
 const part=(kind,geometry,x,y,z,sx,sy,sz,wave=0,rx=0)=>{transform.position.set(x,y,z);transform.rotation.set(rx,0,0);transform.scale.set(sx,sy,sz);transform.updateMatrix();groups[kind].push({geometry,matrix:transform.matrix.clone(),wave});};
 const limb=(kind,a,b,radius,wave=0)=>{const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);transform.position.copy(from.add(to).multiplyScalar(.5));transform.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());transform.scale.set(radius,delta.length(),radius);transform.updateMatrix();groups[kind].push({geometry:tube,matrix:transform.matrix.clone(),wave});};
 part('shirt',torso,0,1.02,0,.245,.56,.155);
 const badge=new THREE.PlaneGeometry(.26,.21,4,1);geometries.push(badge);part('logo',badge,0,1.12,.164,1,1,1);
 part('skin',tube,0,1.36,0,.074,.13,.074);
 part('skin',sphere,0,1.53,0,.133,.177,.137);
 part('skin',detail,0,1.51,.13,.038,.04,.035);
 part('hair',hair,0,1.58,-.022,.139,.14,.128);
 for(const side of [-1,1])part('hair',cube,side*.047,1.56,.126,.018,.012,.012);
 // A few seats have baseball caps, alternating with uncovered hairstyles.
 part('cap',hair,0,1.64,0,.147,.10,.15);
 part('cap',cube,0,1.67,.15,.23,.025,.19);
 part('pants',cube,0,.695,0,.37,.15,.25);
 for(const side of [-1,1]){
  limb('pants',[side*.115,.72,.02],[side*.135,.67,.34],.102);
  limb('pants',[side*.135,.67,.34],[side*.14,.19,.36],.073);
  part('shoes',detail,side*.14,.115,.45,.095,.09,.175);
  const shoulder=[side*.205,1.24,.01],elbow=pose===2?[side*.34,1.62,.02]:pose===1?[side*.36,1.22,.23]:[side*.31,.94,.16];
  const hand=pose===2?[side*.29,1.94,.09]:pose===1?[side*.11,1.37,.36]:[side*.17,.77,.36],wave=pose?1:0;
  limb('shirt',shoulder,elbow,.09,wave);limb('skin',elbow,hand,.057,wave);part('skin',detail,...hand,.069,.08,.061,wave);
 }
 const result=Object.fromEntries(Object.entries(groups).map(([name,parts])=>[name,merged(parts)]));geometries.forEach(g=>g.dispose());return result;
}

function crowdMaterial(uniforms){
 const m=material(0xffffff);
 m.onBeforeCompile=shader=>{
  shader.uniforms.crowdTime=uniforms.time;shader.uniforms.crowdEnergy=uniforms.energy;
  shader.vertexShader='attribute float crowdWave; uniform float crowdTime; uniform float crowdEnergy;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float phase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
   float wave = sin(crowdTime * 3.8 + phase);
   transformed.x += crowdWave * sign(position.x) * wave * (0.025 + crowdEnergy * 0.07);
   transformed.y += crowdWave * cos(crowdTime * 4.4 + phase) * (0.04 + crowdEnergy * 0.12);
   transformed.y += max(0.0, position.y - 0.65) * sin(crowdTime * 1.7 + phase) * 0.009;
  `);
 };
 m.customProgramCacheKey=()=> 'archerbox-stadium-crowd-v1';return m;
}

export function makeStadiumBowl(index,cfg,teams,homeIndex=0,nflVenue=null){
 homeIndex=homeIndex===1?1:0;const home=teams[homeIndex];
 const root=new THREE.Group();root.name='Stadium seating and fans';
 const uniform={time:{value:0},energy:{value:0}},crowdMat=crowdMaterial(uniform);
 const covered=coveredVenue(nflVenue),type=nflVenue?.structure;
 const venues=[
  {stone:0xa5a8a5,edge:0xd8d6cc,steel:0x566875,roof:0xe5e7df,glass:0x5d798b,canopy:17,roofY:24.65},
  {stone:0x7d8a92,edge:0xb5bcc0,steel:0x465569,roof:0x46556d,glass:0x6984a0,canopy:21,roofY:25.1},
  {stone:0xb4bcb6,edge:0xe3e2d6,steel:0x62878e,roof:0xdaddd5,glass:0x5f9fa8,canopy:16,roofY:25.6}
 ];
 const venue=venues[index],concrete=material(venue.stone),edge=material(venue.edge),steel=material(venue.steel,.62,.45),dark=material(0x273945),roof=material(venue.roof,.24,.53),seat=material(nflVenue?.seat??home.color);
 const glass=material(venue.glass,.41,.29);glass.emissive.setHex(index===1?0x213c5b:0x15323a);glass.emissiveIntensity=index===1?.68:.22;
 const light=new THREE.MeshBasicMaterial({color:index===1?0xf2f8ff:0xf5eed8});
 const ribbon=createRibbon(teams,homeIndex,()=>root.userData.disposed,nflVenue),wayfinding=[];
 const boxGeometry=new THREE.BoxGeometry(1,1,1),cylinderGeometry=new THREE.CylinderGeometry(1,1,1,8),items=new Map(),dummy=new THREE.Object3D();
 const place=(geo,m,x,y,z,w,h,d,rotation=0)=>{let byMaterial=items.get(geo);if(!byMaterial){byMaterial=new Map();items.set(geo,byMaterial)}let group=byMaterial.get(m);if(!group){group=[];byMaterial.set(m,group)}dummy.position.set(x,y,z);if(typeof rotation==='number')dummy.rotation.set(0,rotation,0);else dummy.quaternion.copy(rotation);dummy.scale.set(w,h,d);dummy.updateMatrix();group.push(dummy.matrix.clone());};
 const box=(m,x,y,z,w,h,d,rotation=0)=>place(boxGeometry,m,x,y,z,w,h,d,rotation);
 const post=(x,y,z,h,r=.045)=>place(cylinderGeometry,steel,x,y,z,r,h,r);
 const seats=[],spectators=[[],[],[]];let seed=103+index;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const addFan=(p,yaw)=>{
  if(random()<.065)return;
  const pose=random()<.16?2:random()<.27?1:0;
  const height=.88+random()*.17,build=.82+random()*.28;
  dummy.position.copy(p);dummy.rotation.set(0,yaw+(random()-.5)*.12,0);dummy.scale.set(build,height,build);dummy.updateMatrix();
  spectators[pose].push({matrix:dummy.matrix.clone(),shade:.86+random()*.26,variant:random(),skin:skinColors[Math.floor(random()*skinColors.length)],hair:hairColors[Math.floor(random()*hairColors.length)],hat:random()<.28});
 };
 const stands=[{x:-SIDELINE.stands,z:0,yaw:Math.PI/2,length:138,end:false},{x:SIDELINE.stands,z:0,yaw:-Math.PI/2,length:138,end:false},{x:0,z:-69,yaw:0,length:SIDELINE.stands*2,end:true},{x:0,z:69,yaw:Math.PI,length:SIDELINE.stands*2,end:true}];
 for(const s of stands){
  const orient=new THREE.Matrix4().makeRotationY(s.yaw);orient.setPosition(s.x,0,s.z);
  const world=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(orient);
  const block=(m,x,y,z,w,h,d)=>{const p=world(x,y,z);box(m,p.x,p.y,p.z,w,h,d,s.yaw);};
  const pole=(x,y,z,h)=>{const p=world(x,y,z);post(p.x,p.y,p.z,h);};
  block(dark,0,1.1,1.8,s.length,2.2,.55);
  for(let x=-s.length/2+1.7;x<s.length/2;x+=3.4)block(steel,x,1.04,2.083,.048,1.88,.032);
  block(edge,0,2.223,1.8,s.length,.075,.62);
  // Lower bowl, open concourse, and a steeper upper deck.
  for(let tier=0;tier<2;tier++){
   const rows=tier?9:10,baseY=tier?11.8:1.1,baseZ=tier?-19:0,rise=tier?.89:.72;
   for(let row=0;row<rows;row++){
    const y=baseY+row*rise,z=baseZ-row*1.25;
    block(concrete,0,y/2,z-.3,s.length,y,1.25);
    block(edge,0,y+.025,z+.27,s.length,.05,.1);
    const columns=Math.floor(s.length/.84);
    for(let col=0;col<columns;col++){
     const x=(col-(columns-1)/2)*.84,isAisle=col%24<3;
     if(isAisle){
      if(col%24===1){
       block(edge,x,y-rise*.34,z+.54,2.49,.09,.36);
       block(edge,x,y-rise*.15,z+.39,2.49,.07,.27);
       if(row%2===0)pole(x,y+.51,z,1.02);
      }
      continue;
     }
     dummy.position.set(x,y+.47,z-.04);dummy.rotation.set(0,0,0);dummy.scale.set(.66,.09,.58);dummy.updateMatrix();seats.push(new THREE.Matrix4().multiplyMatrices(orient,dummy.matrix));
     dummy.position.set(x,y+.76,z-.30);dummy.scale.set(.66,.55,.095);dummy.updateMatrix();seats.push(new THREE.Matrix4().multiplyMatrices(orient,dummy.matrix));
     addFan(world(x+(random()-.5)*.07,y,z+.03),s.yaw);
    }
   }
   // Safety rails line the first row, with openings at each aisle.
   const railSpacing=24*.84,railLength=railSpacing-2.60;
   for(let start=-s.length/2+2.53;start<s.length/2;start+=railSpacing){
    const length=Math.min(railLength,s.length/2-start),x=start+length/2;
    if(length<.5)continue;
    for(let t=0;t<=Math.ceil(length/3.4);t++)pole(start+length*t/Math.ceil(length/3.4),baseY+.59,baseZ+.48,1.18);
    for(const y of [baseY+.53,baseY+1.16])block(steel,x,y,baseZ+.48,length,.047,.046);
   }
  }
  // A recessed concourse behind the lower seats, with an LED fascia above them.
  block(edge,0,9.05,-15.3,s.length,.7,5.8);
  block(dark,0,8.62,-12.4,s.length,1.22,.22);
  block(steel,0,9.25,-12.39,s.length,.08,.29);
  const ribbonGeometry=new THREE.PlaneGeometry(s.length,.84),uv=ribbonGeometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*s.length/18);
  const strip=new THREE.Mesh(ribbonGeometry,ribbon.material);
  strip.name='Live stadium ribbon board';strip.position.copy(world(0,8.62,-12.276));strip.rotation.y=s.yaw;root.add(strip);
  block(dark,0,20.45,-30.4,s.length,1.3,.4);
  block(concrete,0,10.14,-18.5,s.length,2.46,.52);
  for(let x=-s.length/2+8,section=0;x<s.length/2;x+=18,section++){
   block(dark,x,9.93,-18.18,4.6,2.45,.16);
   block(edge,x,11.18,-18.02,4.88,.25,.46);
   block(steel,x,9.93,-18.0,.048,2.44,.23);
   for(const offset of [-2.38,2.38])block(edge,x+offset,9.95,-18.0,.34,2.46,.51);
   block(light,x,10.95,-17.89,3.32,.065,.074);
   block(concrete,x,14.7,-30,1.10,10.8,1.13);
   const p=world(x,11.56,-17.82);
   const blockNumber=1+section+(s.x>0?8:s.z>0?16:s.z<0?23:0);
   wayfinding.push({label:'SEC '+String(100+blockNumber),x:p.x,y:p.y,z:p.z,yaw:s.yaw});
  }

  // Sunday has open end stands, Friday has illuminated end canopies, and
  // Harbor uses a taller roof over staggered waterfront club windows.
  if(!nflVenue&&(!s.end||index===1)){
   const roofY=s.end?23.4:venue.roofY,depth=s.end?10:venue.canopy;
   const z=-24.8,front=z+depth/2;
   block(roof,0,roofY,z,s.length+3.4,.35,depth);
   block(steel,0,roofY-.33,front,s.length+3.4,.48,.21);
   block(edge,0,roofY+.185,front-.1,s.length+3.4,.11,.25);
   for(let x=-s.length/2+2;x<s.length/2;x+=7.1){
    block(steel,x,roofY-.48,z,.16,.8,depth-.16);
    pole(x,roofY-2.9,z-depth/2+.8,5.6);
    const a=world(x,roofY-.35,z-depth/2+.84),b=world(x,roofY-2.72,front-.9);
    const beam=new THREE.Vector3().subVectors(b,a),length=beam.length(),mid=a.lerp(b,.5);
    const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),beam.normalize());
    place(boxGeometry,steel,mid.x,mid.y,mid.z,.14,length,.14,rotation);
    if(index===1)block(light,x,roofY-.62,front-.55,1.18,.085,.38);
   }
   block(dark,0,21,-31.4,s.length-7,3.95,3.7);
   for(let x=-s.length/2+5.8;x<s.length/2-4;x+=4.5){
    block(glass,x,21.3,-29.44,4.11,2.18,.10);
    block(steel,x-2.18,21.32,-29.34,.11,2.44,.15);
    block(edge,x,20.22,-29.26,4.28,.075,.22);
    if(index===1)block(light,x,22.25,-29.32,3.76,.06,.12);
   }
   block(light,0,roofY-.79,front-.48,s.length-6,.07,.12);
  }else if(!nflVenue&&index===2){
   block(dark,0,21.45,-31.4,s.length-12,4.10,4.1);
   block(roof,0,23.55,-31.4,s.length-11,.24,4.76);
   for(let x=-s.length/2+8;x<s.length/2-6;x+=4.45){
    block(glass,x,21.4,-29.29,4.10,2.94,.12);
    block(steel,x-2.18,21.3,-29.19,.095,3.1,.12);
   }
  }

 }
 // Curved corner sections connect the four stands into one continuous bowl.
 const cornerParts=[];
 for(const sx of [-1,1])for(const sz of [-1,1])for(let tier=0;tier<2;tier++)for(let row=0;row<(tier?9:10);row++){
  const radius=(tier?19.3:.4)+row*1.25,y=(tier?11.8:1.1)+row*(tier?.89:.72),inner=Math.max(.04,radius-.625),outer=radius+.625;
  const shape=new THREE.Shape();shape.moveTo(outer,0);shape.absarc(0,0,outer,0,Math.PI/2,false);shape.lineTo(0,inner);shape.absarc(0,0,inner,Math.PI/2,0,true);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:y,bevelEnabled:false,curveSegments:10});geometry.rotateX(-Math.PI/2);
  const yaw=sx===1?(sz===-1?0:-Math.PI/2):(sz===1?Math.PI:Math.PI/2);
  dummy.position.set(sx*SIDELINE.stands,0,sz*69);dummy.rotation.set(0,yaw,0);dummy.scale.setScalar(1);dummy.updateMatrix();cornerParts.push({geometry,matrix:dummy.matrix.clone()});
  const columns=Math.max(1,Math.floor(radius*Math.PI/2/.84));
  for(let c=0;c<columns;c++){
   if(c%23<2)continue;const a=(c+.5)/columns*Math.PI/2,px=sx*(SIDELINE.stands+Math.cos(a)*radius),pz=sz*(69+Math.sin(a)*radius),facing=Math.atan2(-sx*Math.cos(a),-sz*Math.sin(a));
   dummy.rotation.set(0,facing,0);dummy.position.set(px,y+.47,pz);dummy.scale.set(.66,.09,.58);dummy.updateMatrix();seats.push(dummy.matrix.clone());
   dummy.position.set(px-Math.sin(facing)*.28,y+.76,pz-Math.cos(facing)*.28);dummy.scale.set(.66,.55,.095);dummy.updateMatrix();seats.push(dummy.matrix.clone());
   addFan(new THREE.Vector3(px,y,pz),facing);
  }
 }
 const corners=new THREE.Mesh(merged(cornerParts),concrete);corners.name='Curved corner terraces';root.add(corners);cornerParts.forEach(p=>p.geometry.dispose());
 const seatMesh=new THREE.InstancedMesh(boxGeometry,seat,seats.length);seatMesh.name='Individual molded seats';seats.forEach((m,i)=>seatMesh.setMatrixAt(i,m));seatMesh.computeBoundingSphere();root.add(seatMesh);
 // Assign an exact occupied-seat quota after generating the stands. Shuffling
 // spreads the small away section through the bowl, without changing skin tones.
 const allFans=spectators.flat(),homeFanCount=Math.round(allFans.length*.95),shuffled=allFans.slice();
 for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 shuffled.forEach((fan,i)=>{fan.team=i<homeFanCount?homeIndex:1-homeIndex;const t=teams[fan.team];fan.tint=new THREE.Color(fan.variant<.84?t.color:fan.variant<.94?(t.accent??t.color):0xe9e7df).multiplyScalar(fan.shade);});
 const logoMaterials=teams.map(t=>{const m=crowdMaterial(uniform);m.map=fanLogoTexture(t,()=>root.userData.disposed);m.transparent=true;m.alphaTest=.25;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-1;return m;});
 for(const [pose,fans] of spectators.entries()){
  const geometry=fanGeometry(pose);
  for(const [part,geo] of Object.entries(geometry)){
   if(part==='logo'){
    for(const team of [0,1]){const list=fans.filter(f=>f.team===team),mesh=new THREE.InstancedMesh(geo,logoMaterials[team],list.length);mesh.name='Crowd '+['seated','clapping','waving'][pose]+' shirt logos '+team;mesh.userData.teamIndex=team;list.forEach((fan,i)=>mesh.setMatrixAt(i,fan.matrix));mesh.computeBoundingSphere();root.add(mesh);}continue;
   }
   const list=part==='cap'?fans.filter(f=>f.hat):fans,mesh=new THREE.InstancedMesh(geo,crowdMat,list.length);mesh.name='Crowd '+['seated','clapping','waving'][pose]+' '+part;
   list.forEach((fan,i)=>{mesh.setMatrixAt(i,fan.matrix);mesh.setColorAt(i,new THREE.Color(part==='skin'?fan.skin:part==='hair'?fan.hair:part==='pants'?0x394653:part==='shoes'?0x20272a:fan.tint));});
   mesh.computeBoundingSphere();root.add(mesh);
  }
 }
 // Padded perimeter, entry tunnels and sideline equipment are outside play.
 const wallPad=material(home.color),seam=steel;
 for(const side of [-1,1]){
  for(let z=-61;z<=61;z+=3.5)box(wallPad,side*SIDELINE.wall,.78,z,.35,1.55,3.44);
  box(edge,side*SIDELINE.wall,1.57,0,.41,.084,126);
  for(const z of [-56,56]){
   box(dark,side*(SIDELINE.wall+.1),1.4,z,1.12,2.8,5);
   box(edge,side*(SIDELINE.wall-.2),2.9,z,.65,.23,5.6);
   for(const dz of [-2.52,2.52])box(seam,side*(SIDELINE.wall-.42),1.49,z+dz,.29,2.75,.22);
   for(const dz of [-2.18,2.18])post(side*(SIDELINE.wall-1.04),.52,z+dz,1.04,.068);
   box(light,side*(SIDELINE.wall-.49),2.64,z,.14,.16,2.8);
  }
  for(const z of covered||['hardrock','canopy','seattle','wing'].includes(type)?[]:[-37,37]){
   for(const dx of [-.65,.65])post(side*46+dx,20,z,40,.115);
   for(let y=3;y<39;y+=2.85)box(steel,side*46,y,z,1.59,.11,.20);
   box(steel,side*46,39.68,z,8.0,2.40,.23);
   for(let n=0;n<6;n++)for(let row=0;row<2;row++){
    const x=side*46-3.25+n*1.3,y=39.18+row*.95;
    box(dark,x,y,z,.98,.67,.68);
    for(const offset of [-.373,.373])box(light,x,y,z+offset,.88,.49,.08);
   }
  }
 }
 const board=makeScoreboard(teams,homeIndex,()=>root.userData.disposed),screenMaterial=new THREE.MeshBasicMaterial({map:board.texture,color:board.texture?0xffffff:0x172d39,toneMapped:false});
 for(const side of type==='pirate'?[1]:[-1,1]){
  box(steel,0,28,side*94,41,17.2,1.2);box(dark,0,28,side*93.3,39.6,16.4,.32);
  for(const x of [-15,15]){post(x,13,side*94,26,.42);box(dark,x,7,side*94,1.6,14,1.7);}
  for(const y of [22,30])box(steel,0,y,side*94.6,31,.35,.4);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(38.4,16),screenMaterial);mesh.name='Live stadium scoreboard';mesh.position.set(0,28,side*92.99);mesh.rotation.y=side>0?Math.PI:0;root.add(mesh);
 }
 if(nflVenue)addVenueArchitecture(root,nflVenue,{box,boardMaterial:screenMaterial,ribbonMaterial:ribbon.material,index,teamColor:home.color});
 const signs=sectionSigns(wayfinding);if(signs)root.add(signs);
 // Add collected architecture in a handful of instanced draws per material.
 for(const [geo,byMaterial] of items)for(const [m,matrices] of byMaterial){const mesh=new THREE.InstancedMesh(geo,m,matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();mesh.receiveShadow=true;root.add(mesh);}
 root.userData={uniform,scoreboard:board,ribbon,teams,index,cfg,homeIndex,homeTeamId:home.id,venue:nflVenue,homeFanCount,awayFanCount:allFans.length-homeFanCount,fanCount:spectators.reduce((n,a)=>n+a.length,0),lastBoard:'',lastScores:null,cheerUntil:0,lastUpdate:-Infinity};
 return root;
}

export function updateStadiumBowl(bowl,time,game,reducedMotion=false){
 if(!bowl)return;const d=bowl.userData;d.uniform.time.value=reducedMotion?0:time;
 if(time<d.lastTime)d.cheerUntil=0;d.lastTime=time;
 const scores=game?.scores||[0,0];if(d.lastScores&&scores.some((s,i)=>s>d.lastScores[i]))d.cheerUntil=time+7;
 d.lastScores=[...scores];d.uniform.energy.value=reducedMotion?0:Math.max(0,Math.min(1,(d.cheerUntil-time)/3));
 if(time-d.lastUpdate>.25||time<d.lastUpdate){drawScoreboard(bowl,game);d.ribbon.update(game);d.lastUpdate=time;}
}
