import * as T from '../../vendor/three.module.js';
import {makeBaseballCrowd} from './spectators.js?v=ballpark1';
import {rng} from './rules.js';

const fieldRadius=105;
const stands=[
 {rows:9,sideRows:8,upper:0,seat:0x466659,concrete:0x969182,wall:0x304e3d,brick:0x865849,metal:0x73827f,roof:0x304840,fans:[0x38638c,0xe3d4a8,0x748e6b,0x526d85]},
 {rows:11,sideRows:9,upper:7,seat:0x345b6c,concrete:0x919b96,wall:0x244754,brick:0x616e71,metal:0x779598,roof:0x345667,fans:[0x437c94,0x78adad,0xe4dbb7,0x508d80]},
 {rows:13,sideRows:10,upper:9,seat:0x334969,concrete:0x7d8a9d,wall:0x233750,brick:0x414d5d,metal:0x8394ac,roof:0x303b51,fans:[0x4876bb,0xb1caec,0xc2915e,0x607085]}
];
const round=(val)=>Math.round(val*3.28084);

function canvasTexture(width,height,paint){
 const canvas=Object.assign(document.createElement('canvas'),{width,height});
 const context=canvas.getContext('2d');
 if(paint)paint(context);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return {context,texture};
}

function textPanel(text,fg,bg){
 const {texture}=canvasTexture(256,104,g=>{
  g.fillStyle=bg;g.fillRect(0,0,256,104);
  g.strokeStyle=fg;g.globalAlpha=.5;g.strokeRect(7,7,242,90);g.globalAlpha=1;
  g.font='800 49px Arial';g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,128,53,222);
 });
 return new T.MeshBasicMaterial({map:texture});
}

function boardTexture(name){
 const {context:g,texture}=canvasTexture(1024,360);
 let painted='';
 const ink='#ffe4a0', pale='#d2dac5';
 function draw(game){
  const key=game?JSON.stringify([game.mode,game.scores,game.inning,game.side,game.balls,game.strikes,game.outs,game.event,game.pitchNumber,game.homeRuns,game.finished]):'menu';
  if(key===painted)return;
  painted=key;
  g.fillStyle='#0a161b';g.fillRect(0,0,1024,360);
  g.fillStyle='#263d43';g.fillRect(0,0,1024,62);
  g.textBaseline='middle';g.textAlign='center';g.fillStyle='#e9ecdb';g.font='800 43px Arial';
  g.fillText(name.toUpperCase(),512,32,940);
  g.strokeStyle='#56746f';g.lineWidth=3;
  for(const x of [344,680]){g.beginPath();g.moveTo(x,78);g.lineTo(x,253);g.stroke();}
  const derby=game?.mode==='derby';
  for(const [x,label,value] of [[174,derby?'HOME RUNS':'STARS',derby?game.homeRuns:game?.scores[0]??0],[850,derby?'RUNS':'COMETS',game?.scores[derby?0:1]??0]]){
   g.fillStyle=pale;g.font='800 35px Arial';g.fillText(label,x,108,290);
   g.fillStyle=ink;g.font='bold 106px monospace';g.fillText(String(value),x,187,290);
  }
  g.fillStyle=ink;g.font='800 28px Arial';
  g.fillText(derby?'PITCH '+game.pitchNumber+' / 10':game?.finished?'FINAL':(game?.side===1?'BOTTOM ':'TOP ')+(game?.inning||1),512,113,290);
  if(!derby){
   for(const [i,label,count,max] of [[0,'BALL',game?.balls||0,3],[1,'STRIKE',game?.strikes||0,2],[2,'OUT',game?.outs||0,2]]){
    const y=150+i*35;
    g.textAlign='left';g.font='700 20px Arial';g.fillStyle=pale;g.fillText(label,381,y);
    for(let j=0;j<max;j++){g.beginPath();g.arc(510+j*27,y,7,0,Math.PI*2);g.fillStyle=j<count?ink:'#425755';g.fill();}
   }
  }
  g.textAlign='center';g.fillStyle=game?.event==='HOME RUN!'?'#fcc26d':'#e6edc7';
  g.fillRect(0,265,1024,3);
  g.font='900 46px Arial';g.fillText(game?.event||'PLAY BALL!',512,315,960);
  texture.needsUpdate=true;
 }
 draw(null);
 return {material:new T.MeshBasicMaterial({map:texture}),draw};
}

function builder(root){
 const groups=new Map(),sample=new T.Object3D();
 function mesh(geometry,material,x,y,z,rotation=0){
  const object=new T.Mesh(geometry,material);object.position.set(x,y,z);object.rotation.y=rotation;
  root.add(object);return object;
 }
 function box(material,position,size,rotation=0){
  sample.position.set(...position);sample.scale.set(...size);sample.rotation.set(0,rotation,0);sample.updateMatrix();
  store(material);
 }
 function store(material){
  if(!groups.has(material))groups.set(material,[]);
  groups.get(material).push(sample.matrix.clone());
 }
 function beam(material,a,b,width,depth=width){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.sub(start);
  sample.position.copy(start).addScaledVector(delta,.5);
  sample.scale.set(width,delta.length(),depth);
  sample.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());sample.updateMatrix();
  store(material);
 }
 function finish(){
  const unitBox=new T.BoxGeometry(1,1,1);
  for(const [material,matrices] of groups){
   const batch=new T.InstancedMesh(unitBox,material,matrices.length);
   for(const [i,matrix] of matrices.entries())batch.setMatrixAt(i,matrix);
   batch.computeBoundingSphere();root.add(batch);
  }
 }
 return {mesh,box,beam,finish};
}

export function makeBallpark(root,index,name){
 const cfg=stands[index],{mesh,box,beam,finish}=builder(root),seats=[],mat=color=>new T.MeshStandardMaterial({color,roughness:.86});
 const concrete=mat(cfg.concrete),shadow=mat(new T.Color(cfg.concrete).multiplyScalar(.62));
 const seatMaterial=mat(cfg.seat),seatShade=mat(new T.Color(cfg.seat).multiplyScalar(.73));
 const wall=mat(cfg.wall),roof=mat(cfg.roof),brick=mat(cfg.brick),steel=mat(cfg.metal);
 const silver=mat(0xa7afa6),aisleEdge=mat(0xd1bc89),polePaint=mat(0xe5ae3b);
 const windows=new T.MeshStandardMaterial({color:index===2?0x536f8d:0x557875,roughness:.24,metalness:.24,emissive:index===2?0x2d455d:0x17282b,emissiveIntensity:.45});
 const lamp=new T.MeshBasicMaterial({color:index===0?0xffead1:0xd9ecff});
 const paving=mat(index===2?0x4f585e:0x7c8074),perimeter=mat(index===0?0x996d57:cfg.brick);
 const chairWidth=.57,depth=1.12,rise=.54;

 function section({x,y,z,yaw,width,rows,covered=false,distant=false}){
  const cosine=Math.cos(yaw),sine=Math.sin(yaw);
  const world=(lx,ly,lz)=>[x+lx*cosine+lz*sine,y+ly,z-lx*sine+lz*cosine];
  const localBox=(material,lx,ly,lz,w,h,d)=>box(material,world(lx,ly,lz),[w,h,d],yaw);
  const localBeam=(material,a,b,w)=>beam(material,world(...a),world(...b),w);
  const extent=(rows-1)*depth, height=(rows-1)*rise;
  localBox(shadow,0,-.60,-extent*.5,width,1.04,extent+depth+.3);
  localBox(brick,0,-.31,.69,width,.76,.21);
  if(y>2){
   for(const side of [-1,1]){
    for(const z of [-.2,-extent])localBox(brick,side*width*.39,-y*.50,z,.78,y,.83);
   }
  }
  for(let row=0;row<rows;row++){
   const level=row*rise,back=-row*depth;
   localBox(concrete,0,level-.20,back,width,.42,depth+.018);
   if(row)localBox(shadow,0,level*.5-.23,back,width-.24,level,depth-.09);
   localBox(shadow,0,level-.33,back+.49,width,.19,.13);
   localBox(aisleEdge,0,level+.03,back+.48,1.13,.037,.056);
   localBox(concrete,0,level-.23,back+.75,1.10,.51,.43);
   for(let seatX=-width/2+.44;seatX<width/2-.39;seatX+=.64){
    if(Math.abs(seatX)<.68)continue;
    const color=(row+Math.round(seatX*7))%5===0?seatShade:seatMaterial;
    localBox(color,seatX,level+.39,back-.08,chairWidth,.13,.42);
    localBox(color,seatX,level+.62,back-.29,chairWidth,.43,.085);
    const [sx,sy,sz]=world(seatX,level+.017,back);
    seats.push({x:sx,y:sy,z:sz,yaw,row,distant});
   }
   if(row%3===0){
    for(const side of [-1,1]){
     localBox(steel,side*.60,level+.50,back+.30,.043,1,.047);
     localBox(steel,side*(width/2-.12),level+.46,back,.043,.92,.047);
    }
   }
  }
  for(const side of [-1,1]){
   for(const rail of [side*.60,side*(width/2-.12)]){
    localBeam(steel,[rail,.91,.36],[rail,height+.91,-extent+.36],.061);
   }
  }
  for(let p=-width*.47;p<=width*.5;p+=1.75)localBox(steel,p,.53,.66,.055,1.05,.075);
  localBox(steel,0,1.06,.66,width,.07,.09);
  localBox(steel,0,.54,.66,width,.041,.043);
  localBox(brick,0,height+.46,-extent-1.02,width,.95,.26);
  localBox(steel,0,height+.99,-extent-1.02,width,.07,.18);
  if(!distant&&y<2){
   localBox(paving,0,-y+.018,-extent-2.73,width+.70,.10,3.5);
   localBox(perimeter,0,.36,-extent-1.33,width,.77,.22);
  }
  if(covered){
   const ceiling=height+3.65,back=-extent-1.47;
   localBox(roof,0,ceiling,-extent*.50-.77,width+.26,.22,extent+2.75);
   localBox(steel,0,ceiling-.06,.49,width,.16,.22);
   for(const side of [-1,1]){
    localBox(steel,side*width*.43,height+1.62,back,.18,4.02,.20);
    localBeam(steel,[side*width*.40,height+1.19,back],[side*width*.40,ceiling-.17,back+2.43],.14);
    localBox(steel,side*width*.25,ceiling-.24,-extent*.50,width*.04,.19,extent+2.4);
    localBox(lamp,side*width*.24,ceiling-.35,-extent*.47,.68,.059,.18);
   }
  }
 }

 const segments=112;
 for(let i=0;i<segments;i++){
  const a=-Math.PI/4+(i+.5)/segments*Math.PI/2;
  const x=Math.sin(a)*fieldRadius,z=-Math.cos(a)*fieldRadius,w=fieldRadius*Math.PI/2/segments+.025;
  box(wall,[x,1.68,z],[w,3.36,.30],-a);
  box(steel,[x,3.38,z],[w,.11,.31],-a);
  if(i%2===0)box(shadow,[x,1.20,z-.027],[.079,2.45,.38],-a);
 }
 // Keep the batter's eye dark and still behind the moving pitch.
 box(wall,[0,5.68,-105.22],[23,5.03,.52]);
 box(steel,[0,8.20,-105.48],[23.4,.14,.59]);
 for(const x of [-11.4,-5.7,0,5.7,11.4])box(shadow,[x,5.28,-105.57],[.26,5,.41]);

 const slices=15, width=10.95;
 for(let i=0;i<slices;i++){
  if(i===7)continue;
  const a=-.781+(i+.5)/slices*1.562;
  const r=108.7;
  section({x:Math.sin(a)*r,y:2.73,z:-Math.cos(a)*r,yaw:-a,width,rows:cfg.rows,distant:true});
  const walkR=r+cfg.rows*depth+2.4;
  box(paving,[Math.sin(a)*walkR,.033,-Math.cos(a)*walkR],[walkR*1.562/slices+.28,.10,4.9],-a);
  if(cfg.upper&&!(index===1&&i>10)){
   const radius=r+cfg.rows*depth+1.60;
   section({x:Math.sin(a)*radius,y:4.9+cfg.rows*rise,z:-Math.cos(a)*radius,yaw:-a,width:width+1.25,rows:cfg.upper,distant:true,covered:index===2});
  }
 }
 box(paving,[0,.037,-123],[17,.11,17]);
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const along=10+i*9.45,x=side*(along+12),z=8-along;
   section({x,y:1.17,z,yaw:side*-3*Math.PI/4,width:12.95,rows:cfg.sideRows,distant:i>=2,covered:i===0&&index!==2});
   if(index!==0&&i<3){
    section({x:x+side*7.2,y:2.95+cfg.sideRows*rise,z:z+7.2,yaw:side*-3*Math.PI/4,width:12.95,rows:cfg.upper,distant:true,covered:true});
   }
  }
  section({x:side*83.2,y:1.61,z:-67.4,yaw:side*-2.05,width:12.5,rows:9,distant:true});
  section({x:side*17.4,y:.68,z:7.55,yaw:side*-2.75,width:8.9,rows:cfg.sideRows,covered:index===0});
  const x=side*fieldRadius*Math.SQRT1_2,z=-fieldRadius*Math.SQRT1_2;
  box(polePaint,[x,10.5,z],[.19,21,.20]);
  for(let i=0;i<6;i++)box(polePaint,[x-side*.66,11+i*1.7,z+.06],[1.37,.071,.08]);
  box(polePaint,[x-side*1.32,15.4,z+.06],[.075,10.2,.08]);

  const xD=side*14, zD=-4, yaw=side*-3*Math.PI/4;
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const dug=(m,x,y,z,w,h,d)=>box(m,[xD+x*co+z*si,y,zD-x*si+z*co],[w,h,d],yaw);
  dug(concrete,0,.12,0,13.3,.24,4.25);dug(roof,0,2.69,-.1,13.9,.22,4.6);
  dug(brick,0,1.28,-2.10,13.6,2.62,.28);dug(wall,0,.76,-1.46,12,.24,.52);
  dug(steel,0,1.14,2.04,13.9,.11,.11);
  for(const gx of [-6.61,-4.4,0,4.4,6.61])dug(steel,gx,1.07,2.03,.12,2.2,.15);
 }
 for(let i=-1;i<=1;i++){
  section({x:i*10.9,y:.51,z:13.2,yaw:Math.PI,width:10.74,rows:cfg.sideRows,covered:index===0});
  if(index!==0)section({x:i*10.9,y:2.68+cfg.sideRows*rise,z:25,yaw:Math.PI,width:10.74,rows:cfg.upper,covered:true,distant:true});
 }
 // Pitchers see the grandstand through a fine protective net behind home.
 const net=canvasTexture(128,128,g=>{
  g.clearRect(0,0,128,128);g.strokeStyle='#45535066';g.lineWidth=1;
  for(let i=0;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.moveTo(0,i);g.lineTo(128,i);g.stroke();}
 }).texture;
 net.wrapS=net.wrapT=T.RepeatWrapping;net.repeat.set(7,2);
 mesh(new T.PlaneGeometry(31,7),new T.MeshBasicMaterial({map:net,transparent:true,depthWrite:false,side:T.DoubleSide}),0,3.94,10.9);
 for(const x of [-15.52,15.52])box(steel,[x,3.89,10.9],[.105,7.78,.12]);
 box(steel,[0,7.44,10.9],[31,.057,.059]);
 for(const a of [-.65,0,.65]){
  const x=Math.sin(a)*104.78,z=-Math.cos(a)*104.78;
  mesh(new T.PlaneGeometry(4.6,1.78),textPanel(String(round(fieldRadius))+' FT','#f3df9a','#263d36'),x,2.09,z,-a);
 }
 const panel=boardTexture(name),boardWidth=index===0?30:index===1?34:37;
 mesh(new T.PlaneGeometry(boardWidth,10.55),panel.material,0,14.2,-111.58);
 box(roof,[0,14.2,-112],[boardWidth+.70,11.23,.68]);
 box(steel,[0,19.96,-111.91],[boardWidth+1.65,.23,.84]);
 for(const side of [-1,1]){
  const x=side*(boardWidth*.41);
  box(steel,[x,8.42,-113.30],[.48,17,.53]);
  beam(steel,[x,7.55,-113.3],[side*(boardWidth*.15),11.7,-113.3],.21);
 }

 for(const [x,z,angle] of [[-88,-84,.68],[88,-84,-.68],[-74,-29,.65],[74,-29,-.65]]){
  const mast=32.5,co=Math.cos(angle),si=Math.sin(angle);
  box(steel,[x,mast*.5,z],[.32,mast,.38],angle);
  for(const sign of [-1,1]){
   beam(steel,[x+sign*.63,0,z],[x+sign*.22,mast,z],.14);
   for(let y=2;y<mast-2;y+=3.6)beam(steel,[x+sign*.6,y,z],[x-sign*.34,y+3.45,z],.09);
  }
  box(shadow,[x,mast,z],[6.8,2.75,.37],angle);
  for(let row=0;row<3;row++)for(let column=-3;column<=3;column++){
   const dx=column*.86;
   box(lamp,[x+dx*co+.23*si,mast+.73-row*.73,z-dx*si+.23*co],[.55,.47,.15],angle);
  }
 }
 if(index!==0){
  // Glazed clubs and concourse openings run under the second deck.
  for(let i=0;i<14;i++){
   const a=-.735+(i+.5)/14*1.47,r=111+cfg.rows*depth;
   const x=Math.sin(a)*r,z=-Math.cos(a)*r;
   if(Math.abs(x)<16||index===1&&a>.43)continue;
   box(windows,[x,3.74+cfg.rows*rise,z],[10.5,1.64,.18],-a);
   for(let j=-4;j<=4;j++)box(steel,[x+j*1.15*Math.cos(a),3.74+cfg.rows*rise,z+j*1.15*Math.sin(a)+.1],[.085,1.74,.30],-a);
  }
 }
 finish();
 const crowd=makeBaseballCrowd(seats,cfg.fans,16483+index*1009);
 root.add(crowd.root);
 return {update(now,dt,game){panel.draw(game);crowd.update(now,dt,game);}};
}
