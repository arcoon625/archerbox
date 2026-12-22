import {playerName} from '../../avatar/player-name.js'
import {botAvatar} from '../../avatar/bot.js'
import {speedboat,detailShark} from './craft.js?v=fleet1';
import * as T from '../../vendor/three.module.js';
import {makeShark} from '../shark-racing/sharks.js';
import {OPEN,DURATION} from './rules.js';

const scene=new T.Scene(),overview=new T.OrthographicCamera(-23,23,13.59,-13.59,.1,140);
overview.position.set(0,48,32);overview.lookAt(0,0,0);overview.updateMatrixWorld();
const eyes=new T.PerspectiveCamera(74,1100/650,.045,230);
let camera=overview;
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true});
renderer.setSize(1320,780,false);
const hud=document.querySelector('#hud').getContext('2d');
scene.background=new T.Color(0xbce7fa);
scene.fog=new T.FogExp2(0xb6e8ed,.012);
const sky=new T.Mesh(new T.SphereGeometry(145,40,26),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;void main(){
 vec3 d=normalize(dir);float h=max(0.,d.y);
 vec3 c=mix(vec3(.86,.95,.99),vec3(.025,.39,.79),sqrt(h));
 float s=max(0.,dot(d,normalize(vec3(-.5,.42,-1.))));
 c+=vec3(1.,.91,.65)*(pow(s,32.)*.28+pow(s,1000.));
 gl_FragColor=vec4(c,1.);}`
}));scene.add(sky);
// A continuous ridge hides the outer edge of the sea.
const ridge=new T.PlaneGeometry(1,1,360,10);
const coords=ridge.attributes.position;
for(let i=0;i<coords.count;i++){
 const a=(coords.getX(i)+.5)*Math.PI*2;
 const h=coords.getY(i)+.5;
 const r=48+h*19+Math.cos(a*13+h)*3+Math.sin(a*45);
 const height=6+3*Math.sin(7*a)+2*Math.sin(13*a)+1.2*Math.sin(24*a)+.55*Math.cos(57*a);
 coords.setXYZ(i,Math.sin(a)*r,h*height-1,Math.cos(a)*r);
}
ridge.computeVertexNormals();
scene.add(new T.Mesh(ridge,new T.MeshStandardMaterial({color:0x246456,side:T.DoubleSide,flatShading:true})));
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
const sea=new T.Mesh(new T.PlaneGeometry(245,245,200,200),new T.ShaderMaterial({
 uniforms:{time:{value:0}},vertexShader:`varying vec2 p;uniform float time;void main(){p=position.xy;vec3 pos=position;pos.z+=.09*sin(p.x*1.4+time*1.7)+.078*cos(p.y*1.8+time*2.);gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
 fragmentShader:`varying vec2 p;uniform float time;
 void main(){
 float t=time*.72;
 vec2 q=p+vec2(sin(p.y*.84+t),cos(.73*p.x+t))*.52;
 float wave=sin(q.y*4.+t+sin(q.x*1.8))+cos(q.x*2.-t+q.y)+sin(q.y*8.+t);
 float shoal=smoothstep(10.,23.,length(q*vec2(.88,1.42))+sin(q.x*.4)*1.5);
 vec3 col=mix(vec3(.016,.31,.54),vec3(.065,.85,.82),shoal);
 col+=.026*wave+.04*sin(q.x+q.y*.62)+.45*smoothstep(2.68,3.,wave);
 float ripple=sin(q.x*6.+q.y*9.+wave*3.+t)+cos(q.y*17.+t*2.+wave);
 col+=.07*ripple+.38*smoothstep(1.7,2.,ripple);
 col=mix(col,vec3(.36,.7,.83),smoothstep(23.,72.,length(q)));
 gl_FragColor=vec4(col,1.);}`
}));
sea.position.y=-.12;sea.rotation.x=-Math.PI/2;scene.add(sea);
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
const gate=oval(scene,0xffa629,0,.07,-10,3.25,.06,3.25);
for(let x=-18;x<=18;x+=3)for(const z of [-11,11])if(Math.abs(x)>3)oval(scene,0xff633b,x,0,z,.19,.25,.19);
const sharks=[];
function getShark(id){
 if(!sharks[id]){
  const shark=makeShark(id===3?0:id);
  const jaw=detailShark(shark);
  if(id===1){jaw.scale.set(.72,.8,.7);jaw.position.set(0,-.11,-2.84)}
  if(id===2)jaw.scale.x=1.48;
  if(id===3){
   shark.traverse(m=>{
    if(m.material?.isMeshPhysicalMaterial){
     m.material.color.set(0x80baff);m.material.clearcoat=.96;
    }
   });
  }
  scene.add(shark);sharks[id]={shark,jaw};
 }
 return sharks[id];
}
const colors=[0xff4d25,0xffbf24,0x24c294,0xa476ff,0x0694e8];
function buildBoat(color,i,model){
 const boat=new T.Group(),person=new T.Group();
 scene.add(boat,person);
 const wheel=speedboat(boat,color,box,oval,model);
 const skin=[0xd18c5d,0x743e27,0xffc995][i%3];
 oval(person,0xff7321,0,.4,0,.39,.44,.23);
 box(person,navy,0,.42,0,.79,.085,.44);
 oval(person,skin,0,.99,-.05,.255,.31,.25);
 oval(person,navy,0,1.14,-.02,.27,.19,.28);
 const arms=[-1,1].map(s=>oval(person,skin,s*.39,.5,-.24,.106,.12,.36));
 return {boat,person,arms,wheel};
}
const boats=colors.map(()=>[]);
function getBoat(i,model){
 return boats[i][model]??=buildBoat(colors[i],i,model);
}
function hideModels(){
 for(const item of sharks)if(item)item.shark.visible=false;
 for(const group of boats)for(const item of group)if(item)item.boat.visible=item.person.visible=false;
}
function scaleShark(shark,id){
 if(id===3)shark.scale.set(.69,.76,1.05);
 else shark.scale.setScalar(1);
}
const crates=Array.from({length:4},()=>{
 const group=new T.Group();scene.add(group);
 box(group,0x0ab469,0,.23,0,1.28,1.08,1.28);
 for(const a of [0,1])box(group,white,0,.79,0,a?.28:.95,.05,a?.95:.28);
 for(const s of [-1,1]){
  for(const a of [0,1]){
   box(group,white,0,.24,s*.645,a?.2:.78,a?.78:.2,.015);
   box(group,white,s*.645,.24,0,.015,a?.78:.2,a?.2:.78);
  }
 }
 return group;
});
const wakes=Array.from({length:6},()=>Array.from({length:8},()=>oval(scene,0xa0faff,0,0,0,.1,.06,.18)));
function tag(text,x,y,fill='#082842ee',ink='white',size=16){
 hud.font='900 '+size+'px system-ui';hud.textAlign='center';
 const w=hud.measureText(text).width+22;
 hud.fillStyle=fill;hud.beginPath();hud.roundRect(x-w/2,y-size*.85,w,size+13,8);hud.fill();
 hud.fillStyle=ink;hud.fillText(text,x,y+size*.33);
}
const labels=[];
function at(text,x,y,z,bg,ink){
 const v=new T.Vector3(x,y,z).project(camera);
 if(v.z>1||v.z< -1||Math.abs(v.x)>.96||Math.abs(v.y)>.78)return;
 const left=(1+v.x)*550,top=(1-v.y)*325;
 if(left>875&&top<220)return;
 if(labels.some(([a,b])=>Math.abs(a-left)<134&&Math.abs(b-top)<37))return;
 labels.push([left,top]);tag(text,left,top,bg,ink);
}
export function draw(g,seat,t,preview=false,heading=0,turn=0){
 const time=t/1000,me=g.actors.find(p=>p.seat===seat),hunter=me===g.actors[0],open=g.time>=OPEN;
 hideModels();
 const {shark,jaw}=getShark(g.actors[0].model);
 shark.visible=true;
 const fp=!preview&&me.state==='active';
 camera=fp?eyes:overview;
 if(fp){
  const bob=Math.sin(time*3+g.actors.indexOf(me))*.12;
  const offset=hunter ? [-2.65,-2.18,-2.71,-2.84][me.model] : me.hp ? .72 : 0;
  eyes.position.set(me.x+Math.sin(heading)*offset,(hunter ? [.696,.59,.73,.59][me.model] : me.hp ? 1.85 : .42)+bob,me.z+Math.cos(heading)*offset);
  eyes.rotation.set(hunter ? -.16 : me.hp ? -.17 : -.05,heading,-turn*.024,'YXZ');
  eyes.updateMatrixWorld();
 }
 labels.length=0;
 hud.clearRect(0,0,1100,650);
 sea.material.uniforms.time.value=time;
 gate.material.color.set(open?0x27fc94:0xffa629);
 g.crates.forEach((q,i)=>{
  crates[i].visible=!q.cool;crates[i].position.set(q.x,.2*Math.sin(time*3+i),q.z);crates[i].rotation.y=.4;
 });
 if(!preview)at(open?'RESCUE HERE':'DOCK IN '+Math.ceil(OPEN-g.time)+'s',0,1,-10,open?'#016f53':'#824018');
 g.actors.forEach((p,i)=>{
  const live=p.state==='active',yaw=p.yaw,bob=Math.sin(time*3+i)*.12;
  if(!i){
   jaw.rotation.x=p.bite>.42?-.58:-.09;
   shark.position.set(preview?10:p.x,p.bite>.56&&!(fp&&hunter)?.56+bob:-.18+bob,preview?0:p.z);
   scaleShark(shark,p.model);if(preview)shark.scale.multiplyScalar(1.85);
   shark.rotation.y=preview?.93:fp&&hunter?heading:yaw;shark.userData.swim(time,!!p.boost);
  }else{
   const {boat,person,arms,wheel}=getBoat(i-1,p.model);
   const own=fp&&me===p;
   if(!person.userData.botHead){
    const hat=botAvatar(i+9,null,true);hat.scale.setScalar(.91);hat.rotation.y=Math.PI;hat.position.y=-.78
    person.add(hat);person.userData.botHead=hat
   }
   person.userData.botHead.visible=p.seat<0
   person.children[2].visible=person.children[3].visible=p.seat>=0
   wheel.rotation.z=own?-turn*.8:0;
   boat.visible=live&&!!(p.hp||p.sink&&!own);person.visible=live&&!own;
   boat.position.set(p.x,bob-(p.sink?1.5-p.sink:0),p.z);
   boat.rotation.set(p.sink?1.5-p.sink:0,own?heading:yaw,p.hp===1&&!own?.19:0,'YXZ');
   person.position.set(p.x,bob+(p.hp?.65:-.46),p.z);
   person.rotation.y=yaw;
   arms.forEach((arm,j)=>arm.rotation.y=p.hp?0:Math.sin(time*9+j*3)*1.3);
  }
  wakes[i].forEach((dot,j)=>{
   dot.visible=live&&!preview;
   const k=(j/8+time*.82)%1,d=(i?1.55:3.6)+k*(p.boost?4:1.8),s=(j%2?1:-1)*(.5+k*.87);
   dot.position.set(p.x+Math.sin(yaw)*d+Math.cos(yaw)*s,.035,p.z+Math.cos(yaw)*d-Math.sin(yaw)*s);
   dot.scale.setScalar(.17*(1-k)+.04);
  });
  if(live&&!preview&&(!fp||p!==me)){
   const name=p===me?playerName:p.name;
   at(name+(i?p.hp?'  '+'♥'.repeat(p.hp):' • SWIM':''),p.x,i?2.7:3,p.z,p===me?'#ffdf52':p.shield?'#217bbc':'#062536dd',p===me?'#12213c':'white');
  }
 });
 renderer.render(scene,camera);
 if(preview)return;
 tag(Math.ceil(DURATION-g.time)+'s',550,24,'#082a40','white',23);
 tag('RESCUED   '+g.saved+' / 3',179,28,'#053e4c','#6dffd3',20);
 tag('CAUGHT   '+g.lost+' / 3',918,28,'#462337','#ffa486',20);

 if(fp){
  hud.save();hud.translate(990,137);hud.fillStyle='#042839d9';hud.fillRect(-98,-61,196,122);
  hud.strokeStyle='#ffffff99';hud.strokeRect(-98,-61,196,122);
  function ping(p,color,r){hud.fillStyle=color;hud.beginPath();hud.arc(p.x*4.7,p.z*5,r,0,7);hud.fill()}
  ping({x:0,z:-10},open?'#41ff8b':'#ffaa57',7);
  for(const c of g.crates)if(!c.cool)ping(c,'#39ecaa',3);
  g.actors.forEach((p,i)=>{if(p.state==='active'&&p!==me)ping(p,i?'white':'#ff5140',i?4:7)});
  hud.translate(me.x*4.7,me.z*5);hud.rotate(-heading);hud.fillStyle='#ffdf4b';hud.beginPath();hud.moveTo(0,-11);hud.lineTo(7,7);hud.lineTo(-7,7);hud.fill();hud.restore();
  if(!hunter)tag(me.hp?'HULL  '+ '♥'.repeat(me.hp):'SWIMMING',115,86,'#052739dc',me.hp===2?'#5effdb':'#ff9f67');
 }
 const status=me.state!=='active'?(me.state==='saved'?'Rescued!':'Caught!')+' • Watching the crew':hunter?(me.bite?'Bite recharging':'SPACE • Bite nearby boats'):open?'Reach the green dock!':me.hp===2?'Evade the shark':'Find a green repair crate';
 tag(status+'     |     '+(me.cool?'Boost '+me.cool.toFixed(1)+'s':'Boost ready'),550,610,'#06283cec','white',19);
}

// Render a close-up with the same meshes and lighting as the match.
const showroom=new T.PerspectiveCamera(31,2.45,.05,180);
const photos=new Map();
export function portrait(role,id){
 const key=role+':'+id;
 if(photos.has(key))return photos.get(key);
 hideModels();
 for(const m of crates)m.visible=false;
 for(const w of wakes)for(const dot of w)dot.visible=false;
 if(role){
  const {shark,jaw}=getShark(id);
  shark.visible=true;scaleShark(shark,id);shark.position.set(0,1.36,0);
  shark.rotation.y=1.83;jaw.rotation.x=-.28;shark.userData.swim(.4);
 }else{
  const {boat,wheel,person}=getBoat(0,id);person.visible=false;boat.visible=true;wheel.rotation.z=0;
  boat.position.set(0,0,0);boat.rotation.set(0,1.98,0);
 }
 showroom.position.set(0,role?3.55:3.15,role?10.4:id===2?8.3:6.45);showroom.lookAt(0,role?1.68:id===2?1.39:.98,0);
 renderer.setSize(784,320,false);renderer.render(scene,showroom);
 const photo=renderer.domElement.toDataURL('image/jpeg',.94);
 renderer.setSize(1320,780,false);
 photos.set(key,photo);
 return photo;
}
