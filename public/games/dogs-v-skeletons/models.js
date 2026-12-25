import * as T from '../../vendor/three.module.js';
import {dogs,enemies} from './rules.js?v=pack2';
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10),rod=new T.CylinderGeometry(1,1,1,12),
 tip=new T.ConeGeometry(1,1,9),rock=new T.DodecahedronGeometry(1),paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.75});
const inks=new Map(),pieces=new Map();
export const pi=Math.PI;
export function group(parent,x=0,y=0,z=0){
 const obj=new T.Group();parent?.add(obj);obj.position.set(x,y,z);return obj;
}
export function mesh(p,geo,c,x,y,z,w,h,d){
 if(!c?.isMaterial&&!inks.has(c))inks.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));
 const m=new T.Mesh(geo,c?.isMaterial?c:inks.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);p.add(m);return m;
}
export const box=(p,c,...args)=>mesh(p,cube,c,...args);
export const ball=(p,c,...args)=>mesh(p,sphere,c,...args);
export const stone=(p,c,...args)=>mesh(p,rock,c,...args);
export const cyl=(p,c,x,y,z,r,h)=>mesh(p,rod,c,x,y,z,r,h,r);
export const cone=(p,c,x,y,z,r,h)=>mesh(p,tip,c,x,y,z,r,h,r);
export function pipe(p,c,a,b,r){
 const u=new T.Vector3(...a),v=new T.Vector3(...b),cen=u.clone().lerp(v,.5);
 const m=cyl(p,c,cen.x,cen.y,cen.z,r,u.distanceTo(v));
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m;
}
export function lit(c){
 const label='lit'+c;
 if(!inks.has(label))inks.set(label,new T.MeshBasicMaterial({color:c}));
 return inks.get(label);
}
// Bake each rigid body part once so a whole moving limb needs only one draw.
export function bake(g,key){
 let geo=key&&pieces.get(key);
 if(!geo){
  const pos=[],nor=[],col=[],idx=[],v=new T.Vector3();
  g.updateWorldMatrix(true,true);
  const inv=g.matrixWorld.clone().invert();
  g.traverse(m=>{
   if(!m.isMesh)return;
   const mat=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),nm=new T.Matrix3().getNormalMatrix(mat);
   const {position,normal}=m.geometry.attributes,start=pos.length/3;
   for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(mat);pos.push(v.x,v.y,v.z);
    v.fromBufferAttribute(normal,i).applyNormalMatrix(nm);nor.push(v.x,v.y,v.z);
    const c=m.material.color;col.push(c.r,c.g,c.b);
   }
   const ix=m.geometry.index;
   for(let j=0;j<(ix?.count??position.count);j++)idx.push(start+(ix?ix.getX(j):j));
  });
  geo=new T.BufferGeometry();geo.setIndex(idx);
  for(const [name,data] of [['position',pos],['normal',nor],['color',col]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
  if(key)pieces.set(key,geo);
 }
 g.clear();g.add(new T.Mesh(geo,paint));return g;
}
const dark=0x181529,gold=0xffb42b,milk=0xfff8e5,metal=0x495875;
function gun(p,i){
 const g=group(p),long=i>=6,minigun=i===9,len=minigun ? .95:long ? .8:.48;
 const accent=[0xffae19,0xff5526,0x34d7ec,0x96e03a,0xffb01b][i-5]||0x30e3fc;
 box(g,dark,0,0,0,.32,.32,.65);box(g,metal,0,.12,.02,.34,.14,.56);
 box(g,accent,0,.13,0,.35,.06,.35);box(g,dark,0,-.25,-.12,.16,.29,.21).rotation.x=-.28;
 if(minigun){
  for(let j=0;j<6;j++){
   const x=Math.sin(j*pi/3)*.161,y=Math.cos(j*pi/3)*.161;
   pipe(g,metal,[x,y,.2],[x,y,1.24],.072);
   pipe(g,dark,[x,y,1.24],[x,y,1.255],.047);
  }
  for(const z of [.23,.48,1])pipe(g,dark,[0,0,z],[0,0,z+.14],.252);
  for(const z of [.37,.99])pipe(g,gold,[0,0,z],[0,0,z+.05],.254);
  pipe(g,metal,[-.37,-.1,0],[.37,-.1,0],.27);
  for(let j=0;j<7;j++)cyl(g,gold,-.33,-.06-j*.06,-.14-j*.068,.052,.22).rotation.z=pi/2;
 }else{
  for(const x of i===6?[-.08,.08]:[0]){
   pipe(g,metal,[x,0,.24],[x,0,len],.076);
   pipe(g,dark,[x,0,len-.12],[x,0,len+.06],.089);
   pipe(g,accent,[x,0,len-.07],[x,0,len-.03],.092);
  }
  if(long){
   box(g,accent,0,-.05,.39,.24,.13,.26);
   box(g,dark,0,-.21,.14,.18,.31,.18).rotation.x=.25;
   if(i===8)pipe(g,dark,[0,.27,-.18],[0,.27,.28],.097);
  }
 }
 bake(g,'gun'+i);return g;
}
export function dogModel(i){
 const d=dogs[i],g=group(),body=group(g),head=group(body,0,d.armed?1.34:.94,d.armed ? .03:.45);
 const {coat,mark,ears}=d,legs=[],black=0x231e2c,small=i===5||i===9;
 const shiba=d.name==='Shiba Inu',collie=d.name==='Border Collie',fluffy=d.name==='Samoyed',saint=d.name==='Saint Bernard';
 const markings=i===4||i===6||i===7||i===5||shiba;
 if(saint)body.scale.set(1.12,1.06,1.1);
 if(shiba)body.scale.setScalar(.94);
 ball(head,coat,0,.035,0,.52,.45,.44);
 if(!markings)ball(head,mark,0,.08,.373,.11,.34,.09);
 for(const s of [-1,1]){
  const floppy=ears==='floppy'||ears==='spots'||ears==='fold';
  const ear=group(head,s*(floppy ? .444:.38),.31,-.06);
  ear.rotation.z=-s*(floppy ? .15:.42);
  if(shiba)ear.scale.set(.85,.82,1);
  if(collie){
   ear.rotation.z=-s*.57;
   cone(ear,coat,0,.13,0,.21,.48);
   ball(ear,black,0,.225,.082,.147,.14,.102);
  }else if(floppy){
   ball(ear,i===2||saint?black:i===5?mark:coat,0,-.2,0,.192,ears==='fold' ? .26:.443,.19);
   ball(ear,i===0?0x773419:0x422939,s*.016,-.21,.07,.16,ears==='fold' ? .19:.3,.14);
  }else if(ears==='bat'){
   ball(ear,coat,0,.185,0,.225,.345,.134);ball(ear,0xe59394,0,.19,.056,.166,.271,.095);
  }else{
   cone(ear,coat,0,.145,0,.226,ears==='tall' ? .71:.58);
   cone(ear,i===7?0xbf6448:0xffb99e,0,.125,.101,.125,.37);
  }
  if(shiba||fluffy){
   ball(head,mark,s*.293,-.09,.279,.215,.14,.127).rotation.z=s*.37;
   if(fluffy)for(let j=0;j<4;j++)ball(head,j%2?mark:coat,s*(.41-.048*j),.012-.088*j,.09,.156,.172,.183);
  }
  if(collie){
   ball(head,mark,s*.24,-.174,.28,.217,.13,.115).rotation.z=s*.42;
   if(s===1)ball(head,0x82788e,.248,.113,.333,.139,.153,.09);
  }
  if(saint){
   ball(head,0x482b28,s*.255,.065,.299,.21,.225,.124);
   ball(head,mark,s*.122,-.155,.38,.195,.15,.132);
  }
  if(i===0||i===2||i===3||i===5)ball(head,i===2||i===5?black:i===0?0x934023:mark,s*.235,.05,.328,.209,.2,.105);
  if(markings||i===9)ball(head,i===5?coat:mark,s*.232,.205,.371,.086,.043,.038).rotation.z=-s*.17;
  ball(head,black,s*.231,.051,.404,.096,.116,.064);
  ball(head,i===3||collie&&s===1?0x57e5ff:milk,s*.208,.088,.463,.031,.034,.015);
  ball(head,mark,s*.113,-.128,.415,.177,.131,small ? .105:.16);
 }
 ball(head,black,0,-.214,.412,.17,.121,.067);
 ball(head,0xff6576,0,-.277,.47,.084,.102,.043);
 ball(head,black,0,-.061,small ? .519:.574,.121,.079,.065);
 ball(head,0x706479,-.034,-.031,small ? .573:.629,.039,.018,.012);
 bake(head,'doghead'+i);
 const trunk=group(body);
 const h=d.armed ? .795:.565;
 ball(trunk,coat,0,h,0,.366,d.armed ? .495:.33,d.armed ? .3:.584);
 ball(trunk,mark,0,h-.043,d.armed ? .174:.25,.298,.293,.303);
 if(i===2)for(const s of [-1,1])for(let j=0;j<3;j++)ball(trunk,black,s*.285,h+.08,-.26+j*.23,.077,.083,.085);
 if(collie||fluffy||saint)for(const s of [-1,1]){
  for(let j=0;j<3;j++)ball(trunk,mark,s*.251,h+.15-j*.102,.244+j*.037,.148,.15,.173);
  if(fluffy)for(let j=0;j<4;j++)ball(trunk,coat,s*.231,h+.05,-.348+j*.14,.188,.242,.162);
 }
 const collar=fluffy?0x35adff:collie?0x70d333:shiba?0x108f7e:d.armed?0x1eacb8:0xec3946;
 if(saint){
  // A rescue barrel and two brass bands hang from the collar.
  pipe(trunk,0x803e24,[-.25,.514,.604],[.25,.514,.604],.133);
  for(const x of [-.165,.165])pipe(trunk,gold,[x-.022,.514,.604],[x+.022,.514,.604],.142);
 }
 cyl(trunk,collar,0,h+.195,d.armed?0:.319,.362,.109);
 ball(trunk,gold,0,h+.11,d.armed ? .395:.662,.078,.093,.04);
 if(d.armed){
  cyl(trunk,0x252a43,0,.67,0,.401,.13);
  for(const s of [-1,1]){
   pipe(trunk,coat,[s*.29,.899,.03],[s*.235,.688,.56],.121);
   ball(trunk,mark,s*.21,.707,.565,.133,.132,.155);
  }
  const weapon=gun(body,i);weapon.position.set(0,.747,.597);weapon.rotation.y=-.26;
  body.userData.gun=weapon;
 }
 bake(trunk,'dogbody'+i);
 for(const s of [-1,1])for(const k of d.armed?[0]:[-1,1]){
  const leg=group(body,.214*s,.49,.336*k);
  ball(leg,coat,0,-.158,0,.132,.244,.141);ball(leg,mark,0,-.379,.054,.15,.113,.176);
  legs.push(bake(leg,'dogleg'+i));
 }
 const tail=group(body,0,h,d.armed?-.18:-.443);
 if(shiba||fluffy){
  for(let j=0;j<9;j++){
   const a=j*.52,r=fluffy?.158:.107;
   ball(tail,j<6?coat:mark,.053*Math.sin(a),.23*(1-Math.cos(a)),-.1-.2*Math.sin(a),r,r,r);
  }
 }else{
  pipe(tail,coat,[0,0,0],[0,.24,-.254],.095);ball(tail,mark,0,.25,-.26,.096,.107,.099);
  if(collie)ball(tail,mark,0,.324,-.33,.085,.145,.126).rotation.x=-.8;
 }
 bake(tail,'tail'+i);
 g.userData.tick=(t,go,bang=0)=>{
  body.position.y=Math.sin(t*(go?15:3))*(go ? .046:.017);
  const bite=d.armed?0:bang;
  head.position.z=(d.armed ? .03:.45)+bite*.18;
  head.rotation.z=Math.sin(t*2)*.052;head.rotation.x=Math.sin(t*3)*.06+bite*.31;
  body.rotation.x=bite*.19;
  tail.rotation.y=Math.sin(t*11)*.71;
  legs.forEach((l,j)=>l.rotation.x=go?Math.sin(t*14)*.63*([0,3].includes(j)?1:-1):0);
  if(body.userData.gun)body.userData.gun.position.z=.597-bang*.105;
 };
 return g;
}
export function skull(p,c=milk,glow=0xff3939){
 ball(p,c,0,.02,0,.435,.402,.352);
 box(p,c,0,-.121,.129,.69,.301,.405);
 for(const s of [-1,1]){
  ball(p,dark,s*.176,.002,.323,.145,.149,.071);
  ball(p,lit(glow),s*.171,-.005,.393,.054,.065,.023);
  box(p,c,s*.186,.13,.373,.305,.082,.07).rotation.z=s*.37;
  ball(p,dark,s*.034,-.148,.349,.039,.052,.02);
 }
 for(let j=-2;j<=2;j++)box(p,c,.104*j,-.285,.22,.084,.128,.174);
}
export function skeleton(i){
 const {color,size}=enemies[i],g=group(),body=group(g),fixed=group(body),legs=[],arms=[],boss=i===5;
 const bone=boss?0xdd3544:0xfff0cf,armor=boss?0x542038:0x444563;
 const head=group(fixed,0,1.65,.06);
 skull(head,bone,color);
 if(i===1||i===2){
  cyl(head,color,0,.21,0,.421,.11);
  box(head,color,.444,.205,-.18,.36,.094,.09).rotation.z=.4;
 }
 if(i>=3){
  ball(head,armor,0,.244,-.04,.496,.301,.424);
  cyl(head,boss?0xffad48:color,0,.184,-.02,.489,.089);
  for(const s of [-1,1]){
   pipe(head,bone,[s*.35,.27,0],[s*.585,.397,0],.094);
   cone(head,bone,s*.61,.525,0,.105,.424).rotation.z=-s*.255;
  }
 }
 if(boss){
  for(let j=-1;j<=1;j++)cone(head,gold,j*.199,.55,.24,.106,j===0 ? .42:.289);
  for(const s of [-1,1])cone(head,0xffe6b1,s*.191,-.352,.275,.06,.25).rotation.z=pi;
 }
 cyl(fixed,bone,0,1,0,.076,.92);
 for(let j=0;j<3;j++)ball(fixed,bone,0,1.22-.136*j,0,.359-.036*j,.061,.182);
 ball(fixed,bone,0,.726,0,.264,.116,.162);
 box(fixed,armor,0,.805,0,.55,.127,.32);box(fixed,color,0,.805,.17,.161,.134,.066);
 if(i>0)cyl(fixed,color,0,1.337,0,.267,.145);
 if(i>=3){
  box(fixed,armor,0,1.141,0,.69,.333,.405);
  box(fixed,color,0,1.17,.221,.158,.158,.04).rotation.z=.785;
 }
 bake(fixed,'skull'+i);
 for(const s of [-1,1]){
  const leg=group(body,s*.165,.711,0),arm=group(body,s*.365,1.254,0);
  for(const limb of [leg,arm]){
   cyl(limb,bone,0,-.169,0,.058,.328);
   ball(limb,bone,0,-.34,0,.084,.088,.088);
   pipe(limb,bone,[0,-.325,0],[0,-.625,.082],.06);
   ball(limb,bone,0,-.622,.121,.106,.084,limb===leg ? .176:.118);
  }
  ball(arm,i>=3?armor:bone,0,0,0,i>=3 ? .188:.108,.117,.143);
  if(s===-1&&i>=2){
   cyl(arm,0x6d392e,0,-.58,.205,.043,1.16);
   if(i===2)ball(arm,color,0,.029,.2,.134,.144,.135);
   else{box(arm,armor,0,-.063,.195,.374,.339,.345);box(arm,color,0,-.05,.199,.397,.071,.354)}
  }
  legs.push(bake(leg,'skleg'+i));arms.push(bake(arm,'skarm'+i+s));
 }
 g.scale.setScalar(size);
 g.userData.tick=(t,n)=>{
  body.position.y=.035*Math.sin(t*4)+.049*Math.abs(Math.sin(n.step));
  body.rotation.x=n.wind?-.19:n.attack ? .32:.073;
  legs.forEach((l,j)=>{
   const stride=Math.sin(n.step)*(j?-1:1)*.62;
   l.rotation.x=stride;
   arms[j].rotation.x=n.wind?-2.55:n.attack?-1.3:-.44-stride*.65;
  });
  body.rotation.z=n.hitFlash>0 ? .13:0;
 };
 return g;
}
export function ranger(){
 const hero=group(),body=group(hero),legs=[];
 const blue=0x2681e7,navy=0x1b294a,skin=0xffba82;
 const chest=group(body);
 box(chest,blue,0,1,0,.73,.805,.479);
 ball(chest,skin,0,1.686,.035,.419,.409,.409);
 ball(chest,0x542f2c,0,1.73,-.076,.435,.419,.39);
 for(const s of [-1,1]){
  box(chest,dark,s*.152,1.679,.405,.066,.126,.04);
  ball(chest,skin,s*.41,1.64,0,.079,.115,.086);
  pipe(chest,blue,[s*.34,1.219,0],[s*.365,1,.406],.151);
  ball(chest,skin,s*.321,1,.469,.137,.145,.134);
 }
 ball(chest,blue,0,1.929,0,.483,.289,.465);
 ball(chest,navy,0,1.872,.375,.471,.058,.348);
 box(chest,navy,0,1.931,-.441,.415,.09,.052);
 box(chest,gold,0,1.937,-.471,.147,.083,.033);
 cyl(chest,0xff5432,0,1.351,0,.45,.166);
 box(chest,navy,0,.989,-.3,.602,.604,.263);
 box(chest,0x3775bc,0,1.066,-.438,.53,.329,.091);
 box(chest,gold,0,.992,-.503,.114,.149,.04);
 bake(chest);
 for(const s of [-1,1]){
  const l=group(body,s*.19,.699,0);
  box(l,navy,0,-.251,0,.323,.569,.349);
  box(l,milk,0,-.571,.06,.333,.24,.468);box(l,blue,0,-.597,.06,.342,.09,.475);
  legs.push(bake(l));
 }
 const blaster=gun(hero,4);blaster.position.set(-.31,1.09,.59);
 hero.userData.tick=(t,go,shot)=>{
  legs.forEach((l,j)=>l.rotation.x=go ? .67*Math.sin(t*12+j*pi):0);
  body.position.y=.025*Math.sin(t*(go?12:3));blaster.position.z=.59-shot*.13;
 };
 return {hero,body,blaster};
}
