import * as THREE from '../../vendor/three.module.js';
import {SIDELINE} from './field.js?v=sidelinedetail1';
import {playerAppearance} from './appearance.js?v=appearance1';

const clamp=THREE.MathUtils.clamp;
const blue=0x1764ba,navy=0x15324e,white=0xf1f4f2,black=0x21292e,gray=0x565e64,orange=0xff782d;
const skin=[0xbe846a,0x865041,0xad7459,0xd09b83,0x79463a,0xb8826c];
const tentDepth=24.5;
const facing=(x,z,tx,tz)=>Math.atan2(x-tx,z-tz);

function makeTent(side){
 const tent=new THREE.Group();
 tent.name='Blue medical tent';tent.position.set(side*37.6,0,tentDepth);
 const fabric=new THREE.MeshStandardMaterial({color:blue,side:THREE.DoubleSide,roughness:.86,vertexColors:true});
 const stitching=new THREE.MeshStandardMaterial({color:0x1c3763,roughness:.92});
 const frame=new THREE.MeshStandardMaterial({color:0x858f94,metalness:.62,roughness:.45});
 const mat=new THREE.MeshStandardMaterial({color:0x263643,roughness:1});
 const a=1.53,b=1.98,eave=1.62,front=-side;
 const roofHeight=x=>eave+.64*Math.cos(x/a*Math.PI/2);
 function cloth(sample){
  const geometry=new THREE.PlaneGeometry(1,1,20,14),positions=geometry.attributes.position,colors=[];
  for(let i=0;i<positions.count;i++){
   const u=positions.getX(i)+.5,v=positions.getY(i)+.5,billow=Math.sin(u*17+v*12)*Math.sin(v*Math.PI)*.035+Math.sin(u*46-v*36)*.007;
   positions.setXYZ(i,...sample(u,v,billow));
   const shade=.93+billow*2.7;colors.push(shade,shade,shade);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,fabric);mesh.castShadow=mesh.receiveShadow=true;tent.add(mesh);
 }
 function rail(points,radius,material){
  const curve=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,18,radius,6,false),material);tent.add(mesh);
 }
 function box(w,h,d,x,y,z,material){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.receiveShadow=true;tent.add(mesh);
 }
 cloth((u,v,w)=>{const x=a*(u*2-1);return [x,roofHeight(x)+w,b*(v*2-1)];});
 cloth((u,v,w)=>[side*(a+w),.065+(eave-.065)*v,b*(u*2-1)]);
 for(const sign of [-1,1]){
  cloth((u,v,w)=>{const x=a*(u*2-1);return [x,.065+(roofHeight(x)-.065)*v,sign*(b+w)];});
  cloth((u,v,w)=>[front*(a+w),.066+(eave-.066)*v,sign*(.16+.42*(1-v)+u*(b-.16-.42*(1-v)))]);
  rail([[front*a,.05,sign*.58],[front*(a+.02),.89,sign*.37],[front*a,eave,sign*.16]],.014,stitching);
 }
 for(const z of [-b,0,b]){
  const x=[-a,-a*.65,0,a*.65,a];
  rail([[-a,.06,z],...x.map(v=>[v,roofHeight(v)+.012,z]),[a,.06,z]],.023,stitching);
 }
 box(3.16,.04,4.08,0,.028,0,mat);
 box(.68,.11,2.2,side*.54,.67,.22,mat);
 for(const z of [-.64,1.08])box(.55,.64,.062,side*.54,.34,z,frame);
 box(.062,.045,4.14,-a,.066,0,frame);
 box(.062,.045,4.14,a,.066,0,frame);
 return tent;
}

function paddedShape(profile){
 return new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),14);
}

function numberAtlas(players,fieldColor,trim){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 87px Arial';
 ctx.fillStyle=fieldColor;ctx.strokeStyle=trim;ctx.lineWidth=3;ctx.lineJoin='round';
 players.forEach(({number},i)=>{
  const x=(i%4)*128+64,y=Math.floor(i/4)*128+67;
  ctx.strokeText(String(number),x,y,111);ctx.fillText(String(number),x,y,111);
 });
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.92});
}

function reservePlayers(roster){
 const active=new Set([...(roster?.offense??[]),...(roster?.defense??[])].map(player=>player.number));
 const reserves=roster?.reserves?.players??[],chosen=[];
 for(const player of reserves){
  if(active.has(player.number)||chosen.some(other=>other.number===player.number))continue;
  chosen.push(player);
  if(chosen.length===14)return chosen;
 }
 for(let number=11;number<=99;number++){
  if(active.has(number)||chosen.some(player=>player.number===number))continue;
  chosen.push({number});
  if(chosen.length===14)break;
 }
 return chosen;
}

export function makeSideline(teams,homeIndex,rosters=[]){
 const group=new THREE.Group();
 group.name='Sideline crews and blue medical tents';
 const shapes={
  box:new THREE.BoxGeometry(1,1,1),oval:new THREE.SphereGeometry(1,12,8),
  torso:paddedShape([[0,-.5],[.40,-.5],[.435,-.38],[.453,-.12],[.53,.19],[.55,.34],[.50,.43],[.28,.50],[0,.50]]),
  limb:paddedShape([[0,-.5],[.36,-.5],[.37,-.35],[.45,-.15],[.50,.13],[.49,.31],[.32,.5],[0,.5]]),
  crown:new THREE.SphereGeometry(1,16,9,0,Math.PI*2,0,Math.PI*.62),
  tube:new THREE.CylinderGeometry(1,1,1,12)
 };
 const batches=Object.fromEntries(Object.keys(shapes).map(shape=>[shape,[]]));
 function piece(parent,shape,color,x,y,z,sx,sy,sz){
  const part=new THREE.Object3D();part.position.set(x,y,z);part.scale.set(sx,sy,sz);
  parent.add(part);batches[shape].push({part,color});return part;
 }
 function hinge(parent,x,y,z){
  const joint=new THREE.Object3D();joint.position.set(x,y,z);parent.add(joint);return joint;
 }
 const people=[],jerseyDecals=[],equipmentRig=new THREE.Object3D();
 function addNumber(person,index,material){
  if(!material)return;
  for(const side of [-1,1]){
   const anchor=hinge(person.body,0,.30,side*.199);anchor.rotation.y=side<0?Math.PI:0;
   const geometry=new THREE.PlaneGeometry(.435,.40),uv=geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+index%4)/4,(uv.getY(i)+3-Math.floor(index/4))/4);
   const mesh=new THREE.Mesh(geometry,material);mesh.name='Sideline jersey number';mesh.matrixAutoUpdate=false;
   group.add(mesh);jerseyDecals.push({mesh,anchor});
  }
 }
 function rod(parent,color,from,to,radius){
  const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),delta=b.clone().sub(a);
  const center=a.add(b).multiplyScalar(.5);
  const part=piece(parent,'tube',color,...center,radius,delta.length(),radius);
  part.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP,delta.normalize());
 }
 function helmet(head,color,trim){
  piece(head,'crown',color,0,.097,.025,.172,.178,.190);
  for(const sign of [-1,1]){
   piece(head,'oval',color,sign*.122,.012,.049,.052,.105,.125);
   piece(head,'oval',black,sign*.169,.016,.019,.009,.036,.04);
   rod(head,0x8c959c,[sign*.147,.04,-.09],[sign*.111,-.067,-.216],.012);
   rod(head,0x8c959c,[sign*.101,-.11,-.206],[sign*.062,-.112,-.228],.011);
   rod(head,white,[sign*.142,-.04,-.069],[sign*.064,-.132,-.151],.012);
  }
  for(const y of [-.061,-.109])rod(head,0x9da7ad,[-.108,y,-.213],[.108,y,-.213],.010);
  piece(head,'oval',trim,0,.172,-.01,.020,.107,.168);
  piece(head,'oval',white,0,-.136,-.162,.057,.025,.034);
 }
 function person(role,team,side,offset,z,options={}){
  const index=people.length,root=new THREE.Object3D(),jacket=options.jacket??navy,trousers=options.trousers??gray,face=options.face??skin[index%skin.length],trim=options.trim??jacket;
  const body=hinge(root,0,1.00,0),head=hinge(body,0,.73,0),arms=[],legs=[];
  const uniform=role==='Backup player',seated=options.seated===true;
  root.position.set(side*offset,0,z);root.rotation.y=side*Math.PI/2;
  root.scale.set(.92+(index%5)*.044,.94+(index%4)*.04,.91+(index%3)*.055);
  piece(body,'torso',jacket,0,.26,0,uniform?.69:.57,.65,.38);
  piece(body,'oval',trousers,0,-.02,0,.253,.121,.164);
  piece(body,'oval',face,0,.592,0,.084,.125,.080);
  piece(body,'oval',trim,0,.567,0,.125,.035,.11);
  piece(head,'oval',face,0,.045,-.006,.133,.169,.139);
  piece(head,'oval',face,0,-.021,-.071,.101,.111,.087);
  piece(head,'oval',face,0,.023,-.147,.025,.036,.034);
  piece(head,'oval',0x754d3e,0,-.068,-.146,.037,.009,.008);
  for(const sign of [-1,1]){
   piece(head,'oval',face,sign*.13,.013,.012,.023,.038,.025);
   piece(head,'oval',white,sign*.046,.055,-.136,.025,.009,.006);
   piece(head,'oval',black,sign*.046,.055,-.142,.010,.008,.004);
   piece(head,'oval',0x3e2a20,sign*.051,.071,-.133,.028,.007,.006);
  }
  if(uniform&&!seated)helmet(head,options.helmet,trim);
  else{
   const hair=[0x201b19,0x473029,0x161817,0x775a43,0x352019][index%5];
   piece(head,'crown',hair,0,.119,.012,.139,.102,.141);
   if((uniform||role==='Head coach')&&index%3===0)piece(head,'oval',hair,0,-.061,-.067,.105,.070,.077);
   if(options.cap!==null&&!seated){
    piece(head,'crown',options.cap??jacket,0,.148,.006,.151,.102,.153);
    piece(head,'oval',options.cap??jacket,0,.101,-.114,.134,.017,.133);
   }
   if(seated&&index%2===0)piece(head,'oval',trim,0,.096,0,.138,.035,.142);
  }
  if(!uniform&&options.longSleeve)piece(body,'box',trim,0,.275,-.191,.014,.39,.017);
  for(const sign of [-1,1]){
   const arm=hinge(body,sign*(uniform?.310:.254),.49,0),elbow=hinge(arm,0,-.263,0);
   piece(arm,'limb',jacket,0,-.062,0,uniform?.277:.205,.252,.227);
   piece(arm,'limb',uniform?face:jacket,0,-.182,0,.172,.207,.179);
   if(uniform){
    piece(arm,'oval',trim,0,-.106,0,.121,.021,.118);
    piece(arm,'oval',white,0,-.139,0,.096,.012,.093);
   }
   piece(elbow,'limb',options.longSleeve?jacket:face,0,-.103,0,.145,.265,.139);
   piece(elbow,'oval',face,0,-.225,-.009,.054,.062,.046);
   if(uniform)piece(elbow,'oval',white,0,-.201,0,.050,.030,.052);
   const leg=hinge(root,sign*.117,.985,0),knee=hinge(leg,0,-.405,0);
   piece(leg,'limb',trousers,0,-.161,.009,.269,.449,.278);
   piece(knee,'limb',uniform?white:trousers,0,-.159,0,.202,.400,.205);
   if(uniform)piece(leg,'oval',trim,sign*.122,-.171,.008,.021,.171,.035);
   piece(knee,'oval',black,0,-.465,-.069,.093,.068,.169);
   piece(knee,'oval',0xc9cdd0,0,-.504,-.071,.092,.022,.170);
   arms.push({arm,elbow});legs.push({leg,knee});
  }
  const p={role,team,side,root,body,head,arms,legs,home:root.position.clone(),index,seated,number:options.number};
  people.push(p);return p;
 }

 function benchGear(side,teamColor){
  const add=(shape,color,x,y,z,w,h,d)=>piece(equipmentRig,shape,color,side*x,y,z,w,h,d);
  for(const z of [-11.3,11.3]){
   add('box',0xc4cbd0,SIDELINE.bench,.615,z,.82,.13,8.25);
   add('box',teamColor,SIDELINE.bench+.41,.97,z,.12,.57,8.25);
   for(const dz of [-3.55,0,3.55]){
    add('box',gray,SIDELINE.bench,.31,z+dz,.06,.60,.065);
    add('box',gray,SIDELINE.bench,.087,z+dz,.81,.065,.075);
   }
  }
  for(const z of [-5.25,4.4]){
   add('box',gray,38.13,.45,z,.84,.08,1.5);
   for(const dz of [-.64,.64])for(const x of [37.82,38.46])add('tube',black,x,.16,z+dz,.11,.2,.11);
   add('tube',0xd75516,38.13,.83,z,.386,.68,.392);
   add('tube',white,38.13,1.18,z,.402,.092,.410);
   add('box',white,37.744,.61,z,.061,.11,.141);
   for(const dz of [-.47,.47])add('box',white,38.13,.973,z+dz,.205,.083,.08);
   for(let i=0;i<4;i++){
    add('tube',0x278990,37.51,.52,z-.48+i*.24,.042,.21,.042);
    add('tube',white,37.51,.635,z-.48+i*.24,.039,.04,.039);
   }
  }
  for(const z of [-17.0,16.9]){
   add('box',0x273542,38.09,.43,z,1.18,.69,1.49);
   add('box',teamColor,38.09,.80,z,1.19,.085,1.50);
   for(const dz of [-.62,.62]){
    add('box',0xadb9bf,37.5,.51,z+dz,.035,.54,.09);
    add('box',0xc2ccd0,37.5,.70,z+dz,.041,.12,.13);
    for(const x of [37.68,38.5])add('tube',black,x,.079,z+dz,.10,.11,.10);
   }
  }
 }
 for(const [team,t] of teams.entries()){
  const side=team===homeIndex?-1:1,jacket=t.color,trim=t.accent??white,helmetColor=t.helmetColor??jacket;
  const away=team!==homeIndex,uniform=away?0xeceeea:jacket,uniformTrim=away?jacket:trim;
  const pants=({DAL:0xa5bac6,SF:0xc2ac7a,LV:0xaab1b7,GB:0xe5af22,PIT:0xe2b42b,NO:0xbcaa7d})[t.mark]??(away?0xe3e5e2:0xc7ced0);
  const players=reservePlayers(rosters[team]);
  const numbers=numberAtlas(players,away?'#'+new THREE.Color(jacket).getHexString():'#f6f7f1',away?'#eceeea':'#'+new THREE.Color(trim).getHexString());
  group.add(makeTent(side));
  benchGear(side,jacket);
  function headset(coach){
   const band=[[0,.242,.018],[.089,.225,.021],[.14,.183,.024],[.155,.12,.024]];
   for(const sign of [-1,1]){
    const path=band.map(([x,y,z])=>[sign*x,y,z]);
    for(let i=1;i<path.length;i++)rod(coach.head,black,path[i-1],path[i],.012);
    piece(coach.head,'oval',black,sign*.146,.073,.024,.037,.067,.058);
    piece(coach.head,'oval',0x4a565f,sign*.173,.073,.024,.010,.052,.045);
   }
   rod(coach.head,black,[.153,.068,-.013],[.099,.01,-.204],.014);
   piece(coach.head,'oval',black,.099,.007,-.207,.032,.023,.028);
   piece(coach.body,'box',black,.17,.028,.112,.075,.113,.048);
  }
  const coach=person('Head coach',team,side,32.62,5.6,{jacket,longSleeve:true,cap:null,trim:0x243849});
  headset(coach);
  const sheet=hinge(coach.arms[0].elbow,0,-.216,-.094);sheet.rotation.x=.17;
  piece(sheet,'box',0xeee9d3,0,0,0,.245,.312,.016);
  for(let i=0;i<8;i++)for(const x of [-.051,.051])piece(sheet,'box',[0x929fa2,0x607c9f,0x7e957c,0x895859][i%4],x,.117-i*.033,-.010,.083,.010,.004);

  const positionCoach=person('Position coach',team,side,35.92,8.45,{jacket,cap:jacket,longSleeve:true,trim:0x243849});
  headset(positionCoach);
  const tablet=(parent,x,y,z)=>{
   piece(parent,'box',0x2467a6,x,y,z,.302,.204,.025);
   piece(parent,'box',0x152f40,x,y,z-.015,.268,.164,.008);
   for(const dy of [-.039,.01,.056])piece(parent,'box',0x5896a8,x,y+dy,z-.021,.191,.014,.003);
  };
  tablet(positionCoach.arms[0].elbow,0,-.208,-.09);
  const placements=[[37.2,-13.65],[37.2,-12.08],[37.2,-10.56],[37.2,-8.97],
   [37.2,9.53],[37.2,11.12],[37.2,12.71],[35.74,13.2],[34.45,15.62],[33.78,-15.54],
   [33.64,4.81],[34.57,6.30],[33.68,7.34],[34.83,-9.75]];
  for(const [i,player] of players.entries()){
   const [x,z]=placements[i],seated=i<7;
   const backup=person('Backup player',team,side,x,z,{jacket:uniform,trousers:pants,helmet:helmetColor,trim:uniformTrim,seated,number:player.number,
    face:player.id?playerAppearance(player.id).skinTone:undefined});
   addNumber(backup,i,numbers);
   backup.withCoach=i>=10&&i<=12;
   if(i===4||i===5||i===0){
    tablet(backup.arms[0].elbow,0,-.208,-.084);
    backup.tablet=true;
   }
   if(i===1||i===2||i===5||i===6){
    const helmetStand=hinge(equipmentRig,side*(i===5?36.66:37.2),i===5?.19:.82,z+(i%2===0?.36:-.41));
    helmetStand.rotation.y=side*(Math.PI/2+.31);
    helmet(helmetStand,helmetColor,trim);
   }
  }

  for(const z of [tentDepth-2.95,tentDepth+2.95]){
   const medic=person('Athletic trainer',team,side,36.15,z,{jacket:0x32465a,longSleeve:true,cap:0x3d5670,trim:0x7e939b});
   piece(medic.body,'box',0xa6bcc3,.132,.385,-.19,.11,.067,.024);
   piece(medic.body,'box',navy,.13,.389,-.205,.074,.017,.005);
   piece(medic.arms[1].elbow,'box',navy,0,-.353,-.013,.33,.225,.205);
   piece(medic.arms[1].elbow,'box',0x74838c,0,-.372,-.119,.266,.012,.008);
   piece(medic.arms[1].elbow,'box',white,0,-.354,-.125,.070,.020,.008);
  }
  const crewJacket=0x647384;
  const attendant=person('Ball attendant',team,side,29.0,-6.2,{jacket:crewJacket,trousers:black,cap:0x27384a});
  piece(attendant.body,'box',0xdbb76a,0,.36,-.191,.257,.096,.021);
  piece(attendant.arms[1].elbow,'oval',0x854224,0,-.235,-.072,.119,.116,.198);
  piece(attendant.arms[1].elbow,'box',white,0,-.129,-.077,.028,.012,.115);
  for(let i=0;i<4;i++)piece(attendant.arms[1].elbow,'box',white,0,-.120,-.11+i*.023,.044,.008,.008);

  const equipment=person('Equipment staff',team,side,37.05,5.0,{jacket:0x445769,cap:jacket,longSleeve:true});
  piece(equipment.body,'box',0xbfc9d0,.136,.385,-.191,.102,.077,.017);
  piece(equipment.arms[0].elbow,'tube',0x288b79,0,-.236,-.062,.046,.228,.046);
  piece(equipment.arms[0].elbow,'tube',0xf16d42,0,-.108,-.062,.036,.045,.037);

  const videographer=person('Camera operator',team,side,33.75,35.8,{jacket:0x647260,cap:black,longSleeve:true,trim:0x393e45});
  piece(videographer.body,'box',0xa5b585,0,.372,-.195,.294,.122,.024);
  piece(videographer.body,'box',black,.237,.640,-.06,.25,.216,.45);
  piece(videographer.body,'box',0x4b545a,.142,.729,-.212,.106,.113,.076);
  piece(videographer.body,'box',black,.36,.656,.104,.094,.176,.128);
  for(const [z,r,l] of [[-.34,.093,.18],[-.444,.115,.063]]){
   const lens=piece(videographer.body,'tube',black,.237,.640,z,r,l,r);lens.rotation.x=Math.PI/2;
  }
  piece(videographer.body,'oval',0x34515d,.237,.640,-.482,.088,.085,.019);
  const shooter=person('Photographer',team,side,34.5,-34.7,{jacket:0x776d57,cap:black,longSleeve:true});
  piece(shooter.body,'box',0xc3b480,0,.351,-.192,.292,.117,.026);
  piece(shooter.body,'box',black,0,.64,-.26,.232,.145,.14);
  for(const [z,r,l] of [[-.393,.073,.22],[-.532,.099,.067]]){
   const lens=piece(shooter.body,'tube',z<-.5?black:0xc6ccc7,0,.64,z,r,l,r);lens.rotation.x=Math.PI/2;
  }
  piece(shooter.body,'oval',0x304850,0,.64,-.563,.072,.072,.016);
 }

 const chainCrew=[];
 for(const role of ['Down-marker operator','Back chain stick','Front chain stick']){
  const worker=person(role,null,1,role==='Down-marker operator'?29.13:29.62,0,{jacket:white,cap:black,trousers:black});
  piece(worker.body,'box',0xb5c0bc,0,.33,-.187,.25,.055,.023);
  piece(worker.body,'box',0xa3682e,.135,.413,-.183,.088,.084,.016);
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
 equipmentRig.updateMatrixWorld(true);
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
   const {role,team,root,home,body,head,arms,legs,index,seated}=p;
   const t=reducedMotion?0:time,beat=Math.sin(t*2.6+index*.87);
   const previousZ=root.position.z;
   root.position.copy(home);body.position.y=1;
   body.rotation.x=0;
   let gait=0;
   const track=spot?.z??line,follow=role==='Camera operator'||role==='Photographer';
   const cheerNow=cheer[team]>time&&!reducedMotion;
   if(role==='Ball attendant'){
    const position=clamp(line-3,-45,45),step=position-previousZ;
    root.position.z=reducedMotion?position:previousZ+clamp(step,-.21,.21);
    if(Math.abs(step)>.4)gait=Math.sin(time*10);
   }
   if(role==='Backup player'&&!seated)root.position.z+=beat*.12;
   if(seated){body.position.y=.665/root.scale.y;body.rotation.x=.14+beat*.035;}
   if(role==='Photographer')body.position.y=.89;
   if(role==='Athletic trainer'&&responding?.team===team&&game?.phase==='dead'&&time-responding.time<2.5&&!reducedMotion){
    const range=Math.hypot(responding.x-home.x,responding.z-home.z);
    const otherZ=2*tentDepth-home.z;
    if(range<=Math.hypot(responding.x-home.x,responding.z-otherZ)){
     const travel=clamp((time-responding.time)*7/Math.max(1,range),0,.94);
     root.position.x=THREE.MathUtils.lerp(home.x,responding.x,travel);
     root.position.z=THREE.MathUtils.lerp(home.z,responding.z,travel);
     gait=travel<.94?Math.sin(time*13):0;
     if(!gait&&travel>=.94)body.position.y=.80;
    }
   }
   const movingToInjury=role==='Athletic trainer'&&root.position.x!==home.x;
   const coachTalking=role==='Position coach'&&game?.phase!=='live';
   root.rotation.y=movingToInjury?facing(home.x,home.z,responding.x,responding.z)
    :coachTalking?facing(home.x,home.z,p.side*SIDELINE.bench,11.6)
    :facing(root.position.x,root.position.z,0,follow?track:root.position.z+Math.sign(track-root.position.z)*3);
   if(seated)root.rotation.y=p.side*Math.PI/2+beat*.07;
   if(p.withCoach&&game?.phase!=='live')root.rotation.y=facing(home.x,root.position.z,p.side*32.62,5.6)+beat*.075;
   head.rotation.x=follow?-.06:(seated&&p.tablet?-.32:0)+beat*.085;
   for(let i=0;i<2;i++){
    const sign=i===0?-1:1,{arm,elbow}=arms[i],{leg,knee}=legs[i];
    arm.rotation.set(-sign*gait*.53+beat*.10,0,sign*.085);
    elbow.rotation.x=.15+Math.max(0,gait*sign)*.30;
    leg.rotation.x=gait*sign*.47;
    knee.rotation.x=-Math.max(0,gait*sign)*.64;
    if(seated){
     leg.position.y=.639/root.scale.y;leg.rotation.x=1.49;knee.rotation.x=-1.61;
     arm.rotation.x=.66;elbow.rotation.x=.22+(i===0&&p.tablet?.16:0);
    }
    if(role==='Head coach'&&i===0){arm.rotation.x=.55+beat*.08;elbow.rotation.x=.72;}
    if(role==='Position coach'){arm.rotation.x=i===0?.79:.92+beat*.28;elbow.rotation.x=i===0?.89:.3;}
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
  for(const {mesh,anchor} of jerseyDecals){mesh.matrix.copy(anchor.matrixWorld);mesh.matrixWorldNeedsUpdate=true;}
  for(const {mesh,parts} of instances){
   parts.forEach(({part},i)=>mesh.setMatrixAt(i,part.matrixWorld));
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 update(0);
 return {group,update};
}
