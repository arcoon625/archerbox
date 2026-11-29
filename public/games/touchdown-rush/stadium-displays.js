import * as THREE from '../../vendor/three.module.js';
import {teamLogoImage,drawTeamLogo} from './team-branding.js?v=creators1';
import {scoreboardState} from './scoreboard.js?v=tvclock1';

const canvasSurface=(w,h)=>{
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return {map,ctx:canvas.getContext('2d')};
};

export function createRibbon(teams,homeIndex,isDisposed){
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
  ctx.fillText((home.shortName||home.name).toUpperCase()+' HOME FIELD',logo?92:26,33,454);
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
