import * as T from '../../vendor/three.module.js';
import {park,pen,move,count} from './park.js?v=walk1';

export function createTour(canvas,visit,modelFor,pose){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.1,165);
 scene.background=new T.Color(0xabe6ff);scene.fog=new T.Fog(0xbde5df,22,70);
 scene.add(new T.HemisphereLight(0xfffae9,0xa7ae78,2.1));
 const sun=new T.DirectionalLight(0xffefcf,2);sun.position.set(-14,22,8);scene.add(sun);
 const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(),disk=new T.CylinderGeometry(1,1,1,48),batches=new Map();
 function shape(geo,color,x,y,z,w,h,d,angle=0){
  if(!batches.has(geo))batches.set(geo,[]);
  const dummy=new T.Object3D();dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=angle;dummy.updateMatrix();
  batches.get(geo).push([dummy.matrix,new T.Color(color)]);
 }
 const box=(...args)=>shape(cube,...args);
 box(0x4bb8cb,0,-1,-48,350,1,350);
 box(0x93bb59,0,-.26,-48,54,.5,128);
 box(0xf3ce8d,0,0,-48,5,.04,124);
 for(let j=0;j<6;j++)box(0xf3ce8d,0,0,12-j*24,50,.04,5);
 for(const x of [-24,24])box(0xf3ce8d,x,0,-48,4,.04,124);
 const decor=[],shadows=[];
 park.forEach((d,i)=>{
  const {x,z}=pen(i),side=Math.sign(x);
  shape(disk,[0x80af42,0xaabe6b,0x92c75b,0xb7b362,0x69bb85][i%5],x,.01,z,9,.08,9);
  for(let j=0;j<24;j++){
   const a=j*Math.PI/12,b=a+Math.PI/24;
   box(0x71452f,x+9*Math.cos(a),.64,z+9*Math.sin(a),.17,1.34,.17);
   for(const y of [.45,1.05])box(0xbc7742,x+8.93*Math.cos(b),y,z+8.93*Math.sin(b),.13,.14,2.4,-b);
   shape(rock,j%3?0x458d40:0xe7ad37,x+8*Math.cos(a),.18,z+8*Math.sin(a),.46,.25,.39);
  }
  const items=[];
  for(const [geo,c,dx,y,dz,w,h,l] of [[disk,0x5bc2db,-4,.06,4,2,.04,1.5],[rock,0x798985,4,.4,-4,2,1.5,1.5],[cube,0xdc653b,0,3.1,-6,5,.25,3],[cube,0x754229,-2,1.55,-6,.22,3.1,.22],[cube,0x754229,2,1.55,-6,.22,3.1,.22]]){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c}));m.position.set(x+dx,y,z+dz);m.scale.set(w,h,l);scene.add(m);items.push(m);
  }
  decor.push(items);
  const shade=new T.Mesh(disk,new T.MeshBasicMaterial({color:0x394a27,transparent:true,opacity:.32}));
  shade.position.set(x,.08,z);shade.scale.set(1.3,.01,3.6);scene.add(shade);shadows.push(shade);
  const label=document.createElement('canvas');label.width=512;label.height=104;
  const ctx=label.getContext('2d');ctx.fillStyle='#133d33';ctx.fillRect(0,0,512,104);ctx.fillStyle='#ffcf65';ctx.font='bold 26px system-ui';ctx.textAlign='center';
  ctx.fillText((i+1)+'  /  '+d.zone.toUpperCase(),256,34);ctx.fillStyle='white';ctx.font='bold 40px system-ui';ctx.fillText(d.name,256,82,488);
  const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Sprite(new T.SpriteMaterial({map:tex}));sign.position.set(x-side*5,5,z+2);sign.scale.set(4.8,.98,1);scene.add(sign);
  for(const dz of [-8,0,8]){
   box(0x875734,side*21.7,2.8,z+dz,.47,5.6,.47);
   for(let k=0;k<6;k++)shape(rock,k%2?0x39874c:0x67ad40,side*21.7+Math.sin(k)*1.3,5.5,z+dz+Math.cos(k)*1.3,2,.4,.65,-k+1.57);
   shape(rock,0x438d71,side*49,0,z+dz,13,10+6*Math.sin(i+dz),12);
  }
 });
 for(const [geo,items] of batches){
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),items.length);
  items.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color)});scene.add(mesh);
 }
 const p={x:0,z:10,yaw:0},keys=new Set(),map=document.querySelector('#map'),ctx=map.getContext('2d'),stick=document.querySelector('#stick'),button=document.querySelector('#visit');
 let g,nearest=0,last=0,drag=null,pitch=0,x=0,y=0,active=false,placed=false;
 button.onclick=()=>visit(nearest);
 function reset(){keys.clear();drag=null;x=y=0;stick.firstElementChild.style.transform=''}
 window.addEventListener('blur',reset);
 window.addEventListener('keydown',e=>{
  if(!active)return;
  if(['KeyE','Escape'].includes(e.code)&&!e.repeat){visit(e.code==='KeyE'?nearest:undefined);return}
  if(e.code.startsWith('Arrow'))e.preventDefault();keys.add(e.code);
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 function steer(e){
  const r=stick.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,len=Math.max(Math.hypot(a,b),r.width*.3);
  x=a/len;y=-b/len;stick.firstElementChild.style.transform='translate('+x*r.width*.28+'px,'+-y*r.width*.28+'px)';
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};
 stick.onlostpointercapture=()=>{x=y=0;stick.firstElementChild.style.transform=''};
 function look(e){
  if(drag){p.yaw+=(e.clientX-drag.x)*.006;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.005,-.75,.75)}
  drag={x:e.clientX,y:e.clientY};
 }
  const mx=x=>78+x*2.55,my=z=>162+(z+48)*2.55;
 const visitors=new Map();
 let room,host,spawned=false,build;
 function friends(data,id){
  room=data;host=id;
  if(!build)build=import('../../avatar/models.js?v=gameemotes1').then(m=>m.buildAvatar);
  for(const a of data.match.actors){
   if(a.id===data.seat||visitors.has(a.id))continue;
   const player=data.players[a.id],group=new T.Group();
   const label=document.createElement('canvas');label.width=400;label.height=70;
   const c=label.getContext('2d');c.fillStyle='#113e37';c.fillRect(0,0,400,70);c.font='bold 42px system-ui';
   c.textAlign='center';c.fillStyle='white';c.fillText(player.name,200,50,380);
   const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
   const sign=new T.Sprite(new T.SpriteMaterial({map:tex}));sign.position.y=2.64;sign.scale.set(2.1,.37,1);
   group.userData.tag=sign;group.add(sign);scene.add(group);group.visible=false;visitors.set(a.id,group);
   build.then(make=>{const avatar=make(player.config?.look,{pets:false});group.add(avatar);group.userData.avatar=avatar});
  }
 }
 function drawFriends(t,dt){
  if(!room)return;
  for(const a of room.match.actors){
   const group=visitors.get(a.id);
   if(!group)continue;
   if(!a.online||!a.walking||a.host!==host){group.visible=false;continue}
   const pos=group.position,dist=Math.hypot(a.x-pos.x,a.z-pos.z);
   const k=group.visible&&dist<5?1-Math.exp(-15*dt):1;
   pos.x+=(a.x-pos.x)*k;pos.z+=(a.z-pos.z)*k;
   const distance=Math.hypot(pos.x-p.x,pos.z-p.z);
   group.visible=distance>.55;
   const scale=Math.min(1,Math.max(.25,distance/5.5));
   group.userData.tag.scale.set(2.1*scale,.37*scale,1);
   const avatar=group.userData.avatar;
   if(avatar){avatar.rotation.y=Math.PI-a.yaw;avatar.userData.animate(t,dist>.05)}
   ctx.fillStyle='#ff7859';ctx.beginPath();ctx.arc(mx(pos.x),my(pos.z),8,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
  }
 }
 function start(index,state,seat){
  g=state;active=true;reset();last=0;
  if(seat!==undefined&&!spawned){
   p.x=[-1.6,1.6,-1.6,1.6][seat];p.z=seat<2?10:7;
   p.yaw=Math.atan2(-p.x,1);pitch=0;spawned=true;placed=true;
  }
  if(!placed){p.z=pen(index).z+10;p.yaw=(index%2?1:-1)*.72;placed=true}
  decor.forEach((items,i)=>items.forEach((m,k)=>m.visible=g.levels[i]>Math.min(k,2)+1));
 }
 function draw(ms){
  const t=ms/1000,dt=Math.min(.08,t-(last||t));last=t;
  p.yaw+=(keys.has('ArrowRight')-keys.has('ArrowLeft'))*dt*2;
  move(p,x+keys.has('KeyD')-keys.has('KeyA'),y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),dt);
  camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();
  camera.position.set(p.x,2.05,p.z);camera.rotation.set(pitch,-p.yaw,0,'YXZ');
  let best=Infinity;
  ctx.fillStyle='#123c33';ctx.fillRect(0,0,156,324);

  park.forEach((d,i)=>{
   const {x,z}=pen(i),dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz),score=dist-6*(dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw))/dist;
   if(score<best){best=score;nearest=i}
   const ahead=dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw);
   const across=Math.abs(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw));
   const visible=g.levels[i]>0&&dist<37&&ahead>-7&&across<8+Math.max(0,ahead)*camera.aspect*.7;
   shadows[i].visible=visible;
   if(visible){
    const model=modelFor(i);
    if(model.parent!==scene)scene.add(model);
    model.visible=true;pose(i,t,x,z,i%2?-1:1);
   }
   ctx.beginPath();ctx.arc(mx(x),my(z),21,0,Math.PI*2);ctx.fillStyle=g.levels[i]?'#97dc87':i===count(g)?'#ffcd56':'#52776d';ctx.fill();
   ctx.fillStyle='#123c33';ctx.font='bold 21px system-ui';ctx.textAlign='center';ctx.fillText(i+1,mx(x),my(z)+7);
  });
  drawFriends(t,dt);
  ctx.save();ctx.translate(mx(p.x),my(p.z));ctx.rotate(p.yaw);ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,9);ctx.lineTo(0,5);ctx.lineTo(-9,9);ctx.fill();ctx.restore();
  const title=(nearest+1)+' · '+park[nearest].name+(g.levels[nearest]?' ↗':nearest===count(g)?' · Dig':' · Locked');
  if(button.textContent!==title)button.textContent=title;
  return [scene,camera];
 }
 return {start,draw,look,friends,position:()=>({...p}),release:()=>drag=null,stop(){active=false;reset()}};
}
