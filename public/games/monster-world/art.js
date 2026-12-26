import {creature} from './creatures.js';
import {frontier,pine} from './frontier.js';
import {elevation} from './districts.js';
import * as T from '../../vendor/three.module.js';
import {box,ball,group,pipe,cyl,cone,stone,lit,bake,pi} from '../dogs-v-skeletons/models.js';
import {lots,rift,blade} from './rules.js';
export {T,box,ball,group,pipe,cyl,cone,stone,lit,bake,pi};
const amber=lit(0xffc568),aqua=lit(0x6affda),metal=0x263046,ink=0x111526;
function texture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;
}
const glowTex=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);
 for(const [s,a] of [[0,1],[.1,.65],[.32,.21],[.65,.05],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,128,128);
});
export function glow(p,color,x,y,z,r,opacity=.6){
 const obj=new T.Sprite(new T.SpriteMaterial({map:glowTex,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));
 obj.position.set(x,y,z);obj.scale.set(r,r,1);p.add(obj);return obj;
}
export function sign(p,str,x,y,z,w,h,bg='#1d2341',fg='#fff2ad'){
 const map=texture(512,128,c=>{
  c.fillStyle=bg;c.fillRect(0,0,512,128);c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(7,7,498,114);
  c.font='900 78px sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle=fg;c.fillText(str,256,70,466);
 });
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
 p.add(m);m.position.set(x,y,z);return m;
}
export function shadow(p,x,z,r,d=r){
 const q=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x100d22,transparent:true,opacity:.53,depthWrite:false}));
 q.position.set(x,.044,z);q.scale.set(r,d,1);q.rotation.x=-pi/2;p.add(q);return q;
}
function portalMap(){
 return texture(768,768,(c,w,h)=>{
  c.translate(w/2,h/2);
  const g=c.createRadialGradient(0,0,0,0,0,380);
  for(const [r,col] of [[0,'#09051c'],[.3,'#270a57'],[.55,'#7306bb'],[.66,'#ff42ff'],[.7,'#fff6ff'],[.72,'#ffa3f4'],[.75,'#c62af8'],[.81,'#8227ff99'],[1,'#852aff00']])g.addColorStop(r,col);
  c.fillStyle=g;c.fillRect(-384,-384,768,768);
  c.globalCompositeOperation='lighter';
  for(let k=0;k<180;k++){
   const a=Math.random()*6.28,r=Math.random()*290+20;
   c.strokeStyle=k%2?'#f546ff69':'#745aff66';c.lineWidth=Math.random()*3+.5;
   c.beginPath();
   for(let i=0;i<40;i++){
    const b=a+i*.025,r2=r*(1+i*.004);
    c.lineTo(Math.cos(b)*r2,Math.sin(b)*r2);
   }
   c.stroke();
  }
  for(let j=0;j<25;j++){
   const a=j*6.28/25;
   c.strokeStyle=j%2?'#fdcaff':'#be87ff';c.lineWidth=2.5;
   c.beginPath();for(let k=0;k<20;k++){
    const b=a+k*.009+Math.random()*.055,r=261+(j%3?1:-1)*k*5;
    c.lineTo(Math.cos(b)*r,Math.sin(b)*r);
   }
   c.stroke();
  }
 });
}
export function portal(scene){
 const root=group(scene,rift.x,3.85,rift.z);
 const ring=new T.Mesh(new T.PlaneGeometry(13,13),new T.MeshBasicMaterial({transparent:true,map:portalMap(),side:T.DoubleSide,depthWrite:false}));
 root.add(ring);
 const halo=glow(root,0xdc32ff,0,0,.04,18,.42);
 const light=new T.PointLight(0xda25ff,49,16,1.5);light.position.set(0,.25,1.5);root.add(light);
 const shards=[];
 for(let i=0;i<30;i++){
  const obj=stone(root,lit([0x9850ff,0xff95fa,0xffefff][i%3]),0,0,0,.05,.15,.068);
  shards.push(obj);
 }
 return (time,size)=>{
  ring.rotation.z=time*.51;root.scale.setScalar(Math.max(.005,size)*(1+Math.sin(time*4)*.017));
  light.intensity=49*size;halo.material.opacity=.37+.15*Math.sin(time*5);
  shards.forEach((obj,i)=>{const a=i*2.4+time*.42,r=3.7+i%9*.23;obj.position.set(r*Math.cos(a),r*Math.sin(a),Math.sin(i+time)*1.6);obj.rotation.z=a});
 };
}
function sky(scene){
 const globe=new T.Mesh(new T.SphereGeometry(300,40,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;void main(){vec3 n=normalize(v);float f=clamp(n.y*2.,0.,1.);
  vec3 col=mix(vec3(.99,.32,.36),vec3(.28,.16,.48),smoothstep(-.09,.36,n.y));
  col=mix(col,vec3(.03,.055,.19),smoothstep(.19,.77,n.y));
  float d=length(n-normalize(vec3(.52,.46,-1.)));
  col+=vec3(.84,.49,.32)*exp(-12.*d)+vec3(.9,.93,.72)*(1.-smoothstep(.066,.068,d));
  gl_FragColor=vec4(col,1.);}`
 }));scene.add(globe);
 const stars=[];
 for(let i=0;i<800;i++){const a=Math.random()*6.28,b=Math.random()*1.4+.2;stars.push(125*Math.cos(a)*Math.cos(b),125*Math.sin(b),125*Math.sin(a)*Math.cos(b))}
 scene.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({color:0xffddff,size:.19,fog:false})));
}
// Batch the stationary town by geometry and surface type. Moving parts stay separate.
function batch(scene,root){
 root.updateMatrixWorld(true);
 const table=new Map();
 root.traverse(m=>{
  if(!m.isMesh||m.material.map||m.material.transparent)return;
  const id=m.geometry.uuid+m.material.type;
  if(!table.has(id))table.set(id,[]);
  table.get(id).push(m);
 });
 for(const items of table.values()){
  const base=items[0];if(items.length<2)continue;
  const mat=base.material.isMeshBasicMaterial?new T.MeshBasicMaterial():new T.MeshLambertMaterial();
  const inst=new T.InstancedMesh(base.geometry,mat,items.length);
  items.forEach((m,i)=>{inst.setMatrixAt(i,m.matrixWorld);inst.setColorAt(i,m.material.color);m.removeFromParent()});
  scene.add(inst);
 }
}
function house(parent,x,z,w,d,index,home=false){
 const h=group(parent,x,0,z);
 const siding=home?0x39b5b1:[0xad5664,0x49759a,0x7074ad,0xc38766,0x6c978e][index%5];
 const edge=home?0xb8ffec:0xc3ac9b,roof=home?0x132d45:0x29203e;
 const a=w/2,b=d/2;
 if(!home)box(h,siding,0,2.75,0,w,5.5,d);
 else{
  box(h,0x704137,0,.018,0,w,.035,d);
  for(let i=-10;i<=10;i++)box(h,0x482928,0,.04,i*.5,w,.009,.022);
  box(h,siding,0,2.75,-b,w,5.5,.35);
  for(const s of [-1,1]){
   box(h,siding,s*a,2.75,0,.4,5.5,d);
   box(h,siding,s*3.8,2.75,b,4.4,5.5,.4);
   box(h,aqua,s*1.56,1.7,b+.21,.09,3.4,.08);
  }
  box(h,siding,0,4.43,b,3.2,2.18,.4);box(h,aqua,0,3.32,b+.21,3.2,.09,.08);
  sign(h,'HOME',0,4.23,b+.29,3.5,1,'#004448','#bfffee');
  box(h,0x8e2a42,0,.052,1.4,5.8,.012,4);box(h,0xed9c4b,0,.062,1.4,5.45,.012,3.6);box(h,0x812c3b,0,.072,1.4,5.25,.012,3.4);
  box(h,0x3b3240,-4.97,.48,0,1.6,.88,4);box(h,0xcb6436,-5.55,1,0,.45,1.3,4);
  for(const s of [-1,1])box(h,0xf5b55d,-4.82,.84,s*1,1.27,.25,1.92);
  box(h,0x613622,5,1.6,-1.5,1.5,3.2,5.4);
  for(let j=0;j<4;j++){
   box(h,0xbe7955,4.17,.3+j*.76,-1.5,.14,.11,5.4);
   for(let i=0;i<16;i++)box(h,[0xe29a52,0x76bba9,0xe36350,0x4f386a][(i+3*j)%4],4.31,.6+j*.76,-3.9+i*.31,.46,.42+.17*Math.random(),.23);
  }
  for(const s of [-1,1]){
   const lamp=new T.PointLight(s<0?0xffb059:0x49ffdd,22,12,1.4);
   lamp.position.set(s*2,3,0);h.add(lamp);
  }
  box(h,0xffd07b,0,5.3,0,w,.22,d);
  box(h,amber,0,4.7,0,1.3,.18,1.3);
 }
 for(const s of [-1,1]){
  const tile=box(h,roof,s*(a*.5+.12),6.58,0,Math.hypot(a,2.3)+.74,.42,d+1.08);tile.rotation.z=-s*Math.atan2(2.3,a);
  for(let i=0;i<11;i++)box(h,siding,s*(i+.5)*a/11,5.45+(10-i)*.105,0,a/11+.03,.32+(10-i)*.21,d);
  for(const face of [-1,1]){
   if(home&&face<0)continue;
   for(const y of home?[2.25]:[1.55,4]){
    const xx=s*w*.3,zz=face*(b+.22);
    box(h,edge,xx,y,zz,2,1.66,.14);
    box(h,(index+s+face+y*10)%3<1.2?0x1a2946:amber,xx,y,zz+face*.09,1.8,1.46,.09);
    box(h,metal,xx,y,zz+face*.15,.095,1.6,.07);box(h,metal,xx,y,zz+face*.15,1.92,.09,.07);
   }
   if(!home){
    box(h,0x31213a,0,1.31,face*(b+.08),1.85,2.62,.25);
    box(h,amber,0,1.89,face*(b+.23),1.12,.65,.06);
    box(h,roof,0,2.91,face*(b+.42),3,.21,1.6);
   }
  }
  for(const zz of [-3,0,3])for(const yy of [1.75,4])if(!home){
   box(h,metal,s*(a+.05),yy,zz,.14,1.67,1.6);
   box(h,(zz+yy+index)%3<1?0x25263e:amber,s*(a+.14),yy,zz,.07,1.38,1.3);
  }
  for(let j=0;j<4;j++)if(!home)box(h,edge,s*(a+.07),1.37*j+.1,0,.14,.09,d);
 }
 box(h,0x633642,w*.29,6.71,-2,1.1,3.1,1.1);
}
export function buildTown(scene){
 sky(scene);
 scene.background=new T.Color(0x49356c);scene.fog=new T.FogExp2(0x553964,.022);
 scene.add(new T.HemisphereLight(0xe0e6ff,0x8a6ca9,1.56));
 const moon=new T.DirectionalLight(0xffd3b3,2.1);moon.position.set(12,25,-17);scene.add(moon);
 const town=group(scene);
 box(town,0x285553,0,-.15,18,188,.2,136);
 for(const k of [0,pi/2]){
  const roads=group(town);roads.rotation.y=k;
  for(const lane of [-25,0,25]){
   box(roads,0x30324a,lane,-.05,0,12,.11,k?180:88);
   for(let z=k?-87:-43;z<=(k?87:43);z+=4){
    if(Math.abs(z)%25<5||Math.abs(z)%25>20)continue;
    for(const s of [-1,1]){
     box(roads,0x787588,lane+s*6.8,.026,z,1.65,.06,4);
     box(roads,0xeee092,lane+s*.19,.02,z,.11,.024,2.25);
     box(roads,0xe5d3e5,lane+s*5.5,.023,z,.105,.017,4);
    }
   }
  }
 }
 for(const z of [-31,-19,-6,6,19,31])for(let x=-5;x<=5;x++)box(town,0xb9b4ce,x,.024,z,.58,.02,1.35);
 frontier(town,sign);
 lots.forEach((h,i)=>house(town,h.x,h.z,h.w,h.d,i));
 house(town,0,-41.5,12,11,1,true);
 const yard=new T.PointLight(0x67ffdc,42,13,1.5);yard.position.set(0,2,-35.5);scene.add(yard);
 glow(scene,0x3fffba,0,3.9,-35,6);
 for(const s of [-1,1]){
  for(let z=-42;z<46;z+=13){
   const x=s*6.95;
   cyl(town,metal,x,2.6,z,.088,5.2);
   pipe(town,metal,[x,5.1,z],[x-s*1.55,5.4,z],.09);
   box(town,ink,x-s*1.5,5.35,z,1.1,.24,.53);
   box(town,amber,x-s*1.5,5.2,z,.94,.09,.45);
   glow(scene,0xffab45,x-s*1.5,5.1,z,3.5);
   box(town,metal,x,1.1,z,.48,.24,.48);
   box(town,0xff823a,x,.65,z,.42,.8,.42);
  }
  if(s===1)for(let i=-90;i<=90;i+=4)pine(town,i,-51);
  for(let i=-48;i<=86;i+=4)pine(town,s*93,i);
  box(town,0x52415b,s*90.2,.86,19,.42,1.75,134);
 }
 box(town,0x52415b,0,.86,-48.2,180,1.75,.42);
 for(const h of lots)for(const s of [-1,1]){
  const x=h.x+s*6.8,z=h.z+5;
  cyl(town,0x412f40,x,1.45,z,.26,2.9);stone(town,0x28565c,x,3.55,z,1.73,2.26,1.73);
  for(let i=0;i<4;i++)stone(town,0x266160,h.x-4+i*2.6,.24,h.z+6.63,1.34,.63,.62);
 }
 for(const z of [-21,20]){
  sign(town,'WEST  /  REX',-28,2.1,z,4,1,'#46202c','#ffcd77').rotation.y=pi/2;
  cyl(town,metal,-28,1,z,.065,2);
 }
 // Forge with copper coils and a glowing anvil.
 const f=group(town,0,.05,-45.25);
 box(f,metal,0,.58,0,3.9,1.16,1.5);box(f,0xf5a43f,0,1.19,0,4.1,.18,1.6);
 box(f,aqua,0,1.32,0,2.1,.09,1.3);
 for(const s of [-1,1]){
  cyl(f,metal,s*1.6,2,0,.32,1.72);
  for(let j=0;j<6;j++)cyl(f,j%2?0xdba151:aqua,s*1.6,1.48+.21*j,0,.35,.12);
  box(f,ink,s*1.6,3,0,.9,.38,.92);
 }
 sign(f,'BLADE FORGE',0,3.15,.17,4,.84,'#111c25','#8bffe6');
 glow(scene,0x43ffff,0,1.75,-44.6,3.3);
 batch(scene,town);
}
export function bus(scene){
 const b=group(scene),yellow=0xffad14,rubber=0x16182a;
 box(b,yellow,0,.84,3,3.2,1.05,8);box(b,ink,0,1.25,3,3.08,.12,7.9);
 box(b,yellow,0,3.19,3,3.2,.24,8.3);
 box(b,yellow,0,1.24,-1.51,2.55,.84,1.05);
 box(b,metal,0,.91,-2.09,3,.3,.24);
 for(let i=0;i<8;i++)box(b,ink,0,1.06+i*.066,-2.06,1.18,.035,.06);
 box(b,metal,0,1.63,-.95,3,.35,.58);box(b,rubber,0,1.82,-.85,3.1,.075,.52);
 box(b,yellow,0,1.47,-1.018,3.1,.54,.14);
 box(b,0xffb425,0,2.98,-1.04,3.24,.45,.25);
 box(b,rubber,0,2.89,-.87,3.19,.34,.17);
 box(b,lit(0xff692a),0,2.74,-.78,3.2,.018,.02);
 for(let i=-3;i<=3;i++)box(b,i%2?0xff8c17:ink,.91+i*.073,1.7,-.604,.044,.062,.035);
 sign(b,'SCHOOL BUS',0,2.97,-1.18,1.9,.38,'#ffb225','#17182a').rotation.y=pi;
 sign(b,'ROUTE 07',.72,2.84,-.77,.6,.15,'#0d1422','#ffae22');
 for(const s of [-1,1]){
  box(b,ink,s*1.49,2.3,-.95,.17,1.72,.18);
  box(b,ink,s*1.37,2.25,-.88,.055,1.36,.09);
  box(b,amber,s*.98,1.27,-2.06,.56,.26,.05);
  ball(b,lit(0xff230d),s*1.29,2.97,-1.19,.12,.12,.06);
  box(b,yellow,s*1.53,1.46,3,.14,.88,8);
  for(let j=0;j<3;j++)box(b,rubber,s*1.614,1+j*.33,3,.055,.085,8);
  for(let j=0;j<7;j++){
   box(b,metal,s*1.53,2.42,-.8+j*1.29,.15,1.54,.11);
   if(j>1&&j<6){
    box(b,0x24415c,s*.95,1.64,j*1.1,1.04,.23,.78);
    box(b,0x254762,s*.95,1.94,j*1.1+.34,1.04,1,.2);
   }
  }
  for(const z of [.1,5.75]){
   pipe(b,ink,[s*1.25,.59,z],[s*1.66,.59,z],.61);
   pipe(b,0x738293,[s*1.64,.59,z],[s*1.7,.59,z],.33);
  }
 }
 box(b,yellow,0,2.02,6.95,3,2,.16);
 box(b,metal,0,2.33,7.05,1.92,1.36,.09);
 for(const s of [-1,1])box(b,lit(0xff342e),s*1.28,1.5,7.06,.2,.64,.11);
 const wheel=new T.Mesh(new T.TorusGeometry(.35,.033,6,24),new T.MeshLambertMaterial({color:ink}));
 wheel.position.set(-.84,1.89,-.47);wheel.rotation.x=-.46;b.add(wheel);
 for(const s of [-1,1])pipe(b,ink,[-.84,1.89,-.47],[-.84+s*.33,1.89,-.47],.033);
 for(let i=0;i<2;i++){
  const x=-1.25+i*1.34;
  pipe(b,ink,[x,1.82,-.95],[x+.59,1.94,-.95],.016);
  pipe(b,ink,[x+.26,1.91,-.95],[x+1.16,1.96,-.95],.018);
 }
 batch(scene,b);
}
export function monster(parent,a){
 const root=group(parent),body=group(root),trunk=group(body),legs=[],arms=[],eyes=[];
 const king=a.kind==='titan',dragon=a.kind==='dragon',raptor=a.kind==='raptor',rex=dragon||raptor||a.kind==='rex',runner=a.kind==='runner',strong=a.kind==='brute';
 const scale=dragon?1.67:raptor?.95:king?3.1:rex?1.75:strong?1.29:runner?.88:1;
 const hide=dragon?0x372350:raptor?0x68812f:king?0x483364:rex?0x36556a:runner?0xa6ca75:strong?0x6b968b:0x8aac70;
 const cloth=king?0x241735:strong?0x785299:runner?0xa4423f:a.id%2?0x364085:0x247470;
 const flare=dragon?0xa95dff:raptor?0xffef42:king?0xff7027:rex?0xff3e9f:0xccff39;
 body.scale.setScalar(scale);
 const jaw=group(body,0,1.64,1.34),tail=group(body,0,1.34,-.8);
 const wings=[];
 const unique=a.hint&&!rex;
 const animate=unique?creature(body,trunk,legs,arms,a):null;
 shadow(root,0,0,scale*(rex?.88:.59),scale*(rex?1.42:.52));
 if(!unique){
 if(dragon)for(const s of [-1,1]){
  const wing=group(body,s*.42,1.58,0);wings.push(wing);
  const pts=[0,0,0,s*1.48,.84,.36,s*3.33,.47,-.7,s*2.51,.04,-1.17,s*1.76,.22,-1.43,s*.91,-.19,-1.35,0,0,-.68];
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6]);geo.computeVertexNormals();
  wing.add(new T.Mesh(geo,new T.MeshLambertMaterial({color:0x7227b3,side:T.DoubleSide})));
  for(let j=1;j<=5;j++)pipe(wing,0x381755,[0,0,0],pts.slice(j*3,j*3+3),.044);
  pipe(wing,lit(0xc26afe),pts.slice(3,6),pts.slice(6,9),.043);
 }
 if(rex){
  ball(trunk,hide,0,1.26,.05,.6,.65,1.17);
  ball(trunk,0x84a587,0,1.12,.43,.47,.43,.69);
  pipe(trunk,hide,[0,1.27,.49],[0,1.94,1.08],.41);
  for(let j=0;j<6;j++){
   const r=.42-j*.058;ball(tail,hide,0,-j*.09,-.01-j*.33,r,r,.57);
   cone(tail,0x9b3386,0,.5-j*.14,.1-j*.33,.15,.48-j*.05).rotation.x=-.4;
  }
  for(let j=0;j<5;j++)cone(trunk,0xd84689,0,2+j*.062,-.6+.34*j,.19,.69).rotation.x=-.45;
  box(trunk,hide,0,2.12,1.34,.92,.64,.88);
  box(trunk,hide,0,2,1.91,.79,.37,.75);
  box(trunk,0x381229,0,1.79,1.81,.78,.2,.79);
  box(jaw,0x77a08c,0,0,.38,.73,.18,.93);
  box(jaw,0xaa3856,0,.091,.43,.56,.04,.59);
  for(const side of [-1,1])for(let j=0;j<4;j++)cone(jaw,0xffe6ad,side*.32,.12,.22+j*.18,.053,.133);
  bake(jaw,'mw-jaw');bake(tail,'mw-tail');
 }else{
  box(trunk,cloth,0,1.16,0,king?1.14:.7,.79,.44);
  box(trunk,ink,0,.83,0,.72,.14,.46);
  box(trunk,0xdda048,0,.835,.24,.16,.1,.045);
  box(trunk,hide,0,1.69,.1,.61,.62,.6);
  box(trunk,king?0x1b103c:0x20333a,0,1.99,.05,.66,.16,.6);
  box(trunk,ink,0,1.55,.41,.42,.146,.024);
  for(let i=0;i<4;i++)box(trunk,0xf7e6b0,-.156+i*.097,1.59,.428,.065,i===1?.075:.042,.022);
  for(let j=0;j<3;j++)box(trunk,0x172237,-.15+j*.08,1.27,.23,.046,.26,.026).rotation.z=-.41;
  if(king){
   stone(trunk,0x2e1c4c,0,1.26,0,.81,.55,.42);
   stone(trunk,0xfd6829,0,1.22,.36,.22,.32,.11);
   for(let i=-2;i<=2;i++)cone(trunk,0xc05654,i*.14,2.16,.03,.1,.44-Math.abs(i)*.1);
  }
 }
 for(const s of [-1,1]){
  const leg=group(body,s*(rex?.38:.2),rex?1.27:.82,0);legs.push(leg);
  const arm=group(body,s*(rex?.45:king?.66:.46),1.43,rex?.72:0);arms.push(arm);
 if(rex){
   ball(leg,hide,0,-.25,0,.32,.54,.41);pipe(leg,hide,[0,-.48,.13],[0,-.71,-.23],.18);
   pipe(leg,hide,[0,-.71,-.23],[0,-1.18,.02],.145);
   box(leg,hide,0,-1.17,.12,.38,.2,.45);
   for(let j=-1;j<=1;j++)cone(leg,0xf4cfb1,.13*j,-1.18,.42,.075,.26).rotation.x=pi/2;
   pipe(arm,hide,[0,0,0],[s*.12,-.43,.13],.095);
   pipe(arm,hide,[s*.12,-.43,.13],[s*.13,-.48,.47],.073);
   for(let j=0;j<5;j++)cone(trunk,0xffeac4,s*.35,1.787,1.46+j*.18,.056,.17).rotation.z=pi;
   box(trunk,ink,s*.45,2.14,1.54,.06,.25,.36);
   box(trunk,ink,s*.21,2.07,2.29,.085,.066,.04);
   cone(trunk,0xc42c72,s*.54,2.54,1.14,.2,.91).rotation.z=-s*.48;
  }else{
   box(leg,metal,0,-.35,0,.294,.72,.33);box(leg,ink,0,-.714,.06,.33,.21,.48);
   box(arm,cloth,0,-.16,0,.29,.4,.39);
   box(arm,hide,0,-.47,.01,.244,.44,.3);
   box(arm,hide,0,-.77,.045,.28,.21,.34);
   for(let j=-1;j<2;j++)box(arm,hide,j*.082,-.894,.088,.059,.14,.145);
   box(trunk,ink,s*.155,1.764,.395,.245,.172,.05).rotation.z=s*.23;
   if(king){
    stone(arm,0x3f2455,0,-.05,0,.4,.39,.42);
    cone(arm,0xe06638,s*.17,.26,0,.13,.64).rotation.z=-s*.34;
    pipe(trunk,0xb13944,[s*.23,1.96,.04],[s*.54,2.23,0],.125);
    cone(trunk,0xffad52,s*.53,2.45,0,.125,.56);
   }
  }
  const x=s*(rex?.485:.155),y=rex?2.16:1.756,z=rex?1.59:.43;
  const eye=box(body,lit(flare),x,y,z,rex?.046:.157,.087,rex?.24:.04);
  eye.rotation.z=s*.2;eyes.push(eye);glow(body,flare,x,y,z+.06,.45,.87);
  bake(leg,'mw-leg'+a.kind);bake(arm,'mw-arm'+a.kind+s+a.id%2);
 }
 }
 if(!unique) bake(trunk,'mw-'+a.kind+a.id%2);
 const baseSkin=trunk.children[0].material;
 const warn=new T.Mesh(new T.RingGeometry(.951,1,48),new T.MeshBasicMaterial({color:0xff4a36,transparent:true,opacity:.9,side:T.DoubleSide}));
 warn.rotation.x=-pi/2;warn.position.y=.073;root.add(warn);
 return {root,height:(rex?2.69:2.12)*scale,update(t){
  root.position.set(a.x,elevation(a.z)+(a.alt||0),a.z);root.rotation.y=pi-a.yaw;
  const wind=Math.max(0,a.charge/a.wind),stride=Math.sin(a.walk);
  jaw.rotation.x=.12+.09*Math.sin(t*4)+wind*.53;tail.rotation.y=.23*Math.sin(t*2+a.id);
  body.position.y=(Math.abs(stride)*.054+.014*Math.sin(t*3+a.id))*scale;
  body.rotation.x=(unique?0:rex?.03:.08)+(wind?Math.sin((1-wind)*pi)*-.21:0);
  trunk.children[0].material= a.flash>0?lit(0xffbfb1):baseSkin;
  if(animate)animate(t,stride,wind);
  for(const wing of wings)wing.rotation.z=Math.sign(wing.position.x)*(.24+Math.sin(t*4.2)*.53);
  if(!unique)for(let j=0;j<2;j++){
   legs[j].rotation.x=stride*(j?-1:1)*(rex?.33:.44);
   arms[j].rotation.x=rex?stride*.24:-(king?.42:1.18)+Math.sin(t*3+j)*.13-(wind?1.34*wind:0);
   arms[j].rotation.z=(j?1:-1)*(king?.41:.14);
  }
  warn.visible=wind>0&&!a.hidden;warn.scale.setScalar(a.reach*(1.03-.42*wind));
 }};

}
export function weapon(parent,display=false){
 const root=group(parent),p=group(root);
 if(!display){
 box(p,0xb47b5d,0,-.29,.09,.168,.52,.19).rotation.x=-.6;
 box(p,0x163044,0,-.36,.16,.194,.43,.23).rotation.x=-.6;

 box(p,0x453147,0,-.06,0,.18,.21,.165);
 for(let i=0;i<4;i++)box(p,0x986442,-.025,.018-i*.049,-.075,.13,.043,.078);
 }
 cyl(p,0x2f1c27,0,0,0,.039,.41);
 box(p,0xdda34a,0,.16,0,.42,.06,.096);
 const steel=group(p,0,.17,0);
 for(const s of [-1,1]){
  box(steel,s>0?lit(0x91bacc):lit(0xe2fcff),s*.028,.35,0,.057,.7,.037);
  box(steel,aqua,s*.054,.35,.006,.009,.71,.04);
 }
 const tip=cone(steel,lit(0xd7ffff),0,.778,0,.075,.17);tip.scale.z=.023;
 box(steel,lit(0x179189),0,.31,.025,.011,.56,.012);
 stone(p,aqua,0,.163,.062,.058,.063,.03);
 const glint=glow(steel,0x59fffe,0,.76,0,.29,.55);
 return {root,pose(g,t){
  const level=blade(g);
  steel.scale.set(.74+level.stage*.14,.44+Math.min(18,level.n)*.03+level.stage*.13,1);
  glint.visible=level.stage>0;
  const swing=Math.sin(pi*g.swing);
  root.position.set(.38-swing*.53,-.33+Math.sin(t*3)*.009+.02*Math.sin(g.bob)+swing*.04,-.65);
  root.rotation.set(-.53-swing*.59,.24,.31+swing*1.22,'ZXY');
 }};
}
