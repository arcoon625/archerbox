import {holidayHat} from './holiday-gear.js?v=emotes1';
import {medalFace} from './medal-face.js?v=medal1';
import {buildSneaker,isSneaker} from './sneakers.js?v=kicks1';
import {petBuilders} from './pet-builders.js?v=emotes1';
import {makeBackGear} from './back-gear.js?v=emotes1';
import {makeGlitchMask} from './glitch-mask.js?v=glitchdrop1';
import * as THREE from '../vendor/three.module.js';
import {validateLook,itemById} from './catalog.js?v=emotes1';
import {surface,fabricType,roundedBox} from './surfaces.js?v=scan2';
import {buildCharacterHead,buildCharacterHair} from './character.js?v=emotes1';
import {makeShark} from '../games/shark-racing/sharks.js';
const mat=(color,metalness=0,roughness=.72)=>surface(color,metalness>.25?'metal':'polymer',{metalness,roughness});
function mesh(parent,geometry,material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(p,w,h,d,x,y,z,m){return mesh(p,roundedBox(w,h,d),m,x,y,z)}
function ball(p,r,x,y,z,m,sx=1,sy=1,sz=1){const o=mesh(p,new THREE.SphereGeometry(r,32,24),m,x,y,z);o.scale.set(sx,sy,sz);return o}
function cyl(p,r1,r2,h,x,y,z,m,n=24){return mesh(p,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function ring(p,r,t,x,y,z,m,rx=0,ry=0){const o=mesh(p,new THREE.TorusGeometry(r,t,12,40),m,x,y,z);o.rotation.set(rx,ry,0);return o}
function plate(p,pts,depth,x,y,z,m){const s=new THREE.Shape();pts.forEach(([px,py],i)=>i?s.lineTo(px,py):s.moveTo(px,py));s.closePath();return mesh(p,new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:2,steps:1}),m,x,y,z)}
function line(p,points,r,m){return mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(a=>new THREE.Vector3(...a))),24,r,6,false),m)}
const transparent=(color,opacity=.36)=>new THREE.MeshPhysicalMaterial({color,metalness:.08,roughness:.13,transparent:true,opacity,clearcoat:1,clearcoatRoughness:.09,ior:1.45,depthWrite:false});
function print(item,front=true){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.scale(2,2);const color=item.color,accent=item.accent,p=item.pattern;x.fillStyle=color;x.fillRect(0,0,256,256);x.fillStyle=accent;x.strokeStyle=accent;x.lineWidth=9;
 if(p==='lava'){x.fillStyle='#5b342c';x.fillRect(0,0,256,256);x.strokeStyle=accent;x.lineWidth=4;for(let i=0;i<9;i++){const px=i*37%256;x.beginPath();x.moveTo(px,0);for(let y=20;y<=256;y+=28)x.lineTo(px+Math.sin(y*.05+i)*16,y);x.stroke();x.lineWidth=2;x.beginPath();x.moveTo(px,110);x.lineTo(px+30,134);x.lineTo(px+44,185);x.stroke();x.lineWidth=4}}else if(['stripe','pinstripe','safety','rainbow','quilt','rib','knit','checker','argyle','camo','denim','ripped','patch'].includes(p)){if(p==='checker'||p==='argyle'){for(let y=0;y<256;y+=32)for(let a=0;a<256;a+=32)if((a+y)%64===0)x.fillRect(a,y,32,32)}else if(p==='camo'){for(let i=0;i<22;i++){x.fillStyle=i%2?accent:'#657967';x.beginPath();x.ellipse((i*79)%256,(i*113)%256,35,20,i,0,Math.PI*2);x.fill()}}else if(p==='denim'||p==='knit'||p==='rib'){x.globalAlpha=.25;for(let y=0;y<256;y+=7){x.beginPath();x.moveTo(0,y);x.lineTo(256,y+9);x.stroke()}x.globalAlpha=1;if(front&&p==='denim'&&item.category==='shirt'){x.strokeRect(33,100,62,65);x.strokeRect(161,100,62,65)}}else if(p==='ripped'){for(const y of [82,155]){x.fillRect(50,y,160,18);x.fillStyle=color;for(let i=0;i<12;i++)x.fillRect(48+i*13,y+4,4,9);x.fillStyle=accent}}else if(p==='patch'){x.fillRect(20,30,70,60);x.fillRect(110,155,90,60);x.strokeRect(150,40,76,60)}else if(p==='rainbow'){['#a77388','#c6a66c','#83a883','#78a3b3','#9f88b4'].forEach((a,i)=>{x.fillStyle=a;x.fillRect(0,32+i*36,256,36)})}else if(p==='quilt'){for(let y=-200;y<350;y+=42){x.beginPath();x.moveTo(0,y);x.lineTo(256,y+256);x.moveTo(0,y+256);x.lineTo(256,y);x.stroke()}}else{for(let y=p==='safety'?82:20;y<256;y+=p==='pinstripe'?22:63)x.fillRect(0,y,256,p==='pinstripe'?4:18)}}
 else if(['stars','moon','space','comet','circuit','pixel','cloud','candy','floral','leaves','wave','lava','scales','spots'].includes(p)){for(let i=0;i<16;i++){const a=25+i%4*65,b=20+Math.floor(i/4)*65;x.beginPath();if(p==='wave'){x.arc(a,b,24,0,Math.PI);x.stroke()}else if(p==='lava'){x.moveTo(a,b+24);x.lineTo(a+15,b-18);x.lineTo(a+34,b+24);x.closePath();x.fill()}else if(p==='leaves'||p==='scales'){x.ellipse(a,b,12,21,.65,0,Math.PI*2);x.fill()}else if(p==='circuit'){x.moveTo(a,b-10);x.lineTo(a,b+15);x.lineTo(a+25,b+15);x.stroke();x.arc(a,b-10,5,0,Math.PI*2);x.fill()}else if(p==='pixel'){x.fillRect(a,b,18,18);x.fillRect(a+18,b+18,18,18)}else if(p==='cloud'){x.arc(a,b,14,0,Math.PI*2);x.arc(a+17,b+3,12,0,Math.PI*2);x.fill()}else if(p==='moon'){x.arc(a,b,16,0,Math.PI*2);x.fill();x.fillStyle=color;x.beginPath();x.arc(a+8,b-5,14,0,Math.PI*2);x.fill();x.fillStyle=accent}else if(p==='comet'){x.arc(a,b,8,0,Math.PI*2);x.fill();x.moveTo(a,b);x.lineTo(a+20,b-17);x.stroke()}else if(p==='floral'){for(let j=0;j<5;j++){x.moveTo(a,b);x.arc(a+Math.sin(j*1.256)*12,b+Math.cos(j*1.256)*12,8,0,Math.PI*2)}x.fill()}else if(p==='stars'||p==='space'){for(let j=0;j<10;j++){const t=j*Math.PI/5,r=j%2?7:17;j?x.lineTo(a+Math.sin(t)*r,b+Math.cos(t)*r):x.moveTo(a,b+17)}x.closePath();x.fill()}else{x.arc(a,b,8,0,Math.PI*2);x.fill()}}}
 else if(front){x.textAlign='center';x.textBaseline='middle';x.font='900 86px Arial';let text={A:'A',BASE:'BASE',shark:'FIN',raccoon:'MASK',pizza:'PIZZA',robot:'01',metal:'✦',ninja:'忍',cross:'+',rocket:'↑',royal:'♛',pirate:'✦',chef:'CHEF',fish:'~',belt:'',pockets:'',plain:'',zip:'',fur:'',pads:''}[p]??p.toUpperCase();if(text.length>3)x.font='bold 44px Arial';x.fillText(text,128,136,210);if(p==='shark'){x.beginPath();x.moveTo(75,102);x.lineTo(148,46);x.lineTo(158,106);x.closePath();x.fill()}if(p==='raccoon'){x.fillRect(30,74,196,44);x.fillStyle=color;x.beginPath();x.arc(77,96,10,0,Math.PI*2);x.arc(176,96,10,0,Math.PI*2);x.fill()}}
 // Fine seams and fabric grain stay subtle at full size.
 x.globalAlpha=.14;x.fillStyle='#fff';for(let i=0;i<320;i++)x.fillRect((i*37)%256,(i*97)%256,1,1);x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function panel(p,w,h,x,y,z,item){let geo=new THREE.PlaneGeometry(w,h,18,6);if(item.category==='shirt'||item.category==='bottom'){const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const px=pos.getX(i);if(item.category==='shirt'){const py=pos.getY(i)+y,profile=[[.88,.267,.165],[.95,.273,.176],[1.14,.315,.192],[1.37,.35,.203],[1.48,.343,.19],[1.56,.245,.142]];let rx=.3,rz=.18;for(let j=0;j<profile.length-1;j++)if(py>=profile[j][0]&&py<=profile[j+1][0]){const t=(py-profile[j][0])/(profile[j+1][0]-profile[j][0]);rx=THREE.MathUtils.lerp(profile[j][1],profile[j+1][1],t);rz=THREE.MathUtils.lerp(profile[j][2],profile[j+1][2],t);break}const sx=px*rx/.35;pos.setX(i,sx);pos.setZ(i,rz*Math.sqrt(Math.max(0,1-(sx/rx)**2))-.204)}else{const py=pos.getY(i)+y,profile=[[0,.144,.164],[-.08,.15,.168],[-.24,.129,.153],[-.36,.107,.13],[-.49,.11,.134],[-.59,.095,.117],[-.65,.087,.108]];let rx=.144,rz=.164;if(h>.4)for(let j=0;j<profile.length-1;j++)if(py<=profile[j][0]&&py>=profile[j+1][0]){const t=(py-profile[j][0])/(profile[j+1][0]-profile[j][0]);rx=THREE.MathUtils.lerp(profile[j][1],profile[j+1][1],t);rz=THREE.MathUtils.lerp(profile[j][2],profile[j+1][2],t);break;}const nx=px*rx/(w/2);pos.setX(i,nx);pos.setZ(i,rz*Math.sqrt(Math.max(0,1-(nx/rx)**2))-.168);}}geo.computeVertexNormals()}return mesh(p,geo,surface('#ffffff',fabricType(item),{map:print(item),roughness:.83,side:THREE.DoubleSide}),x,y,z)}
function loft(parent,sections,material,x=0,y=0,z=0){const positions=[],uv=[],indices=[],around=32;sections.forEach(([py,rx,rz],i)=>{for(let j=0;j<=around;j++){const angle=j/around*Math.PI*2;positions.push(Math.sin(angle)*rx,py,Math.cos(angle)*rz);uv.push(j/around,i/(sections.length-1));if(i<sections.length-1&&j<around){const n=i*(around+1)+j;if(sections.at(-1)[0]>sections[0][0])indices.push(n,n+1,n+around+1,n+1,n+around+2,n+around+1);else indices.push(n,n+around+1,n+1,n+1,n+around+1,n+around+2)}}});const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return mesh(parent,geometry,material,x,y,z)}
function stitch(parent,points,color='#c4b596',radius=.0018){return line(parent,points,radius,surface(color,'cotton'))}
function cap(g,c,a,kind='cap',pattern='A'){
 const dome=mesh(g,new THREE.SphereGeometry(.255,40,24,0,Math.PI*2,0,Math.PI/2),c,0,2.015,0);dome.scale.set(1,.65,.91);
 const positions=[],uv=[],indices=[];
 for(let row=0;row<=10;row++)for(let j=0;j<=24;j++){const v=row/10,u=j/12-1,width=.225+.035*Math.sin(v*Math.PI)-.075*v*v;positions.push(u*width,2.015-.016*v*v-.018*u*u,.13+.3*v);uv.push(j/24,v);if(row<10&&j<24){const n=row*25+j;indices.push(n,n+25,n+1,n+1,n+25,n+26);}}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();const brim=mesh(g,geometry,c.clone());brim.material.side=THREE.DoubleSide;
 for(const v of [.5,.75,.95])stitch(g,Array.from({length:13},(_,i)=>{const u=i/6-1;return[u*(.225+.035*Math.sin(v*Math.PI)-.075*v*v),2.018-.016*v*v-.018*u*u,.13+.3*v]}),a.color.getStyle(),.0009);
 if(kind==='visorcap')dome.visible=false;
 if(kind==='propeller'){cyl(g,.023,.023,.13,0,2.235,0,a);const blade=box(g,.57,.014,.078,0,2.31,0,a);blade.rotation.y=.5;g.userData.rotor=blade;}
 if(kind==='sharkcap')plate(g,[[-.13,0],[.04,.23],[.15,0]],.022,0,2.18,-.1,a).rotation.y=Math.PI/2;
 for(let i=0;i<6;i++){const angle=i*Math.PI/3;stitch(g,[[Math.sin(angle)*.252,2.02,Math.cos(angle)*.23],[Math.sin(angle)*.205,2.11,Math.cos(angle)*.187],[0,2.18,0]],a.color.getStyle(),.001);}
 ball(g,.018,0,2.184,0,a,1,.5,1);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle=a.color.getStyle();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 170px Arial';ctx.fillText(pattern==='A'?'A':pattern==='moon'?'☾':pattern==='stars'?'✦':pattern==='stripe'?'///':'✦',128,140,220);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;mesh(g,new THREE.PlaneGeometry(.09,.083),new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.15,roughness:.92,polygonOffset:true,polygonOffsetFactor:-1}),0,2.086,.224);
 return brim;
}
function helmet(g,c,a,type){const m=ball(g,.35,0,1.97,0,c,1,1.02,.9);if(['helmet','hardhat','firehat','pith'].includes(type)){m.scale.y=.6;m.position.y=2.12;if(type==='hardhat'){box(g,.12,.1,.58,0,2.35,0,a);ball(g,.35,0,2.04,.05,c,1.2,.12,1.1)}if(type==='firehat'||type==='pith')ball(g,.36,0,2.025,-.05,c,1.26,.1,1.25);return}const visor=ball(g,.3,0,1.95,.13,transparent(a.color.getStyle()),1,.6,.66);box(g,.55,.1,.17,0,1.76,.19,c);if(type==='knight'){for(let i=-2;i<=2;i++)box(g,.025,.25,.02,i*.07,1.96,.336,mat('#354852'))}if(type==='spacehelmet'||type==='rockethelmet'){ring(g,.3,.035,0,1.98,.08,a,Math.PI/2);box(g,.15,.22,.18,-.34,1.94,0,a);box(g,.15,.22,.18,.34,1.94,0,a);if(type==='rockethelmet')for(const s of [-1,1])cyl(g,.04,.08,.32,s*.34,2.12,-.1,a)}if(type==='racinghelmet')box(g,.55,.045,.015,0,2.07,.334,a);}
function headwear(item){if(['cloverhat','pumpkinhat','partyhat','fireworkcrown'].includes(item.kind))return holidayHat(item);const g=new THREE.Group(),k=item.kind,p=item.pattern,c=surface(item.color,fabricType(item)),a=surface(item.accent,['crown','tiara','icecrown','knight','viking'].includes(k)?'metal':fabricType(item));
 if(['cap','propeller','sharkcap','visorcap'].includes(k)){cap(g,c,a,k,p);g.position.y=.095;}
 else if(['beanie','earflap'].includes(k)){const o=mesh(g,new THREE.SphereGeometry(.31,24,16,0,Math.PI*2,0,Math.PI*.57),c,0,2.09,0);o.scale.y=1.2;box(g,.61,.12,.53,0,2.12,0,a);if(p==='pom')ball(g,.12,0,2.42,0,a);if(k==='earflap')for(const s of [-1,1]){box(g,.1,.28,.25,s*.31,1.92,0,c);line(g,[[s*.33,1.81,.05],[s*.36,1.6,.06]],.017,a)}}
 else if(k==='headband'){box(g,.575,.1,.5,0,2.03,0,c);box(g,.09,.11,.02,0,2.03,.265,a);line(g,[[.27,2.03,-.15],[.38,1.93,-.22],[.34,1.78,-.2]],.028,c)}
 else if(['headphones','catphones'].includes(k)){ring(g,.32,.043,0,2.06,0,c);for(const s of [-1,1]){box(g,.12,.29,.27,s*.33,1.94,0,c);box(g,.026,.19,.19,s*.405,1.94,0,a);if(k==='catphones')plate(g,[[-.12,0],[0,.23],[.12,0]],.05,s*.22,2.26,-.07,a)}}
 else if(['helmet','hardhat','firehat','pith','spacehelmet','rockethelmet','knight','racinghelmet'].includes(k))helmet(g,c,a,k);
 else if(k==='viking'){helmet(g,c,a,'helmet');for(const s of [-1,1])line(g,[[s*.25,2.2,0],[s*.46,2.3,0],[s*.49,2.48,0],[s*.38,2.55,0]],.065,a)}
 else if(['crown','icecrown','tiara'].includes(k)){ring(g,.3,.043,0,2.05,0,c,Math.PI/2);for(let i=0;i<(k==='tiara'?5:8);i++){const angle=(k==='tiara'?(i-2)*.3:i*Math.PI/4),x=Math.sin(angle)*.3,z=Math.cos(angle)*.27,h=k==='icecrown'?.22+(i%3)*.09:.17;cyl(g,0,.065,h,x,2.12+h/2,z,c,4);ball(g,.035,x,2.12+h,z,a)}}
 else if(['wizard','nightcap'].includes(k)){cyl(g,0,.33,.68,0,2.4,0,c);ball(g,.4,0,2.07,0,c,1,.055,.85);ball(g,.06,.02,2.75,0,a);for(let i=0;i<5;i++)ball(g,.022,Math.sin(i*2)*.18,2.2+i*.07,.17,a)}
 else if(['sunhat','cowboy','bucket','fedora','beret','pirate'].includes(k)){const brim=ball(g,.48,0,2.055,0,c,1,.08,.85);const top=cyl(g,k==='bucket'?.25:.27,.3,k==='beret'?.11:.29,0,2.2,0,c,k==='pirate'?3:32);if(k==='cowboy'){brim.rotation.z=.08;top.scale.x=.75}if(k==='beret'){top.position.x=.055;top.rotation.z=-.15;ball(g,.04,.08,2.32,0,a)}else cyl(g,.3,.3,.052,0,2.105,0,a);if(k==='sunhat')for(let i=0;i<7;i++)ball(g,.024,.31*Math.sin(i),2.14,.27*Math.cos(i),a)}
 else if(k==='chef'){cyl(g,.28,.28,.2,0,2.15,0,c);for(const [x,z] of [[0,0],[-.2,0],[.2,0],[0,.16],[0,-.16]])ball(g,.2,x,2.42,z,c);box(g,.18,.055,.01,0,2.18,.29,a)}
 else if(k==='graduation'){cyl(g,.27,.27,.16,0,2.13,0,c);box(g,.65,.045,.65,0,2.24,0,c);line(g,[[0,2.27,0],[.33,2.27,.25],[.35,2.04,.28]],.012,a);cyl(g,.02,.04,.1,.35,2.01,.28,a)}
 else if(['laurel','flowers'].includes(k)){for(let i=0;i<12;i++){const angle=i*Math.PI/6,x=Math.sin(angle)*.32,z=Math.cos(angle)*.27;const leaf=ball(g,k==='flowers'?.075:.065,x,2.12,z,i%2?c:a,k==='flowers'?1:.6,.65,1.3);leaf.rotation.z=-angle;if(k==='flowers')ball(g,.022,x,2.18,z,a)}}
 else if(k==='halo')ring(g,.38,.025,0,2.43,0,new THREE.MeshStandardMaterial({color:item.color,emissive:item.color,emissiveIntensity:.65}),Math.PI/2);
 else if(k==='saturn'){ball(g,.18,0,2.54,0,c);ring(g,.3,.025,0,2.54,0,a,1.1,.2)}
 else if(['horns','unicorn','antenna'].includes(k)){if(k==='unicorn'){const h=cyl(g,0,.095,.4,0,2.34,.12,a);h.rotation.x=.2;for(let i=0;i<4;i++)ring(g,.075-i*.015,.007,0,2.2+i*.07,.12,c,Math.PI/2)}else for(const s of [-1,1]){if(k==='antenna'){line(g,[[s*.23,2.12,0],[s*.3,2.46,0]],.018,c);ball(g,.06,s*.3,2.46,0,a)}else{const h=cyl(g,0,.09,.4,s*.24,2.29,0,c);h.rotation.z=-s*.4}}}
 else if(['hood','dragonhood','raccoonhood'].includes(k)){box(g,.57,.62,.17,0,1.99,-.22,c);for(const side of [-1,1])box(g,.11,.59,.46,side*.3,1.96,0,c);const top=mesh(g,new THREE.SphereGeometry(.35,24,16,0,Math.PI*2,0,Math.PI/2),c,0,2.11,0);top.scale.set(1,.55,.9);if(k==='dragonhood'){for(const s of [-1,1])cyl(g,0,.075,.22,s*.24,2.33,-.05,a);for(let i=0;i<3;i++)cyl(g,0,.06,.14,0,2.22-i*.13,-.34,a)}if(k==='raccoonhood'){for(const s of [-1,1])ball(g,.09,s*.22,2.25,0,a);box(g,.47,.07,.03,0,2.105,.25,a)}}
 else if(k==='bow'||k==='clips'){for(const s of [-1,1]){const b=ball(g,k==='bow'?.16:.085,s*(k==='bow'?.16:.27),2.26,.05,c,1.15,.72,.36);b.rotation.z=s*.4;ball(g,.025,s*.17,2.29,.1,a)}ball(g,.065,0,2.25,.065,a)}
 else if(k==='mushroom'){const dome=mesh(g,new THREE.SphereGeometry(.46,24,16,0,Math.PI*2,0,Math.PI*.5),c,0,2.1,0);dome.scale.y=.7;for(let i=0;i<9;i++)ball(g,.048,Math.sin(i*2.4)*(.16+i%3*.06),2.36-i%3*.045,Math.cos(i*2.4)*(.16+i%3*.06),a,1,.45,1)}
 else if(k==='pizza'){plate(g,[[-.35,0],[.35,0],[0,.52]],.055,0,2.08,-.03,c);line(g,[[-.33,2.08,.03],[0,2.05,.03],[.33,2.08,.03]],.03,a);for(const [x,y] of [[-.12,2.17],[.12,2.19],[0,2.35]])ball(g,.038,x,y,.038,mat('#b56955'),1,1,.3)}
 if(k==='beanie'||k==='earflap'){for(let i=0;i<24;i++){const angle=i*Math.PI/12;line(g,[[Math.sin(angle)*.305,2.12,Math.cos(angle)*.305],[Math.sin(angle)*.278,2.3,Math.cos(angle)*.278],[Math.sin(angle)*.12,2.425,Math.cos(angle)*.12]],.003,c)}}if(k==='headphones'||k==='catphones')for(const side of [-1,1]){box(g,.053,.245,.205,side*.291,1.94,0,surface('#283833','leather'));ring(g,.075,.008,side*.405,1.94,0,a,0,Math.PI/2)}if(['helmet','hardhat','firehat','racinghelmet'].includes(k))for(const side of [-1,1])for(let i=0;i<3;i++)ball(g,.012,side*(.14+i*.035),2.16,.226,surface('#32423c','rubber'),1,.4,.5);if(k==='sunhat'||k==='cowboy'||k==='bucket'){for(const side of [-1,1])stitch(g,[[side*.27,2.05,.19],[side*.4,2.052,.22],[side*.3,2.05,.33]],item.accent)}g.userData.item=item.id;return g;
}
function facewear(item){const g=new THREE.Group(),k=item.kind,p=item.pattern,c=surface(item.color,['mask','bandana','balaclava'].includes(k)?'cotton':'polymer'),a=surface(item.accent,['glasses','aviator','monocle'].includes(k)?'metal':'polymer'),dark=surface('#253d48','rubber'),z=.273;
 if(['glasses','aviator','sportglasses','heartglasses','starglasses','pixelglasses','goggles','nightvision'].includes(k)){box(g,.12,.021,.028,0,1.93,z+.015,c);for(const s of [-1,1]){if(['glasses','aviator'].includes(k)&&p!=='square'){ring(g,k==='aviator'?.13:.115,.014,s*.14,1.94,z,c);ball(g,.099,s*.14,1.94,z+.006,transparent(k==='aviator'?item.accent:'#bcd8e0',k==='aviator'?.86:.36),1,1,.08)}else if(k==='heartglasses'||k==='starglasses'){const pts=k==='heartglasses'?[[-.12,.04],[-.08,.11],[0,.08],[.08,.11],[.12,.04],[0,-.12]]:Array.from({length:10},(_,i)=>[Math.sin(i*Math.PI/5)*(i%2?.06:.13),Math.cos(i*Math.PI/5)*(i%2?.06:.13)]);plate(g,pts,.019,s*.15,1.96,z,c);if(p==='candy heart')plate(g,pts.map(([x,y])=>[x*.77,y*.77]),.009,s*.15,1.96,z+.024,a)}else if(k==='nightvision'){const tube=cyl(g,.072,.079,.18,s*.12,1.95,z+.09,c);tube.rotation.x=Math.PI/2;ball(g,.067,s*.12,1.95,z+.2,a,1,1,.08)}else{for(const y of [-.075,.075])box(g,.245,.025,.075,s*.13,1.94+y,z,c);for(const x of [-.112,.112])box(g,.023,.15,.075,s*.13+x,1.94,z,c);box(g,.195,.12,.015,s*.13,1.94,z+.052,p==='weld'?dark:transparent(item.accent));if(k==='pixelglasses')for(let i=0;i<3;i++)box(g,.035,.03,.009,s*.13-.07+i*.05,1.94,z+.065,a)}box(g,.025,.027,.29,s*.28,1.96,.11,c)}if(k==='goggles')box(g,.6,.065,.49,0,1.94,-.015,c);}
 else if(['scuba','oxygen','snorkel'].includes(k)){for(const y of [-.102,.102])box(g,.51,.032,.07,0,1.94+y,z,c);for(const x of [-.24,.24])box(g,.032,.2,.07,x,1.94,z,c);box(g,.43,.17,.009,0,1.94,z+.041,transparent(item.accent));const reg=cyl(g,.074,.074,.075,0,1.74,z+.05,c);reg.rotation.x=Math.PI/2;ring(g,.05,.012,0,1.74,z+.095,a);line(g,[[.04,1.74,.31],[.28,1.7,.27],[.4,1.94,.05],[.39,2.31,.03]],.032,a);if(k==='scuba'){cyl(g,.08,.08,.62,.35,1.25,-.29,c);cyl(g,.08,.08,.62,-.35,1.25,-.29,c);box(g,.7,.04,.08,0,1.36,0,c)}}
 else if(k==='gasmask'){ball(g,.19,0,1.77,z,c,1,.72,.5);for(const s of [-1,1]){ring(g,.097,.018,s*.14,1.96,z,c);ball(g,.075,s*.14,1.96,z,transparent(item.accent),1,1,.1);const f=cyl(g,.084,.084,.13,s*.17,1.77,z+.1,a);f.rotation.x=Math.PI/2;ring(g,.065,.012,s*.17,1.77,z+.176,dark)}}
 else if(['robotmask','knightmask','visor','dragonmask','balaclava'].includes(k)){box(g,.52,k==='visor'?.21:.39,.09,0,1.92,z,c);if(k==='balaclava')ball(g,.31,0,1.93,-.008,c,1,1,.87);box(g,.4,.086,.02,0,1.99,z+.06,k==='visor'?a:dark);if(k==='robotmask'){for(const s of [-1,1])box(g,.13,.046,.027,s*.13,1.99,z+.08,a);for(let i=0;i<4;i++)box(g,.029,.027,.02,-.1+i*.06,1.79,z+.064,a)}if(k==='knightmask')for(let i=0;i<4;i++)box(g,.027,.16,.02,-.1+i*.07,1.84,z+.06,dark);if(k==='dragonmask')for(const s of [-1,1]){cyl(g,0,.05,.18,s*.23,2.06,z,c);ball(g,.025,s*.15,1.94,z+.06,a)}}
 else if(['mask','bandana'].includes(k)){if(k==='bandana')plate(g,[[-.25,.09],[.25,.09],[0,-.21]],.03,0,1.78,z,c);else box(g,.42,.19,.055,0,1.78,z,c);for(const s of [-1,1])line(g,[[s*.22,1.81,.27],[s*.28,1.88,.13],[s*.22,1.82,-.08]],.009,a)}
 else if(['hero','masquerade','butterflymask','raccoonmask'].includes(k)){for(const s of [-1,1]){ring(g,.09,.034,s*.135,1.955,z+.02,c);if(k==='butterflymask'||k==='masquerade')plate(g,[[0,-.1],[s*.16,-.04],[s*.24,.14],[s*.04,.16]],.02,s*.13,1.96,z,c)}box(g,.12,.06,.019,0,1.98,z+.04,a)}
 else if(k==='eyepatch'||k==='monocle'){const s=k==='eyepatch'?1:-1;ring(g,.1,k==='monocle'?.011:.026,s*.14,1.95,z,c);ball(g,.09,s*.14,1.95,z,k==='eyepatch'?c:transparent(item.accent),1,1,.15);if(k==='eyepatch')line(g,[[-.27,1.85,.25],[0,1.98,.29],[.27,2.06,.24]],.012,c);else line(g,[[-.21,1.89,.27],[-.3,1.72,.28],[-.3,1.61,.2]],.006,a)}
 else if(k==='mustache'){for(const s of [-1,1])line(g,[[0,1.78,.282],[s*.12,1.74,.285],[s*.2,1.79,.286],[s*.16,1.83,.28]],p==='handlebar'?.025:.018,c)}
 else if(k==='nose')ball(g,.07,0,1.86,.31,c);
 else if(k==='bubble')ball(g,.14,0,1.73,.39,transparent(item.color));
 else if(k==='smile'){box(g,.28,.055,.012,0,1.755,z,c);for(let i=0;i<5;i++)box(g,.002,.043,.004,-.11+i*.056,1.755,z+.01,a)}
 else if(k==='whiskers')for(const s of [-1,1])for(let i=0;i<3;i++)line(g,[[s*.08,1.8,.274],[s*.24,1.81+(i-1)*.048,.275]],.006,c);
 else if(k==='paint'){for(const s of [-1,1]){if(p==='sport')box(g,.16,.045,.01,s*.16,1.86,z,c);else{plate(g,[[-.035,-.04],[0,.04],[.015,.012],[.035,.06],[.024,-.02]],.004,s*.17,1.85,z,c);ball(g,.018,s*.21,1.8,z,a,1,1,.12)}}}
 if(['glasses','aviator','goggles','scuba','sportglasses','nightvision','gasmask'].includes(k))for(const side of [-1,1]){ball(g,.009,side*.266,1.96,.252,surface('#aeb8ae','metal'));box(g,.026,.045,.055,side*.26,1.956,.215,surface('#c0c6b9','metal'))}if(k==='gasmask')for(const side of [-1,1])for(let i=0;i<5;i++)box(g,.006,.068,.009,side*.17-.028+i*.014,1.77,z+.187,dark);g.userData.item=item.id;return g;
}
function goldChain(item,shirt) {
 const chain=new THREE.Group();
 chain.name=item.name;
 const thickShirt=['armor','spacesuit','puffer'].includes(shirt?.kind);
 const front=thickShirt?.34:.255;
 const points=[
  [-.13,1.575,-.047],[-.18,1.53,.07],[-.175,1.46,front-.05],
  [-.098,1.34,front],[0,1.31,front+.005],[.098,1.34,front],
  [.175,1.46,front-.05],[.18,1.53,.07],[.13,1.575,-.047],
  [0,1.59,-.107]
 ].map(point=>new THREE.Vector3(...point));
 const curve=new THREE.CatmullRomCurve3(points,true);
 const gold=new THREE.MeshStandardMaterial({color:item.color,metalness:.83,roughness:.25});
 const link=new THREE.TorusGeometry(.014,.0046,7,16);
 const up=new THREE.Vector3(0,1,0);
 const links=2*Math.round(curve.getLength()/.057);
 for(let i=0;i<links;i++){
  const t=i/links;
  const ring=mesh(chain,link,gold);
  ring.position.copy(curve.getPointAt(t));
  ring.quaternion.setFromUnitVectors(up,curve.getTangentAt(t));
  ring.rotateY(i%2===0?-.24:Math.PI/2-.24);
  ring.scale.set(1,1.56,1);
 }
 return chain;
}

function pendantCord(group,front,material,radius) {
 const points=[[-.12,1.57,-.055],[-.155,1.55,.053],[-.144,1.48,front-.045],
  [-.071,1.373,front],[0,1.328,front],[.071,1.373,front],[.144,1.48,front-.045],
  [.155,1.55,.053],[.12,1.57,-.055],[0,1.59,-.105]];
 mesh(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),true),56,radius,8,true),material);
}

function sharkTooth(group,y,z,enamel,dentin) {
 const tooth=new THREE.Group();
 tooth.name='Great white tooth';
 tooth.position.set(0,y,z);
 group.add(tooth);

 // Each cross section tapers to a cutting edge around a gently raised enamel face.
 const rows=40,ring=20,positions=[],uv=[],indices=[];
 for(let row=0;row<=rows;row++){
  const t=row/rows;
  const tipCurve=-.011*t*t;
  const notch=row>1&&row<rows-2&&row%3===1 ? .0033*(1-t*.65) : 0;
  const width=.079*Math.pow(1-t,.89)+.0005-notch;
  const thickness=.016*Math.pow(1-t,.71)+.0005;
  for(let column=0;column<=ring;column++){
   const angle=column/ring*Math.PI*2;
   positions.push(tipCurve+Math.cos(angle)*width,.038-.169*t,Math.sin(angle)*thickness);
   uv.push(column/ring,t);
   if(row<rows&&column<ring){
    const a=row*(ring+1)+column,b=a+ring+1;
    indices.push(a,a+1,b,b,a+1,b+1);
   }
  }
 }
 const crown=new THREE.BufferGeometry();
 crown.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 crown.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 crown.setIndex(indices);
 crown.computeVertexNormals();
 mesh(tooth,crown,enamel).name='Serrated enamel crown';
 const rootShape=new THREE.Shape();
 rootShape.moveTo(-.082,.022);
 rootShape.quadraticCurveTo(-.094,.052,-.073,.065);
 rootShape.quadraticCurveTo(-.046,.073,-.024,.058);
 rootShape.quadraticCurveTo(0,.047,.024,.058);
 rootShape.quadraticCurveTo(.058,.073,.082,.058);
 rootShape.quadraticCurveTo(.096,.044,.081,.023);
 rootShape.quadraticCurveTo(0,.037,-.082,.022);
 const geometry=new THREE.ExtrudeGeometry(rootShape,{
  depth:.027,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:3,curveSegments:12
 });
 mesh(tooth,geometry,dentin,0,0,-.0135).name='Two-lobed root';
}

function neckwear(item,shirt) {
 if(item.kind==='chain')return goldChain(item,shirt);
 const group=new THREE.Group();
 group.name=item.name;
 const front=['armor','spacesuit','puffer'].includes(shirt?.kind) ? .35 : .259;
 if(item.kind==='bowtie'){
  const tieFront=front-.057;
  const satin=surface(item.color,'cotton',{roughness:.43});
  const trim=surface(item.accent,'cotton',{roughness:.51});
  ring(group,.111,.014,0,1.564,0,satin,Math.PI/2);
  line(group,[[0,1.565,.104],[0,1.548,.144],[0,1.533,tieFront-.019]],.023,satin);
  for(const side of [-1,1]){
   const fold=plate(group,[[0,.012],[side*.082,.042],[side*.169,.065],[side*.174,-.062],[side*.071,-.039],[0,-.013]],
    .027,0,1.532,tieFront-.022,satin);
   fold.rotation.y=side*.14;
   line(group,[[side*.025,1.527,tieFront],[side*.076,1.535,tieFront-.004],[side*.116,1.548,tieFront-.018]],.0035,trim);
  }
  box(group,.069,.073,.049,0,1.533,tieFront,satin);
  return group;
 }
 if(item.kind==='sharktooth'){
  const cord=surface(item.accent,'leather',{roughness:.84});
  const ivory=surface(item.color,'ceramic',{roughness:.42});
  const root=surface('#b2a384','ceramic',{roughness:.57});
  pendantCord(group,front,cord,.010);
  for(const side of [-1,1]){
   ball(group,.019,side*.039,1.354,front,surface('#9b6744','wood'),.88,1,1);
   ball(group,.012,side*.063,1.368,front,surface('#593c2e','wood'));
  }
  sharkTooth(group,1.248,front+.015,ivory,root);
  ring(group,.019,.0048,0,1.321,front+.016,root);
  return group;
 }
 const gold=surface(item.color,'metal',{metalness:.62,roughness:.31});
 const ribbon=surface(item.accent,'cotton');
 pendantCord(group,front,ribbon,.014);
 for(const side of [-1,1]){
  const band=plate(group,[[side*.011,0],[side*.036,.002],[side*.151,.182],[side*.124,.191]],.009,0,1.321,front+.009,ribbon);
  band.rotation.x=.11;
 }
 ring(group,.019,.005,0,1.319,front+.016,gold);
 const faceZ=front+.031;
 const disc=cyl(group,.113,.113,.025,0,1.196,faceZ,gold,48);
 disc.rotation.x=Math.PI/2;
 ring(group,.104,.005,0,1.196,faceZ+.018,gold);
 mesh(group,new THREE.CircleGeometry(.103,48),new THREE.MeshBasicMaterial({map:medalFace()}),0,1.196,faceZ+.018);
 return group;
}

function classicHoodie(rig,arms,cloth,trim) {
 const pocket=plate(rig,[[-.22,0],[.22,0],[.18,.075],[.128,.145],[-.128,.145],[-.18,.075]],.025,0,.952,.218,cloth);
 pocket.name='Kangaroo pocket';
 for(const side of [-1,1]){
  line(rig,[[side*.19,1.008,.248],[side*.16,1.065,.249],[side*.132,1.092,.249]],.0035,trim);
  line(rig,[[side*.105,1.56,.145],[side*.118,1.50,.203],[side*.117,1.405,.235],[side*.132,1.37,.245]],.008,trim);
  box(rig,.015,.038,.015,side*.132,1.366,.245,trim);
 }
 for(const arm of arms){
  box(arm.userData.elbow,.206,.288,.23,0,-.103,.006,cloth);
  box(arm.userData.elbow,.196,.053,.217,0,-.224,.009,cloth);
 }
}

function shirtDetails(rig,item,arms){const c=surface(item.color,fabricType(item)),a=surface(item.accent,fabricType(item)),k=item.kind;panel(rig,.66,.65,0,1.22,.216,item);for(const side of [-1,1])stitch(rig,[[side*.31,1.43,.145],[side*.28,1.16,.16],[side*.265,.94,.15]],item.accent);stitch(rig,[[-.27,.918,.137],[0,.918,.217],[.27,.918,.137]],item.accent);for(const arm of arms)ring(arm,.114,.0025,0,-.32,0,surface(item.accent,'cotton'),Math.PI/2);if(['jacket','varsity','bomber','raincoat','puffer','parka','coat','buttonshirt','scrubs','jumpsuit','track','gi','robe'].includes(k)){box(rig,.025,.65,.024,0,1.23,.24,a);for(let i=0;i<4;i++)ball(rig,.013,.045,1.4-i*.13,.235,a);for(const s of [-1,1])box(rig,.16,.03,.023,s*.2,1.12,.239,a)}if(k==='hoodie'&&item.pattern==='plain'){classicHoodie(rig,arms,c,a)}else if(['hoodie','sweater'].includes(k)){box(rig,.43,.15,.055,0,1.01,.23,c);for(const s of [-1,1])line(rig,[[s*.12,1.58,.12],[s*.13,1.4,.237]],.007,a)}if(['hoodie','parka','raincoat'].includes(k)){ball(rig,.28,0,1.57,-.16,c,1,.7,.58);ring(rig,.19,.035,0,1.62,-.12,a,Math.PI/2)}if(k==='vest'){for(const s of [-1,1]){box(rig,.21,.19,.04,s*.2,1.16,.236,c);box(rig,.1,.15,.043,s*.2,1.42,.235,a)}}if(k==='armor'||k==='spacesuit'){box(rig,.59,.4,.08,0,1.25,.265,a);panel(rig,.38,.26,0,1.27,.311,item);for(const [i,arm] of arms.entries())ball(arm,.16,0,-.02,0,a,1.1,.75,1.25);if(k==='spacesuit'){box(rig,.52,.42,.18,0,1.29,-.32,c);for(const s of [-1,1])line(rig,[[s*.27,1.4,.28],[s*.39,1.15,.17],[s*.25,1.01,.22]],.015,a)}}if(k==='puffer')for(let i=0;i<4;i++)box(rig,.69,.07,.44,0,1.05+i*.13,0,a);if(['coat','robe','gi','parka','raincoat'].includes(k)){box(rig,.71,.27,.46,0,.82,0,c);panel(rig,.65,.23,0,.82,.236,item)}if(['jersey','varsity'].includes(k))for(const arm of arms)box(arm,.235,.08,.29,0,-.2,0,a);if(k==='tank')for(const arm of arms)arm.userData.sleeve.visible=false;if(['buttonshirt','jacket','varsity','coat','scrubs','jumpsuit','gi'].includes(k)){for(const s of [-1,1]){const collar=box(rig,.16,.065,.18,s*.1,1.56,.13,a);collar.rotation.z=s*.35}}else ring(rig,.115,.018,0,1.57,0,a,Math.PI/2)}
function legwear(legs,item,skin){const c=surface(item.color,fabricType(item)),a=surface(item.accent,fabricType(item)),short=['shorts','cargoshorts','finshorts','breeches'].includes(item.kind);for(const [i,leg] of legs.entries()){loft(leg,short?[[0,.145,.165],[-.15,.148,.166],[-.3,.138,.158]]:[[0,.144,.164],[-.08,.15,.168],[-.24,.129,.153],[-.36,.107,.13],[-.49,.11,.134],[-.59,.095,.117],[-.65,.087,.108]],c);panel(leg,.265,short?.3:.6,0,short?-.15:-.32,.172,item);if(short)loft(leg,[[-.28,.11,.127],[-.4,.109,.126],[-.64,.099,.115]],skin);if(['cargo','cargoshorts','overalls'].includes(item.kind))box(leg,.1,.19,.22,(i===0?-1:1)*.165,-.24,0,a);if(['joggers','trackpants','snowpants','jeans'].includes(item.kind))box(leg,.21,.07,.25,0,-.625,0,a);stitch(leg,[[.132,-.05,.005],[short?.135:.108,-.3,.005],[short?.13:.089,short?-.3:-.61,.005]],item.accent);if(item.kind==='jeans'||item.kind==='cargo'){stitch(leg,[[-.093,-.08,.157],[-.094,-.16,.157],[0,-.22,.166],[.094,-.16,.157],[.094,-.08,.157]],item.accent);box(leg,.15,.028,.028,0,-.03,.163,a)}if(item.kind==='armorlegs'||item.pattern==='pads'){box(leg,.29,.18,.08,0,-.37,.21,a);box(leg,.24,.22,.08,0,-.57,.17,c)}}}
function footwear(leg,item){const c=surface(item.color,fabricType(item)==='cotton'?'leather':fabricType(item)),a=surface(item.accent,'rubber'),k=item.kind;ball(leg,.155,0,-.655,.085,c,.93,.63,1.34);box(leg,.3,.06,.46,0,-.775,.075,a);for(let i=0;i<7;i++)box(leg,.272,.012,.012,0,-.809,-.12+i*.057,surface('#40504b','rubber'));stitch(leg,[[-.12,-.718,.06],[-.1,-.716,.23],[0,-.716,.32],[.1,-.716,.23],[.12,-.718,.06]],item.accent,.002);ball(leg,.145,0,-.68,.245,c,1,.45,.7);if(['boots','hightops','hiking','snowboots','rainboots','spaceboots','rocketboots','robotboots','armorboots','clawboots','cowboyboots','curledboots','springboots'].includes(k)){box(leg,.285,k==='hightops'?.22:.36,.28,0,k==='hightops'?-.53:-.46,0,c);if(k==='snowboots')ring(leg,.15,.025,0,-.3,0,a,Math.PI/2)}if(['sneakers','hightops','hiking','skate','boots','runners','cleats','spikes'].includes(k))for(let i=0;i<4;i++){const lace=box(leg,.15,.009,.02,0,-.56-i*.024,.09+i*.034,a);lace.rotation.x=.32;for(const side of [-1,1])ring(leg,.009,.002,side*.085,-.56-i*.024,.09+i*.034,surface('#acb4ad','metal'))}if(k==='sandals'||k==='flipflops'){box(leg,.26,.055,.45,0,-.72,.065,a);for(const s of [-1,1]){const strap=box(leg,.05,.08,.34,s*.075,-.65,.13,c);strap.rotation.y=s*.35}}if(k==='flippers'){const m=box(leg,.34,.06,.6,0,-.72,.46,c);m.rotation.x=-.06;for(let i=-1;i<=1;i++)box(leg,.015,.024,.36,i*.11,-.69,.52,a)}if(k==='animalslippers'){for(const s of [-1,1])ball(leg,.045,s*.08,-.56,.28,a);for(const s of [-1,1])ball(leg,.015,s*.06,-.66,.38,mat('#273d45'));ball(leg,.021,0,-.71,.395,a)}if(k==='clawboots')for(let i=-1;i<=1;i++){const claw=cyl(leg,0,.045,.17,i*.09,-.72,.36,a);claw.rotation.x=Math.PI/2}if(k==='rocketboots'){cyl(leg,.057,.057,.21,.18,-.55,-.07,a);ball(leg,.07,.18,-.75,-.07,mat('#e7ba75'),.7,1.3,.7)}if(['rollerskates','inlineskates'].includes(k))for(const s of (k==='rollerskates'?[-1,1]:[0]))for(let i=0;i<(k==='rollerskates'?2:4);i++){const wheel=cyl(leg,.055,.055,.035,s*.17,-.82,-.08+i*(k==='rollerskates'?.27:.09),a,14);wheel.rotation.z=Math.PI/2}if(k==='iceskates'){box(leg,.024,.12,.42,0,-.84,.065,a);box(leg,.04,.04,.52,0,-.91,.09,a)}if(k==='clogs')for(let i=-1;i<=1;i++)ball(leg,.015,i*.07,-.555,.2,mat('#52675c'));if(k==='springboots')ring(leg,.1,.017,0,-.83,.05,a,Math.PI/2);if(k==='cloudshoes')for(const [x,z] of [[-.1,.15],[.1,.15],[0,.26]])ball(leg,.1,x,-.72,z,a,1,.7,1);if(k==='curledboots')line(leg,[[0,-.68,.22],[0,-.6,.38],[0,-.51,.4]],.06,a)}
export function makePet(item){
 const g=new THREE.Group(),k=item.kind;
 if(k==='shark'||k==='hammerhead'){const index=k==='hammerhead'?1:item.pattern==='tiger'?2:item.pattern==='spots'?3:0,shark=makeShark(index);shark.scale.setScalar(.095);shark.position.y=.4;shark.rotation.y=Math.PI;g.add(shark);g.userData.item=item.id;g.userData.petAnimate=t=>shark.userData.swim(t,false);return g}
 const build=petBuilders.get(k);
 if(!build)throw Error('Unsupported pet '+k);
 build(g,item);
 g.userData.item=item.id;
 return g;
}
export function buildAvatar(input,{pets=true}={}){const look=validateLook(input),root=new THREE.Group(),rig=new THREE.Group();root.add(rig);const skin=new THREE.MeshStandardMaterial({color:look.skin,roughness:.8}),shirt=itemById(look.shirt),bottom=itemById(look.bottom),shoes=itemById(look.shoes);
 loft(rig,[[.88,.267,.165],[.95,.273,.176],[1.14,.315,.192],[1.37,.35,.203],[1.48,.343,.19],[1.56,.245,.142],[1.58,.09,.085]],shirt?surface(shirt.color,fabricType(shirt)):skin);loft(rig,[[.78,.24,.15],[.87,.278,.165],[.91,.269,.163]],bottom?surface(bottom.color,fabricType(bottom)):surface('#293d46','cotton'));cyl(rig,.088,.105,.17,0,1.64,0,skin);const characterHead=buildCharacterHead(look,skin),characterHair=buildCharacterHair(itemById(look.head)?.kind),headParts=[characterHead,characterHair];rig.add(...headParts);
 const arms=[],legs=[],elbows=[],hands=[];for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.41,1.5,0);rig.add(arm);const sleeve=box(arm,.22,.31,.25,0,-.15,0,shirt?surface(shirt.color,fabricType(shirt)):skin);arm.userData.sleeve=sleeve;const elbow=new THREE.Group();elbow.position.y=-.305;arm.add(elbow);arm.userData.elbow=elbow;elbows.push(elbow);box(elbow,.17,.23,.19,0,-.142,0,skin);ball(elbow,.092,0,0,0,skin,1,.93,1.06);hands.push(box(elbow,.18,.18,.2,0,-.305,.025,skin));arms.push(arm);const leg=new THREE.Group();leg.position.set(side*.164,.84,0);rig.add(leg);if(!bottom)box(leg,.25,.64,.28,0,-.32,0,skin);legs.push(leg);if(!shoes)box(leg,.25,.15,.34,0,-.7,.07,skin);}if(bottom)legwear(legs,bottom,skin);const shoeLights=shoes?legs.map(leg=>isSneaker(shoes)?buildSneaker(leg,shoes):(footwear(leg,shoes),null)):[];if(shirt)shirtDetails(rig,shirt,arms);

if(look.head){const hat=headwear(itemById(look.head));rig.add(hat);headParts.push(hat);}const faceItem=itemById(look.face),accessory=faceItem?(faceItem.kind==='glitchmask'?makeGlitchMask(faceItem):facewear(faceItem)):null;if(accessory){accessory.position.y=.055;rig.add(accessory);headParts.push(accessory)}if(bottom?.kind==='overalls'){box(rig,.34,.37,.027,0,1.06,.225,mat(bottom.color));for(const s of [-1,1])box(rig,.065,.6,.025,s*.23,1.23,.221,mat(bottom.accent))}if(bottom?.kind==='tailpants')line(rig,[[0,.8,-.18],[.15,.64,-.4],[.14,.47,-.5]],.07,mat(bottom.color));if(bottom?.kind==='finshorts')plate(rig,[[-.13,0],[0,.2],[.13,0]],.02,0,.82,-.3,mat(bottom.accent)).rotation.y=Math.PI/2;
 const headRig=new THREE.Group();headRig.name='Head pose';headRig.position.set(0,1.95,0);rig.add(headRig);rig.updateMatrixWorld(true);for(const part of headParts)headRig.attach(part);const handMounts=arms.map(arm=>arm.worldToLocal(new THREE.Vector3(arm.position.x<0?-.41:.41,.89,.04)));
 if(look.neck)rig.add(neckwear(itemById(look.neck),shirt));
 const backGear=look.back?makeBackGear(itemById(look.back)):null;if(backGear)rig.add(backGear);
 let pet=null;if(pets&&look.pet){pet=makePet(itemById(look.pet));pet.position.set(.95,.08,.08);root.add(pet)}const shadow=mesh(root,new THREE.CircleGeometry(.46,32),new THREE.MeshBasicMaterial({color:'#192b29',transparent:true,opacity:.14,depthWrite:false}),0,.018,0);shadow.rotation.x=-Math.PI/2;root.userData={rig,arms,elbows,hands,legs,handMounts,shadow,pet,backGear,look,head:characterHead,style:'playful',headRig,animate(time,moving){backGear?.userData.animate(time,moving);accessory?.userData.animate?.(time);characterHead.userData.animate(time);headRig.rotation.y=moving?Math.sin(time*5)*.008:Math.sin(time*.48)*.025;headRig.rotation.z=moving?0:Math.sin(time*.37)*.006;arms.forEach((l,i)=>l.rotation.x=moving?Math.sin(time*10+i*Math.PI)*.45:0);legs.forEach((l,i)=>l.rotation.x=moving?-Math.sin(time*10+i*Math.PI)*.5:0);shoeLights.forEach((light,i)=>light?.(time,moving,i*Math.PI));if(pet){pet.position.y=.08+Math.sin(time*2.6)*.035;pet.rotation.y=Math.sin(time*.8)*.1;pet.userData.petAnimate?.(time)}rig.traverse(o=>{if(o.userData.rotor)o.userData.rotor.rotation.y=time*4})}};return root;
}
export function itemPreview(item){if(item.category==='pet')return makePet(item);if(item.category==='neck')return neckwear(item,null);if(item.category==='back'){const gear=makeBackGear(item);gear.rotation.y=Math.PI;return gear}const look={head:null,face:null,shirt:null,bottom:null,shoes:null,pet:null,skin:'#e4b78c',expression:'smile'};look[item.category]=item.id;const root=buildAvatar(look,{pets:false});if(['head','face'].includes(item.category)){for(const part of root.userData.rig.children)part.visible=part===root.userData.headRig;root.userData.shadow.visible=false;}return root}
export function disposeAvatar(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)gs.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}
