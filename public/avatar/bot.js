import * as T from '../vendor/three.module.js'
import {botName} from './bot-names.js'
export {botName}
export function tag(parent,id,y=2.4,w=2){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=72
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#0a1426db';ctx.beginPath();ctx.roundRect(2,2,380,68,27);ctx.fill()
 ctx.textAlign='center';ctx.font='900 38px system-ui';ctx.fillStyle='white';ctx.fillText(botName(id),148,49,260)
 ctx.fillStyle='#95e6ff';ctx.font='800 26px system-ui';ctx.fillText('CPU',328,46)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true}))
 label.position.y=y;label.scale.set(w,w*.1875,1);parent.add(label);return label
}
const palette=[0x34ebce,0xff7aa5,0xc39bff,0xffd453,0x47ceff,0xb2f353,0xff6247,0xf3f5fd]
// Small rig for crowded games. Joint layout matches avatarSlot and its game-specific poses.
export function botAvatar(id,team=null,headOnly=false){
 const root=new T.Group(),rig=new T.Group(),headRig=new T.Group(),arms=[],legs=[],elbows=[]
 root.add(rig);rig.add(headRig);headRig.position.y=1.95
 const dark=0x192138,white=0xf6faff,accent=palette[id%8],fabric=team??[0x373e80,0x482959,0x204e57,0x812b4f,0x233349,0x2067a0][id%6]
 const skin=[0x924f35,0xf4bd87,0x72412d,0xc8875d,0xf1ae78][id%5],hair=[0x332535,0x181824,0xf5d182,0x634037,accent][id%5]
 const mats=new Map(),ball=new T.SphereGeometry(1,10,8),cube=new T.BoxGeometry(2,2,2)
 function add(parent,color,x,y,z,a,b,c,flat=false){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.68}))
  const mesh=new T.Mesh(flat?cube:ball,mats.get(color))
  mesh.position.set(x,y,z);mesh.scale.set(a,b,c);parent.add(mesh);return mesh
 }
 const h=(...args)=>add(headRig,...args)
 h(skin,0,0,0,.275,.31,.264)
 h(hair,0,.145,-.035,.307,.218,.295)
 for(let n=-2;n<=2;n++)h(hair,.095*n,.197+.025*Math.cos(n+id),.174-.019*n*n,.111,.134,.11)
 for(const side of [-1,1]){
  h(dark,side*.098,.013,.252,.024,.046,.016)
  if(id%3===0){h(dark,side*.285,.018,0,.079,.144,.143);h(accent,side*.336,.018,0,.043,.098,.098)}
  if(id%4===1)h(accent,side*.18,.35,0,.085,.18,.08).rotation.z=-side*.35
 }
 h(dark,0,-.1,.246,.061,.011,.012)
 if(id%3===1){h(dark,0,.02,.24,.263,.076,.04,true);h(accent,0,.035,.284,.215,.016,.005,true)}
 if(id%3===2){h(accent,0,.232,0,.324,.193,.327);h(dark,0,.181,.227,.32,.031,.244)}
 if(!headOnly){
  add(rig,fabric,0,1.29,0,.396,.487,.256)
  add(rig,fabric,0,1.61,-.12,.411,.163,.244)
  add(rig,accent,0,1.57,.08,.333,.063,.203)
  if(id%3===0){
   for(const y of [1.18,1.31])add(rig,accent,0,y,.234,.223,.03,.018,true)
  }else if(id%3===1){
   for(const side of [-1,1])add(rig,white,.085*side,1.36,.248,.014,.126,.021,true)
   add(rig,accent,0,1.093,.222,.17,.081,.025,true)
  }else{
   for(const side of [-1,1])add(rig,accent,.074*side,1.3,.254,.128,.029,.016,true).rotation.z=side*.78
  }
  if(id%2===0){
   add(rig,dark,0,1.32,-.25,.28,.32,.117)
   add(rig,accent,0,1.24,-.349,.195,.068,.026,true)
  }
  add(rig,dark,0,.936,0,.347,.162,.217)
  for(const side of [-1,1]){
   const arm=new T.Group(),leg=new T.Group(),elbow=new T.Group()
   arms.push(arm);legs.push(leg);elbows.push(elbow);rig.add(arm,leg);arm.add(elbow)
   arm.position.set(side*.41,1.53,0);elbow.position.y=-.36;leg.position.set(side*.18,.91,0)
   add(arm,fabric,0,-.145,0,.16,.272,.158)
   add(elbow,fabric,0,-.115,0,.134,.22,.127)
   add(elbow,accent,0,-.24,0,.126,.055,.119)
   add(elbow,skin,0,-.333,.021,.112,.136,.113)
   add(leg,dark,0,-.347,0,.165,.474,.168)
   add(leg,accent,0,-.762,.058,.164,.123,.231)
   add(leg,white,0,-.837,.06,.163,.055,.231)
  }
 }
 root.userData={rig,headRig,arms,legs,elbows,shadow:{visible:false},animate(t,moving){
  const swing=moving?Math.sin(t*11)*.57:0
  legs.forEach((leg,j)=>{leg.rotation.x=j?swing:-swing;arms[j].rotation.x=-leg.rotation.x})
 }}
 return root
}
