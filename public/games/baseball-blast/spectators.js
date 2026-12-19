import * as T from '../../vendor/three.module.js';
import {spectatorParts} from '../breakaway-tag/crowd.js?v=baseball-stands1';
import {rng} from './rules.js';

const skin=[0x704c3b,0x97684d,0xb98665,0xcb9779,0xe1ad8e,0xefc2a2];
const hair=[0x302820,0x432d25,0x604534,0x9e805b,0x89857d];
const casual=[0x334559,0x7b3936,0x615840,0xaaaa91,0x438075,0xac8053,0x744960,0xb9a689];
const pants=[0x3a424e,0x455775,0x5a625c,0x6e6558];
const shoes=[0x34383a,0x8c8b7b,0xd2cabc];
const pick=(random,values)=>values[Math.floor(random()*values.length)];
const cheering={'HOME RUN!':1,'TRIPLE!':.71,'DOUBLE!':.58,'BASE HIT!':.32,'STRIKEOUT!':.40,'FOUL BALL':.24};

export function makeBaseballCrowd(seats,colors,seed){
 const root=new T.Group();
 root.name='Ballpark spectators';
 const random=rng(seed),dummy=new T.Object3D(),tint=new T.Color();
 const byPose=new Map();
 for(const seat of seats){
  // Fill most seats, with room for companions and scattered empty spots.
  if(random()<.14+(seat.distant?.05:0))continue;
  const choice=random(),pose=choice<.12&&seat.row>0?'standing':choice<.40?'clapping':'seated';
  const key=(seat.distant?'upper':'lower')+'-'+pose;
  if(!byPose.has(key))byPose.set(key,{pose,distant:seat.distant,fans:[]});
  const build=.82+random()*.24;
  dummy.position.set(seat.x+(random()-.5)*.19,seat.y,seat.z+(random()-.5)*.09);
  dummy.rotation.y=seat.yaw+(random()-.5)*.36;
  dummy.scale.set(build,.83+random()*.22,build);
  dummy.updateMatrix();
  const team=random()<.64?colors:casual;
  byPose.get(key).fans.push({matrix:dummy.matrix.clone(),colors:{
   shirt:new T.Color(pick(random,team)).multiplyScalar(.81+random()*.30),
   skin:pick(random,skin),hair:pick(random,hair),pants:pick(random,pants),shoes:pick(random,shoes),
   cap:random()<.38?pick(random,team):null
  }});
 }
 const time={value:0},energy={value:0};
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.87});
 material.onBeforeCompile=shader=>{
  shader.uniforms.fanTime=time;shader.uniforms.fanEnergy=energy;
  shader.vertexShader='attribute float cheerMotion; uniform float fanTime; uniform float fanEnergy;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float phase = instanceMatrix[3].z * 1.73 + instanceMatrix[3].x * 2.51;
   float sway = sin(phase + fanTime * 2.1);
   float hands = sin(phase + fanTime * (4.3 + fanEnergy * 2.7));
   transformed.x += max(0.0, position.y - 0.6) * sway * 0.027;
   transformed.x += cheerMotion * hands * (0.025 + fanEnergy * 0.086);
   transformed.y += cheerMotion * (cos(phase + fanTime * 6.1) * 0.03 + fanEnergy * (hands * 0.11 + 0.075));
  `);
 };
 material.customProgramCacheKey=()=> 'baseball-stands-v1';
 for(const {pose,distant,fans} of byPose.values()){
  for(const [part,geometry] of Object.entries(spectatorParts(pose,{distant}))){
   const visible=part==='cap'?fans.filter(fan=>fan.colors.cap!==null):fans;
   if(!visible.length){geometry.dispose();continue;}
   const mesh=new T.InstancedMesh(geometry,material,visible.length);
   mesh.name=pose+' fans · '+part;
   visible.forEach((fan,i)=>{
    mesh.setMatrixAt(i,fan.matrix);
    mesh.setColorAt(i,tint.set(fan.colors[part]));
   });
   mesh.computeBoundingSphere();
   root.add(mesh);
  }
 }
 if(!root.children.length)material.dispose();
 let last=null,cheer=0;
 return {root,update(now,dt,game){
  if(game?.event!==last)cheer=Math.max(cheer,cheering[game?.event]||0);
  last=game?.event;
  time.value=now;
  cheer=Math.max(0,cheer-dt*.38);
  energy.value=cheer;
 }};
}
