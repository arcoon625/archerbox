import * as T from '../../vendor/three.module.js';
import {group,mesh,box,ball,cyl,cone,pipe,stone,lit,bake,skull,pi} from './models.js';
const tau=2*pi,slate=0x524763,edge=0x302e4a,wood=0x713627,cream=0xffeac0,gold=0xffb62c;
let seed=17;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
function texture(width,height,draw){
 const c=document.createElement('canvas');c.width=width;c.height=height;
 draw(c.getContext('2d'),width,height);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
const quad=new T.PlaneGeometry(),disc=new T.CircleGeometry(1,48);
const soft=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,1,64,64,64);
 g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffffff8c');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128);
});
export function glow(p,x,y,z,c,size,opacity=.7){
 const sprite=new T.Sprite(new T.SpriteMaterial({color:c,map:soft,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 sprite.position.set(x,y,z);sprite.scale.set(size,size,1);p.add(sprite);return sprite;
}
const shade=new T.MeshBasicMaterial({map:soft,color:0x090722,transparent:true,opacity:.91,depthWrite:false});
export function shadow(p,x,z,w,h=w*.78){
 const m=mesh(p,quad,shade,x,.043,z,w,h,1);m.rotation.x=-pi/2;return m;
}
export function ring(p,r,c,y=.05,solid=false){
 const m=mesh(p,solid?disc:new T.RingGeometry(.96,1,56),c,0,y,0,r,r,1);
 m.rotation.x=-pi/2;return m;
}
function sign(p,text,x,y,z,w,h,back,ink){
 const map=texture(768,176,(ctx,W,H)=>{
  const rect=(offset,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(offset,offset,W-2*offset,H-2*offset,r);ctx.fill()};
  rect(1,34,'#301e36');rect(10,28,'#ffb53b');rect(17,24,back);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='1000 111px "Arial Black",Arial,sans-serif';
  ctx.fillStyle='#270f26';ctx.fillText(text,W/2,H/2+12,W-74);
  ctx.fillStyle=ink;ctx.fillText(text,W/2,H/2+4,W-74);
  for(const f of [35,W-35]){ctx.fillStyle='#ffe88d';ctx.beginPath();ctx.arc(f,H/2,7,0,tau);ctx.fill()}
 });
 return mesh(p,quad,new T.MeshBasicMaterial({map,transparent:true}),x,y,z,w,h,1);
}
function sky(scene){
 const map=texture(2048,1024,(ctx,w,h)=>{
  const grad=ctx.createLinearGradient(0,0,0,h);
  for(const [t,c] of [[0,'#090d38'],[.25,'#14144d'],[.4,'#4e419f'],[.5,'#f57491'],[.56,'#ffca82'],[1,'#342453']])grad.addColorStop(t,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  for(let i=0;i<1800;i++){
   const x=rand()*w,y=rand()*490,r=rand()*1.4;
   ctx.fillStyle='rgba(255,250,221,'+rand()+')';ctx.fillRect(x,y,r,r);
   if(i%45===0){ctx.fillRect(x-2,y,5,1);ctx.fillRect(x,y-2,1,5)}
  }
 });
 const dome=new T.Mesh(new T.SphereGeometry(82,48,32),new T.MeshBasicMaterial({map,side:T.BackSide,fog:false}));scene.add(dome);
 const moon=group(scene,1.6,11,-33);
 mesh(moon,disc,new T.MeshBasicMaterial({color:0xffefc9,fog:false}),0,0,0,2.95,2.95,1);
 glow(moon,0,0,-.4,0xffad85,16,.82);
 for(let j=0;j<9;j++){
  const x=rand()*9-5,y=rand()*3+7;
  for(const s of [-1,1])stone(scene,0x2d1d45,x+s*.133,y,-24,.23,.065,.094).rotation.z=s*.5;
 }
}
function tree(g,x,z,h){
 const trunk=group(g,x,0,z);
 cyl(trunk,0x482540,0,h*.25,0,h*.061,h*.5);
 for(let j=0;j<3;j++)cone(trunk,[0x132c52,0x174662,0x236873][j],0,h*(.39+j*.18),0,h*(.269-j*.042),h*.528);
}
function tower(g,x,z,h){
 const a=group(g,x,0,z);
 cyl(a,0x514776,0,h/2,0,1.36,h);
 for(const y of [h*.32,h-.5,h])cyl(a,edge,0,y,0,1.48,.27);
 for(let i=0;i<10;i++)box(a,slate,1.26*Math.sin(i*tau/10),h+.34,1.26*Math.cos(i*tau/10),.52,.76,.58).rotation.y=i*tau/10;
 cone(a,0x30235b,0,h+1.69,0,1.42,3.966);
 cyl(a,wood,0,h+3.8,0,.046,2.1);
 box(a,0xe74058,.59,h+4.459,0,1.22,.638,.093);
 for(const s of [-1,1])box(a,0xffb153,s*.474,h-1.792,1.267,.28,.804,.19);
}
function grave(g,x,z,r){
 const a=group(g,x,0,z);a.rotation.y=r;a.rotation.z=rand()*.38-.19;
 box(a,slate,0,.555,0,.76,1.11,.258);
 cyl(a,slate,0,1.11,0,.375,.258).rotation.x=pi/2;
 box(a,edge,0,.69,.14,.113,.55,.045);box(a,edge,0,.792,.14,.388,.115,.045);
 box(a,edge,0,.12,0,1,.24,.437);
}
function lamp(root,g,x,z){
 cyl(g,wood,x,.76,z,.103,1.52);
 for(const y of [1.3,2.03])box(g,edge,x,y,z,.54,.122,.54);
 cone(g,edge,x,2.18,z,.482,.36).rotation.y=pi/4;
 for(const i of [-1,1])for(const j of [-1,1])cyl(g,wood,x+i*.183,1.659,z+j*.183,.026,.74);
 box(root,lit(0xffdd7a),x,1.657,z,.365,.62,.365);
 glow(root,x,1.689,z+.15,0xff8b23,2.72);
}
function stall(root,g){
 const shop=group(g,-3.94,0,-4.85);
 box(shop,wood,0,1.55,0,5,3.1,3);
 for(let i=0;i<11;i++)box(shop,i%2?0xb65b34:0xd2703d,0,.179+.26*i,1.539,4.95,.249,.106);
 box(shop,edge,0,1.623,1.6,4.454,1.959,.097);
 for(const s of [-1,1]){
  box(shop,wood,s*2.35,1.65,1.67,.23,3.3,.327);
  box(shop,0x883426,s*1.246,3.605,.16,3.326,.27,4.618).rotation.z=-s*.478;
  for(let j=0;j<5;j++)box(shop,j%2?0xbf4441:0xcb5043,s*(.34+j*.544),4.36-j*.293,.148,.74,.18,4.754).rotation.z=-s*.478;
  box(shop,cream,s*1.335,3.778,2.547,3.206,.159,.178).rotation.z=-s*.478;
 }
 for(let i=-3;i<=3;i++)box(shop,0xb45d2b,0,3.252+(i+3)*.154,1.83,4.335-(i+3)*.586,.21,.34);
 box(shop,wood,-1.69,4.05,-.73,.667,1.829,.732);box(shop,edge,-1.69,4.95,-.73,.785,.25,.84);
 for(let j=-2;j<=2;j++){
  box(shop,0xffc75a,j*.786,1.883,1.7,.729,1.279,.047);
  box(shop,wood,j*.786,1.916,1.73,.077,1.279,.086);
 }
 box(shop,wood,0,1.915,1.79,4.2,.082,.1);
 for(let i=-5;i<=5;i++){
  const c=i%2?0xe93931:cream;
  box(shop,c,i*.464,2.718,2.138,.465,.117,1.416).rotation.x=.254;
  box(shop,c,i*.464,2.457,2.813,.464,.33,.11);ball(shop,c,i*.464,2.317,2.819,.231,.194,.066);
 }
 box(shop,0x663328,0,.541,2.07,4.726,1.08,.76);
 for(let i=-5;i<=5;i++)box(shop,i%2?0xaf5229:0xcb6f39,i*.406,.534,2.465,.382,.956,.06);
 box(shop,cream,0,1.046,2.113,4.932,.179,1.044);
 for(let j=0;j<3;j++){
  const jar=group(shop,1.237+j*.319,1.347,2.28);
  cyl(jar,[0x3cb7bf,0xffbc2b,0xde495b][j],0,0,0,.135,.39);
  cyl(jar,cream,0,.205,0,.137,.068);
 }
 sign(root,'DOG SHOP',-3.94,3.574,-2.09,4.655,1.075,'#a63121','#ffedac');
 const paw=group(root,-3.94,4.641,-2.097);
 ball(paw,lit(0xffb236),0,0,0,.55,.538,.156);ball(paw,wood,0,-.106,.139,.237,.175,.067);
 for(let i=-1.5;i<=1.5;i++)ball(paw,wood,i*.171,.235-Math.abs(i)*.085,.13,.084,.102,.056);
 for(const x of [-6.5,-1.43])lamp(root,g,x,-2.25);
 const lampLight=new T.PointLight(0xff9d32,14,6);lampLight.position.set(-4,2.23,-1.64);root.add(lampLight);
}
function gate(root,g){
 const a=group(g,4.04,0,-4.1);
 const mist=texture(512,512,c=>{
  const gr=c.createRadialGradient(256,248,10,256,256,251);
  for(const [t,col] of [[0,'#170e36'],[.6,'#612bac'],[.87,'#b143ff'],[1,'#ffadfc']])gr.addColorStop(t,col);
  c.fillStyle=gr;c.fillRect(0,0,512,512);
  for(let i=0;i<65;i++){
   c.strokeStyle='#fccbff4a';c.lineWidth=rand()*5;c.beginPath();
   const angle=rand()*tau;
   c.arc(256,256,rand()*198+60,angle,angle+rand()*2);c.stroke();
  }
 });
 const portal=mesh(root,disc,new T.MeshBasicMaterial({map:mist}),4.04,1.546,-4.22,2.009,2.25,1);
 for(let i=-7;i<=7;i++){
  const angle=i*.277,x=2.27*Math.sin(angle),y=1.417+2.475*Math.cos(angle);
  box(a,i%2?slate:0x675781,x,y,0,.681,.782,.941).rotation.z=-angle;
  box(a,edge,x,y,-.34,.71,.935,.676).rotation.z=-angle;
  if(i%2===0)box(root,lit(0xff8ded),4.04+x,y,-3.617,.115,.327,.058).rotation.z=-angle;
 }
 for(const s of [-1,1]){
  box(a,slate,2.237*s,.462,0,1.223,.926,1.365);
  cone(a,edge,2.224*s,2.85,0,.388,1.752);
  cone(a,edge,1.527*s,3.912,0,.38,1.597).rotation.z=-s*.221;
  glow(root,4.04+s*1.883,1.33,-3.589,0xdc43ff,3.45);
  for(let j=0;j<4;j++)cone(a,0xb578f2,s*(2.633+j*.221),.474,.629,.283,.98+rand()*.78).rotation.z=-s*rand();
 }
 const mask=group(root,4.04,4.005,-3.416);skull(mask,0xffe6bc,0xff2b59);mask.scale.setScalar(2.27);
 const light=new T.PointLight(0xc653ff,23,7);light.position.set(4.12,1.5,-2.71);root.add(light);
 return portal;
}
export function buildWorld(){
 const scene=new T.Scene();
 scene.fog=new T.FogExp2(0x8c76de,.026);sky(scene);
 const key=new T.DirectionalLight(0xffeace,2.13);key.position.set(5,10,7);
 const rim=new T.DirectionalLight(0xa9a3ff,2.42);rim.position.set(-4,6,-8);
 scene.add(key,rim,new T.HemisphereLight(0xfff4ff,0xe8acbb,1.6));
 const camp=group(scene),arena=group(scene),far=group(scene);
 for(let i=0;i<54;i++){
  const x=rand()*70-35,z=-14-rand()*16;
  tree(far,x,z,4+rand()*9);
  if(i%2===0)cone(far,0x443969,x,-1,-35-rand()*7,8+rand()*11,13+rand()*12);
 }
 for(const s of [-1,1]){
  tower(far,s*11,-16,6.4);tower(far,s*14.3,-19,4.37);
  for(let j=0;j<17;j++)tree(far,s*(10+rand()*6),rand()*29-15,4+rand()*6);
 }
 bake(far);
 const town=group(camp),yard=group(arena);
 for(const base of [town,yard]){
  box(base,0x285c65,0,-.32,0,68,.46,59);
  for(let j=0;j<198;j++){
   const x=rand()*24-12,z=rand()*21-11;
   if(base===town?Math.abs(x)<6.7&&z>-4:Math.abs(x)<8.7&&Math.abs(z)<7.3)continue;
   stone(base,[0x215064,0x236263,0x296966][j%3],x,.049,z,1.163,.354,1);
   for(let k=0;k<4;k++)cone(base,0x498879,x+rand()*.56,.399,z,.069,.473).rotation.z=rand()-.5;
   if(j%4===0)ball(base,j%8?gold:0xd689ff,x,.491,z,.117,.092,.117);
  }
 }
 for(let i=-6;i<=6;i++)for(let j=-6;j<17;j++){
  const dist=Math.abs(i)-Math.max(0,Math.min(4,(4-j)*.8));
  const path=Math.abs(dist)<1.95||j>=0&&Math.abs(i)<3;
  box(town,path?[0xc38b6e,0xca9772,0xb88572,0xc78c69][Math.floor(rand()*4)]:0x327068,i*1.11,-.11,j*1.06,1.12,.21,1.07);
  if(path&&rand()<.72)stone(town,0xe7b788,i*1.11+.25,.003,j*1.06,.17,.009,.071);
 }
 for(const s of [-1,1])for(let j=0;j<8;j++){
  const x=7.07*s,z=j*1.2-3.75;
  box(town,wood,x,.548,z,.203,1.266,.202);cone(town,cream,x,1.219,z,.155,.231);
  for(const y of [.38,.846])box(town,0xb25d40,x,y,z,.093,.152,1.28);
  if(j%2===0)grave(town,x*1.213,z,.23*s);
 }
 stall(camp,town);
 const portal=gate(camp,town);
 for(let j=0;j<2;j++){
  const x=j?4:-4;
  cyl(town,edge,x,.097,-1.12,1.147,.237);
  cyl(town,j?0xb35dff:gold,x,.213,-1.12,1.086,.105);
  cyl(town,slate,x,.273,-1.12,1.018,.082);
 }
 for(let x=-8;x<=8;x++)for(let z=-7;z<=7;z++){
  const edge=Math.abs(x)===8||Math.abs(z)===7;
  box(yard,edge?0x7d647b:[0x484867,0x4f4d71,0x514e6d,0x484864][Math.floor(rand()*4)],x,-.116,z,.986,.223,.986);
  if(rand()<.22)box(yard,0x5a5871,x+.199,.001,z+.151,.218,.006,.067).rotation.y=rand()*2;
 }
 for(let i=0;i<36;i++){
  const a=i*pi/18;
  box(yard,0x89618f,Math.sin(a)*3.73,.008,Math.cos(a)*3.73,.48,.01,.1).rotation.y=a;
 }
 for(const s of [-1,1]){
  for(let i=-7;i<=7;i+=2){grave(yard,i,8.3*s,rand()-.5);grave(yard,9.15*s,i,-s*.87)}
  for(const x of [-8.67,8.67])lamp(arena,yard,x,7.728*s);
 }
 bake(town);bake(yard);
 shadow(camp,-4,-1.05,1.42).position.y=.34;
 shadow(camp,4,-1.05,1.52).position.y=.34;
 const motes=[];
 for(let i=0;i<86;i++)motes.push(new T.Vector3(rand()*21-10.5,rand()*7,-rand()*13+4));
 const dust=new T.Points(new T.BufferGeometry().setFromPoints(motes),new T.PointsMaterial({size:.056,color:0xffcd72}));scene.add(dust);
 return {scene,camp,arena,tick(t){portal.rotation.z=t*.32;dust.position.set(Math.sin(t*.32),Math.cos(t*.442)*.55,0)}};
}
