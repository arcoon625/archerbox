import * as T from '../../vendor/three.module.js';
import {FLOOR_RISE,STAIR_FLOOR,STAIRS,floorOf} from './house-plan.js';

const material=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.78,...options});
function randomizer(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function pattern(kind){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d'),random=randomizer(43182);
 const colors=kind==='wood'?['#b58c63','#ba9269','#a77b55','#c19b77']:
  kind==='tile'?['#ccc9c1','#dcd7c8','#c5c9c0','#e2dfd4']:['#d9d1c6'];
 ctx.fillStyle=colors[0];ctx.fillRect(0,0,512,512);
 if(kind==='wood'){
  for(let row=0;row<8;row++){
   const y=row*64,offset=(row*143)%256;
   for(let x=offset-256;x<512;x+=256){
    ctx.fillStyle=colors[Math.floor(random()*colors.length)];ctx.fillRect(x,y,255,63);
    ctx.fillStyle='#756052';ctx.fillRect(x,y,1,63);ctx.fillRect(x,y+63,256,1);
   }
  }
  for(let i=0;i<4200;i++){
   ctx.fillStyle=i%3?'#56361d12':'#fff6d719';ctx.fillRect(random()*512,random()*512,12+random()*84,.4+random()*.8);
  }
 }else if(kind==='tile'){
  for(let z=0;z<4;z++)for(let x=0;x<4;x++){
   ctx.fillStyle=colors[(x+z*3)%colors.length];ctx.fillRect(x*128+1,z*128+1,126,126);
  }
 }else{
  for(let i=0;i<10000;i++){
   ctx.fillStyle=i%2?'#45372b13':'#ffffff23';ctx.fillRect(random()*512,random()*512,2,1);
  }
 }
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.repeat.set(kind==='wood'?3:kind==='tile'?2:1,kind==='wood'?3:kind==='tile'?3:1);
 return texture;
}

function canvasArt(width,height,draw){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 draw(canvas.getContext('2d'),width,height);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;return texture;
}

export function makeHouse(map){
 const root=new T.Group(),floors=[new T.Group(),new T.Group()],slab=new T.Group(),stairway=new T.Group(),ceiling=new T.Group(),roof=new T.Group();
 const walls=[],spotModels=[];
 root.add(floors[0],floors[1],slab,stairway,ceiling,roof);floors[1].position.y=slab.position.y=FLOOR_RISE;
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,16,10),round=new T.CylinderGeometry(1,1,1,16);
 const oak=material(0xffffff,{map:pattern('wood')}),tile=material(0xffffff,{map:pattern('tile')}),fabric=pattern('fabric');
 const walnut=material(0x664632,{map:oak.map}),pine=material(0xb48657),white=material(0xf5ebde),cream=material(0xe0ceba),
  dark=material(0x2b2b2c),iron=material(0x777f7e,{metalness:.7,roughness:.35}),brass=material(0x9c8053,{metalness:.62}),
  mirror=material(0x909fa3,{metalness:.52,roughness:.27}),stone=material(0xa2937e),leaf=material(0x52744e),
  linen=material(0xfaf0dc,{map:fabric}),denim=material(0x577493,{map:fabric}),sage=material(0x698371,{map:fabric}),
  quilt=material(0xb76b54,{map:fabric}),brown=material(0x805844,{map:fabric}),glass=material(0x90b5bf,{transparent:true,opacity:.26,depthWrite:false}),
  warm=new T.MeshBasicMaterial({color:0xffdf9d}),black=material(0x1c171b),orange=material(0xd9a334),paper=material(0xe0d1ac);
 const books=[quilt,denim,sage,paper,stone,orange,white,walnut];
 const ceilingWhite=material(0xf2e6d6,{emissive:0xb9a894,emissiveIntensity:.38});
 const indoorFill=new T.HemisphereLight(0xe9efff,0xe5c2a0,.43);
 root.add(indoorFill);
 function mesh(group,geometry,mat,x,y,z,w,h,d,shadow=true){
  const model=new T.Mesh(geometry,mat);
  model.position.set(x,y,z);model.scale.set(w,h,d);
  model.castShadow=shadow&&w*h*d>.024;model.receiveShadow=true;group.add(model);return model;
 }
 const box=(g,m,x,y,z,w,h,d,shadow=true)=>mesh(g,cube,m,x,y,z,w,h,d,shadow);
 const oval=(g,m,x,y,z,w,h,d)=>mesh(g,sphere,m,x,y,z,w,h,d);
 const cylinder=(g,m,x,y,z,r,h)=>mesh(g,round,m,x,y,z,r,h,r);
 function plane(group,mat,x,y,z,width,height){
  const result=new T.Mesh(new T.PlaneGeometry(width,height),mat);result.position.set(x,y,z);group.add(result);return result;
 }
 function legs(group,mat,w,d,y,r=.076){
  for(const x of [-w/2+.15,w/2-.15])for(const z of [-d/2+.15,d/2-.15])box(group,mat,x,y/2,z,r,y,r);
 }
 function panelDoor(group,x,y,z,w,h,mat=walnut,front=1){
  box(group,mat,x,y,z,w,h,.065);
  box(group,pine,x,y,z+front*.045,w*.76,h*.70,.024);
  box(group,mat,x,y,z+front*.06,w*.69,h*.63,.022);
  cylinder(group,brass,x+w*.33,y,z+front*.09,.046,.06).rotation.x=Math.PI/2;
 }
 function plant(g,x,z,scale=1){
  cylinder(g,stone,x,.17*scale,z,.25*scale,.34*scale);
  for(let i=0;i<6;i++){
   const a=i*2.4,l=oval(g,leaf,x+Math.sin(a)*.20*scale,(.53+i*.057)*scale,z+Math.cos(a)*.19*scale,.142*scale,.35*scale,.085*scale);
   l.rotation.set(Math.cos(a)*.58,a,Math.sin(a)*.75);
  }
 }
 function rug(g,x,z,w,d,tint){
  box(g,tint,x,.018,z,w,.026,d,false);
  for(const dx of [-w/2+.19,w/2-.19])box(g,linen,x+dx,.035,z,.046,.012,d-.27,false);
  for(const dz of [-d/2+.17,d/2-.17])box(g,linen,x,.035,z+dz,w-.33,.012,.046,false);
 }
 const picture=new T.MeshBasicMaterial({map:canvasArt(384,250,(c,w,h)=>{
  c.fillStyle='#dcc6a4';c.fillRect(0,0,w,h);
  const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#849d9e');sky.addColorStop(1,'#ebcba1');c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.fillStyle='#f4dfae';c.beginPath();c.arc(267,70,34,0,Math.PI*2);c.fill();
  const random=randomizer(28);
  for(let level=0;level<5;level++){
   c.fillStyle=['#7c9290','#6c8476','#6c7d66','#7f7954','#9b8560'][level];
   c.beginPath();c.moveTo(0,h);
   for(let x=0;x<=w+12;x+=12)c.lineTo(x,112+level*25+Math.sin(x*.015+level)*31+random()*14);
   c.lineTo(w,h);c.fill();
  }
 })});
 function frame(g,x,y,z,w,h){
  box(g,walnut,x,y,z,w+.15,h+.15,.10,false);
  plane(g,picture,x,y,z+.058,w,h);
 }

 box(root,material(0x6a7d5c),64,.2,64,0,-.23,0,false);
 box(root,stone,24.7,.24,28.7,0,-.12,0);
 box(root,stone,4.2,.12,8.2,0,-.05,18.22);
 for(const floor of [0,1]){
  const house=floors[floor];
  for(const room of map.rooms.filter(r=>r.floor===floor)){
   const wood=room.surface==='oak';
   box(house,wood?oak:tile,room.x,-.038,room.z,room.w,.064,room.d,false);
   box(house,white,room.x,3.02,room.z,.71,.12,.71,false);
   box(house,warm,room.x,2.947,room.z,.59,.055,.59,false);
  }
 }
 box(floors[0],oak,0,-.025,0,6.5,.042,28,false);
 const left=STAIRS.x-STAIRS.width/2,right=STAIRS.x+STAIRS.width/2;
 const slabs=[[(left-12)/2,0,left+12,28],[(right+12)/2,0,12-right,28],
  [STAIRS.x,(-14+STAIRS.top)/2,STAIRS.width,STAIRS.top+14],
  [STAIRS.x,(14+STAIRS.bottom)/2,STAIRS.width,14-STAIRS.bottom]];
 for(const [x,z,w,d] of slabs)box(slab,ceilingWhite,x,-.14,z,w,.26,d,false);
 for(const [x,z,w,d] of [[(left-3.25)/2,0,left+3.25,28],[(right+3.25)/2,0,3.25-right,28],...slabs.slice(2)]){
  box(floors[1],oak,x,-.019,z,w,.034,d,false);
 }
 for(const rect of map.obstacles.filter(o=>o.kind==='wall')){
  const group=floors[rect.floor],wide=rect.w>rect.d;
  const color=rect.exterior?0xe5ddd0:rect.floor===1?0xe8dfd2:0xe9dfcf;
  const m=box(group,material(color),rect.x,rect.h/2,rect.z,rect.w,rect.h,rect.d);
  const trim=[];
  for(const y of [.092,rect.h-.073]){
   trim.push(box(group,white,rect.x,y,rect.z,rect.w+.045,.13,rect.d+.045,false));
  }
  if(rect.exterior){
   const length=wide?rect.w:rect.d,count=wide?3:4;
   for(let i=0;i<count;i++){
    let along=(i-(count-1)/2)*length/(count+.65);
    if(wide&&rect.z>0&&i===1)continue;
    const x=rect.x+(wide?along:0),z=rect.z+(wide?0:along);
    const unit=new T.Group();unit.position.set(x,1.91,z);unit.rotation.y=wide?0:Math.PI/2;group.add(unit);trim.push(unit);
    box(unit,white,0,0,0,1.9,1.55,.41,false);
    box(unit,mirror,0,.028,0,1.62,1.29,.448,false);
    for(const dx of [-.411,.411]){
     box(unit,material(i%2?0xabc4cc:0xa7c0be),dx,.028,0,.76,1.22,.465,false);
    }
    box(unit,white,0,.028,0,.052,1.29,.49,false);
    box(unit,white,0,.028,0,1.66,.048,.49,false);
    box(unit,pine,0,-.72,0,2.02,.092,.48,false);
    const interior=wide?-Math.sign(rect.z):-Math.sign(rect.x);
    const room=map.rooms.find(area=>area.floor===rect.floor&&Math.abs(area.x-x)<area.w/2+.24&&Math.abs(area.z-z)<area.d/2+.24);
    if(room?.surface==='oak'){
     const cloth=rect.floor===1?denim:linen;
     box(unit,brass,0,.82,interior*.30,2.24,.054,.053,false);
     for(const side of [-1,1])for(let fold=0;fold<4;fold++){
      const x=side*(.784+fold*.087);
      const z=interior*(.27+(fold%2)*.034);
      box(unit,cloth,x,-.035,z,.108,1.53,.075,false);
     }
    }else if(room){
     for(let slat=0;slat<7;slat++)box(unit,cream,0,.64-slat*.121,interior*.26,1.62,.055,.057,false);
    }
   }
  }
  walls.push({mesh:m,rect,trim});
 }
 for(const g of floors){
  for(const [x,z,yaw] of [[-3.25,-8,Math.PI/2],[-3.25,7.6,Math.PI/2],[3.25,-10,Math.PI/2],[3.25,-3.7,Math.PI/2],[3.25,7.6,Math.PI/2]]){
   const frame=new T.Group();frame.position.set(x,0,z);frame.rotation.y=yaw;g.add(frame);
   for(const sx of [-1.105,1.105])box(frame,white,sx,1.23,0,.08,2.46,.30,false);
   box(frame,white,0,2.48,0,2.25,.14,.31,false);
  }
 }
 box(ceiling,ceilingWhite,0,FLOOR_RISE+3.23,0,24.2,.17,28.3,false);
 const shingles=material(0x454b49,{map:fabric}),ridge=FLOOR_RISE+6.12,eave=FLOOR_RISE+3.28;
 const panelWidth=Math.hypot(12.68,ridge-eave),pitch=Math.atan2(ridge-eave,12.68);
 for(const side of [-1,1]){
  const panel=box(roof,shingles,side*6.34,(ridge+eave)/2,0,panelWidth,.21,29.28,false);
  panel.rotation.z=-side*pitch;
  box(roof,white,side*12.67,eave-.02,0,.18,.23,29.32,false);
 }
 box(roof,shingles,0,ridge+.06,0,.37,.15,29.25,false);
 const gable=new T.BufferGeometry();
 gable.setAttribute('position',new T.Float32BufferAttribute([-12.2,eave,0,12.2,eave,0,0,ridge,0],3));
 gable.computeVertexNormals();
 const siding=material(0xe5ddd0,{side:T.DoubleSide});
 for(const side of [-1,1])mesh(roof,gable,siding,0,0,side*14.02,1,1,1,false);
 box(roof,stone,6.9,FLOOR_RISE+4.95,.88,1.09,2.1,.93,false);
 box(roof,iron,6.9,FLOOR_RISE+6.04,.88,1.24,.13,1.07,false);
 const front=new T.Group();front.position.set(0,0,13.82);floors[0].add(front);
 panelDoor(front,0,1.23,0,2.16,2.46,walnut);
 box(front,white,0,2.53,0,2.39,.12,.24);
 frame(floors[0],7.2,2.20,13.78,1.88,.99);
 frame(floors[1],-8,1.92,13.78,1.6,.93);
 frame(floors[1],7.5,1.98,13.78,1.76,1.06);
 rug(floors[0],-8.15,8.43,5.3,4.75,brown);
 rug(floors[0],9.10,8.9,5.15,5.6,sage);
 rug(floors[0],-1.2,9.8,2.04,4.95,quilt);
 rug(floors[1],-6.94,7.93,3.75,5.62,denim);
 rug(floors[1],8.63,9.52,6.1,5.7,brown);
 plant(floors[0],11.12,1.25,1.22);plant(floors[0],-11.31,12.67,.77);plant(floors[1],5.03,-4.84,.78);
 rug(floors[0],7.80,-3.30,2.45,1.58,denim);
 rug(floors[0],8.55,-11.21,2.8,1.38,sage);
 rug(floors[1],-7.77,-9.02,2.4,1.55,sage);
 rug(floors[1],8.89,-2.71,3.36,3.48,brown);
 frame(floors[0],-7.5,1.99,.18,2.37,1.33);
 frame(floors[0],-1.25,2.07,-13.82,1.50,1.02);
 frame(floors[1],9.35,2.12,-6.84,1.40,1.06);
 plant(floors[0],-11.31,1.23,1.08);
 plant(floors[1],4.68,12.98,.77);
 const stars=new T.MeshBasicMaterial({map:canvasArt(256,320,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#262d53');sky.addColorStop(1,'#626b8a');c.fillStyle=sky;c.fillRect(0,0,w,h);
  const random=randomizer(251);
  for(let i=0;i<60;i++){
   c.fillStyle=i%4?'#e9dcb8':'#a9cada';const x=random()*w,y=random()*h*.85;
   c.beginPath();c.arc(x,y,.45+random()*1.75,0,Math.PI*2);c.fill();
  }
  c.fillStyle='#f3d99e';c.beginPath();c.arc(158,116,36,0,Math.PI*2);c.fill();
  c.fillStyle='#f7e6bd53';c.beginPath();c.ellipse(158,118,69,14,-.38,0,Math.PI*2);c.fill();
  c.fillStyle='#253249';c.beginPath();c.moveTo(0,h);c.lineTo(0,237);c.lineTo(65,202);c.lineTo(128,255);
  c.lineTo(185,216);c.lineTo(w,255);c.lineTo(w,h);c.fill();
 })});
 const poster=new T.Group();poster.position.set(-11.83,1.98,6.18);poster.rotation.y=Math.PI/2;floors[1].add(poster);
 box(poster,walnut,0,0,0,1.26,1.55,.078,false);
 plane(poster,stars,0,0,.048,1.14,1.43);
 const clock=new T.Group();clock.position.set(-9.4,2.25,13.75);clock.rotation.y=Math.PI;floors[0].add(clock);
 cylinder(clock,walnut,0,0,0,.31,.081).rotation.x=Math.PI/2;
 cylinder(clock,paper,0,0,.059,.277,.043).rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,x=Math.sin(angle)*.238,y=Math.cos(angle)*.238;
  box(clock,walnut,x,y,.083,.017,.071,.011,false).rotation.z=-angle;
 }
 box(clock,black,-.048,.047,.093,.020,.125,.018,false).rotation.z=.69;
 box(clock,black,.044,.029,.10,.016,.151,.014,false).rotation.z=-1.08;

 const steps=17,tread=(STAIRS.bottom-STAIRS.top)/steps;
 for(let i=0;i<steps;i++){
  const height=FLOOR_RISE*(i+1)/steps,z=STAIRS.bottom-(i+.5)*tread;
  box(stairway,white,STAIRS.x,height/2-.02,z,STAIRS.width,height,tread+.006);
  box(stairway,pine,STAIRS.x,height-.032,z,STAIRS.width+.045,.074,tread+.042);
 }
 for(const side of [-1,1]){
  const x=STAIRS.x+side*STAIRS.width/2;
  const rail=box(stairway,walnut,x,FLOOR_RISE/2+1.01,1,.1,.095,Math.hypot(8,FLOOR_RISE));
  rail.rotation.x=Math.atan2(FLOOR_RISE,8);
  for(let i=0;i<=8;i++)box(stairway,white,x,i/8*FLOOR_RISE+.50,STAIRS.bottom-i,.085,1,.085);
 }

 const marquee=new T.MeshBasicMaterial({map:canvasArt(480,120,(c,w,h)=>{
  c.fillStyle='#132a51';c.fillRect(0,0,w,h);c.strokeStyle='#82acd3';c.lineWidth=9;c.strokeRect(10,12,w-20,h-24);
  c.font='900 81px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdc65';c.fillText('PAC-MAN',w/2,h/2,w-48);
 })});
 const arcadeScreen=new T.MeshBasicMaterial({map:canvasArt(280,260,(c,w,h)=>{
  const glow=c.createLinearGradient(0,0,0,h);
  glow.addColorStop(0,'#112947');glow.addColorStop(1,'#14141b');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  c.strokeStyle='#557ba6';c.lineWidth=4;c.strokeRect(14,14,w-28,h-28);
  c.fillStyle='#ffd86c';c.textAlign='center';c.textBaseline='middle';c.font='900 31px monospace';
  c.fillText('HIGH SCORE',w/2,76);
  c.fillStyle='#87c9d7';c.fillText('004800',w/2,119);
  c.fillStyle='#e1b57c';c.font='850 23px monospace';c.fillText('INSERT COIN',w/2,188);
 })});
 function table(g,w,d,h,color=walnut){
  legs(g,color,w,d,h-.11);
  box(g,color,0,h-.08,0,w,.16,d);
  box(g,color,0,h-.22,0,w-.20,.14,d-.19);
 }
 function cabinet(g,w,d,h,tall){
  const count=tall?2:3;
  box(g,walnut,0,h/2+.035,0,w,h-.10,d);
  box(g,pine,0,h-.038,0,w+.072,.082,d+.063);
  for(let n=0;n<count;n++){
   const x=(n-(count-1)/2)*w/count;
   panelDoor(g,x,h*.51,d/2+.013,w/count-.056,h-.24,walnut);
  }
 }
 function bookshelf(g,w,d,h){
  box(g,walnut,0,h/2,-d*.43,w,h,.085);
  for(const x of [-w/2+.055,w/2-.055])box(g,walnut,x,h/2,0,.11,h,d);
  for(let i=0;i<6;i++){
   const y=.12+i*(h-.15)/5;
   box(g,walnut,0,y,0,w,.078,d);
   if(i===5)continue;
   for(let b=0;b<Math.floor((w-.25)/.18);b++){
    if((i+b*3)%9===3)continue;
    const rise=.27+(b%4)*.024;
    box(g,books[(i*3+b)%books.length],-w/2+.15+b*.179,y+.042+rise/2,.07,.135,rise,.34);
   }
  }
 }
 function pillow(g,x,y,z,w=.68){
  return oval(g,linen,x,y,z,w/2,.115,.30);
 }
 function mattress(g,w,d,y){
  box(g,pine,0,y-.17,0,w+.08,.22,d+.06);
  box(g,linen,0,y,0,w,.23,d);
  for(const side of [-1,1])pillow(g,side*w*.235,y+.19,-d/2+.50,w*.46);
  box(g,quilt,0,y+.134,d*.17,w+.04,.084,d*.62);
  for(const x of [-w/2,w/2])box(g,quilt,x,y+.02,d*.17,.062,.27,d*.62);
  for(const z of [.02,.48])box(g,cream,0,y+.182,d*.17+z,w-.06,.018,.035,false);
 }
 const stuffed=[brown,linen,denim,sage,quilt,cream];
 function toy(g,x,y,z,scale,i){
  const fur=stuffed[i%stuffed.length],body=oval(g,fur,x,y+.18*scale,z,.21*scale,.26*scale,.18*scale);
  body.rotation.z=(i%5-2)*.18;
  oval(g,fur,x,y+.47*scale,z+.063*scale,.18*scale,.177*scale,.16*scale);
  for(const side of [-1,1]){
   oval(g,fur,x+side*.141*scale,y+.60*scale,z,.081*scale,(i%3===0?.154:.081)*scale,.060*scale);
   oval(g,fur,x+side*.168*scale,y+.125*scale,z+.148*scale,.088*scale,.105*scale,.113*scale);
   oval(g,black,x+side*.064*scale,y+.50*scale,z+.203*scale,.022*scale,.024*scale,.018*scale);
  }
  oval(g,cream,x,y+.443*scale,z+.203*scale,.10*scale,.072*scale,.057*scale);
  oval(g,black,x,y+.469*scale,z+.246*scale,.037*scale,.028*scale,.025*scale);
 }
 function tallShell(g,w,d,h,color=walnut){
  for(const x of [-w/2+.047,w/2-.047])box(g,color,x,h/2,0,.094,h,d);
  box(g,color,0,h-.05,0,w,.10,d);
  box(g,color,0,.07,0,w,.141,d);
  box(g,color,0,h/2,-d/2+.039,w,h,.078);
 }
 function openChest(g,w,d,h,color,padded){
  const top=h*.73;
  box(g,color,0,.105,0,w,.21,d);
  for(const x of [-w/2+.045,w/2-.045])box(g,color,x,top/2,0,.09,top,d);
  for(const z of [-d/2+.045,d/2-.045])box(g,color,0,top/2,z,w,top,.09);
  const lid=box(g,padded?sage:color,0,top+.19,-.09,w+.04,.098,d+.045);
  lid.rotation.x=-.43;
  box(g,brass,0,top*.71,d/2+.063,.23,.072,.056);
  box(g,linen,-w*.29,.234,-d*.19,w*.27,.112,d*.40);
  if(padded)oval(g,linen,w*.34,top+.13,-.02,w*.16,.15,d*.36);
 }
 function rolledTowel(g,color,x,y,z,r=.12,length=.41){
  cylinder(g,color,x,y,z,r,length).rotation.z=Math.PI/2;
  cylinder(g,linen,x+length/2+.01,y,z,r*.59,.022).rotation.z=Math.PI/2;
 }
 function toiletries(g,x,y,z){
  cylinder(g,sage,x,y+.105,z,.066,.19);
  cylinder(g,iron,x,y+.224,z,.035,.053);
  box(g,cream,x+.19,y+.074,z+.015,.11,.148,.105);
  box(g,white,x+.19,y+.161,z+.015,.097,.028,.096);
 }
 const tubShape=new T.LatheGeometry([[0,.15],[.27,.15],[.41,.24],[.48,.57],[.49,.68],[.46,.72],
  [.41,.67],[.395,.42],[.33,.28],[.24,.24],[0,.24]].map(([r,y])=>new T.Vector2(r,y)),30);
 function createFurniture(o){
  const g=new T.Group();g.position.set(o.x,0,o.z);g.rotation.y=o.yaw||0;floors[o.floor].add(g);
  const quarter=Math.abs(Math.sin(o.yaw||0))>.9;
  const w=quarter?o.d:o.w,d=quarter?o.w:o.d,h=o.h;
  switch(o.kind){
   case 'dining':{
    table(g,w,d,h);
    box(g,sage,0,h+.008,0,w-.17,.016,.48,false);
    for(const [x,z] of [[-1.27,0],[1.27,0],[0,-.585],[0,.585]]){
     box(g,brown,x,h+.014,z,.47,.017,.35,false);
     cylinder(g,white,x,h+.034,z,.169,.026);
     cylinder(g,cream,x,h+.052,z,.118,.015);
     box(g,iron,x+.204,h+.041,z,.028,.012,.21,false);
    }
    const vase=cylinder(g,cream,0,h+.175,0,.14,.34);
    for(let i=0;i<6;i++){
     const a=i*Math.PI/3,x=Math.sin(a)*.12,z=Math.cos(a)*.12;
     const stem=cylinder(g,leaf,x,vase.position.y+.24,z,.017,.37);
     stem.rotation.z=Math.sin(a)*.20;
     oval(g,i%2?linen:quilt,x,h+.60+(i%3)*.06,z,.074,.070,.067);
    }
    break;
   }
   case 'chair':
    legs(g,pine,w,d,.54,.057);
    box(g,walnut,0,.57,0,w,.13,d);
    for(const x of [-w*.42,w*.42])box(g,walnut,x,.97,-d*.42,.061,.90,.064);
    box(g,pine,0,1.36,-d*.42,w,.16,.074);
    for(const x of [-.20,0,.20])box(g,walnut,x,1.03,-d*.42,.044,.51,.064);
    break;
   case 'coffee':
    table(g,w,d,h,pine);
    box(g,denim,.43,h+.033,-.11,.40,.071,.31);
    cylinder(g,white,-.59,h+.086,.05,.10,.17);
    break;
   case 'display-hutch':
    tallShell(g,w,d,h);
    for(const y of [1.21,1.63,2.03]){
     box(g,pine,0,y,0,w,.065,d-.08);
     for(const x of [-w*.30,0,w*.30]){
      cylinder(g,white,x,y+.054,.12,.115,.045);
      cylinder(g,glass,x,y+.18,-.16,.070,.23);
     }
    }
    box(g,glass,0,1.81,d/2-.021,w-.15,1.03,.036,false);
    panelDoor(g,-w*.23,.62,d/2,w*.43,1.08);
    break;
   case 'blanket-chest':
   case 'toy-chest':
   case 'window-bench':
    openChest(g,w,d,h,o.kind==='toy-chest'?pine:walnut,o.kind==='window-bench');
    if(o.kind==='toy-chest'){
     toy(g,w*.28,.62,-d*.18,.72,3);
     for(const x of [-.45,-.19,.07])box(g,books[Math.round(x*4)+3],x,.33,.11,.15,.15,.15);
    }
    break;
   case 'broom-cupboard':
   case 'towel-cabinet':
    tallShell(g,w,d,h,cream);
    panelDoor(g,-w*.23,h*.49,d/2,w*.40,h-.16,cream);
    if(o.kind==='towel-cabinet'){
     for(const y of [1.47,1.85,2.20]){
      box(g,white,0,y,0,w,.062,d-.11);
      rolledTowel(g,denim,w*.20,y+.13,.17,.091,.3);
      rolledTowel(g,linen,w*.20,y+.15,-.12,.11,.33);
     }
    }else{
     const broom=cylinder(g,pine,w*.26,1.11,-.16,.035,1.77);broom.rotation.z=.15;
     box(g,brown,w*.35,.26,-.16,.30,.26,.16);
     box(g,white,0,1.99,0,w,.062,d-.09);
     toiletries(g,w*.14,2.03,.17);
    }
    break;
   case 'ironing-board':{
    oval(g,denim,0,h-.074,0,w/2,.093,d/2);
    for(const dir of [-1,1]){
     const brace=box(g,iron,0,.56,dir*.17,.059,1.28,.055);
     brace.rotation.z=dir*.61;
    }
    box(g,white,w*.31,h+.027,.057,.29,.066,.225);
    oval(g,iron,w*.31,h+.096,.057,.137,.105,.096);
    box(g,black,w*.31,h+.198,.057,.143,.035,.084);
    break;
   }
   case 'bathtub':
    mesh(g,tubShape,white,0,.02,0,w,1.10,d);
    for(const x of [-w*.32,w*.32])for(const z of [-d*.31,d*.31])oval(g,brass,x,.125,z,.102,.123,.082);
    for(const z of [-.13,.13])cylinder(g,iron,w*.43,.84,z,.046,.20);
    box(g,iron,w*.39,1.006,0,.265,.06,.070);
    box(g,denim,-w*.24,.561,-d*.46,.68,.44,.08);
    break;
   case 'file-cabinet':
    box(g,iron,0,h/2,0,w,h,d);
    for(let drawer=0;drawer<4;drawer++){
     const y=.22+drawer*.35,extension=drawer===2?.13:.022;
     box(g,mirror,0,y,d/2+extension,w-.09,.316,.066);
     box(g,black,0,y+.034,d/2+extension+.056,.215,.052,.043);
     box(g,white,-w*.30,y+.027,d/2+extension+.047,.17,.091,.012);
    }
    break;
   case 'covered-rack':
    tallShell(g,w,d,h,iron);
    for(const y of [.37,1.34,2.12]){
     box(g,walnut,0,y,0,w-.064,.057,d-.075);
     box(g,paper,-w*.24,y+.202,0,w*.31,.38,d*.62);
     box(g,cream,w*.19,y+.254,-.08,w*.25,.48,d*.52);
    }
    box(g,linen,-w*.42,1.31,d/2+.04,w*.18,1.99,.054);
    box(g,linen,0,2.30,d/2+.04,w,.24,.055);
    break;
   case 'sideboard':
   case 'cabinet':
   case 'wardrobe':
    cabinet(g,w,d,h,o.kind==='wardrobe');
    break;
   case 'bookshelf':
    bookshelf(g,w,d,h);
    break;
   case 'bed':
    mattress(g,w-.13,d-.13,.64);
    legs(g,walnut,w,d,.39,.15);
    box(g,walnut,0,.9,-d/2+.10,w,1.8,.19);
    break;
   case 'bunk':
    mattress(g,w-.18,d-.19,.82);
    mattress(g,w-.18,d-.19,2.18);
    for(const x of [-w/2+.11,w/2-.11])for(const z of [-d/2+.09,d/2-.09])box(g,pine,x,1.40,z,.16,2.8,.16);
    for(const x of [-w/2+.09,w/2-.09])box(g,pine,x,2.66,0,.105,.105,d);
    for(const z of [-d/2+.11,d/2-.11])box(g,pine,0,2.67,z,w,.104,.103);
    for(const x of [-.38,.38])box(g,pine,x,1.31,d/2+.05,.085,2.63,.102);
    for(let i=0;i<7;i++)box(g,walnut,0,.32+i*.324,d/2+.06,.77,.077,.102);
    for(let i=0;i<18;i++)toy(g,(i%4-1.5)*.408,2.29,Math.floor(i/4)*.47-1.19,.61+(i%4)*.064,i);
    break;
   case 'arcade':{
    box(g,dark,0,.85,0,w,1.70,d*.94);
    for(const sx of [-1,1])box(g,orange,sx*w*.483,1.22,0,.074,2.05,d);
    box(g,black,0,1.56,0,w*.93,1.24,d*.94);
    plane(g,marquee,0,2.027,d*.49,w*.89,.295);
    const display=plane(g,arcadeScreen,0,1.54,d*.491,w*.75,.65);display.rotation.x=-.13;
    box(g,orange,0,1.134,d*.39,w,.119,d*.48);
    const joystick=cylinder(g,iron,-.30,1.245,d*.51,.029,.16);
    oval(g,quilt,joystick.position.x,1.321,joystick.position.z,.068,.062,.067);
    for(const x of [.14,.32])cylinder(g,quilt,x,1.213,d*.52,.049,.038);
    box(g,iron,0,.63,d*.48,.20,.32,.05);
    break;
   }
   case 'sofa':
   case 'armchair':{
    const upholstery=o.kind==='sofa'?sage:denim;
    legs(g,walnut,w,d,.22,.10);
    box(g,upholstery,0,.42,0,w,.45,d);
    box(g,upholstery,0,.86,-d*.39,w,.84,.34);
    for(const side of [-1,1])box(g,upholstery,side*(w/2-.15),.80,0,.30,.70,d);
    const cushions=o.kind==='sofa'?3:1;
    for(let i=0;i<cushions;i++){
     const x=(i-(cushions-1)/2)*(w-.56)/cushions;
     oval(g,upholstery,x,.665,.16,(w-.47)/(2*cushions),.125,d*.406);
     const back=oval(g,upholstery,x,1.00,-d*.31,(w-.48)/(2*cushions),.36,.19);
     back.rotation.x=-.11;
    }
    oval(g,linen,w*.30,.99,-d*.19,.29,.29,.15).rotation.z=.35;
    oval(g,quilt,-w*.30,.94,-d*.16,.27,.25,.12).rotation.z=-.24;
    break;
   }
   case 'piano':
    box(g,black,0,.81,-d*.18,w,1.55,d*.65);
    box(g,black,0,.95,d*.34,w,.14,d*.44);
    for(let key=0;key<27;key++){
     const x=(key-13)*w/29;
     box(g,white,x,1.035,d*.39,w/31,.045,d*.31);
     if([0,1,3,4,5].includes(key%7))box(g,black,x+w*.015,1.071,d*.33,w*.020,.040,d*.17);
    }
    for(const x of [-w*.38,w*.38]){
     box(g,black,x,.45,d*.45,.14,.90,.14);
     box(g,brass,x*.26,.065,d*.48,.098,.055,.25);
    }
    box(g,paper,-w*.15,1.335,d*.19,w*.51,.33,.022);
    for(let i=0;i<6;i++)box(g,dark,-w*.15,1.224+i*.037,d*.211,w*.45,.010,.012,false);
    break;
   case 'fireplace':{
    for(const x of [-w*.39,w*.39])box(g,stone,x,.73,0,w*.22,1.46,d);
    box(g,stone,0,1.54,0,w,.31,d);
    box(g,pine,0,1.79,0,w+.16,.13,d+.16);
    box(g,black,0,.68,-d*.42,w*.57,1.31,.12);
    box(g,stone,0,.077,d*.12,w+.14,.15,d+.24);
    for(let i=0;i<4;i++)cylinder(g,walnut,(i-1.5)*.20,.22+(i%2)*.11,d*.15,.12,.66).rotation.z=1.27+i*.24;
    frame(g,0,2.24,-d*.33,w*.55,.57);
    break;
   }
   case 'lamp':
    cylinder(g,brass,0,.035,0,.29,.07);
    cylinder(g,brass,0,h*.48,0,.037,h*.92);
    oval(g,warm,0,h*.81,0,.15,.14,.15);
    cylinder(g,linen,0,h-.24,0,.30,.40);
    break;
   case 'kitchen':
    cabinet(g,w,d,1.08,false);
    box(g,stone,0,1.12,0,w+.04,.12,d+.08);
    box(g,iron,-w*.11,1.187,.035,.89,.041,.65);
    cylinder(g,iron,-w*.11,1.29,-.32,.029,.25);
    box(g,iron,-w*.11,1.416,-.19,.053,.050,.28);
    box(g,black,w*.31,1.188,.02,1.25,.05,.83);
    for(const x of [w*.31-.29,w*.31+.29])for(const z of [-.20,.23])cylinder(g,iron,x,1.223,z,.153,.02);
    for(const x of [-w*.33,0,w*.33]){
     box(g,white,x,2.21,-d*.30,w*.31,.75,d*.40);
     panelDoor(g,x,2.21,-d*.09,w*.30,.68,cream);
    }
    break;
   case 'island':
    cabinet(g,w,d,1.04,false);
    box(g,stone,0,1.125,0,w+.22,.14,d+.16);
    box(g,pine,.35,1.22,0,.59,.028,.36);
    oval(g,quilt,.27,1.33,-.03,.117,.119,.11);
    oval(g,sage,.49,1.32,.063,.103,.097,.102);
    break;
   case 'fridge':
    box(g,iron,0,h/2,0,w,h,d);
    box(g,white,0,h*.29,d*.51,w-.043,h*.55,.076);
    box(g,white,0,h*.784,d*.51,w-.043,h*.40,.079);
    for(const y of [h*.39,h*.77])box(g,iron,-w*.29,y,d*.57,.06,.47,.066);
    box(g,denim,.22,h*.815,d*.56,.21,.25,.016);
    break;
   case 'shower':{
    box(g,white,0,.079,0,w,.16,d);
    box(g,tile,0,1.31,-d/2+.055,w,2.39,.087);
    box(g,glass,w/2-.04,1.17,0,.053,2.16,d*.86,false);
    box(g,iron,0,2.38,d*.41,w,.05,.052);
    const curtain=material(0xd3c9ad,{map:fabric});
    for(let i=0;i<18;i++){
     const x=-w*.48+i*w*.040;
     box(g,curtain,x,1.31,d*.41+Math.sin(i*1.56)*.031,.087,1.99,.058,false);
    }
    cylinder(g,iron,.25,1.28,-d*.37,.030,1.35);
    const head=cylinder(g,iron,.25,2.02,-d*.26,.13,.053);head.rotation.x=.64;
    break;
   }
   case 'vanity':
    cabinet(g,w,d,h-.10,false);
    box(g,white,0,h-.048,0,w+.09,.13,d+.07);
    oval(g,white,0,h+.033,.033,.45,.089,.31);
    oval(g,mirror,0,h+.098,.035,.34,.025,.234);
    cylinder(g,iron,0,h+.22,-d*.21,.035,.28);
    box(g,iron,0,h+.32,-d*.13,.07,.05,.24);
    box(g,walnut,0,1.99,-d*.44,w*.70,1.14,.079);
    box(g,mirror,0,1.99,-d*.37,w*.64,1.03,.045);
    toiletries(g,-w*.34,h+.024,.20);
    box(g,iron,w*.47,1.56,.15,.045,.06,.77);
    for(let i=0;i<4;i++)box(g,denim,w*.477,1.36,i*.124-.06,.077,.39,.123);
    break;
   case 'toilet':
    oval(g,white,0,.258,.15,w*.31,.28,d*.38);
    oval(g,white,0,.52,.20,w*.46,.14,d*.33);
    box(g,white,0,.81,-d*.26,w*.85,.60,d*.32);
    cylinder(g,iron,w*.27,1.13,-d*.26,.037,.031);
    break;
   case 'laundry':
    for(const sx of [-1,1]){
     const x=sx*w*.25;
     box(g,white,x,h/2,0,w*.49,h,d);
     const door=cylinder(g,iron,x,h*.51,d*.505,w*.20,.09);door.rotation.x=Math.PI/2;
     cylinder(g,mirror,x,h*.51,d*.552,w*.157,.024).rotation.x=Math.PI/2;
     cylinder(g,iron,x+.33,h*.86,d*.51,.067,.039).rotation.x=Math.PI/2;
    }
    box(g,denim,-w*.25,h+.061,-.13,.49,.125,.38);
    box(g,linen,-w*.25,h+.18,-.13,.44,.120,.33);
    toiletries(g,w*.25,h+.019,-.04);
    break;
   case 'laundry-bin':
    box(g,cream,0,h/2,0,w,h,d);
    box(g,pine,0,h,0,w+.07,.08,d+.07);
    for(let i=0;i<9;i++)box(g,pine,0,.12+i*.102,d*.509,w,.021,.025);
    break;
   case 'desk':
    table(g,w,d,h,walnut);
    box(g,dark,.29,h+.09,-.29,.63,.09,.26);
    box(g,iron,.29,h+.23,-.29,.053,.31,.07);
    box(g,dark,.29,h+.53,-.29,.92,.55,.08);
    box(g,mirror,.29,h+.53,-.242,.82,.44,.018);
    box(g,cream,-.57,h+.031,.17,.32,.060,.28);
    box(g,denim,-.63,h+.08,.20,.27,.035,.24).rotation.y=.17;
    cylinder(g,iron,-w*.37,h+.035,-.32,.098,.065);
    cylinder(g,brass,-w*.37,h+.235,-.32,.023,.36);
    oval(g,warm,-w*.37,h+.412,-.32,.148,.084,.135);
    break;
   case 'boxes':
    for(const [x,y,z,width,height,depth] of [[-.57,.39,.14,1.03,.78,1.13],[.59,.34,-.11,.93,.68,1.07],[-.45,1.07,-.13,.80,.60,.90],[-.20,1.61,-.08,.61,.46,.63]]){
     box(g,cream,x,y,z,width,height,depth);
     box(g,pine,x,y+height/2+.013,z,.13,.03,depth);
     box(g,white,x-.14,y+.13,z+depth/2+.02,.29,.13,.02);
    }
    break;
  }
 }
 for(const o of map.obstacles)if(o.kind!=='wall'&&o.kind!=='stairwell')createFurniture(o);
 for(const spot of map.spots){
  const g=floors[spot.floor];
  const ring=new T.Mesh(new T.RingGeometry(.29,.39,32),new T.MeshBasicMaterial({color:0xffd678,side:T.DoubleSide,transparent:true,opacity:.58,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.set(spot.x,.055,spot.z);g.add(ring);
  // A small matching dot stays visible even where a floor pattern is busy.
  const dot=new T.Mesh(new T.CircleGeometry(.072,14),new T.MeshBasicMaterial({color:0xffdda1,side:T.DoubleSide}));
  dot.rotation.x=-Math.PI/2;dot.position.set(spot.x,.061,spot.z);g.add(dot);
  spotModels.push({ring,badge:dot,spot});
 }
 const sign=new T.Group();root.add(sign);
 function setFloor(actor,eye){
  const floor=actor?floorOf(actor):-1;
  const onStairs=floor===STAIR_FLOOR;
  floors[0].visible=floor<=0||onStairs;
  floors[1].visible=floor<0||floor===1||onStairs;
  slab.visible=floors[1].visible||eye&&floor===0;
  ceiling.visible=eye&&floor===1;
  roof.visible=floor<0;
 }
 function dispose(){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root.traverse(node=>{
   if(node.geometry)geometries.add(node.geometry);
   if(node.material)materials.add(node.material);
  });
  for(const mat of materials){
   if(mat.map)textures.add(mat.map);
   mat.dispose();
  }
  geometries.forEach(g=>g.dispose());textures.forEach(texture=>texture.dispose());
 }
 return {root,walls,spotModels,sign,setFloor,dispose};
}
