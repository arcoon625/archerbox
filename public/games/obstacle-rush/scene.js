import * as T from '../../vendor/three.module.js';
import {floor,center,height,hazard,stages,span} from './rules.js';
const TAU=Math.PI*2;
import {arenas} from './arenas.js';
export function course(canvas,track){
 const hard=track%2,theme=arenas[track];
 const pine=new T.ConeGeometry(1,1,10),basalt=new T.CylinderGeometry(1,1,1,6);
 const glow=new T.MeshBasicMaterial({color:track===3?0xff7610:0x33eaff}),pink=new T.MeshBasicMaterial({color:0xff339d});
 const r=canvas.renderer??=new T.WebGLRenderer({canvas,antialias:true});
 r.setPixelRatio(Math.min(1.25,devicePixelRatio,1500/innerWidth));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.035,140);
 scene.background=new T.Color(theme.sky);
 scene.fog=new T.FogExp2(theme.fog,.029);
 scene.add(new T.HemisphereLight(hard?0xd4ebff:0xfff7e5,hard?0x665177:0x788664,1.85));
 const sun=new T.DirectionalLight(hard?0xd6edff:0xffebc8,2.65);scene.add(sun,sun.target);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025;
 let seed=43;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function surface(color,type){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
  g.fillStyle=color;g.fillRect(0,0,512,512);
  for(let i=0;i<18000;i++){
   g.fillStyle=rand()>.5?'#ffffff19':'#00000020';
   g.fillRect(rand()*512,rand()*512,type==='wood'?rand()*70:type==='steel'?12:2,rand()*2);
  }
  if(type==='rubber')for(let i=0;i<512;i+=16)for(let j=0;j<512;j+=16){g.fillStyle='#ffffff17';g.fillRect(i,j,9,3)}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.028,roughness:type==='steel'?.34:.84,metalness:type==='steel'?.47:0});
 }
 const wood=surface('#ae7848','wood'),metal=surface('#98b0be','steel'),dark=surface('#233043','steel'),rubber=surface('#1d242c','rubber'),pad=surface(theme.pad,'rubber'),deck=hard?rubber:wood,red=surface('#cc3425','rubber'),yellow=surface('#ffb91f','rubber');
 const mats=new Map(),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,16),ball=new T.SphereGeometry(1,20,14);
 const light=new T.MeshBasicMaterial({color:0xeaffff});
 function mesh(g,geo,m,x,y,d,w=1,h=1,l=1){
  if(!m.isMaterial){if(!mats.has(m))mats.set(m,new T.MeshStandardMaterial({color:m}));m=mats.get(m)}
  const o=new T.Mesh(geo,m);o.position.set(x,y,-d);o.scale.set(w,h,l);o.castShadow=o.receiveShadow=true;g.add(o);return o;
 }
 const box=(g,m,...a)=>mesh(g,cube,m,...a),orb=(g,m,...a)=>mesh(g,ball,m,...a);
 function rod(g,m,x,y,d,X,Y,D,s=.065){
  const delta=new T.Vector3(X-x,Y-y,d-D);
  const o=mesh(g,cylinder,m,(x+X)/2,(y+Y)/2,(d+D)/2,s,delta.length(),s);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;
 }
 function group(g,x=0,y=0,d=0){const o=new T.Group();o.position.set(x,y,-d);g.add(o);return o}
 const batches=[];
 function batch(g){
  const groups=new Map();
  for(const o of [...g.children]){
   if(!o.isMesh||o.userData.moves)continue;
   const key=o.geometry.uuid+o.material.uuid;
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
  }
  for(const list of groups.values()){
   if(list.length<3)continue;
   const o=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
   list.forEach((m,i)=>{m.updateMatrix();o.setMatrixAt(i,m.matrix);g.remove(m)});
   o.castShadow=o.receiveShadow=true;g.add(o);batches.push(o);
  }
 }
 const frond=document.createElement('canvas');frond.width=256;frond.height=512;
 const ctx=frond.getContext('2d');
 ctx.fillStyle='#c9cd5a';ctx.fillRect(126,0,4,512);
 for(let n=0;n<46;n++)for(const side of [-1,1]){
  const y=15+n*10,w=(85+rand()*35)*Math.sin(n/46*Math.PI)**.64;
  ctx.fillStyle='hsl('+(85+rand()*38)+',56%,'+(23+rand()*24)+'%)';
  ctx.beginPath();ctx.moveTo(128,y);ctx.quadraticCurveTo(128+side*w*.68,y-24,128+side*w,y-62);ctx.quadraticCurveTo(128+side*w*.65,y+4,128,y+11);ctx.fill()
 }
 const leaves=new T.CanvasTexture(frond);leaves.colorSpace=T.SRGBColorSpace;
 const foliage=new T.MeshStandardMaterial({map:leaves,side:T.DoubleSide,alphaTest:.34});
 const leaf=new T.PlaneGeometry(1,1,4,8),points=leaf.attributes.position;
 for(let i=0;i<points.count;i++)points.setZ(i,-.8*points.getY(i)**2-.18*Math.abs(points.getX(i)));
 leaf.computeVertexNormals();
 const crowd=new T.SphereGeometry(1,8,6),rock=new T.DodecahedronGeometry(1,1);
 function backdrop(g){
  if(track===2){
   box(g,0x8ec9e3,0,-3,9,62,.5,18);
   for(const s of [-1,1]){
    for(let j=0;j<5;j++){
     const d=j*4,x=s*(14+rand()*9),h=11+rand()*18;
     mesh(g,rock,0x627489,x,-3,d,8,h,6);
     mesh(g,rock,0xeaf7ff,x,h*.41-3,d,6.85,h*.62,5.15);
     mesh(g,rock,0xe2f6ff,s*10,-2.7,d,6,2+rand()*2,4);
     const tx=s*(6+rand()*4),size=1+rand();
     rod(g,wood,tx,-2,d,tx,3*size,d,.18);
     for(let k=0;k<4;k++){
      mesh(g,pine,0x124448,tx,k*size,d,(1.3-k*.21)*size,2*size,(1.3-k*.21)*size);
      mesh(g,pine,0xf4fbff,tx,(k+.26)*size,d,(1.08-k*.17)*size,1.8*size,(1.08-k*.17)*size)
     }
    }
   }
   for(let k=0;k<130;k++)mesh(g,rock,light,rand()*18-9,rand()*11-2,rand()*18,.026,.026,.026)
  }else if(track===3){
   box(g,glow,0,-2.8,9,34,.3,18);
   for(let j=0;j<80;j++)mesh(g,rock,j%3?0x492528:0xca3a13,rand()*22-11,-2.73,rand()*18,rand()*2,.23,rand()*1.8);
   for(const s of [-1,1]){
    for(let j=0;j<10;j++){
     const h=3+rand()*14;
     mesh(g,basalt,0x352228,s*(8+rand()*3),h/2-3,j*2,2,h,2);
     mesh(g,rock,0x382028,s*6,-2,j*2,1.9,rand()*3,2)
    }
    for(const d of [1,10]){
     box(g,dark,s*4.6,3,d,.65,12,.65);
     box(g,glow,s*4.25,3,d,.05,10,.14);
     rod(g,metal,s*4.6,6,d,s*2,9,d,.18);
     box(g,dark,s*2.3,9,d,4.65,.52,.6);
     for(let j=0;j<6;j++)box(g,yellow,s*(.4+j*.72),9,d-.31,.3,.53,.04).rotation.z=.42
    }
   }
   g.add(new T.HemisphereLight(0xffba81,0xff4200,.65))
  }else if(track===4){
   box(g,0x127894,0,-3,9,90,.5,18);
   for(let k=0;k<100;k++)box(g,0xffdcab,rand()*32-16,-2.74,rand()*18,rand()*1.8,.01,.055);
   for(const s of [-1,1]){
    const x=s*10;
    for(let j=0;j<7;j++)box(g,j===6?yellow:wood,x,-2.9+j*.46,9,4+j*.45,.45,11+j*.72);
    for(const d of [4,12]){
     rod(g,wood,x,0,d,x,11,d,.18);
     for(const side of [-1,1])rod(g,wood,x+side*3,0,d,x,9,d,.045);
     for(let j=0;j<2;j++){
      const w=3-j,y=5+j*4;
      rod(g,dark,x-w,y,d,x+w,y,d,.09);
      for(let k=0;k<12;k++)box(g,k%3===0?pad:0xffe1b3,x+(k-5.5)*w/6,y-1.62,d,w/6+.01,3.1,.09).rotation.x=.13;
     }
     box(g,dark,x+1,10.35,d,2,1,.08);
     for(const a of [-.45,.45])box(g,light,x+1,10.35,d-.055,1.35,.1,.02).rotation.z=a
    }
    for(let k=0;k<7;k++)rod(g,metal,x-s*3,.4,2+k*2,x-s*3.8,.75,2+k*2,.2)
   }
  }else if(track===5){
   box(g,0x100b23,0,-22,9,65,1,18);
   for(const s of [-1,1])for(let k=0;k<3;k++){
    const x=s*(10+rand()*4),d=k*6+3,h=6+rand()*16;
    box(g,0x181631,x,h/2-10,d,7,h+20,5.8);
    for(let j=-6;j<h-1;j++)for(let n=-2;n<=2;n++)if(rand()>.43)
     box(g,j%3?glow:light,x-s*3.51,j,d+n,.04,.45,.59);
    box(g,pink,x-s*3.54,h-.2,d,.1,.24,5.9);
    box(g,glow,x-s*3.54,h/2-10,d-2.8,.12,h+20,.1);
    if(k===1){
     rod(g,dark,s*4,-20,d,s*4,9,d,.2);
     box(g,pink,s*4,5,d,.46,8,.5);
     box(g,glow,s*2,9,d,4,.18,.4)
    }
   }
  }else if(hard){

   box(g,0x101622,0,15,9,56,1,18);
   for(const s of [-1,1]){
    for(let j=0;j<6;j++){
     box(g,0x273550,s*(8+j*1.7),j*1.1-1.5,9,1.8,2,18);
     for(let k=0;k<20;k++){
      const x=s*(8+j*1.7),y=j*1.1-.12,d=k*.9+rand()*.3;
      mesh(g,crowd,[0x0a2742,0x5d7eac,0xac414a,0xc0d4ea][Math.floor(rand()*4)],x,y,d,.29,.48,.25);
      mesh(g,crowd,rand()>.5?0xa06b51:0xe2ac80,x,y+.56,d,.18,.21,.18);
     }
    }
    box(g,0x121c30,s*19,7,9,1,16,18);
    box(g,light,s*7,10,9,.18,.2,18);
    for(let j=0;j<5;j++)box(g,light,s*10,9,1+j*3.6,1,.6,2.9);
    for(const y of [10.6,12])rod(g,metal,s*7,y,0,s*7,y,18,.12);
    for(let j=0;j<12;j++)rod(g,metal,s*7,j%2?12:10.6,j*1.5,s*7,j%2?10.6:12,(j+1)*1.5);
   }
   box(g,0x194570,0,-3,9,52,.6,18);
  }else{
   box(g,0x317d79,0,-2.8,9,44,.4,18);
   for(let j=0;j<75;j++)box(g,0x76bdb0,(rand()-.5)*12,-2.59,rand()*18,.1+rand(),.01,.034);
   for(const s of [-1,1]){
    for(let j=0;j<9;j++){
     const x=s*(7+rand()*10),z=rand()*18,h=4+rand()*11;
     mesh(g,rock,0x405a40,x,-2,z,3,rand()*4,3);
     rod(g,wood,x,-3,z,x+s,h,z,.15+rand()*.29);
     for(let k=0;k<9;k++){
      const a=k*TAU/9;
      const o=mesh(g,leaf,foliage,x+s+Math.cos(a)*1.6,h+rand(),z+Math.sin(a)*1.6,2,5,3);
      o.rotation.order='YXZ';o.rotation.y=a+Math.PI/2;o.rotation.x=-1.4+rand()*.55;
     }
     for(let k=0;k<5;k++){
      const o=mesh(g,leaf,foliage,x*.81,-.1,z,1.5,3+rand()*3,2);o.rotation.y=rand()*Math.PI;o.rotation.z=(rand()-.5)*2.4;
     }
    }
   }
  }
 }
 const sections=new Map();
 function build(i){
  const g=group(scene),end=height(i,15),updates=[];
  const move=(object,fn)=>{object.userData.moves=true;updates.push((t,p)=>fn(object,t,p));return object};
  backdrop(g);
  function platform(d,y,length){
   box(g,dark,0,y-.27,d,6.3,.38,length);
   for(let k=0;k<Math.round(length*3);k++)box(g,deck,0,y-.05,d-length/2+(k+.5)/3,6.2,.1,.323);
   for(const s of [-1,1]){
    rod(g,dark,s*2.88,y-4,d,s*2.88,y,.14+d,.16);
    box(g,pad,s*3,y+.08,d,.21,.21,length);
   }
  }
  platform(1,0,4);platform(16,end,2);
  if(i===19)platform(19,end,4);
  for(let x=-2.8;x<=2.9;x+=.44)box(g,yellow,x,.009,2.73,.23,.022,.38).rotation.y=.45;
  if(i===0)platform(-3,0,4);
  if([0,5,11,16].includes(i)){
   if(i===0)for(const side of [-1,1])for(const d of [3,15]){
     rod(g,metal,side*1.68,1.66,d,side*1.68,1.72,d,.21);
     rod(g,dark,side*1.68,2.77,d,side*1.68,3.12,d,.19);
     for(const dx of [-.09,.09])orb(g,metal,side*1.68+dx,2.95,d-.17,.042,.042,.042);
     rod(g,metal,side*1.68,2.1,d,side*1.68,2.94,d+(d===3?1:-1),.054)
   }
   const h=i===0?2.95:i===5?7.8:i===11?3.15:5;
   for(const d of [3,15])for(const s of [-1,1]){
    const x=s*(i===0?1.68:3.3);
    rod(g,metal,x,-3,d,x,h+height(i,d),d,.135);
    rod(g,pad,x,height(i,d),d,x,height(i,d)+1.65,d,.2);
    rod(g,dark,x,h+height(i,d),d,-x,h+height(i,d),d,.115);
   }
   if(i===0){
    for(const s of [-1,1])rod(g,dark,s*1.68,h,3,s*1.68,h,15,.14);
    for(let j=0;j<=8;j++){
     const z=3+j*1.5;
     rod(g,metal,-1.68,h,z,1.68,h,z,.056);
     for(const s of [-1,1]){
      rod(g,yellow,s*.16,h,z,s*.78,h,z,.067);
      rod(g,metal,s*1.68,h-.16,z,s*1.68,h+.16,z,.095);
      for(let n=0;n<8;n++)rod(g,0x935e14,s*(.2+n*.072),h,z,s*(.21+n*.072),h,z,.069);
     }
    }
   }else if(i===5){
    rod(g,dark,0,h,3,0,h,15,.13);
    const rope=group(g,0,h,8);rod(rope,wood,0,0,0,0,-7.3,0,.07);
    for(let k=0;k<7;k++)orb(rope,wood,0,-7+k*.55,0,.13,.11,.13);
    move(rope,(o,t,p)=>o.rotation.x=.855*Math.cos(p.grip==='rope'?p.swing*1.95:0));
   }else if(i===11){
    rod(g,metal,0,h,3,0,h-2,15,.05);
    const handle=group(g);box(handle,red,0,0,0,.27,.26,.35);rod(handle,dark,0,0,0,0,-.42,0);rod(handle,yellow,-.64,-.42,0,.64,-.42,0);
    move(handle,(o,t,p)=>{const d=p.grip==='zip'?p.d:3;o.position.set(0,h+height(i,d),-d)});
   }else for(const s of [-1,1])rod(g,metal,s*3.3,h,3,s*3.3,h,15,.13);
  }
  if(i===1){
   box(g,wood,0,-.21,9,1.29,.42,12);
   for(let d=4;d<15;d+=2){box(g,metal,0,-.22,d,1.31,.46,.18);for(const s of [-1,1])orb(g,dark,s*.47,.02,d,.07,.026,.07)}
  }
  if(i===2){
   platform(9,0,12);
   const tire=new T.TorusGeometry(.57,.16,12,36);
   for(let k=0;k<8;k++){
    const d=3.75+k*1.5,x=center(i,d,0);
    mesh(g,tire,rubber,x,.14,d).rotation.x=Math.PI/2;
    for(let j=0;j<32;j++){const a=j*Math.PI/16;box(g,0x22272b,x+.68*Math.cos(a),.15,d+.68*Math.sin(a),.12,.19,.08).rotation.y=a}
   }
  }
  if([3,9,12,19].includes(i)){
   platform(3.5,0,1);platform(10.5,end,9);
   for(const s of [-1,1])rod(g,metal,s*1.6,-.2,4,s*1.6,end,6,.11);
   if(i===3)box(g,deck,0,end/2-.14,5.3,3.2,.4,Math.hypot(2,end)).rotation.x=Math.atan(end/2);
   for(let j=0;j<end*3;j++){
    const y=j/3,d=4+2*y/end;
    if(i===3)for(let k=-1;k<=1;k++)orb(g,[red,yellow,pad][(j+k+3)%3],k+rand()*.5-.25,y,d,.22,.13,.17);
    else if(i!==12||j%2===0)rod(g,i===9?wood:yellow,-1.6,y,d,1.6,y,d,i===9?.034:.074);
   }
   if(i===9)for(let x=-1.5;x<1.6;x+=.3)rod(g,wood,x,0,4,x,end,6,.034);
   if(i===19){rod(g,dark,0,end,18.9,0,end+1,18.9,.32);rod(g,red,0,end+1,18.9,0,end+1.22,18.9,.46)}
  }
  if(i===4)for(const d of [4.3,10.3]){
   box(g,rubber,0,-.1,d,2.9,.2,2.6);
   for(const s of [-1,1]){
    box(g,pad,s*1.51,0,d,.22,.23,2.9);box(g,yellow,0,0,d+s*1.32,3,.14,.17);
    for(let j=-1;j<=1;j+=.13)rod(g,metal,s*1.22,.01,d+j,s*1.44,.01,d+j,.021)
   }
  }
  if(i===6)for(const s of [-1,1]){
   const log=group(g,0,-.85,9+s*3);
   rod(log,wood,0,0,-3,0,0,3,.85);
   for(let j=0;j<12;j++)rod(log,dark,.84*Math.cos(j*.524),.84*Math.sin(j*.524),-3,.84*Math.cos(j*.524),.84*Math.sin(j*.524),3,.024);
   batch(log);move(log,(o,t)=>o.rotation.z=t*s*(hard?1.46:1.12));
  }
  if([7,15,17].includes(i))for(let k=0;k<(i===7?3:6);k++){
   const d=i===7?4.45+k*4:4+k*2,w=i===7?2.7:i===15?6:1.72,l=i===7?2.9:2;
   const tile=group(g,0,0,d);
   box(tile,pad,0,-.2,0,w,.39,l-.045);box(tile,yellow,0,0,-l/2+.09,w,.025,.12);
   move(tile,(o,t,p)=>{o.position.x=center(i,d,t,hard);o.position.y=i===15&&p.i===i&&p.tiles[k]? -20*Math.max(0,t-p.tiles[k]-.65)**2:0;o.visible=i!==17||p.i!==17||!p.tiles.enter||t-p.tiles.enter<.5||Math.abs(p.d-d)<1})
  }
  if([8,10,13,14,16].includes(i)){
   for(let j=3;j<15;j++){
    const a=height(i,j),b=height(i,j+1);
    box(g,deck,0,(a+b)/2-.13,j+.5,6.2,.26,Math.hypot(1,b-a)+.02).rotation.x=Math.atan(b-a);
    for(const s of [-1,1])box(g,yellow,s*2.9,(a+b)/2,j+.5,.11,.06,Math.hypot(1,b-a)).rotation.x=Math.atan(b-a)
   }
   if(i!==13)for(let k=0;k<3;k++){
    const h=group(g);
    if(i===14){rod(h,red,-1.94,0,0,1.94,0,0,.135);rod(h,dark,0,-.6,0,0,.16,0,.22)}
    if(i===8){const s=k===1?-1:1;box(g,pad,s*3.5,1,5+k*4,.6,3,3);rod(h,dark,0,0,0,s*4,0,0,.19);orb(h,red,0,0,0,.57,.58,.57);orb(h,red,0,-.24,-.39,.32,.27,.25)}
    if(i===10)mesh(h,rock,0x645952,0,0,0,.84,.84,.84);
    if(i===16){rod(g,metal,-3.3,4.85,5+k*4,3.3,4.85,5+k*4);rod(h,metal,0,0,0,0,-4,0);orb(h,dark,0,-4,0,.82,.82,.82);rod(h,yellow,0,-4.09,0,0,-3.91,0,.83)}
    move(h,(o,t)=>{const a=hazard(i,k,t,hard);o.position.set(a.x,a.y+height(i,a.d),-a.d);if(i===14)o.rotation.y=a.a;if(i===10)o.rotation.x=t*5;if(i===16){o.position.set(0,4.85,-a.d);o.rotation.z=Math.asin(a.x/4)}})
   }
  }
  if(i===18)for(const s of [-1,1])for(let j=3;j<15;j++){box(g,pad,s*3,-.5,j+.5,.25,8,.98);box(g,yellow,s*2.85,.72,j+.5,.06,.14,.98)}
  batch(g);return {g,updates}
 }
 scene.add(cam);
 const hands=[-1,1].map(s=>{
  const hand=group(cam,s*.27,.18,.42);
  orb(hand,rubber,0,0,0,.097,.1,.075);rod(hand,pad,s*.12,-.55,-.14,0,-.045,0,.079);
  for(let j=0;j<4;j++)orb(hand,dark,(j-1.5)*.041,.054,.026,.022,.064,.056);
  orb(hand,wood,-s*.08,-.01,.04,.042,.065,.04);return hand
 });
 const rivals=[];
 const draw=(p,menu,look,others)=>{
  if(canvas.width!==Math.floor(innerWidth*r.getPixelRatio())||canvas.height!==Math.floor(innerHeight*r.getPixelRatio())){r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
  for(const {g} of sections.values())g.visible=false;
  for(let j=p.i;j<=Math.min(19,p.i+1);j++){
   if(!sections.has(j))sections.set(j,build(j));
   const {g,updates}=sections.get(j);g.visible=true;g.position.set(0,floor(j)-floor(p.i),(p.i-j)*span);updates.forEach(fn=>fn(p.elapsed,p));
  }
  rivals.forEach(o=>o.visible=false);
  others.forEach((a,k)=>{
   if(!rivals[k]){
    const b=rivals[k]=group(scene);orb(b,red,0,1,0,.32,.45,.22);orb(b,yellow,0,1.55,0,.245,.26,.245);
    for(const s of [-1,1]){rod(b,dark,s*.14,.84,0,s*.18,.12,0,.108);rod(b,red,s*.27,1.24,0,s*.38,.72,0,.086)}
   }
   const b=rivals[k],d=(a.i-p.i)*18+a.d;b.visible=d>p.d+1;b.position.set(a.x,a.y+floor(a.i)-floor(p.i),-d);
   b.children.slice(2).forEach((o,j)=>o.rotation.x=Math.sin(d*2.6)*(j===1||j===2?1:-1)*.68)
  });
  const climbing=[3,9,12,19].includes(p.i)&&p.d<5.9;
  hands.forEach((o,j)=>{o.visible=!!p.grip||climbing&&p.d>3;o.position.y=.18+.08*Math.sin(p.d*4+j*Math.PI)});
  cam.position.set(menu?-1.05:p.x,p.y+(menu?1.3:1.64),menu?.85:-p.d);
  const pitch=menu?.07:climbing?.54:p.grip==='bars'?.19:p.i===13&&p.d<13?.18:p.i===19&&p.d>=17?-.45:-.34;
  cam.rotation.order='YXZ';cam.rotation.x+=(pitch+look.y-cam.rotation.x)*.22;cam.rotation.y=menu?-.19:look.x;
  sun.position.set(7,17,5-p.d);sun.target.position.z=-p.d-7;
  r.render(scene,cam)
 }

 draw.dispose=()=>{
  const resources=new Set();
  scene.traverse(o=>{
   if(o.isInstancedMesh)o.dispose();
   if(o.geometry)resources.add(o.geometry);
   if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}
  });
  resources.forEach(o=>o.dispose());sun.shadow.dispose();
 };
 return draw
}
