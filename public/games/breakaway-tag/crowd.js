import * as T from '../../vendor/three.module.js';

const SKIN=[0x6b4536,0x895c43,0xab7556,0xc08d6e,0xdfa985,0xf0c1a1];
const HAIR=[0x251d1b,0x342722,0x583b2f,0x9a6945,0xaf905d,0x7e8582];
const CLOTHES=[0x2c5366,0x526d77,0x2a434d,0x568274,0xccc4b2,0xb87e57,0x7c473e,0x87929b,0x403f59];
const PANTS=[0x293747,0x41566d,0x556272,0x65584d];
const SHOES=[0x333739,0xbab6ad,0x594c43];
const pick=(random,choices)=>choices[Math.floor(random()*choices.length)];

function mergePieces(pieces){
 const positions=[],normals=[],motion=[],indices=[];
 for(const {geometry,transform,weight} of pieces){
  const offset=positions.length/3;
  const part=geometry.clone().applyMatrix4(transform);
  positions.push(...part.attributes.position.array);
  normals.push(...part.attributes.normal.array);
  for(let i=0;i<part.attributes.position.count;i++)motion.push(weight);
  for(const index of part.index.array)indices.push(offset+index);
  part.dispose();
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setAttribute('cheerMotion',new T.Float32BufferAttribute(motion,1));
 geometry.setIndex(indices);
 return geometry;
}

export function spectatorParts(pose,{distant=false}={}){
 const groups={shirt:[],skin:[],pants:[],shoes:[],hair:[],cap:[]};
 const body=new T.SphereGeometry(1,distant?6:9,distant?4:6),detail=new T.SphereGeometry(1,distant?4:6,distant?3:4);
 const hair=new T.SphereGeometry(1,distant?5:8,distant?3:4,0,Math.PI*2,0,Math.PI*.7);
 const limb=new T.CylinderGeometry(1,.79,1,distant?4:6,1,true);
 const box=new T.BoxGeometry(1,1,1);
 const transform=new T.Object3D(),up=new T.Vector3(0,1,0);
 const from=new T.Vector3(),delta=new T.Vector3();
 function save(kind,geometry,weight){
  transform.updateMatrix();
  groups[kind].push({geometry,transform:transform.matrix.clone(),weight});
 }
 function oval(kind,geometry,x,y,z,w,h,d,weight=0){
  transform.position.set(x,y,z);
  transform.rotation.set(0,0,0);
  transform.scale.set(w,h,d);
  save(kind,geometry,weight);
 }
 function link(kind,a,b,radius,weight=0){
  from.set(...a);
  delta.set(...b).sub(from);
  transform.position.copy(from).addScaledVector(delta,.5);
  transform.scale.set(radius,delta.length(),radius);
  transform.quaternion.setFromUnitVectors(up,delta.normalize());
  save(kind,limb,weight);
 }
 const standing=pose==='standing',clapping=pose==='clapping';
 const hip=standing?.86:.46,shoulder=hip+.43;
 oval('shirt',body,0,hip+.25,.005,.218,.31,.138);
 if(!distant||standing)oval('pants',body,0,hip,0,.177,.12,.134);
 if(!distant)oval('skin',detail,0,shoulder+.15,0,.065,.113,.066);
 oval('skin',body,0,shoulder+.305,.012,.112,.147,.106);
 if(!distant)oval('skin',detail,0,shoulder+.291,.111,.034,.034,.030);
 oval('hair',hair,0,shoulder+.35,-.01,.117,.12,.124);
 oval('cap',hair,0,shoulder+.37,0,.122,.092,.116);
 oval('cap',box,0,shoulder+.364,.134,.177,.018,.126);
 for(const side of [-1,1]){
  if(!distant){
   oval('skin',detail,side*.102,shoulder+.297,.014,.024,.038,.024);
   oval('hair',box,side*.043,shoulder+.326,.109,.019,.013,.008);
  }
  const thigh=[side*.103,hip,0],knee=[side*.111,standing?.45:.40,standing?.056:.36];
  const ankle=[side*.123,.09,standing?.025:.49];
  if(!distant||standing){
   link('pants',thigh,knee,.095);
   link('pants',knee,ankle,.07);
  }
  if(!distant)oval('shoes',detail,side*.123,.056,ankle[2]+.042,.078,.054,.135);
  const elbow=standing?[side*.29,shoulder+.18,.093]:
   clapping?[side*.25,shoulder-.11,.22]:[side*.25,shoulder-.238,.103];
  const wrist=standing?[side*.35,shoulder+.53,.17]:
   clapping?[side*.08,shoulder+.018,.337]:[side*.11,hip+.066,.32];
  const motion=standing?1:clapping?.64:0;
  link('shirt',[side*.169,shoulder,.002],elbow,.078,motion*.46);
  link('skin',elbow,wrist,.047,motion);
  if(!distant)oval('skin',detail,...wrist,.051,.064,.052,motion);
 }
 const result=Object.fromEntries(Object.entries(groups).filter(([,pieces])=>pieces.length).map(([part,pieces])=>[part,mergePieces(pieces)]));
 for(const geometry of [body,detail,hair,limb,box])geometry.dispose();
 return result;
}

function animatedMaterial(time,energy){
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.88});
 material.onBeforeCompile=shader=>{
  shader.uniforms.fanTime=time;
  shader.uniforms.fanEnergy=energy;
  shader.vertexShader=`attribute float cheerMotion;
   uniform float fanTime;
   uniform float fanEnergy;
  `+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float phase = instanceMatrix[3].z * 1.71 + instanceMatrix[3].x * 2.64;
   float wave = sin(fanTime * 5.3 + phase);
   transformed.x += cheerMotion * wave * (0.026 + fanEnergy * 0.065);
   transformed.y += cheerMotion * cos(fanTime * 4.8 + phase) * (0.025 + fanEnergy * 0.077);
   transformed.x += max(0.0, position.y - 0.5) * sin(fanTime * 1.9 + phase) * 0.013;
  `);
 };
 material.customProgramCacheKey=()=> 'breakaway-tag-crowd';
 return material;
}

export function makeCrowd(sections){
 const root=new T.Group();
 root.name='Breakaway Tag spectators';
 const poses={seated:[],clapping:[],standing:[]};
 let seed=912763;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const dummy=new T.Object3D();
 for(const {side,x,y,z,firstRow} of sections){
  for(let seat=0;seat<11;seat++){
   if(random()<.12)continue;
   const variation=random();
   const pose=variation<.11&&!firstRow?'standing':variation<.34?'clapping':'seated';
   const build=.88+random()*.24;
   dummy.position.set(x+side*.12,y,z+(seat-5)*.831+(random()-.5)*.12);
   dummy.rotation.set(0,-side*Math.PI/2+(random()-.5)*.31,0);
   dummy.scale.set(build,.9+random()*.18,build);
   dummy.updateMatrix();
   const shirt=new T.Color(pick(random,CLOTHES)).multiplyScalar(.87+random()*.23);
   poses[pose].push({matrix:dummy.matrix.clone(),colors:{
    shirt,skin:pick(random,SKIN),pants:pick(random,PANTS),shoes:pick(random,SHOES),hair:pick(random,HAIR),
    cap:random()<.32?pick(random,CLOTHES):null
   }});
  }
 }
 const time={value:0},energy={value:0},material=animatedMaterial(time,energy),color=new T.Color();
 for(const [pose,fans] of Object.entries(poses)){
  if(!fans.length)continue;
  for(const [part,geometry] of Object.entries(spectatorParts(pose))){
   const visible=part==='cap'?fans.filter(fan=>fan.colors.cap!==null):fans;
   const mesh=new T.InstancedMesh(geometry,material,visible.length);
   mesh.name='Spectators · '+pose+' '+part;
   visible.forEach((fan,i)=>{
    mesh.setMatrixAt(i,fan.matrix);
    mesh.setColorAt(i,color.set(fan.colors[part]));
   });
   mesh.computeBoundingSphere();
   root.add(mesh);
  }
 }
 let lastTime=0,lastScore=0,cheer=0;
 function update(now,game){
  const score=game.actors.reduce((total,actor)=>total+(actor.tags||0)+(actor.crossings||0),0);
  if(score>lastScore&&game.phase!=='training')cheer=1;
  else cheer=Math.max(0,cheer-Math.min(.15,now-lastTime)*.64);
  lastTime=now;
  lastScore=score;
  const activity=game.phase==='finished'?.7:game.phase==='crossing'?.38:.12;
  time.value=now;
  energy.value=Math.max(activity,cheer);
 }
 return {root,update};
}
