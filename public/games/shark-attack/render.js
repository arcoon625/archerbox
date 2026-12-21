import * as T from '../../vendor/three.module.js';
import {makeShark} from '../shark-racing/sharks.js';
import {OPEN,DURATION} from './rules.js';

const scene=new T.Scene(),camera=new T.OrthographicCamera(-23,23,13.59,-13.59,.1,140);
camera.position.set(0,48,32);camera.lookAt(0,0,0);camera.updateMatrixWorld();
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true});
renderer.setSize(1320,780,false);
const hud=document.querySelector('#hud').getContext('2d');
scene.background=new T.Color(0x047f96);
scene.add(new T.HemisphereLight(0xfffbe9,0x97d2df,1.65));
const sun=new T.DirectionalLight(0xfff5d9,2.15);sun.position.set(-6,12,4);scene.add(sun);
const unit=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10),mats=new Map();
function add(parent,geometry,color,x,y,z,a,b,d){
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color}));
 const mesh=new T.Mesh(geometry,mats.get(color));
 mesh.scale.set(a,b,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
const box=(p,...args)=>add(p,unit,...args),oval=(p,...args)=>add(p,sphere,...args);
const sand=0xffdf98,wood=0x96542a,white=0xfff8e4,navy=0x143551;
const sea=new T.Mesh(new T.PlaneGeometry(60,48),new T.ShaderMaterial({
 uniforms:{time:{value:0}},vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 p;uniform float time;
 void main(){
 float t=time*.72;
 vec2 q=p+vec2(sin(p.y*.84+t),cos(.73*p.x+t))*.52;
 float wave=sin(q.y*4.+t+sin(q.x*1.8))+cos(q.x*2.-t+q.y)+sin(q.y*8.+t);
 float shoal=smoothstep(10.,23.,length(q*vec2(.88,1.42))+sin(q.x*.4)*1.5);
 vec3 col=mix(vec3(.016,.31,.54),vec3(.065,.85,.82),shoal);
 col+=.026*wave+.04*sin(q.x+q.y*.62)+.45*smoothstep(2.68,3.,wave);
 gl_FragColor=vec4(col,1.);}`
}));
sea.position.y=-.6;sea.rotation.x=-Math.PI/2;scene.add(sea);
function island(x,z,r){
 oval(scene,0xb1fff2,x,-.48,z,r+.45,.19,r+.46);
 oval(scene,sand,x,-.45,z,r,.89,r);
 oval(scene,0x91bf3d,x,.11,z,r*.78,.55,r*.75);
 for(let j=0;j<2;j++){
  const a=x+r*(j?-.4:.26),b=z+j*.7,h=2.55+j*.67;
  box(scene,wood,a,h/2,b,.21,h,.23).rotation.z=.15;
  for(let i=0;i<8;i++){
   const angle=i*.785+j;
   const leaf=oval(scene,i%2?0x25844e:0x57aa37,a-.22+Math.sin(angle)*.78,h,b+Math.cos(angle)*.78,.32,.14,1.12);
   leaf.rotation.order='YXZ';leaf.rotation.y=angle;leaf.rotation.x=.34;
  }
 }
}
for(const [x,z,r] of [[-22,-9,3.5],[23,5,3.1],[-21,13,3.5],[17,-15,3.7],[0,-15,4.4]])island(x,z,r);
for(let i=0;i<9;i++)box(scene,i%2?0xba7734:0xdf9956,0,.25,-14+i*.48,4,.28,.45);
for(const x of [-2,2])for(const z of [-13,-10])box(scene,wood,x,.4,z,.25,1.65,.25);
const gate=oval(scene,0xffa629,0,-.28,-10,3.25,.06,3.25);
for(let x=-18;x<=18;x+=3)for(const z of [-11,11])if(Math.abs(x)>3)oval(scene,0xff633b,x,0,z,.19,.25,.19);
const shark=makeShark(0);scene.add(shark);
const colors=[0xff4d25,0xffbf24,0x24c294,0xa476ff,0x0694e8];
function buildBoat(color,i){
 const boat=new T.Group(),person=new T.Group();
 scene.add(boat,person);
 oval(boat,navy,0,.02,0,.86,.45,1.93);
 oval(boat,color,0,.26,0,.88,.39,1.97);
 oval(boat,white,0,.42,0,.78,.31,1.84);
 box(boat,navy,0,.7,.24,1.12,.19,1.65);
 box(boat,color,0,.78,1.01,1.3,.36,.32);
 box(boat,0x387896,0,.97,-.61,1.27,.63,.11).rotation.x=-.38;
 box(boat,navy,0,.33,1.86,.52,.78,.44);
 for(const s of [-1,1])box(boat,color,s*.71,.62,.19,.14,.21,1.96);
 const skin=[0xd18c5d,0x743e27,0xffc995][i%3];
 oval(person,0xff7321,0,.4,0,.39,.44,.23);
 box(person,navy,0,.42,0,.79,.085,.44);
 oval(person,skin,0,.99,-.05,.255,.31,.25);
 oval(person,navy,0,1.14,-.02,.27,.19,.28);
 const arms=[-1,1].map(s=>oval(person,skin,s*.39,.5,-.24,.106,.12,.36));
 return {boat,person,arms};
}
const boats=colors.map(buildBoat);
const crates=Array.from({length:4},()=>{
 const group=new T.Group();scene.add(group);
 box(group,0x0ab469,0,.23,0,1.28,1.08,1.28);
 for(const a of [0,1])box(group,white,0,.79,0,a?.28:.95,.05,a?.95:.28);
 return group;
});
const wakes=Array.from({length:6},()=>Array.from({length:8},()=>oval(scene,0xa0faff,0,0,0,.1,.06,.18)));
function tag(text,x,y,fill='#082842ee',ink='white',size=16){
 hud.font='900 '+size+'px system-ui';hud.textAlign='center';
 const w=hud.measureText(text).width+22;
 hud.fillStyle=fill;hud.beginPath();hud.roundRect(x-w/2,y-size*.85,w,size+13,8);hud.fill();
 hud.fillStyle=ink;hud.fillText(text,x,y+size*.33);
}
function at(text,x,y,z,bg,ink){
 const v=new T.Vector3(x,y,z).project(camera);
 tag(text,(1+v.x)*550,(1-v.y)*325,bg,ink);
}
export function draw(g,seat,t,preview=false){
 const time=t/1000,me=g.actors.find(p=>p.seat===seat),hunter=me===g.actors[0],open=g.time>=OPEN;
 hud.clearRect(0,0,1100,650);
 sea.material.uniforms.time.value=time;
 gate.material.color.set(open?0x27fc94:0xffa629);
 g.crates.forEach((q,i)=>{
  crates[i].visible=!q.cool;crates[i].position.set(q.x,.2*Math.sin(time*3+i),q.z);crates[i].rotation.y=.4;
 });
 g.actors.forEach((p,i)=>{
  const live=p.state==='active',yaw=p.yaw,bob=Math.sin(time*3+i)*.12;
  if(!i){
   shark.position.set(preview?10:p.x,p.bite>.56?.62:.08+bob,preview?0:p.z);
   shark.scale.setScalar(preview?1.85:1);
   shark.rotation.y=preview?.93:yaw;shark.userData.swim(time,!!p.boost);
  }else{
   const {boat,person,arms}=boats[i-1];
   boat.visible=live&&!!(p.hp||p.sink);person.visible=live;
   boat.position.set(p.x,bob-(p.sink?1.5-p.sink:0),p.z);
   boat.rotation.set(p.sink?1.5-p.sink:0,yaw,p.hp===1?.19:0,'YXZ');
   person.position.set(p.x,bob+(p.hp?.65:-.46),p.z);
   person.rotation.y=yaw;
   arms.forEach((arm,j)=>arm.rotation.y=p.hp?0:Math.sin(time*9+j*3)*1.3);
  }
  wakes[i].forEach((dot,j)=>{
   dot.visible=live&&!preview;
   const k=(j/8+time*.82)%1,d=(i?1.55:3.6)+k*(p.boost?4:1.8),s=(j%2?1:-1)*(.5+k*.87);
   dot.position.set(p.x+Math.sin(yaw)*d+Math.cos(yaw)*s,-.22,p.z+Math.cos(yaw)*d-Math.sin(yaw)*s);
   dot.scale.setScalar(.17*(1-k)+.04);
  });
  if(live&&!preview){
   const name=p===me?'YOU':p.name.slice(0,10);
   at(name+(i?p.hp?'  '+'♥'.repeat(p.hp):' • SWIM':''),p.x,i?2.7:3,p.z,p===me?'#ffdf52':p.shield?'#217bbc':'#062536dd',p===me?'#12213c':'white');
  }
 });
 renderer.render(scene,camera);
 if(preview)return;
 tag(Math.ceil(DURATION-g.time)+'s',550,24,'#082a40','white',23);
 tag('RESCUED   '+g.saved+' / 3',179,28,'#053e4c','#6dffd3',20);
 tag('CAUGHT   '+g.lost+' / 3',918,28,'#462337','#ffa486',20);
 at(open?'RESCUE HERE':'DOCK IN '+Math.ceil(OPEN-g.time)+'s',0,1,-10,open?'#016f53':'#824018');
 const status=me.state!=='active'?(me.state==='saved'?'Rescued!':'Caught!')+' • Watching the crew':hunter?(me.bite?'Bite recharging':'SPACE • Bite nearby boats'):open?'Reach the green dock!':me.hp===2?'Evade the shark':'Find a green repair crate';
 tag(status+'     |     '+(me.cool?'Boost '+me.cool.toFixed(1)+'s':'Boost ready'),550,610,'#06283cec','white',19);
}
