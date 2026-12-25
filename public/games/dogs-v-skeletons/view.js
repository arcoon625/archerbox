import * as T from '../../vendor/three.module.js';
import {dogModel,skeleton,group,box,ball,cyl,lit,pi} from './models.js?v=pack2';
import {buildWorld,shadow,ring} from './world.js?v=pack2';
import {clamp,dogs} from './rules.js?v=pack2';
import {makePlayer} from './player.js?v=pack2';

export function createView(canvas,tags){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const camera=new T.PerspectiveCamera(46,1,.1,130);
 const world=buildWorld(),{scene,camp,arena}=world;
 const {hero,animate}=makePlayer();
 const quality=window.archerGameSettings||{};
 if(!quality.performance&&quality.graphics!=='low'){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  world.enableShadows();
 }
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
   const own=info.from===b.hero,shooter=info.remote?!info.pet:own,armed=dogs[info.dog??b.index]?.armed;
   if(info.remote){
    const friend=buddies.get(n.seat);
    if(friend)friend[info.pet?'bite':'shot']=1;
   }else if(own)playerShot=1;else petShot=1;
   if(shooter||armed){
    const a=info.from,start=new T.Vector3(a.x,shooter?1.1:.78,a.z);
    const end=new T.Vector3(n.x,n.size*1.2,n.z);
    const shot=box(scene,lit(own?0x7cfaff:0xffd453),0,0,0,.048,start.distanceTo(end),.048);
    shot.position.lerpVectors(start,end,.5);shot.quaternion.setFromUnitVectors(up,ray.subVectors(end,start).normalize());
    effects.push({obj:shot,life:.077,max:.077});
    const flare=ball(scene,lit(0xffef99),end.x,end.y,end.z,.23,.23,.23);
    effects.push({obj:flare,life:.069,max:.069});
   }
   if(own&&n.hp>0)floating(n,'−'+Number(info.damage.toFixed(1)),'#ffefa9',1.54*n.size);
  }
  if(kind==='kill')floating(n,'+$'+n.reward,'#ffdc3b');
  if(kind==='revive')floating(n,'+55 HP','#76ffc9');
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
 const buddies=new Map(),colors=[0x44fff0,0xffc647,0xea8dff,0x99fa65];
 function drawTeam(team,b,t,dt){
  for(const a of team){
   const p=a.hero,down=b&&p.hp===0;
   let obj=buddies.get(a.seat);
   if(!obj){
    const root=group(scene);
    const label=tag('',a.you?'#fff':'#'+colors[a.seat].toString(16),'mate');
    const mark=ring(root,.71,lit(colors[a.seat]),.057);
    const rescue=ring(root,2,lit(0xffca44),.066);
    const actor=a.you?null:makePlayer(a.config.look);
    if(actor){root.add(actor.hero);shadow(root,0,0,2.49)}
    obj={root,label,mark,rescue,actor,shot:0,bite:0,selected:-1};
    buddies.set(a.seat,obj);
   }
   const {root,label,mark,rescue,actor}=obj;
   root.visible=a.you||a.online;
   label.hidden=!root.visible||a.you&&!down;
   if(!root.visible)continue;
   root.position.set(p.x,0,p.z);mark.visible=!down;rescue.visible=!!down;
   rescue.scale.setScalar(1.94+.06*Math.cos(t*6));
   if(!label.hidden){
    label.classList.toggle('down',!!down);
    const message=(a.you?'You':a.name)+(down?' ✚ '+Math.round(p.revive*50)+'%':b?' ♥ '+p.hp:a.ready?' ✓':'');
    if(label.textContent!==message)label.textContent=message;
    wrap(label,p.x,down?1.42:2.61,p.z,true);
   }
   if(!actor)continue;
   actor.hero.rotation.set(0,p.angle,down?1.37:0,'YXZ');
   actor.hero.position.y=down ? .27:0;
   actor.animate(t,p.running&&!down,obj.shot);
   if(obj.selected!==a.dog){
    obj.pet?.removeFromParent();obj.pet=a.dog<0?null:dogModel(a.dog);
    if(obj.pet){root.add(obj.pet);shadow(obj.pet,0,0,1.97)}
    obj.selected=a.dog;
   }
   if(obj.pet){
    obj.pet.position.set(a.pet.x-p.x,0,a.pet.z-p.z);
    obj.pet.rotation.y=a.pet.angle;obj.pet.userData.tick(t,a.pet.running&&!down,obj.bite);
   }
   obj.shot=Math.max(0,obj.shot-dt*8);obj.bite=Math.max(0,obj.bite-dt*10);
  }
 }
 function draw(t,dt,player,b,team=[]){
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
   const dist=clamp(19/aspect,team.length?17.15:15.45,25),tilt=aspect<1 ? .705:.852;
   const follow=team.length&&aspect>1.35 ? .21:.45;
   camera.position.set(p.x*follow,dist*.77+1,dist*tilt+p.z*follow);
   camera.lookAt(p.x*follow,0,p.z*follow);
   if(pet){
    pet.position.set(b.pet.x,0,b.pet.z);pet.rotation.y=b.pet.angle;
    pet.userData.tick(t,b.pet.running,petShot);
   }
  }
  if(b)scene.fog.density=.015;
  camera.updateMatrixWorld();
  const down=!!b&&p.hp===0;
  hero.position.set(p.x,down ? .27:0,p.z);hero.rotation.set(0,p.angle,down?1.37:0,'YXZ');
  drawTeam(team,b,t,dt);
  hero.visible=!b||p.inv<=0||Math.floor(t*20)%3!==0;
  animate(t,p.running&&!down,playerShot);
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
