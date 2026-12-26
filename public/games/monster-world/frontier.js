import * as T from '../../vendor/three.module.js';
import {box,ball,group,pipe,cyl,cone,stone,lit,bake,pi} from '../dogs-v-skeletons/models.js';
import {sites,pines,car,elevation} from './districts.js';
const dark=0x17192e,steel=0x39475d,cyan=lit(0x62fdf0),gold=lit(0xffac42),red=lit(0xff364e);
function sedan(p,color){
 box(p,color,0,.53,0,2,.65,4);
 box(p,dark,0,1,-.24,1.76,.65,2.32);
 box(p,color,0,1.38,-.24,1.82,.13,2.25);
 for(const s of [-1,1]){
  box(p,gold,s*.67,.55,2,.44,.21,.06);
  box(p,red,s*.67,.55,-2,.44,.21,.06);
  for(const z of [-1.21,1.21])cyl(p,dark,s,.36,z,.36,.24).rotation.z=pi/2;
 }
}
export function pine(p,x,z){
 cyl(p,0x513338,x,1.85,z,.48,3.7);
 for(let j=0;j<3;j++)cone(p,[0x124143,0x195653,0x287262][j],x,3.6+j*1.65,z,2.5-j*.53,4.1);
}
export function frontier(town,sign){
 for(const {x,z,w,d,h,type} of sites){
  const b=group(town,x,0,z),hospital=type==='hospital',tower=type==='tower',tint=hospital?red:tower?gold:cyan;
  box(b,hospital?0xb8a5a5:tower?0x454663:0x315470,0,h/2,0,w,h,d);
  for(let i=0;i<4;i++){
   const wall=group(b);wall.rotation.y=i*pi/2;
   const a=(i%2?d:w)/2,r=(i%2?w:d)/2+.06;
   for(let y=1.6;y<h;y+=2.6){
    box(wall,dark,0,y,r,2*a-.4,1.5,.14);
    for(let q=1;q<2*a-1;q+=2){
     if((q+Math.floor(y)+i)%4>1)box(wall,tower?gold:lit(0x68bfd9),q-a+.31,y,r+.09,1.31,1.14,.05);
    }
   }
   for(const s of [-1,1])box(wall,steel,s*(a-.18),h/2,r,.52,h,.45);
   box(wall,tint,0,h,r,2*a,.22,.19);
   if(!tower&&(i===0||i===2)){
    box(wall,dark,0,1.83,r+.1,5,3.66,.24);
    sign(wall,hospital?'NORTHHAVEN   +   ER':'GENETICS   /   LAB 7',0,4.6,r+.37,8,1.3,hospital?'#722039':'#0f3446','#ffffff');
    if(hospital){
     box(wall,red,0,h+1.7,r,.84,3.7,.4);box(wall,red,0,h+1.7,r,3.7,.84,.4);
    }
   }
  }
  if(tower){
   for(let j=0;j<8;j++){
    const rise=1+(j*7+x*x)%5;
    box(b,steel,j-3.5,h+rise*.5,1.2*Math.sin(j),1.1,rise,6).rotation.z=.1;
    cyl(b,dark,j-3.5,h+rise,1,.1,3);
   }
  }else{
   for(const s of [-1,1]){
    cyl(b,steel,s*w*.3,h+1,0,1.65,2.5);
    cyl(b,tint,s*w*.3,h+1.95,0,1.7,.25);
   }
  }
 }
 const wreck=group(town,car.x,.68,car.z);sedan(wreck,0xc7384d);
 for(const s of [-1,1])box(wreck,steel,s*.93,-.33,-1.5,.15,1,.24);
 for(const s of [-1,1]){
  for(const x of [50,72]){
   box(town,0x30324a,s*x,-.05,-2,10,.11,89);
   for(let z=-45;z<42;z+=5)box(town,0xf2ce70,s*x,.02,z,.19,.02,2.4);
  }
  sign(town,s>0?'HOSPITAL  →':'←  LAB 7',s*44,3,-7,5,1.35,'#19203b',s>0?'#ff8a99':'#78ffdb');
  cyl(town,steel,s*44,1.5,-7,.082,3);
 }
 // A ruined roof borders the southern trail. The wolf starts here.
 box(town,steel,-47,7.45,49,6,.45,4);
 for(const s of [-1,1])box(town,dark,-47+s*2.7,3.7,49,.3,7.4,.3);
 for(const p of pines)pine(town,p.x,p.z);
 box(town,0x61484b,0,-.03,65,8,.08,42);
 sign(town,'HAUNTED WOODS',0,4.6,46,9,1.28,'#412d38','#ffca75').rotation.y=pi;
 for(const s of [-1,1]){
  box(town,0x493444,s*4.2,2.3,46,.41,4.6,.41);
  for(let i=0;i<8;i++){
   const z=49+i*5;
   cyl(town,steel,s*4,1.02,z,.07,2);
   box(town,gold,s*4,2,z,.29,.49,.29);
  }
 }
 // Continuous downward ramp beneath the southern retaining wall.
 const ramp=box(town,steel,0,-3.13,92,92,.28,Math.hypot(12,6)+.15);
 ramp.rotation.x=Math.atan(.5);
 box(town,0x224356,0,-6.1,113,92,.2,30);
 box(town,0x355064,0,-.34,114,92,.66,30);
 box(town,steel,0,-2.75,128,93,7,.6);
 for(const s of [-1,1]){
  box(town,steel,s*46,-2,107,.5,10,42);
  box(town,steel,s*68,1.8,86,44,3.6,.42);
  for(const z of [104,119])box(town,steel,s*14,-3,z,2,6,2);
  for(let i=0;i<5;i++){
   const x=s*(4+i*9);
   pipe(town,0xa45846,[x,-1.27,99],[x,-1.27,128],.47);
   for(let z=100;z<128;z+=4)cyl(town,cyan,x,-1.27,z,.5,.17).rotation.x=pi/2;
   box(town,lit(0x199e9f),x,-5.997,113,2,.02,30);
  }
 }
 box(town,steel,0,1.7,99,92,4,.8);
 sign(town,'↓   FLOODGATE SEWERS   ↓',0,1,98.5,15,2,'#092836','#88fff1').rotation.y=pi;
 sign(town,'NORTH   /   EXIT',0,-1.6,99.5,7,1.12,'#092836','#88fff1');
}
function effect(type){
 const root=group(),prop=group(root);
 const color={acid:0x94ff31,web:0xf9fcff,bolt:0xcd60ff,crack:0xb358ff,flame:0xff6416}[type]||0xff5346;
 const ring=new T.Mesh(new T.RingGeometry(.88,1,32),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
 ring.rotation.x=-pi/2;root.add(ring);
 if(type==='car')sedan(prop,0xc6503a);
 if(type==='web')for(let i=0;i<6;i++)box(prop,lit(color),0,0,0,1.1,.05,.05).rotation.y=i*pi/6;
 if(type==='arrow'){
  box(prop,0xe7c59a,0,0,0,.07,.07,1.6);
  cone(prop,gold,0,0,.9,.16,.42).rotation.x=pi/2;
 }
 if(type==='crack'){
  cyl(prop,0x170f27,0,-.02,0,2.12,.035);
  for(let i=0;i<10;i++){
   const a=i*.628;
   stone(prop,0x47415d,1.6*Math.cos(a),.06,1.6*Math.sin(a),.52,.3,.5);
   pipe(prop,lit(0xb755ff),[0,.03,0],[Math.cos(a)*1.4,.05,Math.sin(a)*1.4],.06);
  }
 }
 if(type==='bolt'||type==='crack'){
  for(let i=0;i<10;i++){
   const pt=j=>type==='bolt'?[.58*Math.sin(4*j),j*1.75,0]:[.39*Math.sin(4*j),0,j*.4-2];
   pipe(prop,lit(color),pt(i),pt(i+1),.15);
  }
 }
 if(type==='acid')cyl(prop,lit(color),0,0,0,1.3,.02);
 if(type==='flame')for(let i=-1;i<=1;i++)cone(prop,i?lit(color):gold,i*.58,.54,0,.57,1.7-i*.34);
 bake(prop,'mw-eff-'+type);
 return {root,prop,ring,type};
}
export function hazardDisplay(scene){
 const pool=[];
 return (list,t)=>{
  pool.forEach(o=>o.root.visible=false);
  for(const e of list){
   let o=pool.find(v=>v.type===e.type&&!v.root.visible);
   if(!o){o=effect(e.type);pool.push(o);scene.add(o.root)}
   const {root,prop,ring}=o;
   root.visible=true;root.position.set(e.x,elevation(e.z)+.09,e.z);
   ring.scale.setScalar(e.r);ring.visible=e.type!=='crack';
   const flying=['arrow','car','web'].includes(e.type),u=Math.max(0,-e.age/e.delay);
   prop.visible=flying||e.age>=0;
   if(flying){
    prop.position.set((e.fromX-e.x)*u,1+u+Math.sin(u*pi)*(e.type==='car'?6:1),(e.fromZ-e.z)*u);
    prop.rotation.y=Math.atan2(e.x-e.fromX,e.z-e.fromZ);
    prop.rotation.x=e.type==='car'?u*9:0;
   }else if(e.type==='flame')prop.scale.y=1+.25*Math.sin(t*14+e.x);
  }
 };
}
