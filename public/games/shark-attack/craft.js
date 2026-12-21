import * as T from '../../vendor/three.module.js';
const chrome=new T.MeshStandardMaterial({color:0xc9d6dc,metalness:.38,roughness:.19});
const rubber=new T.MeshStandardMaterial({color:0x172734});
const glass=new T.MeshPhysicalMaterial({color:0x67cfdc,transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false});
function rod(parent,a,b,r,material=chrome){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
 const m=new T.Mesh(new T.CylinderGeometry(r,r,dir.length(),10),material);
 m.position.lerpVectors(start,end,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());parent.add(m);
}
function hoop(parent,r,tube,x,y,z,mat){
 const m=new T.Mesh(new T.TorusGeometry(r,tube,8,40),mat);
 m.position.set(x,y,z);parent.add(m);return m;
}
function dial(parent,x){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');ctx.translate(64,64);ctx.fillStyle='#122632';ctx.fillRect(-64,-64,128,128);
 for(let i=0;i<29;i++){
  ctx.save();ctx.rotate((i-14)*.154);ctx.fillStyle=i>23?'#fa6a36':'#eefaff';ctx.fillRect(-1,-53,3,i%4?8:16);ctx.restore();
 }
 ctx.fillStyle='white';ctx.font='bold 18px Arial';ctx.textAlign='center';ctx.fillText(x<0?'RPM':'FUEL',0,34);
 ctx.rotate(x<0?-.9:1.1);ctx.fillStyle='#ff642c';ctx.fillRect(-3,-43,6,52);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.CircleGeometry(.095,32),new T.MeshBasicMaterial({map}));
 m.position.set(x,.994,-.508);parent.add(m);hoop(parent,.1,.009,x,.994,-.507,chrome);
}
export function speedboat(boat,color,box,oval,model=0){
 const rescue=model===1,fishing=model===2,race=model===3;
 if(rescue)color=0xff5111;
 if(fishing)color=0x117878;
 if(race)color=0xe42338;
 // Longitudinal stations shape the keel, hard chines, gunwales and foredeck.
 const stations=[[-2.2,.025,.84],[-1.82,.44,.76],[-1.15,.73,.71],[-.5,.86,.7],[.5,.89,.69],[1.66,.77,.64]];
 if(race){
  for(const a of stations){if(a[0]<-.6)a[0]*=1.21;a[1]*=1.09}
 }
 const verts=[],indices=[];
 for(const [z,w,y] of stations){
  for(const [x,h] of [[-1,y],[-.97,.39],[-.88,.29],[-.78,.03],[0,-.47],[.78,.03],[.88,.29],[.97,.39],[1,y]])verts.push(x*w,h,z);
 }
 const geo=new T.BufferGeometry();
 for(let i=0;i<5;i++)for(let j=0;j<8;j++){
  const n=i*9+j;
  geo.addGroup(indices.length,6,[0,1,2,3,3,2,1,0][j]);
  indices.push(n,n+9,n+1,n+1,n+9,n+10);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 const paints=[0xfffbef,0x162837,color,0xf2f4ef].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.23}));
 const hull=new T.Mesh(geo,paints);boat.add(hull);
 const deck=new T.BufferGeometry(),points=[];
 for(let i=0;i<5;i++){
  const [z,w,h]=stations[i],[Z,W,H]=stations[i+1];
  points.push(-w,h,z,w,h,z,W,H,Z,-w,h,z,W,H,Z,-W,H,Z);
 }
 deck.setAttribute('position',new T.Float32BufferAttribute(points,3));deck.computeVertexNormals();boat.add(new T.Mesh(deck,paints[0]));
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const [z,w,h]=stations[i],[Z,W,H]=stations[i+1];
   rod(boat,[s*w,h,z],[s*W,H,Z],.032,rubber);
   if(i<3)rod(boat,[s*w,h+.15,z],[s*W,H+.15,Z],.019);
   if(i<=3)rod(boat,[s*w,h,z],[s*w,h+.15,z],.016);
  }
  box(boat,color,s*.76,.76,.53,.13,.16,1.84);
  rod(boat,[s*.69,1.14,-.79],[s*.69,1.46,-.54],.025);
  box(boat,0x213643,s*.28,.89,1.28,.48,.28,.48);
  box(boat,0xf5eee0,s*.28,1.12,1.49,.5,.5,.13);
 }
 box(boat,0xffffff,0,.32,1.66,1.51,.65,.06);
 for(const x of race||fishing?[-.38,.38]:[0]){
  box(boat,0x233143,x,.35,1.93,.53,.95,.54);
  oval(boat,0x293848,x,.78,1.91,.32,.24,.34);
  box(boat,color,x,.56,2.21,.47,.08,.018);
 }
 for(const s of [-1,1]){
  if(rescue){
   // Inflatable collars, rub strips and grab lines.
   const path=[[s*.91,.54,1.87],[s*.91,.54,-.66],[s*.66,.59,-1.46],[s*.14,.74,-2.02]];
   for(let i=1;i<path.length;i++){
    rod(boat,path[i-1],path[i],.252,rubber);
    oval(boat,0x202f35,...path[i],.25,.25,.25);
   }
   for(const z of [-.5,.25,1,1.71])hoop(boat,.255,.025,s*.91,.54,z,chrome);
   rod(boat,[s*1.14,.6,-.61],[s*1.14,.6,1.76],.034,paints[2]);
   rod(boat,[s*.64,.72,1.26],[s*.64,2.19,1.49],.048);
   box(boat,0xffb527,s*.45,2.33,1.49,.26,.16,.2);
  }
  if(fishing){
   for(const z of [-.43,.91])rod(boat,[s*.65,.7,z],[s*.65,2.44,z],.038);
   rod(boat,[s*.65,.77,1.24],[s*1.2,3.32,2.7],.021,rubber);
   rod(boat,[s*.65,.77,1.24],[s*.77,1.34,1.56],.049);
   hoop(boat,.268,.064,s*.41,1.08,1.68,paints[2]);
   for(let j=0;j<3;j++)rod(boat,[s*.71,.79,j*.37-.24],[s*.71,1.12,j*.37-.24],.03);
  }
  if(race){
   oval(boat,color,s*.764,.24,-.27,.286,.39,2.4);
   oval(boat,0xfffbef,s*.764,.35,-.27,.296,.16,2.36);
   box(boat,0x132338,s*.17,.775,-1.54,.12,.03,1.23).rotation.x=.075;
   box(boat,color,s*.56,1.14,1.23,.24,.88,.28).rotation.x=.18;
  }
 }
 if(rescue)box(boat,0xf5f6ee,0,2.19,1.49,1.4,.12,.14);
 if(fishing){
  box(boat,0xfbfaf4,0,2.47,.2,1.77,.117,1.86);
  box(boat,color,0,2.4,.2,1.78,.054,1.87);
  oval(boat,0xf6f1dd,0,2.64,.33,.32,.2,.31);
  rod(boat,[.48,2.5,.89],[.48,3.45,1.1],.019);
 }

 box(boat,0x123040,0,.91,-.72,1.39,.46,.4);
 box(boat,model?color:0x304753,0,1.14,-.72,1.46,.053,.47);
 const screen=new T.Mesh(new T.BoxGeometry(1.38,.405,.012),glass);
 screen.position.set(0,1.3,-.665);screen.rotation.x=.66;boat.add(screen);
 rod(boat,[-.69,1.46,-.54],[.69,1.46,-.54],.018);
 dial(boat,-.39);dial(boat,.39);
 const wheel=new T.Group();boat.add(wheel);wheel.position.set(0,.986,-.276);
 hoop(wheel,.196,.024,0,0,0,rubber);
 for(const a of [0,Math.PI,Math.PI*1.5])rod(wheel,[0,0,0],[.19*Math.cos(a),.19*Math.sin(a),0],.018);
 oval(wheel,color,0,0,0,.065,.065,.047);
 return wheel;
}
export function detailShark(shark){
 const enamel=new T.MeshStandardMaterial({color:0xffefd2});
 const jaw=new T.Group();shark.add(jaw);jaw.position.set(0,-.16,-3.18);
 const lip=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshStandardMaterial({color:0xbebfb1}));
 lip.scale.set(.49,.14,.47);lip.position.set(0,-.18,-.1);jaw.add(lip);
 for(let i=-6;i<=6;i++){
  const x=i*.068,z=-.51+x*x*1.22;
  const tooth=new T.Mesh(new T.ConeGeometry(.039,.115,5),enamel);
  tooth.position.set(x,-.08,z);jaw.add(tooth);
 }
 shark.traverse(m=>{
  if(m.material?.isMeshPhysicalMaterial){m.material.clearcoat=.68;m.material.clearcoatRoughness=.25}
 });
 return jaw;
}
