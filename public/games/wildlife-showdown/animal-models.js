import * as T from '../../vendor/three.module.js';
import {makeDinosaur} from '../jurassic-island/dinosaurs.js';

// The models face local +Z. Shared primitives keep the animals inexpensive to draw on phones.
const sphere=new T.SphereGeometry(1,24,16);
const cone=new T.ConeGeometry(1,1,12);
const up=new T.Vector3(0,1,0);
const white=new T.MeshStandardMaterial({color:0xe9dbc0,roughness:.63});
const dark=new T.MeshStandardMaterial({color:0x201a19,roughness:.65});
const glint=new T.MeshBasicMaterial({color:0xffe4ad});
const textureCache=new Map();

function coatMap(pattern){
 if(textureCache.has(pattern))return textureCache.get(pattern);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d');
 const width=canvas.width,height=canvas.height;
 let seed=94;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 ctx.fillStyle=pattern==='scales'?'#aebaae':'#c9c0b4';ctx.fillRect(0,0,width,height);
 if(pattern==='scales'){
  for(let y=0;y<height;y+=9)for(let x=-10;x<width;x+=12){
   ctx.fillStyle='rgba(30,46,26,'+(.16+rand()*.35)+')';ctx.beginPath();ctx.ellipse(x+(y/9%2)*6,y,5.8,3.4,0,0,Math.PI*2);ctx.fill();
  }
 }
 if(['spots','rosettes','bars'].includes(pattern)){
  for(let y=17;y<height;y+=24)for(let x=8;x<width;x+=24){
   const px=x+rand()*12,py=y+rand()*12;
   ctx.fillStyle=pattern==='bars'?'#69584c':'#42352f';ctx.beginPath();
   ctx.ellipse(px,py,pattern==='bars'?12:3+rand()*5,pattern==='bars'?2.6:3+rand()*4,.21+rand()*.75,0,Math.PI*2);ctx.fill();
   if(pattern==='rosettes'){ctx.fillStyle='#aaa08d';ctx.beginPath();ctx.ellipse(px,py,2.5,2.2,0,0,Math.PI*2);ctx.fill();}
  }
 }
 if(pattern==='stripes'){
  ctx.fillStyle='#423733';
  for(let i=0;i<14;i++){
   const x=i*37;
   ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+30,39,x-18,95,x+17,159+rand()*61);
   ctx.bezierCurveTo(x-8,158,x+1,91,x-15,0);ctx.closePath();ctx.fill();
  }
 }
 for(let i=0;i<9600;i++){
  const x=rand()*width,y=rand()*height,shade=rand();
  ctx.strokeStyle=shade<.5?'rgba(34,25,21,.15)':'rgba(255,244,209,.19)';
  ctx.lineWidth=.45+rand()*.9;ctx.beginPath();ctx.moveTo(x,y);
  ctx.lineTo(x+(rand()-.35)*5,y+(pattern==='wool'?8:3)+rand()*7);ctx.stroke();
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 textureCache.set(pattern,texture);return texture;
}
function material(color,pattern,options={}){
 const map=pattern?coatMap(pattern):null;
 return new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.025,roughness:.83,...options});
}
function group(parent,x=0,y=0,z=0){
 const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node;
}
function shape(parent,mat,x,y,z,w,h,d,geo=sphere){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;
 parent.add(o);return o;
}
function taper(parent,mat,points,radii,sides=10){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const segments=Math.max(8,points.length*5),frames=curve.computeFrenetFrames(segments,false);
 const positions=[],indices=[],uvs=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,c=curve.getPointAt(t),r=t*(radii.length-1);
  const radius=T.MathUtils.lerp(radii[Math.floor(r)],radii[Math.min(radii.length-1,Math.floor(r)+1)],r%1);
  for(let j=0;j<=sides;j++){
   const a=j/sides*Math.PI*2,v=c.clone().addScaledVector(frames.normals[i],Math.cos(a)*radius).addScaledVector(frames.binormals[i],Math.sin(a)*radius);
   positions.push(v.x,v.y,v.z);uvs.push(j/sides,t);
   if(i&&j){const k=i*(sides+1)+j;indices.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
 return shape(parent,mat,0,0,0,1,1,1,geo);
}
function tooth(parent,x,y,z,length,angle=0){
 const o=shape(parent,white,x,y,z,length*.29,length,length*.29,cone);
 o.rotation.z=angle;return o;
}
function eye(parent,x,y,z,size,side,color=0xb88f48){
 const iris=material(color,null,{roughness:.24,emissive:color,emissiveIntensity:.16});
 shape(parent,dark,x,y,z,size*1.1,size*.83,size);
 shape(parent,iris,x+side*size*.43,y,z+size*.51,size*.54,size*.63,size*.52);
 shape(parent,dark,x+side*size*.55,y,z+size*.81,size*.29,size*.47,size*.3);
 shape(parent,glint,x+side*size*.63,y+size*.27,z+size*.89,size*.16,size*.16,size*.15);
}

// Base coat, markings, and proportions of each member of a model family.
const quads={
 squirrel:[0x967b65,0xf4e2be,'fur',.7,.63,.59,.29,.55,.99,'squirrel'],
 raccoon:[0x9f9a8b,0xdad4c3,'fur',.84,.78,.69,.36,.41,.99,'raccoon'],
 fox:[0xd7763e,0xf9e5c8,'fur',.92,.81,.63,.44,.48,.96,'fox'],
 meerkat:[0xc3a072,0xe5d3a6,'bars',.65,.67,.58,.32,.29,.90,'meerkat'],
 badger:[0x817d73,0xded9c5,'fur',.96,.73,.69,.31,.48,.98,'badger'],
 otter:[0x806048,0xb8a185,'fur',1,.66,.65,.32,.38,.98,'otter'],
 coyote:[0xaa8e65,0xe4cfa9,'fur',.90,.88,.67,.43,.44,1.02,'canine'],
 bobcat:[0xb08052,0xf4dbb5,'spots',.88,.97,.71,.32,.47,.96,'bobcat'],
 wolf:[0x767c76,0xd4cbb8,'fur',1.04,1.04,.72,.43,.55,1.02,'canine'],
 cheetah:[0xe8b566,0xf4dfb7,'spots',.92,1.15,.64,.25,.29,.93,'cheetah'],
 jaguar:[0xd9a457,0xf5dcb0,'rosettes',1.04,1.02,.84,.28,.63,.91,'cat'],
 crocodile:[0x849361,0xcdb782,'scales',1.42,.48,.71,.7,.5,.95,'croc'],
 komodo:[0x9d9778,0xbeb395,'scales',1.17,.49,.63,.38,.35,.94,'komodo'],
 lion:[0xd8ad70,0xe9cfab,'fur',1.09,1.02,.79,.25,.57,.96,'lion'],
 tiger:[0xf3a159,0xf3e4d1,'stripes',1.14,1.08,.82,.25,.62,.95,'cat'],
 elephant:[0x9b9894,0xc3ada1,'scales',1.11,1.56,.94,.23,.78,1.02,'elephant'],
 'polar-bear':[0xe5dfce,0xc6bdae,'wool',1.12,1.14,.94,.41,.55,1.06,'bear'],
 'white-tiger':[0xeee9de,0xf8ecdb,'stripes',1.15,1.1,.86,.25,.64,.94,'cat'],
 'snow-leopard':[0xbab6b2,0xe6e0d0,'rosettes',.98,.98,.78,.22,.56,.97,'leopard'],
 smilodon:[0xca9a63,0xead0ad,'bars',1.04,1.14,.88,.24,.67,.99,'saber'],
 mammoth:[0x8b5e45,0xb08766,'wool',1.26,1.72,1.03,.25,.80,1.03,'mammoth'],
 'aurora-stag':[0x80ced0,0xbbffcf,'fur',.86,1.19,.65,.35,.37,.98,'stag'],
 'moon-wolf':[0xa1a5d2,0xd6dbff,'fur',1.03,1.05,.7,.44,.54,1.01,'canine'],
 'shadow-panther':[0x565072,0x9387a6,'rosettes',1.07,1.06,.8,.27,.54,.94,'cat'],
 'dire-bear':[0x66567d,0xb3a0bd,'wool',1.21,1.25,1.06,.41,.64,1.03,'dire']
};

function grounded(rig,id,config){
 const [color,cream,pattern,length,height,width,snout,headSize,scale,kind]=config;
 const {body,joints}=rig,coat=material(color,pattern),pale=material(cream,'fur');
 const trim=material(new T.Color(color).multiplyScalar(.61),'fur');
 const bulky=['elephant','mammoth'].includes(kind),reptile=kind==='komodo'||kind==='croc';
 const largeBear=kind==='bear'||kind==='dire';
 const y=height+.36,half=width*.55,legRadius=bulky?.22:largeBear?.17:reptile?.11:headSize*.23+.025;
 const trunk=shape(body,coat,0,y,-.02,half,.38+width*.19,length*.82);
 trunk.rotation.x=kind==='saber'?.13:0;
 shape(body,pale,0,y-.16,.1,half*.93,.31,length*.72);
 shape(body,coat,0,y-.01,length*.49,half*.98,.43,length*.42);
 shape(body,coat,0,y-.02,-length*.50,half*.95,.40,length*.38);
 const neck=shape(body,coat,0,y+.13,length*.67,half*.79,.39,.42);neck.rotation.x=-.34;
 for(const front of [true,false])for(const side of [-1,1]){
  const z=(front?.53:-.52)*length,x=side*half*.67;
  const upper=group(body,x,y-.11,z),spread=reptile?side*.24:0;
  taper(upper,coat,[[0,.09,0],[spread,-height*.41,front?.08:-.11],[spread,-height+.08,.015]],[legRadius*1.18,legRadius*.91,legRadius*.59]);
  shape(upper,bulky?trim:coat,spread,-height+.043,.122,legRadius*.88,legRadius*.68,legRadius*1.5);
  if(!bulky){
   for(let digit=-1;digit<=1;digit++)shape(upper,reptile?white:trim,spread+digit*legRadius*.47,-height+.026,.2,legRadius*.21,.023,.068);
  }
  joints.push({node:upper,phase:(front?0:Math.PI)+(side>0?Math.PI:0),front,side});
 }
 const headY=y+(reptile?.06:kind==='stag'?.56:.36);
 if(kind==='stag')taper(body,coat,[[0,y+.02,.54],[0,y+.34,.67],[0,headY,.83]],[.28,.25,.17]);
 const head=rig.head=group(body,0,headY,length*.79);
 const h=headSize*.56, hw=bulky?width*.57:h;
 shape(head,coat,0,.03,0,hw,h*.92,h*1.15);
 shape(head,coat,0,.08,h*.22,hw*.91,h*.69,h*.88);
 const jaw=rig.jaw=group(head,0,-h*.48,h*.35);
 if(!bulky){
  shape(head,reptile?coat:pale,0,-h*.23,h*.66+snout*.36,hw*(reptile?.84:.81),h*(reptile?.37:.54),snout+h*.29);
  shape(jaw,trim,0,-h*.04,snout*.7,hw*.87,h*.38,snout+.005);
  shape(jaw,pale,0,-h*.1,snout*.72,hw*.81,h*.30,snout*.96);
  shape(head,reptile?trim:dark,0,-h*.08,h*.68+snout*1.27,hw*.53,Math.max(.045,h*.28),.07);
  if(reptile||kind==='saber'){
   for(const side of [-1,1])for(let i=0;i<(reptile?5:1);i++)tooth(head,side*hw*(.83-i*.055),-h*.47-(reptile?.028:.09),h*.46+snout*(.6+i*.24),reptile?.06:.23,Math.PI+side*.12);
  }
 }
 for(const side of [-1,1]){
  const x=side*hw*.82;
  if(bulky){
   const ear=shape(head,coat,side*hw*.98,.04,-.14,hw*(kind==='mammoth'?.66:1.03),h*1.52,.115);ear.rotation.y=side*-.38;
   const inner=shape(head,pale,side*hw*1.14,.02,-.075,hw*(kind==='mammoth'?.55:.83),h*1.22,.055);inner.rotation.y=side*-.38;
   taper(head,white,[[side*hw*.54,-h*.47,.28],[side*hw*.64,-h*.75,.63],[side*hw*.68,-h*.62,1.02],[side*hw*.61,-h*.27,kind==='mammoth'?1.26:1.08]],[.098,.08,.042,.005]);
  }else if(!reptile){
   const pointed=['squirrel','raccoon','fox','canine','meerkat','bobcat','stag'].includes(kind);
   const tall=pointed?(kind==='fox'||kind==='stag'?1.03:.78):.49;
   const ear=shape(head,kind==='badger'?pale:coat,x,h*.83,-h*.34,h*.41,h*tall,h*.29,pointed?cone:sphere);ear.rotation.z=side*-.33;
   const inner=shape(head,trim,x,h*.83,h*.02,h*.26,h*tall*.67,h*.10,pointed?cone:sphere);inner.rotation.z=side*-.33;
   if(kind==='bobcat')taper(head,trim,[[x,h*1.18,-.09],[x+side*.07,h*1.61,-.09]],[.035,.004]);
  }
  if(['raccoon','badger','meerkat','cheetah'].includes(kind)){
   const mark=shape(head,trim,side*hw*.65,h*.18,h*.7,hw*.48,h*.37,h*.48);mark.rotation.z=side*.23;
   if(kind==='cheetah')taper(head,trim,[[x,h*.18,h*.82],[x*.91,-h*.19,h*.99],[x*.63,-h*.37,h*1.56]],[.028,.027,.014]);
  }
  eye(head,bulky?side*hw*.9:x,h*.22,reptile?h*.66:h*.76,Math.max(.045,h*.25),side,id==='moon-wolf'?0xcabfff:id==='dire-bear'?0xff8cbc:0xd89845);
 }
 if(bulky){
  rig.snout=group(head,0,-h*.21,hw*.8);
  taper(rig.snout,coat,[[0,.04,0],[0,-.23,.27],[0,-.59,.39],[0,-.84,.51],[0,-.87,.72]],[.23,.19,.14,.11,.08],16);
  shape(rig.snout,trim,0,-.87,.73,.084,.064,.042);
 }
 if(kind==='lion'||kind==='dire'){
  const mane=material(kind==='lion'?0x89502c:0x36263f,'wool');
  for(let n=0;n<12;n++){
   const a=n*Math.PI/6;
   const tuft=shape(head,mane,Math.cos(a)*h*1.01,Math.sin(a)*h*1.04-.03,-h*.45,h*.96,h*1.06,h*1.2);
   tuft.rotation.z=a-Math.PI/2;
  }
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
 const short=['bobcat','bear','dire','elephant','mammoth','stag','saber'].includes(kind);
 const tailLength=short?.49:kind==='leopard'?1.48:reptile?1.53:1.12;
 const bush=kind==='squirrel'||kind==='fox'||kind==='raccoon';
 const points=kind==='squirrel'?[[0,0,0],[0,.13,-.29],[0,.51,-.74],[0,1.04,-.78],[0,1.45,-.58]]:
  [[0,0,0],[0,-.06,-tailLength*.3],[0,short?-.32:-.07,-tailLength*.69],[0,short?-.42:.06,-tailLength]];
 taper(tail,coat,points,reptile?[half*.63,half*.46,half*.22,.011]:bush?[.10,.22,.25,.022]:[.105,.088,.065,.016],14);
 if(kind==='raccoon'){
  for(let i=1;i<=3;i++){const z=-.22-i*.2;shape(tail,trim,0,-.043,z,.183+Math.sin(i*1.05)*.031,.176+Math.sin(i*1.05)*.033,.065);}
 }
 if(kind==='fox'||kind==='lion')shape(tail,kind==='fox'?pale:trim,0,.035,-tailLength+.10,.107,.12,.19);
 if(kind==='croc'||kind==='komodo'){
  for(let i=0;i<10;i++)for(const side of [-1,1]){
   const scute=shape(body,trim,side*(.13+width*.065),y+.46-(i>6?.06:0),.79-i*.172,.08,.14,.09,cone);
   scute.rotation.x=.22;
  }
 }
 rig.root.scale.setScalar(scale);return rig;
}

const flyers={
 owl:[0xf4eee0,0xc5bcb0,0x7d746d,'bars',.82,.60],
 eagle:[0x675147,0xf0e3cf,0x4b3930,'fur',1.05,.52],
 phoenix:[0xf87937,0xffd977,0xc2492c,'bars',1.12,.54],
 'comet-dragon':[0x477f9b,0xb3f3e5,0x315a80,'scales',1.17,.53]
};
function flying(rig,id){
 const [base,pale,darkTone,pattern,span,width]=flyers[id],{body,wings}=rig;
 const dragon=id==='comet-dragon',owl=id==='owl',phoenix=id==='phoenix';
 const feathers=material(base,pattern),cream=material(pale,dragon?'scales':'fur'),darker=material(darkTone,pattern);
 const beak=material(id==='owl'?0x74675e:0xf3bb63,null,{roughness:.65});
 rig.floor=owl?.42:.56;
 shape(body,feathers,0,.65,-.13,width*.6,.42,.67);
 shape(body,cream,0,.61,.23,width*.53,.36,.42);
 const neck=shape(body,dragon?feathers:cream,0,.82,.44,width*.41,.43,.36);neck.rotation.x=.28;
 const head=rig.head=group(body,0,1.02,.51);
 shape(head,dragon?feathers:cream,0,.05,0,owl?.33:.24,owl?.34:.23,owl?.34:.26);
 if(owl){
  for(const side of [-1,1])shape(head,cream,side*.144,.05,.22,.17,.205,.12);
 }
 if(dragon){
  shape(head,feathers,0,-.03,.24,.2,.14,.34);
  rig.jaw=group(head,0,-.13,.16);shape(rig.jaw,cream,0,0,.17,.18,.07,.30);
  for(const side of [-1,1]){
   taper(head,cream,[[side*.15,.15,-.11],[side*.21,.35,-.21],[side*.29,.49,-.42]],[.079,.049,.006]);
   tooth(head,side*.134,-.13,.34,.093,Math.PI);
  }
 }else{
  taper(head,beak,[[0,.01,.22],[0,-.005,.40],[0,-.13,.51]],[owl?.083:.12,.087,.004]);
  rig.jaw=group(head,0,-.1,.24);shape(rig.jaw,beak,0,0,.10,.076,.035,.13);
 }
 for(const side of [-1,1]){
  eye(head,side*(owl?.157:.17),.08,owl?.323:.185,owl?.095:.066,side,dragon?0x73e4f9:0xf4bf53);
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
  }else for(let i=0;i<9;i++){
   const x=side*(.13+i*.091)*span,z=-.26+i*.008;
   const feather=shape(wing,i%3===0?cream:darker,x,-.034,z,.065,.035,(.21+i*.039)*span);
   feather.rotation.y=side*(-.13-i*.10);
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
 else for(let i=-2;i<=2;i++){
  const plume=shape(tail,phoenix?cream:darker,i*.097,0,-(phoenix?.61:.28),.072,.041,phoenix?.72-Math.abs(i)*.085:.38);
  plume.rotation.y=i*.16;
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
 const skin=material(color,leviathan?'scales':null,{roughness:.49}),light=material(belly,null,{roughness:.56});
 rig.floor=.31;
 shape(body,skin,0,.91,-.04,w,h,length*.99);
 shape(body,light,0,.91-h*.48,.10,w*.86,h*.66,length*.86);
 const head=rig.head=group(body,0,.96,length*.72);
 shape(head,skin,0,.04,0,w*.92,h*.86,.48);
 shape(head,skin,0,-.04,.29,w*.74,h*.55,.42);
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
  const fin=shape(finPivot,skin,side*.31,-.07,-.17,.43,.054,.22);
  fin.rotation.y=side*.46;wings.push({node:finPivot,side});
 }
 const dorsal=shape(body,skin,0,1.57,-.22,.085,orca?.75:.52,.50,cone);dorsal.rotation.x=-.27;
 const tail=rig.tail=group(body,0,.90,-length*.68);
 taper(tail,skin,[[0,0,0],[0,0,-.22],[0,.025,-.59],[0,.04,-.85]],[w*.66,.24,.12,.055]);
 for(const side of [-1,1]){
  const fin=orca?shape(tail,skin,side*.19,.025,-.82,.28,.073,.235):shape(tail,skin,0,side*.246,-.82,.054,side>0?.32:.25,.248);
  if(orca)fin.rotation.y=side*.32;else fin.rotation.x=side*-.37;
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
 shape(body,fur,0,1.16,-.15,.54,.64,.52);
 shape(body,silver,0,1.36,.09,.58,.42,.43);
 shape(body,skin,0,1.25,.42,.45,.39,.16);
 const head=rig.head=group(body,0,1.79,.31);
 shape(head,fur,0,0,0,.31,.36,.33);shape(head,skin,0,-.095,.23,.27,.25,.21);
 shape(head,dark,0,-.083,.425,.127,.054,.052);
 rig.jaw=group(head,0,-.15,.2);shape(rig.jaw,skin,0,-.08,.017,.224,.164,.20);
 for(const side of [-1,1]){
  shape(head,skin,side*.31,-.055,-.04,.077,.11,.066);
  shape(head,fur,side*.148,.10,.30,.15,.07,.098);
  eye(head,side*.135,.065,.348,.063,side);
  const arm=group(body,side*.47,1.39,.14);
  taper(arm,fur,[[0,.08,0],[side*.25,-.39,.01],[side*.26,-.88,.32],[side*.24,-1.12,.41]],[.23,.23,.17,.14]);
  shape(arm,skin,side*.25,-1.18,.43,.20,.19,.24);
  joints.push({node:arm,front:true,side,phase:side*Math.PI/2});
  const leg=group(body,side*.29,.89,-.31);
  taper(leg,fur,[[0,.08,0],[side*.15,-.35,-.18],[side*.17,-.61,-.07]],[.24,.18,.12]);
  shape(leg,skin,side*.17,-.70,-.005,.161,.16,.26);
  joints.push({node:leg,front:false,side,phase:side*-Math.PI/2});
 }
 return rig;
}

function squid(rig){
 const skin=material(0x78456f,'scales',{roughness:.44}),tip=material(0xc66f9b,'scales');
 const {body,joints}=rig;
 rig.floor=.30;
 const head=rig.head=group(body,0,1.09,-.06);
 const mantle=shape(head,skin,0,.22,-.10,.37,.54,.45);mantle.rotation.x=-.40;
 shape(head,tip,0,-.1,.24,.37,.25,.31);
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

export function createAnimal(id){
 const root=new T.Group(),body=group(root),rig={id,root,body,head:null,jaw:null,tail:null,joints:[],wings:[],floor:-.21};
 if(id==='trex'||id==='triceratops'){
  const dino=rig.dinosaur=makeDinosaur(id==='trex'?'trex':'trike');
  body.add(dino);dino.scale.setScalar(id==='trex'?.47:.51);rig.floor=0;return rig;
 }
 if(id==='gorilla'){rig.floor=-.06;return gorilla(rig);}
 if(id==='void-squid')return squid(rig);
 if(flyers[id])return flying(rig,id);
 if(swimmers[id])return swimming(rig,id);
 return grounded(rig,id,quads[id]);
}

export function poseAnimal(rig,pose,t){
 const {root,body,head,tail,jaw,joints,wings,floor}=rig;
 const {air=0,pitch=0,twist=0,effort=0,flinch=0,fall=0,anger=0}=pose;
 const rolling=rig.id==='otter'||rig.id==='crocodile';
 const idle=Math.sin(t*2.5)*.033;
 body.position.y=floor+idle+air+flinch*.12-fall*.23;
 body.rotation.set(-pitch+flinch*.19,rolling?0:twist*.89,rolling?twist:fall*1.40+flinch*.16);
 if(rolling)body.rotation.z+=fall*1.4;
 if(head)head.rotation.x=-pitch*.35+Math.sin(t*2.2)*.039+flinch*.21;
 if(jaw)jaw.rotation.x=anger*.48+Math.sin(t*2.8)*.025;
 if(tail){tail.rotation.y=Math.sin(t*4)*(.14+effort*.63);tail.rotation.x=effort*.22+pitch*.20;}
 if(rig.snout)rig.snout.rotation.x=-effort*.79+pitch*.24+Math.sin(t*2)*.060;
 for(const {node,phase,front,side} of joints){
  const gesture=rig.id==='gorilla'&&front?-anger*1.32:front?-pitch*.47:0;
  node.rotation.x=Math.sin(t*(5+effort*12)+phase)*(.046+effort*.54)+gesture+flinch*.19;
  node.rotation.z=side*(Math.sin(t*4+phase)*.07+effort*(front?.13:-.08)+fall*.25);
 }
 for(const {node,side} of wings){
  node.rotation.z=side*(Math.sin(t*(4.3+effort*3.4))*(.21+effort*.53)+pitch*.22+fall*.42);
  node.rotation.y=side*(effort*.22+pitch*.17);
 }
 if(rig.dinosaur)rig.dinosaur.userData.pose({id:0,yaw:0,x:0,z:0,speed:effort,walk:t*(.7+effort*.55),roar:anger>.27?1:0},t);
 root.visible=fall<.99;
}
