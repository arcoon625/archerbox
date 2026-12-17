import * as THREE from '../../vendor/three.module.js';
import {makeHouse} from './house-scene.js?v=house1';
const material=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(root,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;root.add(m);return m}
function cylinder(root,r1,r2,h,x,y,z,mat,n=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;root.add(m);return m}
function texture(kind){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=kind==='wood'?'#95745e':kind==='grass'?'#89a770':'#c6c4b7';ctx.fillRect(0,0,256,256);let seed=121;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let i=0;i<3500;i++){const v=rnd();ctx.fillStyle=`rgba(${kind==='grass'?'33,76,30':'35,28,22'},${v*.12})`;ctx.fillRect(rnd()*256,rnd()*256,kind==='wood'?30:2,kind==='wood'?1:2)}if(kind==='wood'){ctx.strokeStyle='#66513f';ctx.lineWidth=1;for(let y=0;y<256;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();for(let x=(y%64?0:64);x<256;x+=128){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+32);ctx.stroke()}}}else if(kind==='tile'){ctx.strokeStyle='#a6a79e';for(let i=0;i<=256;i+=64){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,256);ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.stroke()}}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='grass'?14:6,kind==='grass'?14:6);return t}
function label(text,bg='#1b3837',fg='#fff0cf',w=3){const c=document.createElement('canvas');c.width=512;c.height=100;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,100);x.fillStyle=fg;x.font='bold 38px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,50,480);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/5.12),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));return m}
export function makeAvatar(color='#efa451',seeker=false){
 const g=new THREE.Group(),rig=new THREE.Group(),headRig=new THREE.Group();
 const cloth=material(color),dark=material('#263f46'),skin=material('#dbac86'),shoes=material('#25353d');
 g.add(rig);rig.add(headRig);headRig.position.y=1.82;
 box(rig,.64,.7,.38,0,1.18,0,cloth);
 box(headRig,.5,.48,.44,0,0,0,skin);
 box(headRig,.53,.12,.47,0,.28,0,seeker?material('#ed745b'):dark);
 box(headRig,.56,.055,.2,0,.21,.28,dark);
 for(const x of [-.13,.13])box(headRig,.046,.045,.023,x,.04,.23,dark);
 box(headRig,.11,.025,.025,0,-.10,.23,dark);
 const arms=[],elbows=[],hands=[],legs=[];
 for(const sign of [-1,1]){
  const leg=new THREE.Group(),arm=new THREE.Group(),elbow=new THREE.Group();
  leg.position.set(sign*.18,.82,0);arm.position.set(sign*.45,1.45,0);elbow.position.y=-.295;
  rig.add(leg,arm);arm.add(elbow);
  box(leg,.24,.65,.29,0,-.32,0,dark);box(leg,.26,.16,.43,0,-.69,.05,shoes);
  box(arm,.22,.36,.25,0,-.15,0,cloth);box(elbow,.205,.19,.23,0,-.102,0,cloth);
  hands.push(box(elbow,.21,.22,.23,0,-.235,0,skin));
  legs.push(leg);arms.push(arm);elbows.push(elbow);
 }
 if(seeker){
  box(rig,.43,.14,.018,0,1.28,.205,material('#fff1d8'));
  const badge=label('SEEK','#ed745b','#fff',.38);badge.position.set(0,1.29,.222);rig.add(badge);
 }
 g.userData={rig,headRig,arms,elbows,hands,legs,emoteSkin:'#dbac86',emoteForearmLength:.24,
  animate(time,moving){
   legs.forEach((l,i)=>l.rotation.x=moving?Math.sin(time*10+i*Math.PI)*.58:0);
   arms.forEach((a,i)=>a.rotation.x=moving?-Math.sin(time*10+i*Math.PI)*.5:0);
   g.position.y=moving?Math.abs(Math.sin(time*10))*.035:0;
  }};
 return g;
}
export function makeWorld(map){if(map.stairs)return makeHouse(map);const root=new THREE.Group(),walls=[],spotModels=[];const grass=material('#d6dbc7');grass.map=texture('grass');box(root,120,.18,120,0,-.12,0,grass);const stone=material('#d0ccbd'),wood=material('#f7e6cb');wood.map=texture('wood');const tile=material('#e4e1cd');tile.map=texture('tile');if(map.id!=='park'){box(root,map.id==='school'?26:32,.13,28,map.id==='school'?-5:0,.02,0,map.id==='school'?tile:wood);box(root,4,.03,12,0,.02,17,stone)}else{box(root,5,.03,42,0,.02,0,stone);box(root,40,.03,3,0,.024,8,stone)}
 const mats={wood:material('#85694e'),edge:material('#e9ddbc'),metal:material('#516e79',.45,.45),green:material('#397a50'),white:material('#e9e5d9'),dark:material('#303c40'),blue:material('#719fb2'),red:material('#bb795d'),leaf:material('#458357'),seat:material('#729383')};
 for(const o of map.obstacles){if(o.kind==='hidespot')continue;const group=new THREE.Group();group.position.set(o.x,0,o.z);root.add(group);if(o.kind==='wall'){const mat=material(map.wall);const m=box(group,o.w,o.h,o.d,0,o.h/2,0,mat);walls.push({mesh:m,rect:o});box(group,o.w+.05,.14,o.d+.05,0,.13,0,mats.wood);box(group,o.w+.05,.13,o.d+.05,0,o.h,0,mats.edge);
 if(o.w>7){for(let x=-o.w/2+2;x<o.w/2-1;x+=4){box(group,1.65,1.05,.035,x,2.2,o.d/2+.02,mats.blue);box(group,1.78,.09,.06,x,1.64,o.d/2+.025,mats.white);box(group,.07,1.15,.065,x,2.2,o.d/2+.035,mats.white)}}
 }else if(o.kind==='hedge'){box(group,o.w,o.h,o.d,0,o.h/2,0,mats.green);box(group,o.w+.16,.32,o.d+.16,0,o.h-.1,0,mats.leaf)}else if(o.kind==='desk'||o.kind==='table'){box(group,o.w,.14,o.d,0,o.h,0,mats.wood);for(const x of [-o.w/2+.18,o.w/2-.18])for(const z of [-o.d/2+.16,o.d/2-.16])box(group,.09,o.h,.09,x,o.h/2,z,mats.metal);if(o.kind==='desk'){box(group,.56,.09,.5,0,.46,.68,mats.seat);box(group,.55,.4,.09,0,.75,.89,mats.seat);box(group,.45,.025,.3,.22,o.h+.09,0,mats.white);box(group,.2,.03,.25,-.35,o.h+.09,.06,mats.blue)}}else if(o.kind==='bookshelf'){box(group,o.w,o.h,o.d,0,o.h/2,0,mats.wood);for(let y=.5;y<o.h;y+=.52){box(group,o.w+.03,.055,o.d+.05,0,y,0,mats.edge);for(let z=-o.d/2+.2;z<o.d/2;z+=.25)box(group,.14,.4,.18,o.w/2+.055,y-.23,z,[mats.blue,mats.red,mats.green][Math.abs(Math.round(z*10))%3])}}else if(o.kind==='sofa'){box(group,o.w,.48,o.d,0,.45,0,mats.seat);box(group,o.w,1,.32,0,.7,-o.d/2+.16,mats.seat);for(const x of [-o.w/2+.16,o.w/2-.16])box(group,.32,.85,o.d,x,.58,0,mats.seat);for(let x=-1;x<=1;x++)box(group,.8,.15,1,x,.73,.1,mats.edge)}else if(o.kind==='bed'){box(group,o.w,.45,o.d,0,.4,0,mats.wood);box(group,o.w-.1,.25,o.d-.1,0,.74,0,mats.white);box(group,o.w-.1,.04,o.d*.6,0,.89,.5,mats.blue);for(const x of [-.9,.9])box(group,1.5,.12,.65,x,.93,-.9,mats.edge);box(group,o.w,1.1,.15,0,.8,-o.d/2,mats.wood)}else if(o.kind==='piano'){box(group,o.w,1.2,o.d,0,.75,0,mats.dark);box(group,o.w-.2,.15,.5,0,.93,o.d/2+.2,mats.white);for(let x=-1.3;x<1.4;x+=.19)box(group,.08,.05,.28,x,1.04,o.d/2+.07,mats.dark)}else if(o.kind==='planter'){box(group,o.w,.8,o.d,0,.4,0,mats.edge);box(group,o.w-.12,.06,o.d-.12,0,.83,0,mats.wood);for(let x=-o.w/2+.4;x<o.w/2;x+=.6){cylinder(group,.18,.13,.4,x,1.03,0,mats.green);const flower=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),mats.red);flower.position.set(x,1.27,0);group.add(flower)}}else if(o.kind==='sandbox'){box(group,o.w,.4,o.d,0,.2,0,mats.wood);box(group,o.w-.3,.08,o.d-.3,0,.42,0,material('#e9d195'));box(group,.3,.3,.3,.7,.61,.7,mats.red)}else{box(group,o.w,o.h,o.d,0,o.h/2,0,mats.wood);for(let x=-o.w/2+.3;x<o.w/2;x+=.8){box(group,.04,o.h,.015,x,o.h/2,o.d/2+.015,mats.edge);box(group,.06,.06,.04,x+.16,o.h*.7,o.d/2+.06,mats.metal)}}}
 for(const s of map.spots){const g=new THREE.Group();g.position.set(s.x,0,s.z-.85);root.add(g);if(s.kind==='bush'){box(g,1.5,1.7,1.05,0,.85,0,mats.green);for(const [x,y,z] of [[-.45,1.3,.2],[.38,1.55,-.15],[0,1.7,0]]){const m=new THREE.Mesh(new THREE.SphereGeometry(.65,8,6),mats.leaf);m.position.set(x,y,z);m.castShadow=true;g.add(m)}}else if(s.kind==='crate'){box(g,1.35,1.65,.8,0,.825,0,mats.wood);for(const y of [.22,.83,1.43])box(g,1.39,.07,.84,0,y,0,mats.edge);for(const x of [-.55,.55])box(g,.075,1.65,.85,x,.825,0,mats.edge);const tape=box(g,.1,1.5,.055,0,.84,.44,mats.edge);tape.rotation.z=.64}else{const locker=s.kind==='locker',mat=locker?mats.blue:mats.wood,h=locker?2.5:2.65;box(g,1.35,h,.8,0,h/2,0,mat);for(const x of [-.34,.34]){box(g,.62,h-.17,.035,x,h/2,.418,locker?mats.metal:mats.wood);box(g,.035,.23,.09,x+(x<0?.22:-.22),1.25,.46,mats.edge);if(locker)for(const y of [2.13,2.03,1.93])box(g,.35,.025,.01,x,y,.442,mats.dark)}}const badge=label('HIDE','#f8d780','#284e44',.65);badge.position.set(0,.36,.5);g.add(badge);const ring=new THREE.Mesh(new THREE.RingGeometry(.54,.66,32),new THREE.MeshBasicMaterial({color:0xffd78a,transparent:true,opacity:.6,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(s.x,.055,s.z);root.add(ring);spotModels.push({root:g,ring,spot:s,badge})}
 for(const z of map.zones){const l=label(z.label,'#556c68','#fff0cf',3.2);l.rotation.x=-Math.PI/2;l.position.set(z.x,.12,z.z);root.add(l)}
 // Street lamps, fenced grounds, layered trees, and a distant city skyline.
 for(const x of [-20.8,20.8]){box(root,.14,1.1,42,x,.55,0,mats.wood);for(let z=-20;z<=20;z+=2)box(root,.15,1.7,.15,x,.85,z,mats.wood)}for(const z of [-20.8,20.8]){for(const x of [-12,12]){box(root,16,1.1,.14,x,.55,z,mats.wood);for(let p=x-8;p<=x+8;p+=2)box(root,.15,1.7,.15,p,.85,z,mats.wood)}}
 for(let i=0;i<24;i++){const angle=i/24*Math.PI*2,r=34+(i%4)*3,x=Math.sin(angle)*r,z=Math.cos(angle)*r;cylinder(root,.18,.36,4,x,2,z,mats.wood);for(const [y,rr] of [[4,2.2],[5,1.8],[6,1.2]]){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(rr,1),i%2?mats.green:mats.leaf);m.position.set(x,y,z);m.castShadow=true;root.add(m)}}
 for(const [x,z] of [[-19,17],[19,17],[-19,-17],[19,-17]]){cylinder(root,.07,.11,4.2,x,2.1,z,mats.metal);box(root,.52,.38,.5,x,4.3,z,material('#fff1c4'));box(root,.65,.08,.65,x,4.55,z,mats.metal)}
 for(let i=0;i<18;i++){const x=(i-9)*8,h=7+(i*7%13),mat=material(['#9eafb1','#afb5aa','#b4aa9b'][i%3]);box(root,6,h,6,x,h/2,-44-(i%3)*7,mat);for(let y=2;y<h;y+=2)for(const dx of [-1.5,1.5])box(root,1.2,.9,.03,x+dx,y,-40.98-(i%3)*7,mats.blue)}
 const sign=label(map.short.toUpperCase()+' • HIDE & SEEK','#284a42','#ffe7a5',7);sign.position.set(0,3.6,20.6);root.add(sign);for(const x of [-3.8,3.8])cylinder(root,.1,.1,4,x,2,20.5,mats.wood);
 return {root,walls,spotModels,sign,dispose(){const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)});for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose()}geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose())}}
}
