import * as THREE from '../../vendor/three.module.js';
import {addHelmet} from './helmets.js?v=athletes2';
import {teamLogoImage,drawTeamLogo} from './team-branding.js?v=creators1';
import {playerAppearance} from './appearance.js?v=appearance1';
import {athleteProfile,addPortraitFace,headSections} from './athlete-detail.js?v=athletes2';

import {portraitHair} from './hair.js?v=athletes2';
import {animatePlayer} from './motion.js?v=divingplays1';
export {animatePlayer};
const lines=new Set(['LT','LG','C','RG','RT','DT','DE']);
const pantsColors={DAL:0xb3bdc2,SF:0xc6ad77,LV:0xb2b9be,TB:0x777065,PIT:0xe8b82c,NO:0xc6ae79,GB:0xeec12b,SEA:0x1d3042,NE:0x1b3044,JAX:0x192329};
const rgb=c=>'#'+new THREE.Color(c).getHexString();

function canvasTexture(width,height,draw){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 draw(canvas.getContext('2d'),width,height);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
function fabric(color,number,options){
 const texture=canvasTexture(512,512,(c,w,h)=>{
  c.fillStyle=rgb(color);c.fillRect(0,0,w,h);
  // Woven mesh and sewn panels stay attached to the curved jersey surface.
  for(let y=0;y<h;y+=4){c.fillStyle=y%8?'#ffffff0b':'#00000016';c.fillRect(0,y,w,1);}
  for(let y=1;y<h;y+=7)for(let x=(y%2)*3;x<w;x+=6){c.fillStyle='#00000019';c.fillRect(x,y,1,2);}
  // The shoulder yoke and the nameplate are sewn onto the cloth.
  c.strokeStyle='#00000038';c.lineWidth=2;
  for(const x of [0,256,512]){
   c.beginPath();c.moveTo(x,52);c.bezierCurveTo(x-18,145,x+17,327,x,507);c.stroke();
  }
  for(const x of [128,384]){
   c.beginPath();c.moveTo(x-128,62);c.quadraticCurveTo(x,26,x+128,62);c.stroke();
  }
  c.fillStyle='#00000011';c.fillRect(301,87,166,41);
  c.strokeStyle='#ffffff35';c.setLineDash([2,2]);c.strokeRect(304,90,160,35);c.setLineDash([]);
  const print=options.away?rgb(options.teamColor):options.numberColor||'#ffffff';
  c.fillStyle=print;
  c.strokeStyle=options.away?'#101b302e':rgb(options.accent??0x101820);c.lineWidth=4;c.lineJoin='round';
  c.font='900 194px Impact, "Arial Narrow", sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(const x of [128,384]){c.strokeText(String(number),x,283,144);c.fillText(String(number),x,283,144);}
  const words=(options.playerName||options.mark||'ARCHERBOX').toUpperCase().split(' ').filter(p=>!['JR.','JR','II','III','IV'].includes(p));
  c.font='700 26px "Arial Narrow", sans-serif';c.fillText(words.at(-1)||'ARCHERBOX',384,109,144);
  c.font='700 15px Arial';c.fillText(options.mark||'ARCHERBOX',128,106,108);
  c.fillStyle='#00000022';c.fillRect(0,h-14,w,14);
 });
 if(texture&&options.custom)teamLogoImage(options).then(image=>{if(image&&!texture.userData.disposed){const c=texture.image.getContext('2d');drawTeamLogo(c,image,101,130,54,54);texture.needsUpdate=true;}});
 return texture;
}
function knit(){return canvasTexture(64,64,(c,w,h)=>{c.fillStyle='#9d9d9d';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){c.fillStyle=(x+y)%8?'#bebebe':'#777777';c.fillRect(x,y,2,3);}});}
function pores(){return canvasTexture(64,64,(c,w,h)=>{c.fillStyle='#888888';c.fillRect(0,0,w,h);let seed=37;for(let i=0;i<2000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=Math.floor(seed/4294967296*w);seed=(Math.imul(seed,1664525)+1013904223)>>>0;c.fillStyle=i%2?'#a0a0a0':'#707070';c.fillRect(x,Math.floor(seed/4294967296*h),1,1);}});}

// Continuous tapered cross-sections replace the stacked ball-shaped limbs.
function shapedLimb(rings,segments=20){
 const p=[],uv=[],index=[],ascending=rings.at(-1)[0]>rings[0][0];
 for(const [y,rx,rz,cx=0,cz=0] of rings)for(let j=0;j<=segments;j++){const a=j/segments*Math.PI*2;p.push(cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz);uv.push(j/segments,y);}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const a=i*(segments+1)+j,b=a+segments+1;if(ascending)index.push(a,b,a+1,b,b+1,a+1);else index.push(a,a+1,b,b,a+1,b+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}

// Viewed from outside, U must increase toward the viewer's right on both sides.
// The seam stays at the right shoulder; chest/back text must never be mirrored.
function torsoGeometry(bulk,depth){
 const silhouette=[[.025,.272,.171],[.08,.262,.179],[.17,.269,.188],[.28,.290,.196],[.40,.320,.212],
  [.52,.365,.225],[.64,.393,.228],[.70,.406,.213],[.76,.393,.188],[.82,.329,.158],[.86,.205,.135]];
 const rings=[];
 for(let i=0;i<silhouette.length-1;i++){
  const low=silhouette[i],high=silhouette[i+1],rows=Math.ceil((high[0]-low[0])/.025);
  for(let row=0;row<rows;row++)rings.push(low.map((value,j)=>THREE.MathUtils.lerp(value,high[j],row/rows)));
 }
 rings.push(silhouette.at(-1));
 const segments=32,positions=[],uv=[],indices=[];
 for(const [y,rx,rz] of rings)for(let j=0;j<=segments;j++){
  const angle=j/segments*Math.PI*2,x=Math.cos(angle),z=Math.sin(angle);
  // Cloth bunches at the waist and pulls diagonally from the hidden side seams.
  const waist=Math.exp(-(((y-.17)/.14)**2));
  const sides=Math.abs(x)**1.5;
  const fold=waist*(.36+.64*sides)*(.008*Math.sin(y*73+x*5+z*2)+.0035*Math.sin(y*103-x*6));
  const ribs=.007*sides*Math.exp(-(((y-.46)/.18)**2))*Math.sin(y*63-x*z*5);
  positions.push(x*(rx+fold+ribs)*bulk,y,z*(rz+fold+ribs)*depth);
  uv.push(1-j/segments,(y-.025)/.835);
 }
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){
  const a=i*(segments+1)+j,b=a+segments+1;
  indices.push(a,b,a+1,b,b+1,a+1);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 // Share the lighting normal at the UV seam while keeping separate texture coordinates.
 const normals=geometry.getAttribute('normal'),first=new THREE.Vector3(),last=new THREE.Vector3();
 for(let i=0;i<rings.length;i++){
  const a=i*(segments+1),b=a+segments;
  first.fromBufferAttribute(normals,a).add(last.fromBufferAttribute(normals,b)).normalize();
  normals.setXYZ(a,first.x,first.y,first.z);
  normals.setXYZ(b,first.x,first.y,first.z);
 }
 return geometry;
}
// Merge only siblings on the same bone. Joints remain independently animated.
function batchParts(group){
 for(const child of [...group.children])if(child.isGroup)batchParts(child);
 const batches=new Map();for(const m of group.children)if(m.isMesh&&!Array.isArray(m.material)){if(!batches.has(m.material))batches.set(m.material,[]);batches.get(m.material).push(m);}
 for(const [material,parts] of batches){
  if(parts.length<2)continue;const position=[],normal=[],uv=[];
  for(const part of parts){part.updateMatrix();const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();g.applyMatrix4(part.matrix);const a=g.getAttribute('position'),n=g.getAttribute('normal'),t=g.getAttribute('uv');for(let i=0;i<a.count;i++){position.push(a.getX(i),a.getY(i),a.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i));uv.push(t?.getX(i)||0,t?.getY(i)||0);}g.dispose();group.remove(part);part.geometry.dispose();}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=parts.some(part=>part.castShadow);mesh.receiveShadow=parts.some(part=>part.receiveShadow);group.add(mesh);
 }
}

export function makePlayer(teamColor,number,options={}){
 const appearance=options.customProfile?{playerId:options.playerId,skinTone:options.customProfile.skinTone,matched:true,custom:true}:playerAppearance(options.playerId),role=options.role||'WR',profile=options.customProfile||athleteProfile(options.playerId,role),bulk=(lines.has(role)?1.15:role==='LB'?1.07:role==='QB'?.97:.94)*profile.mass;
 const power=lines.has(role)||role==='LB'||role==='TE',stocky=role==='RB';
 const muscle=(power?1.12:stocky?1.08:.99)*profile.mass;
 const torsoDepth=(power?1.09:stocky?1.03:.96)*Math.sqrt(profile.mass);
 const jerseyColor=options.away?0xf0f1eb:teamColor,root=new THREE.Group(),upperBody=new THREE.Group();upperBody.position.y=1.04;root.scale.x=.94;root.add(upperBody);
 const weave=knit();if(weave)weave.colorSpace=THREE.NoColorSpace;const jerseyMap=fabric(jerseyColor,number,{...options,teamColor});
 const uniform=new THREE.MeshStandardMaterial({color:jerseyMap?0xffffff:jerseyColor,map:jerseyMap,roughness:.91,bumpMap:weave,bumpScale:.018});
 const sleeve=new THREE.MeshStandardMaterial({color:jerseyColor,roughness:.9,bumpMap:weave,bumpScale:.015});
 const helmet=new THREE.MeshPhysicalMaterial({color:options.helmetColor??teamColor,roughness:.25,metalness:.10,clearcoat:1,clearcoatRoughness:.12});
 const shellTone=new THREE.Color(options.helmetColor??teamColor).getHSL({});if(shellTone.s<.18&&shellTone.l>.25&&shellTone.l<.72){helmet.metalness=.48;helmet.roughness=.32;}
 const pants=new THREE.MeshStandardMaterial({color:pantsColors[options.mark]??0xe7e9e2,roughness:.93,bumpMap:weave,bumpScale:.012});
 const micro=pores();if(micro){micro.colorSpace=THREE.NoColorSpace;micro.wrapS=micro.wrapT=THREE.RepeatWrapping;micro.repeat.set(3,3);}
 const skin=new THREE.MeshPhysicalMaterial({color:appearance.skinTone,roughness:.74,bumpMap:micro,bumpScale:.0025,clearcoat:.04,clearcoatRoughness:.72,specularIntensity:.3});skin.name='Player skin';
 const trim=new THREE.MeshStandardMaterial({color:options.mark==='DAL'&&options.away?teamColor:options.accent??0xffffff,roughness:.68});
 const rubber=new THREE.MeshStandardMaterial({color:0x11181d,roughness:.78});
 const leather=new THREE.MeshPhysicalMaterial({color:0x1a2229,roughness:.44,clearcoat:.25});
 const white=new THREE.MeshStandardMaterial({color:0xe9eae4,roughness:.78,bumpMap:weave,bumpScale:.004});
 const cage=new THREE.MeshStandardMaterial({color:0x747c80,metalness:.75,roughness:.32});
 const eye=new THREE.MeshStandardMaterial({color:0x16130e,roughness:.35});
 const add=(geo,mat,x=0,y=0,z=0,parent=root)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
 const oval=(mat,x,y,z,sx,sy,sz,parent=root)=>{const m=add(new THREE.SphereGeometry(1,16,12),mat,x,y,z,parent);m.scale.set(sx,sy,sz);return m;};
 const tube=(points,radius,mat,parent=root)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(4,points.length*3),radius,6,false),mat,0,0,0,parent);
 const band=(mat,x,y,z,w,h,d,parent=root)=>{const m=add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);return m;};
 add(torsoGeometry(bulk,torsoDepth),uniform,0,0,0,upperBody);
 oval(pants,0,.045,0,.31*bulk,.13,.20,upperBody);
 add(shapedLimb([[.037,.288*bulk,.184],[.062,.289*bulk,.186],[.086,.290*bulk,.185]],24),sleeve,0,0,0,upperBody);
 band(rubber,0,.054,-.186,.068,.028,.009,upperBody);
 // Pads blend into the shoulder yoke. Wideouts have a lower profile than linemen.
 const padSize=lines.has(role)?1.12:power?1.04:.9;
 for(const side of [-1,1]){
  const shift=side*.347*bulk;
  add(shapedLimb([
   [.63,.119*padSize,.149,shift],
   [.69,.170*padSize,.190,shift+side*.009],
   [.74,.171*padSize,.192,shift+side*.015],
   [.78,.151*padSize,.181,shift],
   [.82,.105*padSize,.146,shift-side*.023],
   [.844,.039,.093,shift-side*.058],
   [.85,.002,.005,shift-side*.072]
  ],24),sleeve,0,0,0,upperBody);
 }
 oval(skin,0,.923,.010,.095,.142,.110,upperBody);
 const collar=tube([[-.18,.855,-.13],[-.13,.82,-.18],[0,.775,-.19],[.13,.82,-.18],[.18,.855,-.13]],.018,rubber,upperBody);
 collar.name='Sewn V collar';

 const head=new THREE.Group();head.position.set(0,1.065,0);head.scale.setScalar(.80);upperBody.add(head);
 add(shapedLimb(headSections(profile.face),32),skin,0,0,0,head);
 for(const side of [-1,1]){
  const ear=oval(skin,side*.167,-.015,.015,.026,.055,.041,head);ear.rotation.z=-side*.17;
 }
 const facialFallback=new THREE.Group();head.add(facialFallback);
 oval(skin,0,-.036,-.212,.028,.046,.036,facialFallback);
 for(const side of [-1,1]){oval(white,side*.067,.034,-.19,.027,.010,.010,facialFallback);oval(eye,side*.067,.034,-.200,.009,.009,.005,facialFallback);oval(skin,side*.083,-.047,-.175,.062,.055,.035,facialFallback);tube([[side*.042,.06,-.195],[side*.067,.069,-.194],[side*.092,.059,-.181]],.005,rubber,facialFallback);}
 tube([[-.047,-.116,-.184],[0,-.119,-.201],[.047,-.116,-.184]],.0035,rubber,facialFallback);
 // Helmet and hair share the head bone, so they stay aligned through contact.
 const helmetRig=new THREE.Group(),hairRig=new THREE.Group();hairRig.visible=false;
 head.add(helmetRig,hairRig);
 const portrait=addPortraitFace(head,profile,root,facialFallback,options.spotlight?image=>{
  const hair=portraitHair(image,profile.face,appearance.skinTone);
  if(hair)hairRig.add(hair);
 }:undefined);
 addHelmet(helmetRig,{...options,role,teamColor},{helmet,rubber,white,skin,cage},canvasTexture);

 const arms=[],elbows=[],hands=[],handShapes=[],legs=[],knees=[],ankles=[];
 for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.418*bulk,.735,0);upperBody.add(arm);arms.push(arm);
  add(shapedLimb([[.058,.106,.130],[-.04,.143,.165,0,.008],[-.116,.137,.149,0,.006],[-.163,.112*muscle,.123*muscle]],24),sleeve,0,0,0,arm);
  const stripedDallasSleeve=options.mark==='DAL'&&options.away;
  const stripes=stripedDallasSleeve
   ?[[[-.041,.145,.167,0,.008],[-.071,.143,.161,0,.007]],[[-.093,.141,.157,0,.006],[-.119,.138,.152,0,.006]]]
   :[[[-.113,.139,.153,0,.006],[-.121,.137,.150,0,.005]]];
  for(const stripe of stripes)add(shapedLimb(stripe,24),trim,0,0,0,arm);
  // Dak's full sleeve and Lamb's short sleeve follow the same arm bones as their pads.
  const athlete=String(options.playerId),longSleeve=athlete==='2577417'&&side===-1,shortSleeve=athlete==='4241389'&&side===-1;
  add(shapedLimb([[-.12,.100,.102],[-.18,.115*muscle,.123*muscle,0,-.011],[-.226,.112*muscle,.119*muscle,side*.007,-.021],[-.29,.098*muscle,.102*muscle,side*.014,-.008],[-.35,.078,.081,side*.019]],20),longSleeve||shortSleeve?white:skin,0,0,0,arm);
  const elbow=new THREE.Group();elbow.position.set(side*.025,-.38,0);arm.add(elbow);elbow.rotation.order='YXZ';elbows.push(elbow);
  const forearmFabric=longSleeve?white:skin;
  oval(forearmFabric,0,.005,0,.084,.089,.088,elbow);
  add(shapedLimb([[0,.082,.085],[-.052,.094*muscle,.099*muscle,0,-.009],[-.103,.092*muscle,.088*muscle,0,-.004],[-.17,.076*muscle,.075*muscle],[-.23,.063,.057],[-.285,.058,.052]],20),forearmFabric,0,0,0,elbow);
  add(new THREE.CylinderGeometry(.064,.063,.045,18),white,0,-.282,0,elbow);
  const hand=new THREE.Group(),open=new THREE.Group(),fist=new THREE.Group();
  hand.position.set(0,-.338,-.01);elbow.add(hand);hand.add(open,fist);
  hands.push(hand);handShapes.push({open,fist});
  fist.name='Clenched glove';fist.visible=false;
  oval(leather,0,0,-.008,.066,.076,.034,open);oval(white,0,.012,.021,.052,.055,.012,open);
  for(let f=0;f<4;f++){const x=(f-1.5)*.029,len=f===3?.055:f===0?.068:.076;tube([[x,-.045,-.007],[x,-.077,-.014],[x,-.045-len,-.039],[x,-.04-len,-.061]],.013,leather,open);band(white,x,-.056,.011,.015,.027,.005,open);}
  const thumb=oval(leather,side*.066,-.012,-.029,.022,.044,.023,open);thumb.rotation.z=-side*.60;
  band(rubber,0,.068,0,.105,.026,.065,open);

  // Round each knuckle and tuck the thumb over the curled fingers.
  oval(leather,0,-.015,-.012,.067,.079,.040,fist);
  for(let f=0;f<4;f++){
   const x=side*(f-1.5)*.029,y=-.050-Math.sin((f+1)*Math.PI/5)*.023;
   oval(leather,x,y,-.029,.017,.025,.032,fist);
  }
  tube([[side*.057,-.006,-.029],[side*.040,-.021,-.055],[side*.010,-.040,-.063]],.017,leather,fist);

  const leg=new THREE.Group();leg.position.set(side*.19*bulk,1.025,0);root.add(leg);legs.push(leg);
  // Extra volume over the front of the thigh follows the pad beneath the pants.
  add(shapedLimb([[.06,.135*bulk,.157],[-.04,.155*bulk,.165],[-.12,.157*bulk,.174,0,-.011],
   [-.22,.149*bulk,.164,0,-.018],[-.31,.123*bulk,.13,0,-.015],[-.43,.10,.11,0,-.02]],24),pants,0,0,0,leg);
  const knee=new THREE.Group();knee.position.y=-.43;leg.add(knee);knees.push(knee);
  oval(pants,0,.024,-.023,.102,.078,.106,knee);
  add(shapedLimb([[0,.091,.093],[-.10,.094,.104,0,.018],[-.178,.084,.096,0,.025]],20),skin,0,0,0,knee);
  add(shapedLimb([[-.175,.086,.101,0,.025],[-.19,.09,.103,0,.025],[-.225,.073,.086,0,.019],
   [-.239,.079,.085,0,.017],[-.257,.069,.077,0,.014],[-.275,.070,.079,0,.013],[-.298,.064,.071,0,.011],
   [-.314,.065,.074,0,.010],[-.346,.059,.067,0,.006],[-.380,.055,.058]],18),rubber,0,0,0,knee);
  const ankle=new THREE.Group();ankle.position.set(0,-.40,0);knee.add(ankle);ankles.push(ankle);
  oval(leather,0,-.055,-.095,.094,.082,.188,ankle);
  oval(rubber,0,-.120,-.085,.099,.023,.204,ankle);
  oval(leather,0,.007,.025,.074,.091,.088,ankle);
  for(const x of [-.060,.060])for(const z of [-.21,-.10,.03])add(new THREE.ConeGeometry(.017,.030,6),rubber,x,-.145,z,ankle).rotation.x=Math.PI;
  for(let lace=0;lace<5;lace++)tube([[-.049,-.006,-.025-lace*.030],[0,.012,-.03-lace*.030],[.049,-.006,-.025-lace*.030]],.0045,white,ankle);
  tube([[-.072,-.056,.065],[-.082,-.06,-.14],[0,-.085,-.267],[.082,-.06,-.14],[.072,-.056,.065]],.006,white,ankle);
  tube([[side*.15*bulk,-.04,0],[side*.172*bulk,-.17,0],[side*.15*bulk,-.30,0],[side*.10*bulk,-.40,0]],.014,trim,leg);
 }
 const ballGrip=new THREE.Object3D();ballGrip.position.set(-.015,-.015,-.095);hands[1].add(ballGrip);
 const leftBallGrip=new THREE.Object3D();leftBallGrip.position.set(.015,-.015,-.095);hands[0].add(leftBallGrip);
 root.userData={arms,legs,elbows,knees,ankles,hands,handShapes,head,upperBody,ballGrip,leftBallGrip,catchBall:new THREE.Vector3(),uniform,helmet,helmetRig,hairRig,skin,appearance,profile,portrait,jerseyNumber:number,role,bulk,modelVersion:'athlete-2026'};
 batchParts(root);root.updateMatrixWorld(true);const height=new THREE.Box3().setFromObject(root).max.y,scale=profile.heightYards/height;root.scale.set(scale*.90,scale,scale*.96);
 animatePlayer(root,{moving:0,role},0,{ready:true});return root;
}

export function celebrationJoints(root,id,time,pose={}){
 const r=root.userData;r.upperBody.position.y=1.04;r.upperBody.rotation.set(0,0,0);r.head.rotation.set(0,0,0);
 for(let i=0;i<2;i++){
  r.legs[i].position.y=1.025;r.hands[i].rotation.set(0,0,0);
  const {open,fist}=r.handShapes[i];
  fist.visible=pose.fists===true;open.visible=!fist.visible;
  r.elbows[i].rotation.set(...(pose.elbows?.[i]??[.25,0,0]));
  r.knees[i].rotation.set(...(pose.knees?.[i]??[id==='backflip'&&time<.7?-.7:0,0,0]));
  r.ankles[i].rotation.set(0,0,0);
 }
}

export function playerEnvironment(sky){
 const texture=canvasTexture(256,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f7f8f3');g.addColorStop(.47,rgb(sky));g.addColorStop(.51,'#b0b6a6');g.addColorStop(.66,'#64825a');g.addColorStop(1,'#243b27');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fffef5';c.fillRect(33,27,32,7);c.fillStyle='#ffffff66';c.fillRect(165,31,37,6);
  c.fillStyle='#ffffff35';c.fillRect(20,55,110,3);c.fillRect(144,50,97,3);
  c.fillStyle='#32495777';c.fillRect(0,62,w,5);});
 if(texture)texture.mapping=THREE.EquirectangularReflectionMapping;return texture;
}
