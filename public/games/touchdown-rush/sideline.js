import * as THREE from '../../vendor/three.module.js';

const clamp=THREE.MathUtils.clamp;
const blue=0x1764ba,navy=0x15324e,white=0xf1f4f2,black=0x21292e,gray=0x565e64,orange=0xff782d;
const skin=[0xbe846a,0x865041,0xad7459,0xd09b83,0x79463a,0xb8826c];
const tentDepth=25;
const facing=(x,z,tx,tz)=>Math.atan2(x-tx,z-tz);

function makeTent(side){
 const tent=new THREE.Group();
 tent.name='Blue medical tent';tent.position.set(side*30.45,0,tentDepth);
 const material=(color,extra)=>new THREE.MeshStandardMaterial({color,roughness:.85,...extra});
 const fabric=material(blue),roof=material(0x267bd8,{side:THREE.DoubleSide}),seam=material(0x70aae7),steel=material(0xc0ccce),interior=material(navy);
 const box=(color,x,y,z,w,h,d)=>{
  const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),color);
  part.position.set(x,y,z);part.castShadow=h>.5;part.receiveShadow=true;tent.add(part);return part;
 };
 const width=2.44,length=4.55,eave=1.94,ridge=2.62,a=width/2,b=length/2;
 const canopy=new THREE.BufferGeometry();
 canopy.setAttribute('position',new THREE.Float32BufferAttribute([
  -a,eave,-b,0,ridge,-b,0,ridge,b,-a,eave,-b,0,ridge,b,-a,eave,b,
  0,ridge,-b,a,eave,-b,a,eave,b,0,ridge,-b,a,eave,b,0,ridge,b,
  -a,eave,-b,a,eave,-b,0,ridge,-b,-a,eave,b,0,ridge,b,a,eave,b
 ],3));
 canopy.computeVertexNormals();
 const top=new THREE.Mesh(canopy,roof);top.castShadow=true;tent.add(top);
 const front=-side*a;
 box(interior,0,.035,0,width,.055,length);
 box(fabric,side*a,1,0,.055,1.84,length);
 for(const z of [-b,b]){
  box(fabric,0,1,z,width,1.84,.055);
  for(const x of [-a,a])box(steel,x,.98,z,.085,1.96,.085);
 }
 for(const z of [-1.41,1.41]){
  box(fabric,front,1,z,.065,1.85,1.7);
  box(seam,front-side*.025,.104,z,.025,.06,1.67);
  box(seam,front,.99,z+Math.sign(z)*-.81,.079,1.83,.043);
 }
 box(seam,front,eave,0,.085,.10,length);
 box(fabric,front,1.83,0,.075,.23,length);
 box(interior,side*.58,.52,.62,.58,.10,2.1);
 for(const z of [-.30,1.54])box(steel,side*.58,.27,z,.55,.5,.075);
 // A white medical cross and a sign face the field on either bench.
 const symbol=material(white);
 box(symbol,front-side*.04,1.18,-1.44,.025,.58,.16);
 box(symbol,front-side*.04,1.18,-1.44,.025,.16,.58);
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=100;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#103e73';ctx.fillRect(0,0,384,100);
  ctx.fillStyle='#f7fbff';ctx.font='900 65px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('MEDICAL',192,53);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.34),new THREE.MeshBasicMaterial({map}));
  sign.position.set(front-side*.055,1.76,.02);sign.rotation.y=-side*Math.PI/2;tent.add(sign);
 }
 return tent;
}

export function makeSideline(teams,homeIndex){
 const group=new THREE.Group();
 group.name='Sideline crews and blue medical tents';
 const shapes={
  box:new THREE.BoxGeometry(1,1,1),oval:new THREE.SphereGeometry(1,9,6),
  torso:new THREE.CylinderGeometry(.55,.43,1,10),tube:new THREE.CylinderGeometry(1,1,1,9)
 };
 const batches=Object.fromEntries(Object.keys(shapes).map(shape=>[shape,[]]));
 function piece(parent,shape,color,x,y,z,sx,sy,sz){
  const part=new THREE.Object3D();part.position.set(x,y,z);part.scale.set(sx,sy,sz);
  parent.add(part);batches[shape].push({part,color});return part;
 }
 function hinge(parent,x,y,z){
  const joint=new THREE.Object3D();joint.position.set(x,y,z);parent.add(joint);return joint;
 }
 const people=[];
 function person(role,team,side,offset,z,options={}){
  const index=people.length,root=new THREE.Object3D(),jacket=options.jacket??navy,trousers=options.trousers??gray,face=skin[index%skin.length];
  const body=hinge(root,0,1.00,0),head=hinge(body,0,.69,0),arms=[],legs=[];
  const uniform=role==='Backup player';
  root.position.set(side*offset,0,z);root.rotation.y=side*Math.PI/2;
  piece(body,'torso',jacket,0,.26,0,uniform?.62:.54,.60,.37);
  piece(body,'oval',trousers,0,-.02,0,.24,.118,.15);
  piece(body,'oval',face,0,.575,0,.076,.11,.07);
  piece(head,'oval',face,0,.045,-.006,.138,.176,.139);
  piece(head,'oval',face,0,.023,-.139,.027,.029,.028);
  if(uniform){
   piece(head,'oval',options.helmet,0,.105,.022,.173,.174,.174);
   piece(head,'oval',face,0,-.02,-.116,.103,.095,.063);
   piece(head,'box',white,0,-.045,-.189,.23,.022,.033);
   piece(head,'box',white,0,-.101,-.169,.23,.023,.034);
   for(const side of [-1,1])piece(head,'box',white,side*.105,-.066,-.168,.023,.084,.044);
  }else{
   piece(head,'oval',options.cap??jacket,0,.139,.012,.151,.093,.146);
   piece(head,'oval',options.cap??jacket,0,.101,-.107,.134,.022,.110);
  }
  for(const sign of [-1,1]){
   const arm=hinge(body,sign*(uniform?.30:.255),.49,0),elbow=hinge(arm,0,-.26,0);
   piece(arm,'oval',jacket,0,-.076,0,uniform?.112:.09,.163,.098);
   piece(elbow,'oval',options.longSleeve?jacket:face,0,-.112,0,.058,.153,.061);
   piece(elbow,'oval',face,0,-.244,-.009,.049,.064,.04);
   const leg=hinge(root,sign*.114,.985,0),knee=hinge(leg,0,-.405,0);
   piece(leg,'oval',trousers,0,-.164,0,.117,.258,.12);
   piece(knee,'oval',uniform?white:trousers,0,-.165,0,.09,.236,.093);
   piece(knee,'oval',black,0,-.48,-.064,.089,.076,.155);
   arms.push({arm,elbow});legs.push({leg,knee});
  }
  const p={role,team,side,root,body,head,arms,legs,home:root.position.clone(),index};
  people.push(p);return p;
 }

 for(const [team,t] of teams.entries()){
  const side=team===homeIndex?-1:1,jacket=t.color,trim=t.accent??white,helmet=t.helmetColor??jacket;
  group.add(makeTent(side));
  const coach=person('Head coach',team,side,29.94,3.1,{jacket,longSleeve:true});
  for(const sign of [-1,1])piece(coach.head,'oval',black,sign*.145,.063,.019,.032,.080,.048);
  piece(coach.head,'box',black,.125,.022,-.10,.031,.024,.204);
  piece(coach.head,'oval',black,.099,.007,-.210,.036,.025,.028);
  piece(coach.arms[0].elbow,'box',white,0,-.225,-.074,.23,.29,.023);
  const positionCoach=person('Position coach',team,side,30.74,10.7,{jacket,cap:trim,longSleeve:true});
  piece(positionCoach.arms[1].elbow,'box',black,0,-.24,-.04,.13,.178,.035);
  for(const z of [-16.4,-14.8,-13.2,12.6,14.25,16]){
   person('Backup player',team,side,30.17,z,{jacket,trousers:0xc9d0d4,helmet});
  }
  for(const z of [tentDepth-3.5,tentDepth+3.4]){
   const medic=person('Athletic trainer',team,side,30.56,z,{jacket:0x48779e,longSleeve:true});
   piece(medic.body,'box',white,-.132,.43,-.18,.11,.030,.02);
   piece(medic.body,'box',white,-.132,.43,-.18,.032,.103,.022);
   piece(medic.arms[1].elbow,'box',navy,0,-.367,-.008,.28,.215,.155);
   piece(medic.arms[1].elbow,'box',white,0,-.37,-.090,.07,.021,.008);
  }
  const attendant=person('Ball attendant',team,side,28.99,-6.2,{jacket:0xb5a469,trousers:black});
  piece(attendant.arms[1].elbow,'oval',0x854224,0,-.235,-.057,.12,.13,.184);
  piece(attendant.arms[1].elbow,'box',white,0,-.14,-.059,.022,.011,.111);
  const equipment=person('Equipment staff',team,side,30.65,-1.3,{jacket:trim,cap:jacket,longSleeve:true});
  piece(equipment.arms[0].elbow,'tube',0x62b8d4,0,-.236,-.062,.045,.21,.044);
  piece(equipment.arms[0].elbow,'tube',white,0,-.108,-.062,.037,.045,.037);
  const videographer=person('Camera operator',team,side,30.65,-34,{jacket:0x535b68,cap:black});
  piece(videographer.body,'box',black,.237,.641,-.061,.235,.207,.412);
  const lens=piece(videographer.body,'tube',black,.237,.641,-.335,.092,.187,.092);lens.rotation.x=Math.PI/2;
  piece(videographer.body,'oval',0x375a69,.237,.641,-.436,.075,.072,.026);
  const shooter=person('Photographer',team,side,30.55,37.3,{jacket:0x77715d,cap:black});
  piece(shooter.body,'box',black,0,.57,-.225,.25,.139,.137);
  const photoLens=piece(shooter.body,'tube',gray,0,.57,-.358,.071,.201,.071);photoLens.rotation.x=Math.PI/2;
  piece(shooter.body,'oval',0x375a69,0,.57,-.456,.058,.050,.019);
 }

 const chainCrew=[];
 for(const role of ['Down-marker operator','Back chain stick','Front chain stick']){
  const worker=person(role,null,1,role==='Down-marker operator'?29.13:29.62,0,{jacket:orange,cap:black,trousers:black});
  if(role!=='Down-marker operator'){
   piece(worker.root,'tube',orange,0,.82,-.44,.042,1.64,.042);
   const pad=piece(worker.root,'tube',orange,0,1.69,-.44,.18,.07,.18);pad.rotation.x=Math.PI/2;
   const badge=piece(worker.root,'tube',black,0,1.69,-.48,.092,.02,.092);badge.rotation.x=Math.PI/2;
  }
  chainCrew.push(worker);
 }
 const chain=new THREE.Mesh(new THREE.BoxGeometry(.038,.031,1),new THREE.MeshStandardMaterial({color:0xc0b5a1}));
 chain.name='First-down chain';group.add(chain);

 const crewMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82});
 const instances=Object.entries(shapes).map(([shape,geometry])=>{
  const parts=batches[shape],mesh=new THREE.InstancedMesh(geometry,crewMaterial,parts.length);
  mesh.name='Sideline people '+shape;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
  parts.forEach(({color},index)=>mesh.setColorAt(index,new THREE.Color(color)));
  group.add(mesh);return {mesh,parts};
 });
 group.userData={people,chainCrew,chain};
 const score=[0,0],cheer=[0,0];
 let lastTime=-Infinity,lastMatch=null,noticeId=null,responding=null;
 function update(time,game,reducedMotion=false){
  if(time<lastTime||game!==lastMatch&&!game?.multiplayer){
   lastTime=-Infinity;lastMatch=game;noticeId=null;responding=null;score.fill(0);cheer.fill(0);
  }
  if(time>=lastTime&&time-lastTime<1/28)return;
  lastTime=time;
  const spot=game?.ball??game?.actors?.[game.carrier],line=game?.line??30;
  const view=game?.viewDirection;
  const d=game?.placeKick?.direction??(view?(game.phase==='kick'?-view:view):(game?.offense===1?1:-1));
  const goal=game?.goal??20,behind=clamp(goal-d*10,-50,50),ahead=clamp(goal,-50,50);
  const notice=game?.medical?.notice;
  if(notice?.id!==noticeId){
   noticeId=notice?.id;
   const injured=notice?.type==='injury'&&game?.actors.find(a=>a.team===notice.team&&a.name===notice.name);
   responding=injured?{team:notice.team,x:injured.x,z:injured.z,time}:null;
  }
  for(const team of [0,1]){
   const points=game?.scores?.[team]??0;
   if(points>score[team])cheer[team]=time+3;
   score[team]=points;
  }
  for(const p of people){
   const {role,team,root,home,body,head,arms,legs,index,side}=p;
   const t=reducedMotion?0:time,beat=Math.sin(t*2.6+index*.87);
   const previousZ=root.position.z;
   root.position.copy(home);body.position.y=1;
   let gait=0;
   const track=spot?.z??line,follow=role==='Camera operator'||role==='Photographer';
   const cheerNow=cheer[team]>time&&!reducedMotion;
   if(role==='Ball attendant'){
    const position=clamp(line-3,-45,45),step=position-previousZ;
    root.position.z=reducedMotion?position:previousZ+clamp(step,-.21,.21);
    if(Math.abs(step)>.4)gait=Math.sin(time*10);
   }
   if(role==='Backup player')root.position.z+=beat*.18;
   if(role==='Photographer')body.position.y=.89;
   if(role==='Athletic trainer'&&responding?.team===team&&game?.phase==='dead'&&time-responding.time<2.5&&!reducedMotion){
    const range=Math.hypot(responding.x-home.x,responding.z-home.z);
    const otherZ=home.z<tentDepth?tentDepth+3.4:tentDepth-3.5;
    if(range<=Math.hypot(responding.x-home.x,responding.z-otherZ)){
     const travel=clamp((time-responding.time)*7/Math.max(1,range),0,.94);
     root.position.x=THREE.MathUtils.lerp(home.x,responding.x,travel);
     root.position.z=THREE.MathUtils.lerp(home.z,responding.z,travel);
     gait=travel<.94?Math.sin(time*13):0;
     if(!gait&&travel>=.94)body.position.y=.80;
    }
   }
   const movingToInjury=role==='Athletic trainer'&&root.position.x!==home.x;
   root.rotation.y=movingToInjury?facing(home.x,home.z,responding.x,responding.z)
    :facing(root.position.x,root.position.z,0,follow?track:root.position.z+Math.sign(track-root.position.z)*3);
   head.rotation.x=follow?-.06:beat*.085;
   for(let i=0;i<2;i++){
    const sign=i===0?-1:1,{arm,elbow}=arms[i],{leg,knee}=legs[i];
    arm.rotation.set(-sign*gait*.53+beat*.10,0,sign*.085);
    elbow.rotation.x=.15+Math.max(0,gait*sign)*.30;
    leg.rotation.x=gait*sign*.47;
    knee.rotation.x=-Math.max(0,gait*sign)*.64;
    if(role==='Head coach'&&i===0){arm.rotation.x=.55;elbow.rotation.x=.63;}
    if(role==='Position coach'&&i===1){arm.rotation.x=.80+beat*.23;elbow.rotation.x=.3;}
    if(role==='Ball attendant'&&i===1){arm.rotation.x=game?.phase==='dead'?1.20:.66;elbow.rotation.x=.55;}
    if(role==='Equipment staff'&&i===0){arm.rotation.x=.66;elbow.rotation.x=.60;}
    if(follow){arm.rotation.x=.91;elbow.rotation.x=1.08;}
    if(role==='Photographer'){leg.position.y=.89;leg.rotation.x=i===0?.48:-.40;knee.rotation.x=i===0?-.97:-.14;}
    if(cheerNow&&(role==='Head coach'&&i===1||role==='Backup player'&&index%2===0)){arm.rotation.x=2.5+beat*.36;elbow.rotation.x=.45;}
   }
  }
  [line,behind,ahead].forEach((z,i)=>{
   const worker=chainCrew[i],pos=worker.root.position;
   pos.z=clamp(z,-50,50)+(i===0?.48:0);
   worker.root.rotation.y=Math.PI/2;
   worker.arms[0].arm.rotation.x=.6;
  });
  chain.position.set(29.18,.083,(behind+ahead)/2);
  chain.scale.z=Math.max(.03,Math.abs(ahead-behind));
  for(const {root} of people)root.updateMatrixWorld(true);
  for(const {mesh,parts} of instances){
   parts.forEach(({part},i)=>mesh.setMatrixAt(i,part.matrixWorld));
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 update(0);
 return {group,update};
}
