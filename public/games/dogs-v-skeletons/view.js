import * as T from '../../vendor/three.module.js';
import {dogModel,skeleton,ranger,group,box,ball,cyl,lit,pi} from './models.js';
import {buildWorld,shadow,ring} from './world.js';
import {clamp,dogs} from './rules.js';
import {avatarSlot} from '../../avatar/world-avatar.js?v=playavatar1';
import {readSavedLook} from '../../avatar/catalog.js?v=emotes1';

export function createView(canvas,tags){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const camera=new T.PerspectiveCamera(46,1,.1,130);
 const world=buildWorld(),{scene,camp,arena}=world;
 const {hero,body,blaster}=ranger();
 const avatar=avatarSlot(hero,{scale:.89,pets:false,hide:[body]});avatar.setLook(readSavedLook());
 const dogCache=dogs.map(d=>dogModel(d.index));
 const mascot=dogModel(0),guard=skeleton(0);
 mascot.position.set(-4,.316,-1.12);mascot.rotation.y=.356;
 guard.position.set(4,.316,-1.12);guard.rotation.y=-.312;
 camp.add(mascot,guard);scene.add(hero);
 const foot=shadow(scene,0,0,2.64),paws=shadow(scene,0,0,2.28);
 const actors=new Map(),projectiles=new Map(),effects=[];
 const pool=Array.from({length:6},()=>[]),bolts=[];
 let pet=null,playerShot=0,petShot=0,width=0,height=0;
 const vector=new T.Vector3(),previewScene=new T.Scene(),previewCamera=new T.PerspectiveCamera(33,1,.1,30);
 const stage=group(previewScene);
 cyl(stage,0x262147,0,-.15,0,1.32,.25);cyl(stage,0x42cfc4,0,-.072,0,1.33,.055);
 shadow(stage,0,0,2.3).position.y=.01;
 previewScene.add(new T.HemisphereLight(0xfffcff,0xffd8bf,2));
 const sun=new T.DirectionalLight(0xffedd2,2.55);sun.position.set(3,5,5);previewScene.add(sun);
 const fill=new T.DirectionalLight(0x93eaff,3.5);fill.position.set(-3,5,-2);previewScene.add(fill);
 let preview,displayed;
 function display(el,i,t){
  if(!preview){
   preview=new T.WebGLRenderer({alpha:true,antialias:true});
   preview.setPixelRatio(Math.min(2,devicePixelRatio));el.append(preview.domElement);
  }
  const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
  if(displayed?.index!==i){
   displayed?.removeFromParent();displayed=dogModel(i);displayed.index=i;stage.add(displayed);
  }
  if(preview.w!==w||preview.h!==h){
   preview.w=w;preview.h=h;preview.setSize(w,h,false);
   previewCamera.aspect=w/h;previewCamera.updateProjectionMatrix();
  }
  displayed.rotation.y=-.56+Math.sin(t*.96)*.34;
  displayed.userData.tick(t,false);
  displayed.position.x=i===9 ? .29:0;
  const f=dogs[i].armed?1.09:.86;
  previewCamera.position.set(0,2.06,Math.max(4.7,4.75*h/w)*f);
  previewCamera.lookAt(0,f-.018,0);preview.render(previewScene,previewCamera);
 }
 function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(2600000/(width*height))));
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
 }
 resize();window.addEventListener('resize',resize);
 function select(i){
  pet?.removeFromParent();pet=dogCache[i]||null;
  if(pet)scene.add(pet);
  paws.visible=!!pet;
 }
 function tag(text,color,css=''){
  const el=document.createElement('span');el.className=css;el.style.color=color;el.textContent=text;tags.append(el);return el;
 }
 function wrap(obj,x,y,z,clip=false){
  vector.set(x,y,z).project(camera);
  let left=(1+vector.x)*width/2,top=(1-vector.y)*height/2;
  if(clip){left=clamp(left,39,width-39);top=clamp(top,48,height-8)}
  obj.style.left=left+'px';obj.style.top=top+'px';
 }
 const warn=new T.MeshBasicMaterial({color:0xff2350,transparent:true,opacity:.42,depthWrite:false});
 function actor(n){
  const mesh=pool[n.kind].pop()||skeleton(n.kind);
  const root=group(arena);root.add(mesh);shadow(root,0,0,2.56*n.size);
  const circle=group(root);ring(circle,n.reach,warn,.06,true);
  const outline=ring(circle,n.reach,lit(0xff6477),.069);
  const label=tag(n.name,n.kind===5?'#ff7086':'#fff7d8','hp');
  const bar=document.createElement('i');label.append(bar);
  const entry={root,mesh,label,bar,circle,outline};actors.set(n,entry);return entry;
 }
 function removeActor(n,a){
  a.root.removeFromParent();a.label.remove();
  a.outline.geometry.dispose();pool[n.kind].push(a.mesh);actors.delete(n);
 }
 function floating(at,text,color,y=2.3){
  effects.push({el:tag(text,color),x:at.x,z:at.z,y,life:.76,max:.76});
 }
 const ray=new T.Vector3(),up=new T.Vector3(0,1,0);
 function effect(kind,n,info,b){
  if(kind==='strike'){
   const own=info.from===b.hero,armed=dogs[b.index]?.armed;
   if(own)playerShot=1;else petShot=1;
   if(own||armed){
    const a=info.from,start=new T.Vector3(a.x,own?1.1:.78,a.z);
    const end=new T.Vector3(n.x,n.size*1.2,n.z);
    const shot=box(scene,lit(own?0x7cfaff:0xffd453),0,0,0,.048,start.distanceTo(end),.048);
    shot.position.lerpVectors(start,end,.5);shot.quaternion.setFromUnitVectors(up,ray.subVectors(end,start).normalize());
    effects.push({obj:shot,life:.072,max:.072});
   }
   if(own&&n.hp>0)floating(n,'−'+Number(info.damage.toFixed(1)),'#ffefa9',1.54*n.size);
  }
  if(kind==='kill')floating(n,'+$'+n.reward,'#ffdc3b');
  if(kind==='hurt')floating(n,'−'+info,'#ff7384');
  if(kind==='kill'||kind==='strike'||kind==='dash'||kind==='spawn'){
   const kill=kind==='kill';
   for(let j=0;j<(kill?14:4);j++){
    const c=kill?j%2?0xffda41:0xfff0ca:kind==='spawn'?0xfa7cff:0x79fbff;
    const bit=box(scene,lit(c),n.x,.87,n.z,.089,kill ? .252:.1,.086);
    const life=kill ? .51:.219;
    effects.push({obj:bit,v:[Math.random()*7-3.5,Math.random()*6,Math.random()*7-3.5],life,max:life});
   }
  }
 }
 function clear(){
  for(const [n,a] of actors)removeActor(n,a);
  for(const obj of projectiles.values()){obj.removeFromParent();bolts.push(obj)}
  projectiles.clear();
  for(const e of effects){e.el?.remove();e.obj?.removeFromParent()}
  effects.length=0;
 }
 function draw(t,dt,player,b){
  if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize();
  world.tick(t);camp.visible=!b;arena.visible=!!b;
  const p=b?b.hero:player;
  const aspect=camera.aspect;
  if(!b){
   const far=Math.max(0,16.4/aspect-14);
   camera.position.set(p.x*.14,3.26+far*.165,11.51+far);
   camera.lookAt(0,1.43,-2.4);
   scene.fog.density=.026/(1+far*.046);
   mascot.userData.tick(t,false);guard.userData.tick(t,{step:0});
   guard.rotation.y=-.31+.24*Math.sin(t*1.52);
   if(pet){
    pet.position.set(p.x+(p.x>4?-1.34:1.34),0,p.z+.12);
    pet.rotation.y=p.angle;pet.userData.tick(t,p.running);
   }
  }else{
   const dist=clamp(19/aspect,15.45,25),tilt=aspect<1 ? .705:.852;
   camera.position.set(p.x*.45,dist*.77+1,dist*tilt+p.z*.43);
   camera.lookAt(p.x*.45,0,p.z*.43);
   if(pet){
    pet.position.set(b.pet.x,0,b.pet.z);pet.rotation.y=b.pet.angle;
    pet.userData.tick(t,b.pet.running,petShot);
   }
  }
  if(b)scene.fog.density=.015;
  camera.updateMatrixWorld();
  hero.position.set(p.x,0,p.z);hero.rotation.y=p.angle;
  hero.visible=!b||p.inv<=0||Math.floor(t*20)%3!==0;
  hero.userData.tick(t,p.running,playerShot);
  avatar.animate(t,p.running);
  if(avatar.equipped){
   for(const arm of avatar.equipped.userData.arms)arm.rotation.x=-1.14+playerShot*.16;
   blaster.position.y=1.18;
  }
  foot.position.set(p.x,.04,p.z);
  if(pet)paws.position.set(pet.position.x,.04,pet.position.z);
  playerShot=Math.max(0,playerShot-dt*8);petShot=Math.max(0,petShot-dt*10);
  if(b){
   for(const [n,a] of actors)if(!b.foes.includes(n))removeActor(n,a);
   for(const n of b.foes){
    const a=actors.get(n)||actor(n);
    a.root.position.set(n.x,0,n.z);a.mesh.rotation.y=n.angle;a.mesh.userData.tick(t,n);
    a.circle.visible=n.wind>0&&n.kind!==2;a.bar.style.transform='scaleX('+n.hp/n.max+')';
    wrap(a.label,n.x,n.size*2.35,n.z,true);
   }
   for(const [s,obj] of projectiles)if(!b.shots.includes(s)){obj.removeFromParent();projectiles.delete(s);bolts.push(obj)}
   for(const s of b.shots){
    if(!projectiles.has(s)){
     const bolt=bolts.pop()||ball(arena,lit(0xb0ff38),0,0,0,.23,.23,.23);
     arena.add(bolt);projectiles.set(s,bolt);
    }
    projectiles.get(s).position.set(s.x,.86,s.z);
   }
  }
  for(let i=effects.length-1;i>=0;i--){
   const e=effects[i];e.life-=dt;
   if(e.life<=0){e.el?.remove();e.obj?.removeFromParent();effects.splice(i,1);continue}
   if(e.el){wrap(e.el,e.x,e.y+1.48*(1-e.life/e.max),e.z);e.el.style.opacity=Math.min(1,e.life*3)}
   if(e.v){
    const m=e.obj;m.position.x+=dt*e.v[0];m.position.y+=dt*e.v[1];m.position.z+=dt*e.v[2];
    m.rotation.x+=dt*10;m.rotation.z+=dt*7;e.v[1]-=dt*19;
   }
  }
  renderer.render(scene,camera);
 }
 function clicked(x,y){
  const hit=new T.Raycaster();hit.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera);
  const v=hit.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),2.4),new T.Vector3());
  return v&&v.y>-.7&&v.y<5.8&&Math.abs(v.x)>1&&Math.abs(v.x)<7?(v.x<0?'shop':'fight'):null;
 }
 return {select,display,clear,draw,effect,clicked};
}
