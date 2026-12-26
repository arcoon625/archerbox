import * as T from '../../vendor/three.module.js';
const forms={
 box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,18,12),tube:new T.CylinderGeometry(.5,.5,1,24),
 cone:new T.ConeGeometry(.5,1,14),ring:new T.TorusGeometry(.4,.1,10,32)
};
const paint=new T.MeshStandardMaterial({roughness:.69});
const white='#fff9ee',ink='#252340',gold='#ffbc24',brown='#854324',choc='#74383a';
function batch(parent,x=0,z=0){
 const group=new T.Group(),store={};
 group.position.set(x,0,z);parent.add(group);
 const add=kind=>(color,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0)=>{
  const obj=new T.Object3D();
  obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix();
  (store[kind]??=[]).push([obj.matrix,new T.Color(color)]);
 };
 function finish(){
  for(const [kind,items] of Object.entries(store)){
   const inst=new T.InstancedMesh(forms[kind],paint,items.length);
   items.forEach(([m,c],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,c)});
   inst.castShadow=inst.receiveShadow=true;group.add(inst);
  }
  return group;
 }
 return {box:add('box'),ball:add('ball'),tube:add('tube'),cone:add('cone'),ring:add('ring'),finish};
}
function prop(parent,m,b){
 const {box,ball,tube,cone,ring,finish}=batch(parent,b.x,b.z);
 const {w,d,k,i,color}=b,c=m.colors[color],a=m.colors[(color+2)%6],h=2.6+i%3*.35;
 const sides=[-1,1],pi=Math.PI;
 const stripe=(y,col=white)=>box(col,0,y,0,w+.05,.14,d+.05);
 switch(k){
  case 'V':case 'H':
   box(c,0,2,0,w,4,d);stripe(.18,brown);stripe(3.88,white);
   for(let j=-2;j<=2;j++)box('#e9c968',k==='H'?j*.87:0,2, k==='V'?j*.87:0,k==='V'?w+.016:.035,3.6,k==='H'?d+.016:.035);
   if(i%2)box(ink,0,2.3,d/2+.03,.66,.28,.08);
   break;
  case 'X':
   box(c,0,2.25,0,3.2,4.5,3.2);stripe(.28);stripe(4.3);
   for(const s of sides){
    for(let y=0;y<3;y++)box(ink,0,1+y*1.3,s*1.61,.54,.85,.07);
    for(const t of sides)box(c,s*1.21,4.85,t*1.21,.78,.83,.78);
   }
   tube(ink,0,5.51,0,.12,2.02,.12);box(a,.64,6.12,0,1.34,.73,.1);break;
  case 'B':
   for(const s of sides){
    box(ink,s*1.37,.53,0,.18,1.06,1.44);
    box(ink,s*1.37,1.3,-.65,.14,1.7,.16);
   }
   for(let j=-1;j<=1;j++)box(c,0,1,.48*j,w,.19,.44);
   for(let j=0;j<3;j++)box(c,0,1.29+j*.36,-.72,w,.32,.15);
   break;
  case 'T':
   tube(brown,0,1.1,0,.87,2.2,.87);
   if(m.id===7||m.id===1){
    for(let j=0;j<3;j++)cone(j===1?'#289968':c,0,2.48+j*.96,0,3.8-j*.72,2.76,3.8-j*.72);
    for(const s of sides)ball(gold,s*.51,1.95,1,.21);
   }else{
    tube(gold,0,.74,0,1.95,1.45,1.95);
    for(let j=-2;j<=2;j++)ball(c,j*.36,2.39-.1*Math.abs(j),0,.75,2.8,1,-j*.32);
   }break;
  case 'K':
   box(c,0,1.42,0,w,2.84,d);
   for(const s of sides){
    for(const t of sides){
     box(brown,t*1.47,1.4,s*1.61,.24,2.84,.12);
     box(brown,0,1.4+t*1.28,s*1.61,w,.24,.12);
    }
    box('#f3b560',0,1.4,s*1.62,3.78,.24,.11,s*.7);
   }break;
  case 'U':
   box(c,0,.78,0,3.2,1.56,3.2);stripe(1.45,gold);
   ring(gold,0,2.83,0,2.52,2.52,2.52,0,0,i);
   box(a,0,2.77,0,1.04,1.04,1.04,.7,.72,.24);break;
  case 'P':
   tube(c,0,2,0,2.65,4,2.65);
   for(const y of [.19,3.85]){tube(white,0,y,0,3.18,.38,3.18);tube(gold,0,y+.24,0,2.87,.12,2.87)}
   break;
  case 'A':
   box(c,0,1.86,0,3,3.72,2);
   for(const s of sides){
    box(gold,0,2.1,s*1.02,2.56,2.44,.12);box(white,0,2.1,s*1.1,2.31,2.2,.06);
    ball(a,-.35,2.4,s*1.17,1.01,1.01,.05);box(c,.31,1.8,s*1.2,.93,.93,.06,.62);
    box(gold,0,.6,s*1.04,1.05,.22,.08);
   }break;
  case 'D':
   box(c,0,2,0,w,4,d);
   for(const s of sides){
    box('#582745',0,1.59,s*.73,1.92,3.18,.14);box(brown,0,1.49,s*.82,1.68,2.98,.08);
    box(gold,0,2.21,s*.89,.77,.33,.07);ball(gold,.55,1.32,s*.97,.22);
    for(const t of sides)box('#ffe5ab',t*1.7,2.26,s*.8,.37,.8,.26);
   }
   stripe(3.8,gold);break;
  case 'S':
   box(c,0,.63,0,4,1.08,2);box(c,0,1.5,-.7,4,1.83,.68);
   for(const s of sides){
    box(c,s*1.75,1.02,0,.55,1.45,2.08);box(a,s*.79,1.24,.24,1.58,.31,1.47);
    box(white,s*1.04,1.82,-.07,.85,.87,.43,s*.19,.12);
   }break;
  case 'G':
   for(const s of sides){
    box(ink,s*.57,.97,0,1.03,1.94,1.14);box(white,s*.57,.29,.19,1.1,.54,1.46);
    box(c,s*1.42,2.86,0,.64,2.5,1,-s*.13);
   }
   box(c,0,3.02,0,2.31,2.37,1.44);box('#ffca90',0,5.13,0,2.12,2.05,1.76);
   for(const s of sides)box(ink,s*.43,5.22,.9,.18,.35,.05);
   box(ink,0,4.72,.9,.55,.105,.05);box(a,0,6.12,0,2.32,.62,1.92);box(a,0,5.91,.92,2.29,.15,1.12);
   break;
  case 'Q':
   box(c,0,1.89,0,w,3.78,d);stripe(3.64,white);stripe(.25,white);
   for(const s of sides)for(const t of sides){
    ring(gold,t*.89,2.51,s*1.79,1,1,1);ball(ink,t*.89,2.51,s*1.79,.71,.71,.11);
   }
   tube(ink,0,4.6,0,.14,2,.14);box('#ff443c',.64,5.2,0,1.32,.8,.12);break;
  case 'F':
   tube(c,0,1.37,0,2.52,2.74,2.52);
   for(const y of [.2,2.47,1.34])tube(ink,0,y,0,2.59,.16,2.59);
   ring(white,0,2.79,0,1.94,1.94,1.94,0,pi/2);break;
  case 'C':
   tube(c,0,h/2,0,w,h,w);tube(white,0,.29,0,3.23,.21,3.23);
   tube(i%2?choc:white,0,h,0,3.37,.3,3.37);
   for(let j=0;j<18;j++){
    const q=j*pi/9;
    ball(i%2?choc:white,1.5*Math.cos(q),h-.07,1.5*Math.sin(q),.57,.5+j%3*.24,.55);
    box(m.colors[j%6],Math.cos(q*2)*1.1,h+.17,Math.sin(q*2)*1.1,.34,.09,.12,0,0,q);
   }
   ball('#ee3156',0,h+.43,0,.89);tube('#48b272',.13,h+.97,0,.11,.63,.11,-.41);break;
  case 'J':
   box(c,0,1.2,0,3.18,2.4,3.18);
   for(const s of sides)box(white,0,1.2,s*1.6,.52,2.4,.05);
   box(white,0,2.41,0,.51,.08,3.22);
   for(const s of sides)ring(a,s*.47,2.71,0,1.22,.73,1.25,s*.43);break;
  case 'L':
   tube(white,0,1.8,0,.42,3.6,.42);
   ball(c,0,4,0,3.32,3.32,.94);
   for(let j=0;j<76;j++){
    const q=j*.185,r=.1+j*.017;
    ball(white,Math.cos(q)*r,4+Math.sin(q)*r,.435-r*r*.087,.28);
   }break;
  case 'I':
   for(let j=0;j<3;j++)ring(j===1?white:c,0,.38+.68*j,0,3.23,3.23,3.23,0,pi/2);break;
  case 'R':
   for(const s of sides){
    tube(a,s*1.52,1.61,-1.79,.24,3.22,.24);
    box(c,s*1.49,2,.03,.42,1.03,5.29,0,.62);
   }
   box(c,0,1.68,0,3.2,.36,5.26,0,.62);box(white,0,.21,2.05,3.38,.37,.85);break;
  case 'W':
   tube(c,0,.63,0,w,1.26,w);tube('#99edff',0,1.25,0,2.98,.14,2.98);
   tube(white,0,1.88,0,.54,1.24,.54);
   for(let j=-3;j<=3;j++)ball('#5de2ff',j*.33,2.64-j*j*.107,0,.36,.51,.36,j*.32);
   break;
 }
 return finish();
}
export function scenery(m){
 const root=new T.Group(),solids=[...m.blocks],objects=m.blocks.map(b=>prop(root,m,b)),{box,tube,ball,cone,finish}=batch(root);
 const water=m.id===5||m.id===8,room=m.id===0||m.id===2||m.id===3;
 box(water?'#0088d1':'#7964c8',0,-.95,0,30.5,1.49,30.5);
 for(const {x,z,floor} of m.tiles){
  box(m.colors[floor],x,-.12,z,5.985,.24,5.985);
  if(m.id===1&&floor===1)for(const t of [-1,1])box(white,x+(x===0?0:t*1.54),.019,z+(x===0?t*1.54:0),x===0?.14:1.59,.026,x===0?1.59:.14);
  if(m.id===5)for(let j=-2;j<=2;j++)box('#ae5c38',x+j*1.18,.005,z,.035,.014,5.99);
  if(m.id===6||m.id===7)for(let j=0;j<6;j++)box(m.id===6?white:'#97f373',x+Math.sin(j*10)*2.58,.016,z+Math.cos(j*7)*2.41,.29,.026,.106,0,0,j);
 }
 for(const s of [-1,1])for(const axis of [0,1]){
  const edge=batch(root);
  const wall=(col,x,y,w,h,d)=>edge.box(col,axis?15.24*s:x,y,axis?x:15.24*s,axis?d:w,h,axis?w:d);
  if(room){
   wall(m.colors[0],0,2,30.5,4,.48);
   for(let j=-14;j<=14;j+=4)wall(white,j,3.5,2.1,.18,.53);
   wall(m.colors[1],0,.3,30.5,.56,.54);
  }else{
   for(let i=-15;i<=15;i+=3)wall(white,i,.65,.31,1.3,.31);
   wall(m.id===6?'#ff378a':white,0,.92,30.4,.17,.22);
  }
  solids.push({x:axis?15.24*s:0,z:axis?0:15.24*s,w:axis?.52:30.5,d:axis?30.5:.52});
  objects.push(edge.finish());
 }
 if(water){
  box('#189bdd',0,-1.18,0,180,.22,180);
  for(let j=0;j<176;j++)box('#8eeaff',Math.sin(j*31)*34,-1.045,Math.cos(j*4)*33,1+j%3,.03,.15);
 }
 for(let j=0;j<32;j++){
  const q=j*.19635,x=Math.cos(q)*34,z=Math.sin(q)*34;
  if(!room&&!water){
   if(m.id===6){
    tube(j%2?'#ff93c2':'#b793ff',x,0,z,8,4+j%6,8);
    ball(j%2?'#fff5ff':'#ffd6ed',x,2+j%6*.5,z,8.12,2,8.12);
   }else cone('#40c88e',x,0,z,10,8+j%5*2,10);
  }
  if(j%2===0)for(let k=-1;k<=1;k++)ball(white,x+k*2.3,6+j%7-1.1*Math.abs(k),z,6,4,4);
 }
 finish();root.userData={objects,solids};return root;
}
