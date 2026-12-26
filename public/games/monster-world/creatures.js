import {box,ball,group,pipe,cyl,cone,stone,lit,bake,pi} from '../dogs-v-skeletons/models.js';
import {pine} from './frontier.js';
const ink=0x16132b,bone=0xe4dbc0;
export function creature(body,trunk,legs,arms,a){
 const k=a.kind;
 const [scale,skin,accent]=({
  crawler:[.8,0x8cba79,0xeeff73],phantom:[1.22,0x5c6bcd,0x70ffff],spider:[1.2,0x301c40,0xff365b],
  wolf:[1.38,0x474262,0xffac22],toxic:[1.2,0x458448,0xaaff13],vampire:[1.1,0xaaa2c5,0xff1941],
  archer:[1.05,bone,0xffac38],tree:[2.15,0x744531,0xaeff59],giant:[2.45,0x696076,0xf5bb44],
  shark:[1.48,0x366b92,0x43ffef],python:[1.33,0x439459,0xceff38],lava:[1.9,0x3a2443,0xff5714],
  watcher:[1.99,0x181329,0xff428e],eater:[8.7,0x2a1656,0xd750ff]
 })[k];
 const fire=lit(accent),markers=group(body),disguise=group(body);
 const eye=(x,y,z,r)=>ball(markers,fire,x,y,z,r,r*.72,r*.66);
 body.scale.setScalar(scale);
 let y=1.71,z=.13,width=.48;
 if(k==='tree'){pine(disguise,0,0);disguise.scale.setScalar(1/scale)}
 if(k==='spider'){
  ball(trunk,skin,0,.73,-.37,.71,.68,.92);stone(trunk,accent,0,1.15,-.56,.27,.32,.5);
  ball(trunk,ink,0,.69,.52,.59,.49,.56);
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)eye(s*(.12+i*.155),.71+.105*i,1.06-.082*i,.103);
   cone(trunk,bone,s*.23,.35,.99,.107,.42).rotation.x=pi;
   for(let j=0;j<4;j++){
    const limb=group(body,s*.36,.68,.41-j*.3);
    const mid=[s*1, .62,.38-j*.27];
    pipe(limb,skin,[0,0,0],mid,.104);pipe(limb,skin,mid,[s*1.36,-.69,.75-j*.47],.077);
    stone(limb,accent,...mid,.12,.12,.12);legs.push(limb);
   }
  }
 }else if(k==='shark'){
  ball(trunk,skin,0,.52,0,.62,.65,1.48);ball(trunk,bone,0,.32,.49,.55,.39,1.02);
  box(trunk,ink,0,.45,1.32,.78,.19,.15);
  for(let i=-3;i<=3;i++)cone(trunk,bone,i*.108,.49,1.42,.06,.18).rotation.z=pi;
  for(const s of [-1,1]){
   eye(s*.4,.76,1.04,.088);cone(trunk,skin,s*.76,.51,.12,.31,1.21).rotation.z=-s*1.42;
   cone(trunk,skin,0,.57+s*.39,-1.48,.27,1.05).rotation.x=s>0?-.5:pi+.5;
   for(let i=0;i<3;i++)box(trunk,ink,s*.59,.65,.32-i*.15,.04,.28,.049);
  }
  for(const part of [trunk,disguise]){
   const fin=cone(part,skin,0,part===trunk?1.35:.38,0,.52,1.14);
   fin.rotation.x=-.39;fin.scale.x=.13;
  }
 }else if(k==='python'){
  for(let i=0;i<18;i++)ball(trunk,i%3?skin:0xd0ac43,Math.sin(i*.54)*.67,.25+i*.021,Math.cos(i*.54)*.58,.34,.29,.34);
  pipe(trunk,skin,[0,.31,-.56],[0,1.51,0],.25);
  ball(trunk,skin,0,1.51,.33,.45,.32,.54);
  box(trunk,ink,0,1.4,.72,.6,.12,.33);
  for(const s of [-1,1]){
   eye(s*.28,1.6,.68,.09);cone(trunk,bone,s*.2,1.33,.87,.065,.32).rotation.x=pi;
   pipe(trunk,0xff3355,[0,1.4,.84],[s*.09,1.39,1.25],.018);
  }
 }else{
  const massive=['lava','giant','eater','tree'].includes(k),ghost=k==='phantom',arch=k==='archer',crawl=k==='crawler';
  width=massive?.63:.42;
  if(crawl){y=.53;z=.68;ball(trunk,skin,0,.31,0,.36,.29,.66)}
  else if(arch){
   cyl(trunk,bone,0,1.18,0,.07,.87);
   for(let i=0;i<5;i++)box(trunk,bone,0,1.03+i*.106,0,.48+i*.043,.068,.3);
  }else if(ghost){
   cone(trunk,skin,0,1.04,0,.64,1.7).rotation.z=pi;
   for(let i=-2;i<=2;i++)cone(trunk,skin,i*.19,.74,0,.19,.92).rotation.z=pi;
  }else if(massive){
   stone(trunk,skin,0,1.23,0,.79,.59,.47);
   stone(markers,fire,0,1.26,.43,.15,.21,.1);
   for(let i=-2;i<=2;i++)pipe(trunk,accent,[0,1.28,.4],[i*.26,1.55,.36],.026);
  }else box(trunk,k==='toxic'?0x687537:k==='wolf'?skin:ink,0,1.19,0,.69,.84,.47);
  if(k==='watcher'){
   ball(trunk,skin,0,y,z,.53,.56,.48);
   ball(markers,bone,0,y,z+.31,.4,.38,.24);
   eye(0,y,z+.53,.245);ball(markers,ink,0,y,z+.66,.078,.16,.03);
  }else{
   box(trunk,skin,0,y,z,.63,.61,.6);box(trunk,ink,0,y-.138,z+.305,.43,.13,.035);
   if(ghost)box(trunk,ink,0,y,z+.28,.53,.46,.08);
   for(const s of [-1,1]){
    box(trunk,ink,s*.16,y+.05,z+.31,.25,.17,.049);
    eye(s*.16,y+.042,z+.35,.076);
    cone(trunk,bone,s*.148,y-.15,z+.34,.038,.136).rotation.z=pi;
   }
  }
  if(k==='vampire'){
   box(trunk,ink,0,y+.3,z,.68,.15,.65);
   box(trunk,0x801437,0,.97,-.32,1.17,1.73,.095).rotation.x=.31;
  }
  if(k==='tree')for(let i=0;i<4;i++)stone(trunk,0x205441,Math.sin(i*2)*.53,2.21,Math.cos(i*2)*.46,.7,.55,.63);
  if(k==='wolf')box(trunk,0x272439,0,y-.055,z+.42,.33,.21,.39);
  if(k==='toxic')for(let j=0;j<9;j++)ball(markers,fire,.35*Math.sin(j*4),1+.109*j,.24,.092,.092,.092);
  if(k==='eater'){
   for(let i=-3;i<=3;i++)cone(trunk,accent,.12*i,2.04,.08,.09,.62-Math.abs(i)*.11);
   for(let i=0;i<12;i++)stone(markers,fire,.84*Math.cos(i*pi/6),1.73+.84*Math.sin(i*pi/6),-.53,.074,.074,.074);
  }
  for(const s of [-1,1]){
   if(k==='wolf'||k==='eater'||k==='lava'||k==='watcher')cone(trunk,k==='wolf'?skin:accent,s*.31,y+.36,z,.141,.64).rotation.z=-s*.43;
   if(!ghost&&!crawl){
    const leg=group(body,s*(massive?.29:.2),.84,0);legs.push(leg);
    const r=arch?.067:massive?.226:.137;
    cyl(leg,skin,0,-.38,0,r,.84);box(leg,ink,0,-.735,.06,r*2,.195,r*2+.15);
   }
   const arm=group(body,s*width,crawl?.36:1.42,crawl?.22:0);arms.push(arm);
   const r=arch?.061:massive?.235:.128;
   cyl(arm,skin,0,-.35,0,r,.83);stone(arm,skin,0,-.78,0,r*1.28,r*1.33,r*1.33);
   if(massive){stone(arm,skin,0,0,0,.39,.36,.38);cone(arm,accent,0,.31,0,.2,.61)}
   if(k==='wolf'||k==='eater')for(let i=-1;i<=1;i++)cone(arm,bone,i*.096,-.98,0,.048,.32).rotation.x=pi;
   if(arch&&s===1){
    for(const q of [-1,1])pipe(arm,0xa65827,[0,-1,0],[0,-.61,q*.74],.049);
    pipe(arm,bone,[0,-.61,-.74],[0,-.61,.74],.012);
   }
  }
 }
 bake(trunk,'mw-new-'+k);
 for(const [i,part] of [...legs,...arms].entries())bake(part,'mw-new-'+k+i);
 return function pose(t,stride,wind){
  const hiding=a.hidden&&(k==='tree'||k==='shark');
  disguise.visible=!!hiding;trunk.visible=!hiding&&!a.hidden;
  markers.visible=!hiding;
  if(k==='phantom')markers.position.y=.16*Math.sin(t*3);
  for(let i=0;i<legs.length;i++){
   legs[i].visible=!hiding;legs[i].rotation.x=(i%2?-1:1)*stride*.37;
  }
  for(let i=0;i<arms.length;i++){
   arms[i].visible=!hiding&&!a.hidden;
   arms[i].rotation.x=(k==='crawler'?-1.5:k==='archer'?-1.45:-.34)+stride*(i?-.24:.24)-wind*1.32;
  }
  if(k==='shark'||k==='python')body.rotation.y=Math.sin(t*5)*.14;
 };
}
