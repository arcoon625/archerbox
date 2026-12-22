import {tag} from '../../avatar/bot.js'
import * as T from '../../vendor/three.module.js';
import {avatarSlot} from '../../avatar/world-avatar.js?v=playavatar1';
import {makeCrowd} from './crowd.js?v=tagcrowd1';
import {STATIONS} from './lobby-field.js?v=tagfriends1';
import {FIELD} from './rules.js?v=tagfriends1';

const material=(color,roughness=.82)=>new T.MeshStandardMaterial({color,roughness});
const paint=color=>new T.MeshBasicMaterial({color});
const BOX=new T.BoxGeometry(1,1,1);
const BALL=new T.SphereGeometry(1,14,10);
const CYLINDER=new T.CylinderGeometry(1,1,1,12);
function shape(parent,geometry,mat,x,y,z,w,h,d){
 const mesh=new T.Mesh(geometry,mat);
 mesh.position.set(x,y,z);
 mesh.scale.set(w,h,d);
 parent.add(mesh);
 return mesh;
}
const box=(p,m,x,y,z,w,h,d)=>shape(p,BOX,m,x,y,z,w,h,d);
const ball=(p,m,x,y,z,w,h,d)=>shape(p,BALL,m,x,y,z,w,h,d);
const cylinder=(p,m,x,y,z,w,h,d)=>shape(p,CYLINDER,m,x,y,z,w,h,d);

function marking(parent,text,x,y,z,w,h,color,flat=false,flipped=false){
 const canvas=document.createElement('canvas');
 canvas.width=1024;canvas.height=256;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle=color;
 ctx.font='900 112px Arial, sans-serif';
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 ctx.fillText(text,512,133);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}));
 mesh.position.set(x,y,z);
 if(flat){mesh.rotation.x=-Math.PI/2;mesh.rotation.z=flipped?Math.PI:0;}
 else if(flipped)mesh.rotation.y=Math.PI;
 parent.add(mesh);
 return mesh;
}

function turfTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#c9d7cc';ctx.fillRect(0,0,128,128);
 let seed=869;
 for(let i=0;i<3400;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const x=seed%128,y=(seed>>>11)%128;
  ctx.fillStyle=i%2?'#68797038':'#f8ffef5e';
  ctx.fillRect(x,y,1,2);
 }
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.repeat.set(5,1);
 texture.anisotropy=4;
 return texture;
}

function makeField(root){
 const texture=turfTexture();
 const field=new T.Group();
 root.add(field);
 box(field,material(0x181e36),0,-.22,0,53,.35,73);
 box(field,material(0x29404d),0,-.09,0,40,.16,63.4);
 const grass=[0x26754d,0x2c8151].map(color=>new T.MeshStandardMaterial({map:texture,color,roughness:1}));
 for(let i=0;i<10;i++)box(field,grass[i%2],0,-.05,-20.7+i*4.6,34,.1,4.6);
 const white=paint(0xd9e9d9),soft=paint(0x85ab93);
 const activeZones=[];
 for(const side of [-1,1]){
  const zoneMaterial=material(0x215e81);
  box(field,zoneMaterial,0,-.045,side*26.03,34,.09,6.06);
  activeZones.push(zoneMaterial);
  for(const x of [-11,11])marking(field,'SAFE',x,.026,side*25.75,10,3,'#e3ffef',true,side===1);
  box(field,white,0,.014,side*FIELD.line,34,.012,.14);
  box(field,white,0,.014,side*FIELD.end,34,.012,.14);
  for(let i=-3;i<=3;i++)box(field,white,i*4.3,.015,side*26.7,1.15,.012,.08);
  for(const x of [-17.33,17.33]){
   cylinder(field,material(0x2e3e54),x,.13,side*23,.33,.25,.33);
   cylinder(field,paint(0xc1fff1),x,.78,side*23,.12,1.42,.12);
  }
 }
 for(const x of [-17,17])box(field,white,x,.014,0,.1,.012,58);
 for(const z of [-18,-12,-6,6,12,18]){
  for(const x of [-15.8,-7,0,7,15.8])box(field,soft,x,.014,z,1.28,.012,.07);
 }
 const ring=new T.Mesh(new T.RingGeometry(3.7,3.77,64),new T.MeshBasicMaterial({color:0xc7e8cf,side:T.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.026;field.add(ring);
 marking(field,'↗',0,.031,0,8,5,'#d7f5d7',true);
 return activeZones;
}

function makeStands(root){
 const sections=[];
 const steel=material(0x24344a),rail=material(0x526b82,.45),trim=paint(0x62d7c1);
 const seats=[0x2c5367,0x37556c,0x4a6681,0x436071].map(color=>material(color));
 for(const side of [-1,1]){
  box(root,steel,side*19.05,.45,0,1.6,.9,61);
  box(root,rail,side*18.7,1.09,0,.1,.095,60.7);
  box(root,trim,side*18.72,.61,0,.04,.045,60.6);
  for(let i=0;i<11;i++)box(root,rail,side*18.7,1.03,i*6-30,.09,.96,.1);
  for(let tier=0;tier<5;tier++){
   const x=side*(20.8+tier*1.55),y=.55+tier*.73;
   box(root,steel,x,y-.28,0,1.53,.5,61);
   for(let section=-2;section<=2;section++){
    const z=section*11.6;
    const seat=seats[(section+6+tier)%seats.length];
    box(root,seat,x+side*.14,y+.29,z,.64,.13,9.6);
    for(const zOffset of [-4.35,0,4.35])box(root,rail,x+side*.15,y+.105,z+zOffset,.35,.30,.09);
    sections.push({side,x,y:y-.03,z,firstRow:tier===0});
   }
  }
  for(const z of [-24,0,24]){
   const towerX=side*23.7;
   box(root,steel,towerX,4.5,z,.26,9,.26);
   box(root,rail,towerX,8.95,z,.44,.66,3.7);
   for(let i=-2;i<=2;i++)box(root,paint(0xfff2d1),towerX-side*.26,8.95,z+i*.65,.1,.44,.44);
  }
 }
 const support=material(0x17233a);
 for(const side of [-1,1]){
  box(root,support,0,1.35,side*33.7,41,2.7,3.4);
  box(root,rail,0,2.72,side*32.75,39,.12,.2);
  box(root,support,0,4.2,side*34,23.8,3.4,.5);
  box(root,paint(0x23384d),0,4.2,side*33.7,23.2,2.94,.09);
  box(root,trim,0,5.65,side*33.6,23.2,.056,.08);
  marking(root,'BREAKAWAY TAG',0,4.22,side*33.61,23,4,'#eeffe7',false,side===1);
 }
 const mountain=new T.ConeGeometry(1,1,5);
 for(let i=0;i<22;i++){
  const turn=i/22*Math.PI*2,m=material(i%2?0x293c5e:0x364c66);
  const peak=shape(root,mountain,m,Math.cos(turn)*73,2,Math.sin(turn)*73,13+i%3*4,10+i%5*3,13+i%3*3);
  peak.rotation.y=i;
 }
 const crowd=makeCrowd(sections);
 root.add(crowd.root);
 return crowd;
}

function makeLobbyProps(parent){
 const root=new T.Group();root.visible=false;parent.add(root);
 const [shop,chests,play]=STATIONS;
 const frame=material(0x253944,.53),counter=material(0x2a5553,.63),bolt=material(0xb1cbd2,.37);
 const booster=paint(0xb8f088),glow=paint(0x87eee1);

 function platform(station,width,depth,trim){
  box(root,frame,station.x,.1,station.z,width,.2,depth);
  box(root,trim,station.x,.13,station.z-depth/2,width,.068,.07);
 }
 function sign(station,text,y,width){
  box(root,frame,station.x,y,station.z,width,.61,.15);
  box(root,booster,station.x,y+.31,station.z,width,.045,.17);
  marking(root,text,station.x,y,station.z-.081,width,.77,'#ecffd1',false,true);
 }
 function approach(station,color){
  const stripe=new T.Mesh(new T.RingGeometry(.74,.85,38),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  stripe.rotation.x=-Math.PI/2;stripe.position.set(station.x,.021,station.z-2.1);
  root.add(stripe);
 }
 platform(shop,4.2,1.9,glow);approach(shop,0x80e7db);
 box(root,counter,shop.x,.71,shop.z-.12,3.94,1.02,1.38);
 box(root,frame,shop.x,1.23,shop.z-.17,4.1,.16,1.63);
 box(root,glow,shop.x,.94,shop.z-.83,3.75,.045,.036);
 for(const side of [-1,1]){
  box(root,frame,shop.x+side*1.94,1.58,shop.z+.63,.16,2.78,.18);
  box(root,bolt,shop.x+side*1.69,.81,shop.z-.85,.12,.77,.053);
 }
 box(root,counter,shop.x,2.87,shop.z,4.12,.19,1.86);
 sign(shop,shop.title.toUpperCase(),3.17,4.58);
 const terminal=box(root,bolt,shop.x+.98,1.46,shop.z-.28,.54,.34,.14);
 terminal.rotation.x=-.25;
 const display=box(root,glow,shop.x+.98,1.46,shop.z-.37,.43,.23,.051);
 display.rotation.x=terminal.rotation.x;
 for(let i=0;i<3;i++){
  const gear=box(root,[booster,glow,bolt][i],shop.x-1.24+i*.55,1.49,shop.z,.23,.42,.23);
  gear.rotation.z=.25;gear.rotation.y=.55;
 }

 platform(chests,4.75,1.7,bolt);approach(chests,0xffd784);
 box(root,frame,chests.x,.43,chests.z,4.66,.62,1.46);
 for(const dx of [-2.14,2.14])box(root,frame,chests.x+dx,1.71,chests.z+.61,.13,2.22,.17);
 sign(chests,chests.title.toUpperCase(),2.48,4.4);
 const lids=[];
 for(const [i,id] of ['bronze','silver','gold'].entries()){
  const x=chests.x+(1-i)*1.46,z=chests.z,base=.75;
  const trim=material([0xdd945d,0xb7dfeb,0xf8d370][i],.41);
  const shell=material([0x6f4033,0x3d5868,0x8c652b][i],.65);
  box(root,shell,x,base+.23,z,1.06,.46,.81);
  box(root,trim,x,base+.08,z,1.08,.1,.84);
  for(const side of [-1,1])box(root,trim,x+side*.36,base+.24,z-.414,.095,.45,.038);
  const hinge=new T.Group();hinge.position.set(x,base+.47,z+.38);root.add(hinge);
  box(hinge,shell,0,.09,-.38,1.075,.22,.82);
  box(hinge,trim,0,.02,-.80,1.09,.044,.034);
  for(const side of [-1,1])box(hinge,trim,side*.36,.204,-.38,.094,.03,.84);
  box(hinge,trim,0,.01,-.825,.18,.17,.06);
  box(hinge,frame,0,.013,-.861,.035,.058,.028);
  lids.push({id,hinge});
 }

 for(const side of [-1,1]){
  const x=play.x+side*2.15;
  box(root,frame,x,1.53,play.z,.45,3.06,.52);
  box(root,booster,x,.84,play.z-.275,.15,1.31,.047);
  box(root,bolt,x,.09,play.z,.58,.18,.66);
 }
 sign(play,play.title.toUpperCase(),3.01,4.76);
 approach(play,0xc7f66b);
 marking(root,'↑',play.x,.019,play.z-4.35,2.9,2.1,'#b5e775',true,true);
 return {root,animate(states){
  for(const {id,hinge} of lids)hinge.rotation.x+=(Number(states[id]===true)*1.4-hinge.rotation.x)*.14;
 }};
}

const skins=[0xc59367,0x895646,0xd9ab85,0xe7bc97,0x654135,0xaa7555].map(c=>material(c));
const hairs=[0x29202d,0x543a33,0x281c18,0x6e5226].map(c=>material(c));
const dark=material(0x182840),shoe=material(0xe5f0e6),glove=material(0xefc7a0);
const blues=[0x1b8bb0,0x2e72a4,0x3c80bd,0x2d9ca8,0x287791].map(c=>material(c));
const reds=[0xce4f34,0xe56440,0xb13d3b,0xb95a39].map(c=>material(c));
const lime=material(0xc2f966),frozen=material(0x84d8ff,.37);
const ringGeometry=new T.RingGeometry(.58,.73,38);
const markerGeometry=new T.ConeGeometry(.16,.27,3);
const faces=paint(0x262738);
function makeActor(parent,id){
 const root=new T.Group();parent.add(root);
 const body=new T.Group(),skin=skins[id%skins.length];
 root.add(body);
 const shirt=ball(body,blues[id%blues.length],0,1.13,0,.42,.45,.24);
 ball(body,dark,0,.79,0,.32,.21,.22);
 const collar=cylinder(body,shoe,0,1.47,0,.149,.14,.144);
 collar.rotation.x=Math.PI/2;
 ball(body,skin,0,1.72,.02,.205,.25,.196);
 ball(body,hairs[id%hairs.length],0,1.845,-.02,.209,.156,.208);
 for(const x of [-.07,.07])ball(body,faces,x,1.735,.199,.024,.027,.012);
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const shoulder=new T.Group();
  shoulder.position.set(side*.38,1.37,0);body.add(shoulder);
  const sleeve=ball(shoulder,shirt.material,0,-.14,0,.135,.217,.137);
  ball(shoulder,skin,0,-.38,.038,.091,.174,.094);
  ball(shoulder,id%4?skin:glove,0,-.53,.052,.096,.11,.093);
  arms.push({pivot:shoulder,sleeve});
  const leg=new T.Group();
  leg.position.set(side*.165,.83,0);body.add(leg);
  ball(leg,dark,0,-.2,0,.139,.29,.142);
  ball(leg,skin,0,-.55,0,.102,.22,.107);
  ball(leg,shoe,0,-.705,.089,.117,.102,.203);
  legs.push(leg);
 }
 const ground=new T.Mesh(ringGeometry,new T.MeshBasicMaterial({color:0xbdfd6f,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false}));
 ground.rotation.x=-Math.PI/2;root.add(ground);
 const shadow=cylinder(root,new T.MeshBasicMaterial({color:0x152c2d,transparent:true,opacity:.3,depthWrite:false}),0,.019,0,.55,.01,.36);
 const marker=new T.Mesh(markerGeometry,paint(0xdfff7d));
 marker.rotation.z=Math.PI;root.add(marker);
 const aura=id<=1?ball(root,new T.MeshBasicMaterial({color:0xb7e8ff,transparent:true,opacity:.19,depthWrite:false}),0,1,0,.67,1.09,.67):null;
 if(aura)aura.visible=false;
 const outfit=avatarSlot(body,{scale:.87});
 const ownBadge=id<2?tag(body,null,2.74,2.15):null;
 if(ownBadge)ownBadge.visible=false;
 const badge=tag(body,id,2.34,1.82);badge.visible=false;
 return {root,body,shirt,arms,legs,ground,marker,shadow,aura,outfit,badge,ownBadge};
}

function pose(model,p,time,called,lead,own){
 const {body,shirt,arms,legs,ground,marker,shadow,aura,outfit}=model;
 const effects=p.effects||{};
 const ghost=!!(aura&&effects.ghost>0);
 body.visible=!ghost;shadow.visible=!ghost;
 if(aura){
  aura.visible=ghost||effects.shield>0||effects.phase>0;
  aura.position.set(p.x,1.05,p.z);
  aura.material.color.set(effects.phase>0?0xd7b1ff:ghost?0xb6edff:0xffe08a);
  aura.material.opacity=ghost?.17:.23+Math.sin(time*4)*.035;
  aura.scale.set(ghost?.36:.68,ghost?.94:1.08,ghost?.32:.67);
 }
 const m=p.freeze>0?frozen:p.tagger?reds[p.id%reds.length]:own?lime:blues[p.id%blues.length];
 shirt.material=m;
 model.badge.visible=!p.human;
 if(model.ownBadge)model.ownBadge.visible=own;
 if(!p.human&&model.cpuSide!==m){model.cpuSide=m;outfit.setLook({cpuId:p.id,team:m.color.getHex()})}
 if(p.human)model.cpuSide=null;
 const swing=Math.sin(p.stride*2.5)*Math.min(.85,p.moving*.11);
 body.position.set(p.x,.01+Math.abs(swing)*.085,p.z);
 body.rotation.y=p.yaw+(p.juke>0?(1-p.juke/p.spinDuration)*Math.PI*2:0);
 body.rotation.x=p.reach>0?.23:0;
 arms.forEach(({pivot,sleeve},i)=>{
  sleeve.material=m;
  pivot.rotation.x=p.reach>0?-1.28:(i===0?-1:1)*swing;
  pivot.rotation.z=(i===0?-1:1)*(p.juke>0?.73:.15);
  legs[i].rotation.x=(i===0?1:-1)*swing;
 });
 if(outfit.equipped)outfit.animate(time,p.moving>.15,{arms:arms.map(arm=>arm.pivot),legs});
 const highlighted=own||p.id===called||p.id===lead||p.juke>0||p.reach>0;
 ground.visible=highlighted;
 ground.position.set(p.x,.038,p.z);
 ground.material.color.set(p.reach>0?0xffac70:own||p.juke>0?0xd9ff80:p.tagger?0xff8d67:0x92eaff);
 ground.scale.setScalar(p.reach>0?1.7:p.juke>0?1.25:1);
 shadow.position.x=p.x;shadow.position.z=p.z;
 marker.visible=own||p.id===called;
 marker.position.set(p.x,2.45+Math.sin(time*4)*.105,p.z);
}

export function makeArena(canvas,friendLabel){
 const scene=new T.Scene();
 scene.background=new T.Color(0x7c9aa9);
 scene.fog=new T.FogExp2(0x7c9aa9,.011);
 const camera=new T.PerspectiveCamera(54,1,.1,165);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.17;
 scene.add(new T.HemisphereLight(0xd1eaff,0x354b52,2.3));
 const sunlight=new T.DirectionalLight(0xffedc9,2.5);
 sunlight.position.set(-14,23,-16);scene.add(sunlight);
 const rim=new T.DirectionalLight(0x9de1ff,.6);
 rim.position.set(18,12,11);scene.add(rim);
 const root=new T.Group();scene.add(root);
 const zones=makeField(root);
 const crowd=makeStands(root);
 const lobby=makeLobbyProps(root);
 const models=Array.from({length:19},(_,id)=>makeActor(root,id));
 const cameraGoal=new T.Vector3(),lookGoal=new T.Vector3(),look=new T.Vector3(0,0,0);
 const labelPosition=new T.Vector3();
 let initialized=false,lastLobby=null;
 function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
 }
 function render(g,time,overview,chestStates={},seat=0){
  const inLobby=g.phase==='training';
  if(lastLobby!==inLobby){
   lastLobby=inLobby;initialized=false;
   lobby.root.visible=inLobby;
  }
  if(inLobby)lobby.animate(chestStates);
  crowd.update(time,g);
  const player=g.actors[seat]||g.actors[0],direction=g.direction,z=player.z;
  const selected=g.phase==='crossing'||g.phase==='countdown'?g.stage==='hero'?g.called:null:g.called;
  for(const [id,model] of models.entries()){
   const p=g.actors[id];
   model.root.visible=!!p&&!p.occluded;
   if(model.root.visible)pose(model,p,time,selected,g.lead,id===seat);
  }
  zones[0].color.set(direction<0?0x27857e:0x244865);
  zones[1].color.set(direction>0?0x27857e:0x244865);
  const narrow=camera.aspect<1;
  if(overview){
   cameraGoal.set(narrow?-12:-28,narrow?50:31,(narrow?-26:-36)*direction);
   lookGoal.set(narrow?0:3,0,-2*direction);
  }else{
   cameraGoal.set(player.x*.86-(narrow?0:3.4)*direction,narrow?20:13.5,z-16*direction);
   lookGoal.set(player.x*.77,0,z+6.8*direction);
  }
  if(!initialized){camera.position.copy(cameraGoal);look.copy(lookGoal);initialized=true;}
  else{camera.position.lerp(cameraGoal,.09);look.lerp(lookGoal,.11);}
  camera.lookAt(look);
  if(friendLabel){
   const friend=g.actors.find(p=>p.human&&p.id!==seat&&!p.occluded);
   friendLabel.hidden=!friend;
   if(friend){
    camera.updateMatrixWorld();
    labelPosition.set(friend.x,2.67,friend.z).project(camera);
    friendLabel.hidden=Math.abs(labelPosition.x)>1||Math.abs(labelPosition.y)>1||Math.abs(labelPosition.z)>1;
    if(!friendLabel.hidden){
     if(friendLabel.textContent!==friend.name)friendLabel.textContent=friend.name;
     friendLabel.style.left=(.5+.5*labelPosition.x)*canvas.clientWidth+'px';
     friendLabel.style.top=(.5-.5*labelPosition.y)*canvas.clientHeight+'px';
    }
   }
  }
  renderer.render(scene,camera);
 }
 resize();
 return {resize,render,setLooks(looks){models.forEach((model,i)=>{model.cpuSide=null;model.outfit.setLook(looks[i])});}};
}
