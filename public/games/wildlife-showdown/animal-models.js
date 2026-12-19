import * as T from '../../vendor/three.module.js';
import {makeDinosaur} from '../jurassic-island/dinosaurs.js';
import {animalMaterial as material,sculpt} from './animal-surfaces.js?v=fossils1';

// The models face local +Z. Shared primitives keep the animals inexpensive to draw on phones.
const sphere=new T.SphereGeometry(1,32,24);
const cone=new T.ConeGeometry(1,1,12);
const white=new T.MeshStandardMaterial({color:0xe9dbc0,roughness:.63});
const dark=new T.MeshStandardMaterial({color:0x201a19,roughness:.65});
const glint=new T.MeshBasicMaterial({color:0xffe4ad});
function group(parent,x=0,y=0,z=0){
 const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node;
}
function shape(parent,mat,x,y,z,w,h,d,geo=sphere){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;
 parent.add(o);return o;
}
function taper(parent,mat,points,radii,sides=10,paint=null){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const segments=Math.max(8,points.length*5),frames=curve.computeFrenetFrames(segments,false);
 const positions=[],indices=[],uvs=[],colors=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,c=curve.getPointAt(t),r=t*(radii.length-1);
  const radius=T.MathUtils.lerp(radii[Math.floor(r)],radii[Math.min(radii.length-1,Math.floor(r)+1)],r%1);
  for(let j=0;j<=sides;j++){
   const a=j/sides*Math.PI*2,v=c.clone().addScaledVector(frames.normals[i],Math.cos(a)*radius).addScaledVector(frames.binormals[i],Math.sin(a)*radius);
   positions.push(v.x,v.y,v.z);uvs.push(t,j/sides);
   if(paint)colors.push(...paint(t,a).toArray());
   if(i&&j){const k=i*(sides+1)+j;indices.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
 if(paint){
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mat=mat.clone();mat.color.set(0xffffff);mat.vertexColors=true;
 }
 return shape(parent,mat,0,0,0,1,1,1,geo);
}
function tooth(parent,x,y,z,length,angle=0){
 const o=shape(parent,white,x,y,z,length*.29,length,length*.29,cone);
 o.rotation.z=angle;return o;
}
function eye(parent,x,y,z,size,side,color=0xb88f48){
 const globe=group(parent,x,y,z);
 globe.rotation.y=side*.69;
 const iris=material(color,null,{roughness:.24});
 const pupil=material(0x141617,null,{roughness:.19});
 shape(globe,dark,0,0,0,size*1.13,size*.75,size*.42);
 shape(globe,iris,0,0,size*.27,size*.67,size*.61,size*.24);
 shape(globe,pupil,0,0,size*.43,size*.42,size*.52,size*.16);
 shape(globe,glint,-size*.19,size*.24,size*.541,size*.14,size*.12,size*.043);
}
function tinted(parent,mat,sections,paint,sides=32){
 const tint=mat.clone();tint.color.set(0xffffff);tint.vertexColors=true;
 return shape(parent,tint,0,0,0,1,1,1,sculpt(sections,paint,sides));
}
function colorRamp(base,cream){
 const fur=new T.Color(base),under=new T.Color(cream);
 return (vertical,weight=.72)=>fur.clone().lerp(under,T.MathUtils.smoothstep(-vertical,.20,.96)*weight)
  .multiplyScalar(1-Math.max(0,vertical)*.15);
}
function whiskers(parent,h,z,count,color,length){
 const vertices=[];
 for(const side of [-1,1])for(let i=0;i<count;i++){
  const x=side*h*(.44+i*.07),y=-h*(.33+i*.063),reach=h*(1.2+i*.15)*length;
  const middle=[x+side*reach*.54,y+.015-i*.005,z+.044-i*.028];
  vertices.push(x,y,z-i*.035,...middle,...middle,x+side*reach,y+.026-i*.018,z+.089-i*.09);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 parent.add(new T.LineSegments(g,new T.LineBasicMaterial({color,transparent:true,opacity:.48})));
}
function earShape(parent,coat,inner,x,y,z,h,side,pointed){
 const ear=group(parent,x,y,z);
 ear.rotation.set(.17,side*-.24,side*-.25);
 const profiles=pointed?
  [[0,0,.42,.24],[.18,0,.46,.27],[.48,.03,.36,.20],[.84,.08,.19,.11],[1.04,.12,.009,.013]]:
  [[0,0,.35,.21],[.22,0,.54,.24],[.52,.02,.49,.20],[.71,.06,.21,.12],[.78,.08,.008,.009]];
 const curl=shape(ear,coat,0,0,0,h,h,h,sculpt(profiles,null,18,4));
 curl.rotation.x=-Math.PI/2;
 const lining=shape(ear,inner,0,h*.20,h*.18,h*.63,h*.66,h*.30,sculpt(profiles,null,16,4));
 lining.rotation.x=-Math.PI/2;
}
// Base coat, markings, and proportions of each member of a model family.
const quads={
 squirrel:[0x918579,0xf2e6d8,'fur',.72,.51,.53,.24,.46,.99,'squirrel'],
 raccoon:[0xa5a299,0xe1d9ce,'fur',.89,.68,.73,.30,.46,.99,'raccoon'],
 fox:[0xd7763e,0xf9e5c8,'fur',.92,.81,.63,.44,.48,.96,'fox'],
 meerkat:[0xb89672,0xe6caa3,'bars',.78,.55,.42,.22,.34,.97,'meerkat'],
 badger:[0x797772,0xdddbd5,'wool',1.02,.53,.74,.34,.45,.98,'badger'],
 otter:[0x77513b,0xbba082,'fur',1.03,.47,.61,.24,.41,.99,'otter'],
 coyote:[0xaa8e65,0xe4cfa9,'fur',.90,.88,.67,.43,.44,1.02,'canine'],
 bobcat:[0xb08052,0xf4dbb5,'spots',.88,.97,.71,.32,.47,.96,'bobcat'],
 wolf:[0x767c76,0xd4cbb8,'fur',1.04,1.04,.72,.43,.55,1.02,'canine'],
 cheetah:[0xe8b566,0xf4dfb7,'spots',.92,1.15,.64,.25,.29,.93,'cheetah'],
 jaguar:[0xd9a457,0xf5dcb0,'rosettes',1.04,1.02,.84,.28,.63,.91,'cat'],
 crocodile:[0x849361,0xcdb782,'scales',1.42,.48,.71,.7,.5,.95,'croc'],
 komodo:[0x9d9778,0xbeb395,'scales',1.17,.49,.63,.38,.35,.94,'komodo'],
 lion:[0xd8ad70,0xe9cfab,'fur',1.09,1.02,.79,.25,.57,.96,'lion'],
 tiger:[0xf3a159,0xf3e4d1,'stripes',1.14,1.08,.82,.25,.62,.95,'cat'],
 elephant:[0x9b9894,0xc3ada1,'hide',1.11,1.56,.94,.23,.78,1.02,'elephant'],
 'polar-bear':[0xe5dfce,0xc6bdae,'wool',1.12,1.14,.94,.41,.55,1.06,'bear'],
 'white-tiger':[0xeee9de,0xf8ecdb,'stripes',1.15,1.1,.86,.25,.64,.94,'cat'],
 'snow-leopard':[0xbab6b2,0xe6e0d0,'rosettes',.98,.98,.78,.22,.56,.97,'leopard'],
 smilodon:[0xca9a63,0xead0ad,'bars',1.04,1.14,.88,.24,.67,.99,'saber'],
 mammoth:[0x8b5e45,0xb08766,'wool',1.26,1.72,1.03,.25,.80,1.03,'mammoth'],
 'aurora-stag':[0x80ced0,0xbbffcf,'fur',.86,1.19,.65,.35,.37,.98,'stag'],
 'moon-wolf':[0xa1a5d2,0xd6dbff,'fur',1.03,1.05,.7,.44,.54,1.01,'canine'],
 'shadow-panther':[0x565072,0x9387a6,'rosettes',1.07,1.06,.8,.27,.54,.94,'cat'],
 'dire-bear':[0x66567d,0xb3a0bd,'wool',1.21,1.25,1.06,.41,.64,1.03,'dire'],
 capybara:[0x9b7954,0xc8a981,'fur',.84,.51,.65,.24,.53,.98,'capybara'],
 'red-panda':[0xbb633e,0xe9d7b6,'wool',.89,.65,.65,.25,.48,.97,'red-panda'],
 hippo:[0x797875,0xa48a89,'hide',1.18,.65,1.02,.43,.77,1.02,'hippo']
};

function grounded(rig,id,config){
 const [color,cream,pattern,length,height,width,snout,headSize,scale,kind]=config;
 const bulky=kind==='elephant'||kind==='mammoth',reptile=kind==='komodo'||kind==='croc';
 const {body,joints}=rig,coat=material(color,pattern),pale=material(cream,pattern==='hide'?'hide':'fur');
 const baseCoat=material(color,pattern==='hide'?'hide':pattern==='scales'?'scales':'fur');
 const hippo=kind==='hippo';
 const trim=material(new T.Color(color).multiplyScalar(kind==='red-panda'?.31:.56),reptile?'scales':hippo?'hide':'fur');
 const largeBear=kind==='bear'||kind==='dire'||hippo;
 const feline=['cat','lion','cheetah','leopard','bobcat','saber'].includes(kind);
 const low=reptile||kind==='otter'||kind==='badger';
 const slender=kind==='cheetah'||kind==='stag'||kind==='meerkat';
 const y=height+.36,half=width*.55,depth=.34+width*.19;
 const headY=y+(reptile?.06:kind==='stag'?.59:low?.18:kind==='meerkat'?.29:.35);
 const shoulder=kind==='saber'?1.12:1;
 const belly=colorRamp(color,cream);
 tinted(body,coat,[
  [-length*.94,y-.036,.012,.019],
  [-length*.74,y,half*.81,depth*.86],
  [-length*.48,y+.022,half*.96,depth*(kind==='squirrel'?1.04:.95)],
  [-length*.13,y+.010,half*(bulky?1.03:slender?.69:.93),depth*(slender?.80:1)],
  [length*.22,y+.025,half*(slender?.88:1),depth*.93],
  [length*.48,y+.07,half*.99,depth*shoulder],
  [length*.68,y+.13,half*.77,depth*.89],
  [length*.86,headY-.06,half*(bulky?.59:.44),depth*.50],
  [length*.94,headY-.045,.035,.052]
 ],(_u,_angle,vertical)=>belly(vertical,reptile?.86:kind==='otter'?.43:.71));
 for(const front of [true,false])for(const side of [-1,1]){
  const z=(front?.51:-.50)*length,x=side*half*.69;
  const upper=group(body,x,y-.055,z),spread=reptile?side*.225:0;
  const legRadius=bulky?.233:largeBear?.171:reptile?.107:headSize*.20+(slender?.017:.028);
  const jointY=-height*(front?.49:.51)-.04;
  const jointZ=front?.042:-height*.13;
  taper(upper,coat,[[0,.21,0],[spread*.6,-height*.16,front?.015:.07],[spread,jointY,jointZ]],
   [legRadius*(front?1.36:1.58),legRadius*(front?1.28:1.68),legRadius*.79],14);
  const knee=group(upper,spread,jointY,jointZ);
  const lowerHeight=height+.12+jointY;
  const ankleZ=front?.028:height*.17;
  const footMat=kind==='fox'||kind==='raccoon'||kind==='badger'||kind==='red-panda'||bulky?trim:baseCoat;
  taper(knee,footMat,[[0,.054,0],[spread*.18,-lowerHeight*.52,ankleZ*.81],[spread*.24,-lowerHeight,ankleZ]],
   [legRadius*.81,legRadius*.62,legRadius*(bulky?.86:.51)],14);
  const paw=group(knee,spread*.24,-lowerHeight,ankleZ);
  shape(paw,footMat,0,.016,.068,legRadius*(bulky?1.10:1.03),legRadius*.46,legRadius*1.35+(reptile?.04:.014));
  const claws=bulky||reptile?white:trim;
  const count=reptile||largeBear?5:4;
  for(let digit=0;digit<count;digit++){
   const toe=(digit-(count-1)/2)*legRadius*.42;
   const tip=legRadius*(1.1-Math.abs(toe)*.8)+.065;
   shape(paw,footMat,toe,.003,tip,legRadius*.27,legRadius*.32,legRadius*.55);
   if(reptile||largeBear||bulky)shape(paw,claws,toe,.009,tip+legRadius*.35,legRadius*.135,legRadius*.12,legRadius*.30);
  }
  joints.push({node:upper,knee,paw,phase:(front?0:Math.PI)+(side>0?Math.PI:0),front,side});
 }
 const head=rig.head=group(body,0,headY,length*.81);
 const h=headSize*.57,hw=hippo?width*.53:bulky?width*.58:h*(feline?1.09:kind==='otter'?1.05:1);
 const shortMuzzle=feline||kind==='otter'||kind==='squirrel'||kind==='red-panda';
 const muzzle=snout*(reptile?1.48:shortMuzzle?.85:1.03);
 const tip=h*.52+muzzle, muzzleY=-h*(reptile?.19:shortMuzzle?.30:.22);
 const faceBase=kind==='badger'?cream:color;
 const faceTint=colorRamp(faceBase,cream);
 const charcoal=new T.Color(kind==='raccoon'?0x201b18:0x30231b);
 const faceColor=(u,angle,vertical)=>{
  const tone=faceTint(vertical,kind==='raccoon'?.9:.69);
  const eyeLine=1-T.MathUtils.smoothstep(Math.abs(vertical-.23),.09,.46);
  const band=kind==='raccoon'?eyeLine*T.MathUtils.smoothstep(u,.26,.48)*(1-T.MathUtils.smoothstep(u,.65,.92)):
   kind==='badger'?eyeLine*(1-T.MathUtils.smoothstep(u,.77,1)):
   kind==='meerkat'?eyeLine*T.MathUtils.smoothstep(u,.42,.58)*(1-T.MathUtils.smoothstep(u,.67,.77)):0;
  if(kind==='red-panda'){
   const cheek=T.MathUtils.smoothstep(u,.19,.42)*(1-T.MathUtils.smoothstep(u,.81,1));
   tone.lerp(new T.Color(cream),cheek*(.62+eyeLine*.34));
  }
  return tone.lerp(charcoal,band*.94);
 };
 tinted(head,kind==='cat'&&pattern==='stripes'?coat:baseCoat,[
  [-h*.63,-h*.10,hw*.24,h*.36],[-h*.40,0,hw*.79,h*.79],
  [-h*.07,h*.064,hw,h*.96],[h*.30,h*.017,hw*.91,h*.83],
  [h*.53,-h*.13,hw*(hippo?.93:bulky?.88:shortMuzzle?.74:.66),h*.51],
  [tip*.78,muzzleY,hw*(hippo?.92:bulky?.67:reptile?.65:kind==='capybara'?.68:.51),h*(bulky||hippo?.52:.37)],
  [tip,muzzleY,hw*(hippo?.78:bulky?.36:reptile?.42:kind==='capybara'?.56:.32),h*(hippo?.36:.20)],
  [tip+.018,muzzleY,.012,.016]
 ],faceColor,34);
 const jaw=rig.jaw=group(head,0,-h*.46,h*.23);
 if(!bulky){
  const jawTip=tip-h*.19;
  tinted(jaw,baseCoat,[
   [-h*.19,.016,hw*.38,h*.16],[0,-h*.04,hw*.68,h*.29],
   [jawTip*.58,-h*.10,hw*(hippo?.85:.57),h*.22],[jawTip,-.04,hw*(hippo?.71:.26),h*.10],[jawTip+.016,-.029,.012,.012]
  ],(_,angle,vertical)=>belly(vertical,.96),22);
  const nose=material(reptile?0x38352b:0x241c18,reptile?'scales':'marine',{roughness:reptile?.67:.39});
  if(hippo){
   for(const side of [-1,1]){
    shape(head,nose,side*hw*.39,muzzleY+h*.28,tip-.047,hw*.13,h*.086,h*.16);
    tooth(jaw,side*hw*.59,.045,jawTip*.67,.16,side*.17);
   }
  }else if(reptile){
   for(const side of [-1,1])shape(head,nose,side*hw*.21,muzzleY+h*.20,tip-.05,hw*.13,h*.086,h*.16);
  }else{
   const noseBridge=shape(head,nose,0,muzzleY+h*.15,tip+.006,hw*(kind==='otter'?.34:.28),h*.19,h*.20);
   noseBridge.rotation.x=.22;
   for(const side of [-1,1])shape(head,dark,side*hw*.14,muzzleY+h*.12,tip+h*.16,hw*.102,h*.078,h*.072);
   if(shortMuzzle||kind==='raccoon')whiskers(head,h,tip-.047,kind==='otter'?7:5,cream,kind==='otter'?1.11:.76);
  }
  if(reptile||kind==='saber'){
   for(const side of [-1,1])for(let i=0;i<(reptile?7:1);i++){
    tooth(head,side*hw*(.73-i*.065),-h*.39-(reptile?.021:.082),h*.45+muzzle*(.32+i*.095),reptile?.047+(i%3)*.013:.24,Math.PI+side*.105);
   }
  }
 }
 for(const side of [-1,1]){
  const x=side*hw*.86;
  if(bulky){
   const elephant=kind==='elephant';
   const ear=shape(head,coat,side*hw*.98,.01,-.15,hw*(elephant?1.31:.69),h*1.60,.114);ear.rotation.set(.16,side*-.50,side*.12);
   const inner=shape(head,pale,side*hw*1.14,.02,-.092,hw*(elephant?1.08:.55),h*1.30,.051);inner.rotation.set(.16,side*-.50,side*.12);
   taper(head,white,[[side*hw*.53,-h*.37,.27],[side*hw*.64,-h*.77,.67],[side*hw*.68,-h*.60,1.03],[side*hw*.55,-h*.14,elephant?1.13:1.36]],[.105,.079,.042,.003],16);
  }else if(!reptile){
   const pointed=['fox','canine','bobcat','stag'].includes(kind);
   const e=h*(kind==='fox'?1.22:kind==='stag'?1.32:kind==='red-panda'?.94:hippo||kind==='capybara'?.43:kind==='otter'||kind==='badger'?.52:kind==='squirrel'?.74:pointed?.97:.72);
   const inner=material(kind==='fox'?0x9e776a:kind==='raccoon'?0x83776d:0x937c70,'fur');
   earShape(head,kind==='badger'||kind==='red-panda'?pale:baseCoat,inner,x*.87,h*.62,-h*.28,e,side,pointed);
   if(kind==='bobcat')taper(head,trim,[[x,h*1.17,-.09],[x+side*.032,h*1.54,-.09]],[.027,.002]);
  }
  if(kind==='cheetah')taper(head,trim,[[x,h*.16,h*.54],[x*.91,-h*.12,h*.69],[x*.60,-h*.29,h*1.38]],[.021,.02,.007]);
  const eyeSize=Math.max(.025,h*(bulky?.106:reptile?.136:kind==='squirrel'?.229:feline?.165:.157));
  const eyeZ=h*(bulky?.29:reptile?.43:.39);
  eye(head,bulky?side*hw*.94:x,h*(reptile?.31:.225),eyeZ,eyeSize,side,
   id==='moon-wolf'?0xb4abd2:id==='dire-bear'?0xcb6797:feline?0xb99a58:0x8e6240);
 }
 if(bulky){
  rig.snout=group(head,0,-h*.21,hw*.8);
  taper(rig.snout,coat,[[0,.04,0],[0,-.23,.27],[0,-.59,.39],[0,-.84,.51],[0,-.87,.72]],[.23,.19,.14,.11,.08],16);
  shape(rig.snout,trim,0,-.87,.73,.084,.064,.042);
 }
 if(kind==='lion'||kind==='dire'){
  const color=kind==='lion'?0x815535:0x36263f;
  const mane=material(color,'wool'),hair=colorRamp(color,kind==='lion'?0x9d6441:0x695370);
  tinted(head,mane,[
   [-h*1.59,-h*.24,h*.30,h*.47],[-h*1.21,-h*.19,h*.98,h*1.19],
   [-h*.69,-h*.13,h*1.44,h*1.43],[-h*.26,-h*.02,h*1.27,h*1.18],[h*.19,.01,h*.93,h*.80]
  ],(u,angle,vertical)=>hair(vertical,.62).multiplyScalar(.91+.1*Math.sin(angle*13+u*10)),48);
 }
 if(kind==='stag'){
  const horn=material(0x9be6b7,null,{emissive:0x4fc5a7,emissiveIntensity:.44});
  for(const side of [-1,1]){
   const branch=(points,radii)=>taper(head,horn,points.map(([x,y,z])=>[x*side,y,z]),radii);
   branch([[.12,.17,0],[.22,.54,-.06],[.47,.87,-.29],[.57,1.11,-.36]],[.055,.044,.029,.004]);
   branch([[.22,.54,-.06],[.27,.75,.11],[.35,.94,.15]],[.035,.023,.004]);
   branch([[.40,.79,-.22],[.65,.92,-.15],[.75,1.08,-.10]],[.031,.021,.004]);
  }
 }
 const tail=rig.tail=group(body,0,y+.07,-length*.82);
 const short=['bobcat','bear','dire','elephant','mammoth','stag','saber','hippo'].includes(kind);
 const tailLength=short?(kind==='bobcat'||hippo?.29:.44):kind==='leopard'?1.48:reptile?1.67:kind==='otter'?1.30:1.12;
 const bush=kind==='squirrel'||kind==='fox'||kind==='raccoon'||kind==='red-panda';
 const points=kind==='squirrel'?[[0,0,0],[0,.10,-.26],[0,.41,-.60],[0,.82,-.72],[0,1.13,-.61],[0,1.24,-.43]]:
  [[0,0,0],[0,-.10,-tailLength*.3],[0,short?-.26:-.13,-tailLength*.69],[0,short?-.33:reptile?-.13:.02,-tailLength]];
 const tailTip=kind==='fox'?cream:kind==='lion'?0x4c3425:kind==='meerkat'?0x3c2a20:null;
 const tailPaint=tailTip?(u)=>new T.Color(color).lerp(new T.Color(tailTip),T.MathUtils.smoothstep(u,.70,.93)):null;
 const tailMat=kind==='raccoon'||kind==='red-panda'?material(color,'rings'):kind==='squirrel'||kind==='fox'?material(color,'wool'):coat;
 const tailRadius=reptile?[half*.69,half*.5,half*.20,.014]:
  kind==='squirrel'?[.092,.19,.265,.23,.16,.004]:kind==='lion'?[.071,.061,.042,.05,.12,.04,.004]:
  bush?[.105,.164,.194,.153,.009]:kind==='otter'?[.169,.135,.086,.010]:[.105,.076,.055,.008];
 if(kind!=='capybara')taper(tail,tailMat,points,tailRadius,20,tailPaint);
 if(kind==='croc'||kind==='komodo'){
  const armor=material(new T.Color(color).multiplyScalar(.74),'scales');
  for(let i=0;i<12;i++)for(const side of [-1,1]){
   const x=side*(.11+width*.061+(i%2)*.025),z=.99-i*length*.132;
   const scute=shape(body,armor,x,y+.40-(i>7?.035:0),z,.073+(i%3)*.018,.065,.098);
   scute.rotation.set(.27,side*.11,side*-.14);
  }
 }
 rig.root.scale.setScalar(scale);return rig;
}

const flyers={
 owl:[0xf4eee0,0xded6c9,0x8c8379,'feathers',.91,.60],
 eagle:[0x6c5546,0xf2e7d6,0x47362d,'feathers',1.08,.53],
 phoenix:[0xdc5727,0xffcc72,0xa53c26,'feathers',1.12,.54],
 'comet-dragon':[0x477f9b,0xb3f3e5,0x315a80,'scales',1.17,.53]
};
const featherGeometry=sculpt([
 [0,0,.018,.014],[.15,.016,.064,.014],[.50,.021,.071,.010],
 [.76,.008,.057,.008],[.94,-.02,.029,.004],[1,-.042,.002,.002]
],null,12,4);

function flying(rig,id){
 const [base,pale,darkTone,pattern,span,width]=flyers[id],{body,wings}=rig;
 const dragon=id==='comet-dragon',owl=id==='owl',phoenix=id==='phoenix';
 const feathers=material(base,pattern),cream=material(pale,dragon?'scales':'feathers'),darker=material(darkTone,pattern);
 const beak=material(id==='owl'?0x74675e:0xf3bb63,null,{roughness:.65});
 rig.floor=owl?.42:.56;
 const plumage=colorRamp(base,owl?pale:dragon?pale:base);
 tinted(body,feathers,[
  [-.78,.62,.018,.032],[-.57,.64,width*.30,.18],[-.31,.64,width*.53,.31],
  [.03,.67,width*.65,.34],[.30,.73,width*.56,.32],[.52,.91,width*.34,.22],[.65,.94,.073,.06]
 ],(_,angle,vertical)=>plumage(vertical,.76),34);
 const head=rig.head=group(body,0,1.02,.51);
 shape(head,dragon?feathers:phoenix?feathers:cream,0,.044,0,owl?.306:.22,owl?.294:.224,owl?.306:.27);
 if(owl){
  for(const side of [-1,1]){
   const disc=shape(head,cream,side*.137,.044,.228,.157,.194,.085);
   disc.rotation.y=side*.17;
  }
 }
 if(dragon){
  shape(head,feathers,0,-.03,.24,.2,.14,.34);
  rig.jaw=group(head,0,-.13,.16);shape(rig.jaw,cream,0,0,.17,.18,.07,.30);
  for(const side of [-1,1]){
   taper(head,cream,[[side*.15,.15,-.11],[side*.21,.35,-.21],[side*.29,.49,-.42]],[.079,.049,.006]);
   tooth(head,side*.134,-.13,.34,.093,Math.PI);
  }
 }else{
  taper(head,beak,[[0,.01,.23],[0,.015,.36],[0,-.023,.43],[0,-.132,.42]],
   [owl?.076:.113,owl?.062:.086,.052,.004],14);
  rig.jaw=group(head,0,-.1,.24);shape(rig.jaw,beak,0,0,.10,.076,.035,.13);
 }
 for(const side of [-1,1]){
  eye(head,side*(owl?.136:.164),.084,owl?.303:.197,owl?.079:.052,owl?side*.42:side,dragon?0x73e4f9:0xddb44e);
  if(phoenix)taper(head,cream,[[side*.08,.2,-.08],[side*.11,.36,-.16],[side*.19,.48,-.43]],[.062,.035,.004]);
  const wing=group(body,side*.23,.79,.04);wings.push({node:wing,side});
  const wingShape=shape(wing,feathers,side*span*.44,0,-.12,.62*span,.115,.33);wingShape.rotation.y=side*-.24;
  if(dragon){
   const membrane=material(0x578bb6,'scales',{side:T.DoubleSide});
   const points=[0,0,.14, side*span*.84,.05,.14, side*span*1.43,-.095,-.48, side*span*.93,-.055,-.44,side*span*.56,-.03,-.62,side*span*.17,0,-.58];
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setAttribute('uv',new T.Float32BufferAttribute([0,1,.55,1,1,.12,.7,.24,.38,0,0,0],2));
   g.setIndex([0,1,5,1,4,5,1,3,4,1,2,3]);g.computeVertexNormals();shape(wing,membrane,0,0,0,1,1,1,g);
   for(const tip of [[1.43,-.095,-.48],[.93,-.055,-.44],[.56,-.03,-.62]]){
    taper(wing,feathers,[[0,0,.12],[side*span*.73,.06,.11],[tip[0]*span*side,tip[1],tip[2]]],[.065,.049,.008]);
   }
  }else for(let row=0;row<2;row++)for(let i=0;i<(row?8:11);i++){
   const x=side*(.09+i*.083)*span,z=-.12+i*.008+row*.113;
   const feather=shape(wing,owl?(row||i%4===0?cream:feathers):row?feathers:darker,
    x,row*.036-.024,z,1.04-row*.20,1,(.29+i*.038-row*.115)*span,featherGeometry);
   feather.rotation.set(-.07-row*.1,Math.PI-side*(.09+i*.093),side*-.044);
  }
  const leg=group(body,side*.18,.40,.26);
  taper(leg,beak,[[0,0,0],[0,-.18,.07],[0,-.27,.17]],[.053,.037,.030]);
  for(let i=-1;i<=1;i++){
   taper(leg,dragon?white:beak,[[0,-.25,.13],[i*.068,-.28,.27],[i*.08,-.30,.31]],[.026,.018,.003]);
  }
  rig.joints.push({node:leg,front:true,side,phase:side*Math.PI/2});
 }
 const tail=rig.tail=group(body,0,.54,-.53);
 if(dragon)taper(tail,feathers,[[0,0,0],[0,-.07,-.42],[.09,-.04,-.87],[.12,.08,-1.27]],[.16,.11,.061,.008]);
 else for(let i=-3;i<=3;i++){
  const plume=shape(tail,phoenix||id==='eagle'?cream:darker,i*.046,0,.011,1,1,phoenix?.98-Math.abs(i)*.094:.56-Math.abs(i)*.04,featherGeometry);
  plume.rotation.y=Math.PI+i*.127;
 }
 return rig;
}

const swimmers={
 orca:[0x344052,0xe9e9dc,1.05,.49,.43],
 'great-white':[0x8396a4,0xe2e6de,1.07,.44,.37],
 leviathan:[0x435e9a,0x98c7e6,1.25,.50,.42]
};
function swimming(rig,id){
 const [color,belly,length,h,w]=swimmers[id],{body,wings}=rig;
 const orca=id==='orca',leviathan=id==='leviathan';
 const skin=material(color,leviathan?'scales':'marine',{roughness:.38}),light=material(belly,'marine',{roughness:.49});
 rig.floor=.31;
 const dorsalColor=new T.Color(color),bellyColor=new T.Color(belly);
 const countershade=(u,angle,vertical)=>dorsalColor.clone().lerp(bellyColor,
  T.MathUtils.smoothstep(-vertical+.07*Math.sin(u*21+angle*5),orca?.34:.12,orca?.48:.72));
 tinted(body,skin,[
  [-length*.98,.88,.017,.02],[-length*.83,.89,w*.36,h*.43],
  [-length*.60,.9,w*.60,h*.67],[-length*.21,.94,w*.93,h*.94],
  [length*.16,.96,w,h],[length*.51,.96,w*.92,h*.92],[length*.81,.96,w*.70,h*.72],[length*.96,.96,.016,.021]
 ],countershade,42);
 const head=rig.head=group(body,0,.96,length*.72);
 tinted(head,skin,[
  [-.44,.021,w*.92,h*.86],[-.24,.009,w*.94,h*.86],[.036,-.006,w*.87,h*.74],
  [.30,-.045,w*(orca?.72:.58),h*(orca?.53:.40)],
  [.49,-.07,w*(orca?.48:.34),h*.21],[.59,-.075,.019,.016]
 ],countershade,36);
 const jaw=rig.jaw=group(head,0,-h*.43,.08);shape(jaw,light,0,-.045,.18,w*.73,.14,.47);
 if(!orca){
  for(const side of [-1,1])for(let i=0;i<5;i++)tooth(head,side*w*(.91-i*.11),-h*.43,.12+i*.091,.097,Math.PI);
  const gill=material(new T.Color(color).multiplyScalar(.54),null);
  for(const side of [-1,1])for(let i=0;i<4;i++)taper(body,gill,[[side*w*.93,1.13,.42+i*.075],[side*w*.99,.96,.44+i*.07],[side*w*.89,.77,.38+i*.07]],[.019,.016,.004]);
 }
 for(const side of [-1,1]){
  if(orca){const patch=shape(head,light,side*w*.83,.08,-.17,.081,.137,.34);patch.rotation.x=-.24;}
  eye(head,side*w*.78,.076,.325,.064,side,leviathan?0x97e5ff:0x8f7764);
  const finPivot=group(body,side*w*.76,.85,.20);
  const fin=shape(finPivot,skin,0,-.025,.06,1,1,1,sculpt([
   [0,0,.245,.063],[.19,-.035,.218,.058],[.38,-.075,.153,.040],[.62,-.13,.073,.021],[.81,-.205,.003,.003]
  ],null,16,4));
  fin.rotation.set(-.14,side*2.10,side*-.09);wings.push({node:finPivot,side});
 }
 const dorsal=shape(body,skin,0,1.31,-.14,1,1,1,sculpt([
  [0,0,.088,.36],[.16,.033,.076,.272],[.34,.13,.052,.177],[orca?.62:.48,.26,.032,.077],[orca?.80:.57,.37,.002,.004]
 ],null,16,5));
 dorsal.rotation.x=-Math.PI/2;
 const tail=rig.tail=group(body,0,.90,-length*.68);
 taper(tail,skin,[[0,0,0],[0,0,-.22],[0,.025,-.59],[0,.04,-.85]],[w*.66,.24,.12,.055]);
 for(const side of [-1,1]){
  const fin=shape(tail,skin,0,.025,-.79,1,1,1,sculpt([
   [0,0,.21,.069],[.14,0,.19,.053],[.29,.01,.115,.038],[.47,.035,.051,.022],[.59,.057,.006,.004]
  ],null,16,5));
  fin.rotation.set(orca?0:side*-1.92,orca?side*1.9:0,orca?0:Math.PI/2);
  if(!orca&&side<0)fin.scale.z=.76;
 }
 if(leviathan){
  const crest=material(0x98bbfb,null,{emissive:0x4567dd,emissiveIntensity:.65});
  for(let i=0;i<8;i++)shape(body,crest,0,1.29-i*.019,.55-i*.19,.051,.27,.16,cone);
  for(const side of [-1,1])taper(head,crest,[[side*.29,.23,-.16],[side*.47,.4,-.27],[side*.54,.65,-.46]],[.08,.04,.002]);
 }
 return rig;
}

function gorilla(rig){
 const {body,joints}=rig,fur=material(0x57544f,'wool'),silver=material(0x807f77,'fur'),skin=material(0x4f4845,null);
 const back=colorRamp(0x64645e,0x49423e);
 tinted(body,fur,[
  [-.69,1.13,.025,.06],[-.49,1.14,.438,.42],[-.27,1.16,.534,.61],
  [.02,1.28,.61,.56],[.29,1.36,.53,.457],[.48,1.37,.35,.332],[.56,1.32,.019,.098]
 ],(_,angle,vertical)=>back(vertical,.55),40);
 for(const side of [-1,1]){
  const pectoral=shape(body,silver,side*.215,1.41,.408,.305,.223,.182);
  pectoral.rotation.set(.10,side*.33,side*-.14);
 }
 const head=rig.head=group(body,0,1.79,.31);
 shape(head,fur,0,.055,-.043,.301,.371,.328);
 const face=colorRamp(0x514742,0x635751);
 tinted(head,skin,[
  [-.11,-.018,.10,.16],[.10,-.037,.275,.248],[.29,-.09,.248,.212],
  [.40,-.103,.169,.138],[.446,-.114,.031,.049]
 ],(_,angle,vertical)=>face(vertical,.8),32);
 shape(head,skin,0,-.064,.401,.141,.085,.058);
 for(const side of [-1,1])shape(head,dark,side*.066,-.076,.450,.042,.024,.023);
 rig.jaw=group(head,0,-.15,.16);shape(rig.jaw,skin,0,-.095,.096,.203,.142,.217);
 for(const side of [-1,1]){
  shape(head,skin,side*.31,-.055,-.04,.077,.11,.066);
  shape(head,fur,side*.148,.10,.30,.15,.07,.098);
  eye(head,side*.135,.065,.348,.063,side);
  const arm=group(body,side*.47,1.39,.14);
  taper(arm,fur,[[0,.08,0],[side*.25,-.39,.01],[side*.26,-.88,.32],[side*.24,-1.12,.41]],[.23,.23,.17,.14]);
  shape(arm,skin,side*.25,-1.18,.43,.20,.19,.24);
  for(let digit=0;digit<4;digit++){
   const x=side*.25+(digit-1.5)*.073;
   const finger=shape(arm,skin,x,-1.25,.55,.045,.101- Math.abs(digit-1.5)*.009,.077);
   finger.rotation.x=-.30;
  }
  joints.push({node:arm,front:true,side,phase:side*Math.PI/2});
  const leg=group(body,side*.29,.89,-.31);
  taper(leg,fur,[[0,.08,0],[side*.15,-.35,-.18],[side*.17,-.61,-.07]],[.24,.18,.12]);
  shape(leg,skin,side*.17,-.70,-.005,.161,.16,.26);
  joints.push({node:leg,front:false,side,phase:side*-Math.PI/2});
 }
 return rig;
}

function squid(rig){
 const skin=material(0x78456f,'marine',{roughness:.39}),tip=material(0xc66f9b,'marine');
 const {body,joints}=rig;
 rig.floor=.30;
 const head=rig.head=group(body,0,1.09,-.06);
 const mantleColor=colorRamp(0x6e416e,0xb87caa);
 const mantle=tinted(head,skin,[
  [-.60,.52,.009,.019],[-.39,.37,.25,.25],[-.14,.20,.38,.39],
  [.08,.05,.395,.36],[.28,-.06,.328,.254],[.43,-.13,.18,.129],[.48,-.14,.019,.020]
 ],(u,angle,vertical)=>mantleColor(vertical,.78).multiplyScalar(.91+.10*Math.sin(u*32+angle*7)),36);
 mantle.rotation.x=-.10;
 for(const side of [-1,1]){
  const fin=shape(head,skin,side*.30,.32,-.27,.29,.12,.35);
  fin.rotation.z=side*-.39;
  eye(head,side*.298,-.04,.402,.109,side,0xff9db7);
 }
 for(let i=0;i<10;i++){
  const a=i/10*Math.PI*2,x=Math.sin(a),z=Math.cos(a);
  const arm=group(body,x*.21,1.00,z*.21+.14);
  taper(arm,skin,[[0,0,0],[x*.24,-.36,z*.28],[x*.47,-.57,z*.54],[x*.70,-.51,z*.73],[x*.88,-.24,z*.83]],[.11,.097,.068,.04,.004]);
  for(let j=0;j<4;j++)shape(arm,tip,x*(.19+j*.13),-.29-Math.sin((j+1)*.5)*.20,z*(.21+j*.12),.059-j*.007,.038,.051-j*.006);
  joints.push({node:arm,front:true,side:x<0?-1:1,phase:a});
 }
 return rig;
}

const islandDinosaurs={
 trex:['trex',.47],triceratops:['trike',.51],velociraptor:['raptor',.73],
 stegosaurus:['stego',.51],ankylosaurus:['anky',.56],brachiosaurus:['brachio',.31]
};
const cretaceous={
 spinosaurus:[0x6a9090,0xb3b5a1,0x964f3f,1.19,1.21,.44],
 carnotaurus:[0x9e6c58,0xc6a383,0x694c43,1.40,1.07,.39],
 parasaurolophus:[0x8e9e73,0xd6c393,0xa46f46,1.35,1.10,.45],
 pachycephalosaurus:[0x9d8f7e,0xc8bca2,0x816683,1.03,.83,.31]
};

function threeToes(parent,mat,claw,width,length){
 for(const i of [-1,0,1]){
  const reach=length*(i===0?1:.77);
  const x=i*width;
  taper(parent,mat,[[x*.44,.012,.018],[x,.005,reach*.68],[x*1.20,-.008,reach]],
   [width*.33,width*.26,width*.14],8);
  taper(parent,claw,[[x*1.13,-.006,reach*.92],[x*1.22,-.012,reach+width*.55],[x*1.23,-.035,reach+width*.79]],
   [width*.153,width*.11,.002],8);
 }
}

function dinosaurLegs(rig,h,z,w,mat,claw){
 for(const side of [-1,1]){
  const upper=group(rig.body,side*w*.65,h,z);
  const thigh=shape(upper,mat,0,-h*.18,.075,w*.64,h*.38,w*.68);
  thigh.rotation.x=-.24;
  taper(upper,mat,[[0,.13,0],[0,-h*.38,.15],[side*.018,-h*.56,.096]],
   [w*.49,w*.43,w*.26],14);
  const knee=group(upper,side*.018,-h*.55,.096);
  taper(knee,mat,[[0,.054,0],[0,-h*.24,-.14],[0,-h*.40,-.077]],
   [w*.27,w*.173,w*.13],12);
  const paw=group(knee,0,-h*.39,-.077);
  threeToes(paw,mat,claw,w*.42,w*.81);
  rig.joints.push({node:upper,knee,paw,phase:side*Math.PI/2,front:false,side});
 }
}

function cretaceousDinosaur(rig,id){
 const [color,belly,accent,h,length,width]=cretaceous[id];
 const spino=id==='spinosaurus',carno=id==='carnotaurus',para=id==='parasaurolophus',pachy=id==='pachycephalosaurus';
 const {body}=rig,skin=material(color,'scales'),crest=material(accent,'scales'),claw=material(0x61594e,'hide');
 const shade=colorRamp(color,belly);
 rig.floor=.012;
 tinted(body,skin,[
  [-length*1.08,h+.085,.05,.08],[-length*.78,h+.09,width*.64,.34],
  [-length*.31,h+.13,width,.48],[length*.25,h+.18,width*.88,.42],
  [length*.65,h+.23,width*.62,.32],[length*.83,h+.37,width*.36,.24],
  [length*.94,h+.49,.10,.14]
 ],(u,a,v)=>shade(v,.85).multiplyScalar(.94+.06*Math.sin(u*46+a*2.3)),38);
 dinosaurLegs(rig,h,-length*.31,width,skin,claw);
 const tail=rig.tail=group(body,0,h+.11,-length*.83);
 taper(tail,skin,[[0,0,0],[0,-.04,-.41],[.045,-.09,-.83],[.11,.03,-1.31],[.18,.15,spino?-1.70:-1.52]],
  [width*.68,width*.55,width*.34,width*.15,.005],18,(u,a)=>shade(Math.sin(a),.60).multiplyScalar(.91+.085*Math.sin(u*47)));
 const neckY=h+(para?.74:pachy?.67:spino?.47:.65);
 taper(body,skin,[[0,h+.19,length*.62],[0,h+.43,length*.82],[0,neckY,length*.98]],
  [width*.73,width*.51,width*.36],20);
 const head=rig.head=group(body,0,neckY,length*.98);
 const reach=spino?.86:carno?.43:para?.48:.31,skull=spino?.25:carno?.32:para?.28:.25;
 tinted(head,skin,[
  [-.27,.046,.07,.10],[-.16,.068,skull*.84,skull*.78],[.05,.046,skull,skull*.84],
  [.22,-.032,skull*(spino?.66:.81),skull*(spino?.41:.65)],
  [reach*.83,-.086,skull*(spino?.51:.58),skull*.38],[reach,-.087,.032,.049]
 ],(u,a,v)=>shade(v,.83).multiplyScalar(1-Math.max(0,v)*u*.16),36);
 const jaw=rig.jaw=group(head,0,-.117,.055);
 tinted(jaw,skin,[[-.16,0,.041,.047],[.03,-.042,skull*.77,.082],[reach*.53,-.05,skull*.58,.058],[reach*.91,-.037,.022,.026]],
  (_,a,v)=>shade(v,.94),26);
 for(const side of [-1,1]){
  eye(head,side*skull*.84,.095,.128,spino?.041:.049,side,0xc28d43);
  shape(head,claw,side*skull*.38,-.044,reach*.82,.026,.015,.034);
  if(spino||carno){
   for(let i=0;i<(spino?7:4);i++){
    const z=.17+i*(spino?.083:.056),x=side*skull*(.67-i*.052);
    tooth(head,x,-.124,z,.058+(i%3)*.009,Math.PI+side*.12);
   }
  }
  if(carno)taper(head,claw,[[side*.145,.175,.095],[side*.250,.280,.074],[side*.327,.340,.052]],[.100,.062,.003],14);
  if(pachy)for(let i=0;i<4;i++)shape(head,claw,side*(.15+.015*i),.11,-.19+.07*i,.045,.048,.044);
  const arm=group(body,side*width*.62,h+.20,length*.66);
  const armReach=para?.48:spino?.36:carno?.13:.24;
  taper(arm,skin,[[0,.041,0],[0,-armReach*.58,-.04],[side*.025,-armReach,.104]],
   [armReach*.23,armReach*.18,armReach*.10],12);
  for(const i of [-1,1])taper(arm,claw,[[side*.025+i*.024,-armReach,.08],[side*.035+i*.026,-armReach-.04,.15]], [.022,.002],8);
  rig.joints.push({node:arm,phase:side*Math.PI/2,front:true,side});
 }
 if(spino){
  const sail=new T.Shape();
  sail.moveTo(-1.16,0);sail.bezierCurveTo(-.80,.27,-.86,.94,-.43,1.03);
  sail.bezierCurveTo(-.30,1.21,-.08,1.16,.03,.99);sail.bezierCurveTo(.19,.98,.40,.76,.54,.51);
  sail.quadraticCurveTo(.73,.29,.90,.03);sail.closePath();
  const geo=new T.ExtrudeGeometry(sail,{depth:.058,bevelEnabled:true,bevelThickness:.044,bevelSize:.029,bevelSegments:2,curveSegments:18});
  geo.rotateY(-Math.PI/2);
  shape(body,crest,-.03,h+.43,0,1,1,1,geo);
  for(let i=0;i<10;i++){
   const z=-.89+i*.158,height=Math.sin((i+1)/12*Math.PI)*.91;
   for(const side of [-1,1])taper(body,skin,[[side*.049,h+.43,z],[side*.063,h+.43+height*.64,z-.075],[side*.043,h+.43+height,z-.17]],
    [.032,.024,.003],8);
  }
 }
 if(para){
  taper(head,crest,[[0,.171,.043],[0,.325,-.163],[0,.408,-.412],[0,.394,-.71],[0,.329,-.88]],
   [.101,.106,.083,.049,.006],18);
  shape(head,claw,0,-.112,reach-.035,.113,.077,.083);
 }
 if(pachy){
  const dome=shape(head,crest,0,.184,-.033,.245,.222,.285);dome.rotation.x=-.20;
  shape(head,claw,0,-.104,reach-.035,.079,.055,.059);
 }
 return rig;
}

function cassowary(rig){
 const {body}=rig,plumage=material(0x363b3c,'feathers'),legs=material(0x79736b,'scales');
 const blue=material(0x347db6,'hide'),red=material(0xc35f5b,'hide'),claw=material(0x3b3433,'marine');
 rig.floor=.02;
 tinted(body,plumage,[
  [-.79,1.02,.025,.048],[-.56,1.09,.33,.36],[-.10,1.17,.44,.45],[.31,1.23,.35,.35],[.53,1.28,.12,.13]
 ],(_,a,v)=>colorRamp(0x363c3d,0x6c635c)(v,.58),32);
 dinosaurLegs(rig,.91,-.15,.24,legs,claw);
 taper(body,blue,[[0,1.21,.37],[0,1.52,.49],[0,1.87,.61],[0,2.07,.71]],[.25,.17,.14,.128],18);
 const head=rig.head=group(body,0,2.05,.71);
 shape(head,blue,0,.02,0,.173,.18,.197);
 taper(head,claw,[[0,.024,.127],[0,.013,.278],[0,-.040,.414]],[.105,.065,.005],14);
 const casque=material(0x917467,'hide');
 const casqueTint=colorRamp(0x9d7e66,0x645052);
 tinted(head,casque,[[-.19,.172,.019,.073],[-.07,.224,.096,.144],[.082,.197,.084,.203],[.154,.119,.024,.070]],
  (_,a,v)=>casqueTint(v,.65),24);
 for(const side of [-1,1]){
  eye(head,side*.146,.029,.111,.034,side,0xa8773c);
  taper(head,red,[[side*.077,-.088,.098],[side*.080,-.235,.152],[side*.066,-.370,.120]],[.046,.040,.004],10);
  for(let i=0;i<5;i++){
   const plume=shape(body,plumage,side*(.24+i*.027),1.24-i*.069,-.27,1.54,1.1,.42,featherGeometry);
   plume.rotation.set(.27,Math.PI+side*.36,side*.26);
  }
 }
 return rig;
}

export function createAnimal(id){
 const root=new T.Group(),body=group(root),rig={id,root,body,head:null,jaw:null,tail:null,joints:[],wings:[],floor:-.21};
 if(islandDinosaurs[id]){
  const [species,scale]=islandDinosaurs[id],dino=rig.dinosaur=makeDinosaur(species);
  body.add(dino);dino.scale.setScalar(scale);rig.floor=0;return rig;
 }
 if(cretaceous[id])return cretaceousDinosaur(rig,id);
 if(id==='cassowary')return cassowary(rig);
 if(id==='gorilla'){rig.floor=-.06;return gorilla(rig);}
 if(id==='void-squid')return squid(rig);
 if(flyers[id])return flying(rig,id);
 if(swimmers[id])return swimming(rig,id);
 return grounded(rig,id,quads[id]);
}

export function poseAnimal(rig,pose,t){
 const {root,body,head,tail,jaw,joints,wings,floor}=rig;
 const {air=0,pitch=0,twist=0,effort=0,flinch=0,fall=0,anger=0,special='',impact=0}=pose;
 const rolling=rig.id==='otter'||rig.id==='crocodile';
 const tailSpin=special==='sweep'||special==='club';
 const idle=Math.sin(t*2.5)*.033;
 body.position.y=floor+idle+air+flinch*.12-fall*.23;
 body.rotation.set(-pitch+flinch*.19,rolling?0:twist*(tailSpin?1:.89),rolling?twist:fall*1.40+flinch*.16);
 if(rolling)body.rotation.z+=fall*1.4;
 if(head)head.rotation.x=-pitch*.35+Math.sin(t*2.2)*.039+flinch*.21;
 if(jaw){
  const gape=special==='chomp'?anger*.99*(1-impact*.86):special==='echo'?anger*.68:anger*.48;
  jaw.rotation.x=gape+Math.sin(t*2.8)*.025;
 }
 if(head&&special==='headbutt')head.rotation.x+=impact*.43;
 if(tail){tail.rotation.y=Math.sin(t*4)*(.14+effort*.63);tail.rotation.x=effort*.22+pitch*.20;}
 if(rig.snout)rig.snout.rotation.x=-effort*.79+pitch*.24+Math.sin(t*2)*.060;
 for(const {node,knee,paw,phase,front,side} of joints){
  const gesture=rig.id==='gorilla'&&front?-anger*1.32:front?-pitch*.47:0;
  const kick=special==='kick'&&side===1?-impact*1.42:0;
  node.rotation.x=Math.sin(t*(5+effort*12)+phase)*(.046+effort*.54)+gesture+flinch*.19+kick;
  node.rotation.z=side*(Math.sin(t*4+phase)*.035+effort*(front?.10:-.055)+fall*.25);
  if(knee){
   const fold=Math.max(0,Math.sin(t*(5+effort*12)+phase))*effort;
   knee.rotation.x=fold*(front?.47:-.54);
   paw.rotation.x=-node.rotation.x*.7-knee.rotation.x*.67;
  }
 }
 for(const {node,side} of wings){
  node.rotation.z=side*(Math.sin(t*(4.3+effort*3.4))*(.21+effort*.53)+pitch*.22+fall*.42);
  node.rotation.y=side*(effort*.22+pitch*.17);
 }
 if(rig.dinosaur)rig.dinosaur.userData.pose({id:0,yaw:0,x:0,z:0,speed:effort,walk:t*(.7+effort*.55),roar:anger>.27?1:0},t);
 root.visible=fall<.99;
}
