import * as THREE from '../../vendor/three.module.js';
import {teamLogoImage,drawTeamLogo} from './team-branding.js?v=creators1';
import {scoreboardState} from './scoreboard.js?v=twopoint1';

const canvasSurface=(w,h)=>{
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return {map,ctx:canvas.getContext('2d')};
};

export function createRibbon(teams,homeIndex,isDisposed,venue){
 const home=teams[homeIndex],art=canvasSurface(1024,64);
 const material=new THREE.MeshBasicMaterial({map:art?.map??null,color:art?0xffffff:0x224a62,toneMapped:false});
 if(!art)return {material,update(){}};
 const {ctx,map}=art;
 map.wrapS=THREE.RepeatWrapping;
 const teamColor='#'+new THREE.Color(home.color).getHexString();
 let logo=null,previous='',match;
 function update(game){
  match=game;
  const view=scoreboardState(game,homeIndex),away=1-homeIndex;
  const score=(teams[away].mark||teams[away].name)+' '+view.scores[away]+'   •   '+(home.mark||home.name)+' '+view.scores[homeIndex];
  const key=score+'|'+view.clock;
  if(key===previous)return;
  previous=key;
  const fill=ctx.createLinearGradient(0,0,1024,0);
  fill.addColorStop(0,'#132532');fill.addColorStop(.3,teamColor);fill.addColorStop(.68,'#243b50');fill.addColorStop(1,'#132532');
  ctx.fillStyle=fill;ctx.fillRect(0,0,1024,64);
  ctx.fillStyle='#86abc7';ctx.fillRect(0,1,1024,2);ctx.fillRect(0,61,1024,2);
  if(logo)drawTeamLogo(ctx,logo,21,9,60,46);
  ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#f1f3f4';ctx.font='900 22px Arial';
  ctx.fillText((venue?.name||(home.shortName||home.name)+' HOME FIELD').toUpperCase(),logo?92:26,33,454);
  ctx.textAlign='right';ctx.font='800 22px Arial';
  ctx.fillText(score.toUpperCase(),819,33,320);
  ctx.fillStyle='#f8d48a';ctx.font='800 23px monospace';ctx.fillText(view.clock,963,33,123);
  ctx.fillStyle='#00000015';for(let y=5;y<61;y+=3)ctx.fillRect(0,y,1024,1);
  map.needsUpdate=true;
 }
 update();
 teamLogoImage(home).then(image=>{
  if(image&&!isDisposed()){logo=image;previous='';update(match);}
 });
 return {material,update};
}

export function sectionSigns(signs){
 const art=canvasSurface(1024,512);
 if(!art)return null;
 const {ctx,map}=art,positions=[],uv=[],indices=[];
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 27px Arial';
 for(const [i,{label,x,y,z,yaw}] of signs.entries()){
  const column=i%8,row=Math.floor(i/8),s=.8,h=.29;
  const u0=column/8,u1=(column+1)/8,v0=1-(row+1)/8,v1=1-row/8;
  const ox=column*128,oy=row*64;
  ctx.fillStyle='#1b2d3b';ctx.fillRect(ox+2,oy+2,124,60);
  ctx.fillStyle='#7baac6';ctx.fillRect(ox+2,oy+2,124,4);
  ctx.fillStyle='#eef3ef';ctx.fillText(label,ox+64,oy+34,113);
  const j=positions.length/3;
  const dx=Math.cos(yaw)*s,dz=-Math.sin(yaw)*s;
  positions.push(x-dx,y-h,z-dz,x+dx,y-h,z+dz,x+dx,y+h,z+dz,x-dx,y+h,z-dz);
  uv.push(u0,v0,u1,v0,u1,v1,u0,v1);indices.push(j,j+1,j+2,j,j+2,j+3);
 }
 map.needsUpdate=true;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map,toneMapped:false,alphaTest:.66}));
 mesh.name='Concourse section signs';
 return mesh;
}

export function venueSigns(venue,placements){
 const art=canvasSurface(1024,128);
 const material=new THREE.MeshBasicMaterial({map:art?.map??null,color:art?0xffffff:venue.sign??0x253844,toneMapped:false});
 if(art){
  const {ctx,map}=art;
  const gradient=ctx.createLinearGradient(0,0,0,128);
  gradient.addColorStop(0,'#'+new THREE.Color(venue.sign??0x253844).getHexString());
  gradient.addColorStop(1,'#101921');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,128);
  ctx.fillStyle='#b8d6ea';ctx.fillRect(0,3,1024,3);ctx.fillRect(0,123,1024,2);
  const dallas=venue.structure==='dallas';
  const label=venue.name.toUpperCase();
  ctx.font='900 60px Arial';
  const titleWidth=Math.min(ctx.measureText(label).width,dallas?842:944);
  const titleOffset=dallas?54:0;
  if(dallas){
   const x=(1024-titleWidth)/2-12,y=53,r=30;
   ctx.save();
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
   ctx.fillStyle='#e6f6fb';ctx.fillRect(x-r,y-r,r*2,r*2);
   ctx.strokeStyle='#23b7ed';ctx.lineWidth=6;
   for(let stripe=-24;stripe<=24;stripe+=9){
    ctx.beginPath();ctx.moveTo(x-r,y+stripe+4);
    ctx.bezierCurveTo(x-r*.33,y+stripe-8,x+r*.34,y+stripe+8,x+r,y+stripe-2);
    ctx.stroke();
   }
   ctx.restore();
  }
  ctx.fillStyle='#f5f8ff';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(label,512+titleOffset,55,dallas?842:944);
  ctx.font='700 22px Arial';ctx.fillStyle='#c9dfec';ctx.letterSpacing='5px';
  ctx.fillText(venue.city.toUpperCase(),512,99,960);
  map.needsUpdate=true;
 }
 const positions=[],uvs=[],indices=[];
 for(const {x=0,y,z=0,w,h,yaw=0} of placements){
  const dx=Math.cos(yaw)*w/2,dz=-Math.sin(yaw)*w/2;
  const j=positions.length/3;
  positions.push(x-dx,y-h/2,z-dz,x+dx,y-h/2,z+dz,x+dx,y+h/2,z+dz,x-dx,y+h/2,z-dz);
  uvs.push(0,0,1,0,1,1,0,1);indices.push(j,j+1,j+2,j,j+2,j+3);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Venue sign: '+venue.name;mesh.userData.venueName=venue.name;
 return mesh;
}

export function hangingRibbon(material,rx,rz,y,height,twoSided){
 const positions=[],uvs=[],indices=[],slices=64;
 const repeat=Math.round(Math.PI*(rx+rz)/20);
 for(const outside of twoSided?[false,true]:[false]){
  const base=positions.length/3;
  for(let i=0;i<=slices;i++){
   const angle=(outside?-1:1)*i*2*Math.PI/slices;
   const x=Math.cos(angle)*(rx+(outside?.32:0)),z=Math.sin(angle)*(rz+(outside?.32:0));
   positions.push(x,y-height/2,z,x,y+height/2,z);
   uvs.push(i/slices*repeat,0,i/slices*repeat,1);
   if(i<slices){const a=base+i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
 return new THREE.Mesh(geometry,material);
}
