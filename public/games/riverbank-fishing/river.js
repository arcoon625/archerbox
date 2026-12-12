import * as T from '../../vendor/three.module.js';
import {ZONES} from './rules.js?v=waters1';

export const WATER_LEVEL=-.19;
export const RIVER_END=ZONES.at(-1).end;
const START=ZONES[0].start;
const SEGMENTS=112;
export function riverBounds(z){
 const distance=Math.max(0,START-z);
 const center=Math.sin(distance*.047)*Math.min(6.8,distance*.19)+Math.sin(distance*.093)*2.3;
 const width=25.4-distance*.049+Math.sin(distance*.077)*1.8;
 return {left:center-width+Math.sin(distance*.32)*.63,right:center+width+Math.cos(distance*.27)*.71};
}
export function bankHeight(z,x,direction,distance){
 const slope=Math.min(.54,distance*.19)-.32;
 const hill=Math.min(1,distance*.047)*(Math.sin(z*.069+direction)*2.15+Math.cos(x*.19-z*.13)*1.05+2.8);
 const variation=Math.sin(z*.41+x*.31)*.075*Math.min(2,Math.max(0,distance));
 return slope+hill+variation;
}
function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
export function groundTexture(grass=true){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=192;
 const ctx=canvas.getContext('2d'),next=seeded(grass?21:47);
 ctx.fillStyle=grass?'#bebcb0':'#bfb7a4';ctx.fillRect(0,0,192,192);
 for(let i=0;i<12400;i++){
  const x=next()*192,y=next()*192;
  ctx.fillStyle=i%3===0?'#f4eddb47':i%3===1?'#51544a44':'#92918235';
  ctx.fillRect(x,y,1+next()*2,grass?1+next()*3:1+next()*1.6);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
 return map;
}
function indexedMesh(positions,colors,uvs,indices){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 if(colors)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 return geometry;
}
export function addRiverBanks(root){
 const material=new T.MeshStandardMaterial({vertexColors:true,map:groundTexture(),roughness:.96,side:T.DoubleSide});
 const shore=new T.Color(0xb19b76),grass=new T.Color(0x718b63),ridge=new T.Color(0x4f6251),c=new T.Color();
 for(const direction of [-1,1]){
  const positions=[],uv=[],colors=[],indices=[],rows=[-.5,0,.65,1.5,3.1,5.3,8,13,21,36,57];
  for(let i=0;i<=SEGMENTS;i++){
   const z=T.MathUtils.lerp(START,RIVER_END,i/SEGMENTS),edge=riverBounds(z)[direction<0?'left':'right'];
   for(const distance of rows){
    const x=edge+direction*distance;
    positions.push(x,bankHeight(z,x,direction,distance),z);uv.push(x*.22,z*.22);
    c.copy(shore).lerp(grass,T.MathUtils.smoothstep(distance,.75,4.0)).lerp(ridge,T.MathUtils.smoothstep(distance,16,56));
    c.multiplyScalar(.86+.12*Math.sin(z*.27+x*.11)+.10*Math.sin(x*.32+z*.09));colors.push(...c.toArray());
   }
  }
  for(let i=0;i<SEGMENTS;i++)for(let row=0;row<rows.length-1;row++){
   const a=i*rows.length+row,b=a+rows.length;indices.push(a,b,a+1,b,b+1,a+1);
  }
  const bank=new T.Mesh(indexedMesh(positions,colors,uv,indices),material);
  bank.receiveShadow=true;root.add(bank);
 }
}
export function addHills(root){
 const positions=[],colors=[],uv=[],indices=[],color=new T.Color();
 const mountain=new T.Color(0x606f68),treeLine=new T.Color(0x456651);
 const width=67,depth=30;
 for(let iz=0;iz<=depth;iz++)for(let ix=0;ix<=width;ix++){
  const x=-155+ix*4.7,z=RIVER_END+3-iz*3;
  const t=iz/depth,shoulder=Math.sin(Math.PI*t);
  const h=-.17+shoulder*(11+15*Math.pow(.5+.5*Math.sin(x*.043+z*.027),3)+5*Math.sin(x*.085-z*.069))+
    Math.max(0,Math.abs(x)-16)*.11*shoulder;
  positions.push(x,h,z);uv.push(x*.08,z*.08);
  color.copy(treeLine).lerp(mountain,T.MathUtils.smoothstep(h,5,26)).multiplyScalar(.90+.11*Math.sin(x*.19+z*.13));
  colors.push(...color.toArray());
 }
 for(let iz=0;iz<depth;iz++)for(let ix=0;ix<width;ix++){
  const a=iz*(width+1)+ix,b=a+width+1;indices.push(a,a+1,b,b,a+1,b+1);
 }
 root.add(new T.Mesh(indexedMesh(positions,colors,uv,indices),
  new T.MeshStandardMaterial({vertexColors:true,roughness:.99,side:T.DoubleSide})));
}
export function addSky(root){
 const dome=new T.Mesh(new T.SphereGeometry(197,36,18),new T.ShaderMaterial({
  depthWrite:false,side:T.BackSide,
  vertexShader:`
   varying vec3 direction;
   void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
  `,
  fragmentShader:`
   varying vec3 direction;
   void main(){
    vec3 d=normalize(direction);
    float haze=max(0.0,d.y);
    vec3 horizon=vec3(.69,.78,.73);
    vec3 zenith=vec3(.23,.48,.67);
    vec3 color=mix(horizon,zenith,smoothstep(-.02,.74,haze));
    float cloud=sin(d.x*17.3+d.z*6.2)+sin(d.z*24.1-d.x*13.0)*.42+sin(d.x*58.3+d.z*37.4)*.18;
    float band=smoothstep(.25,1.37,cloud)*smoothstep(.039,.12,d.y)*(1.0-smoothstep(.29,.54,d.y));
    color=mix(color,vec3(.93,.95,.87),band*.39);
    gl_FragColor=vec4(color,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 }));
 dome.position.z=-49;dome.renderOrder=-2;root.add(dome);
}
export function makeRunningWater(root,renderer,scene){
 const vertices=[],uvs=[],indices=[];
 for(let i=0;i<=SEGMENTS;i++){
  const z=T.MathUtils.lerp(START,RIVER_END,i/SEGMENTS),{left,right}=riverBounds(z);
  vertices.push(left,WATER_LEVEL,z,right,WATER_LEVEL,z);uvs.push(0,i/SEGMENTS,1,i/SEGMENTS);
  if(i<SEGMENTS){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4();
 const direction=new T.Vector3(),aim=new T.Vector3();
 const lastEye=new T.Vector3(),lastAim=new T.Quaternion();
 const plane=new T.Plane(new T.Vector3(0,1,0),-WATER_LEVEL);
 const uniforms={riverTime:{value:0},reflection:{value:target.texture},reflectedView:{value:matrix}};
 const material=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   uniform mat4 reflectedView;
   varying vec3 world;
   varying vec2 bankUV;
   varying vec4 mirrorUV;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.0);world=p.xyz;bankUV=uv;
    mirrorUV=reflectedView*p;
    gl_Position=projectionMatrix*viewMatrix*p;
   }
  `,
  fragmentShader:`
   uniform float riverTime;
   uniform sampler2D reflection;
   varying vec3 world;
   varying vec2 bankUV;
   varying vec4 mirrorUV;
   float pebble(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54531);}
   void main(){
    vec2 p=world.xz;
    float t=riverTime;
    float w1=p.x*.71+p.y*2.21-t*2.7;
    float w2=-p.x*1.37+p.y*3.68-t*3.56;
    float w3=p.x*3.12+p.y*6.58-t*5.9;
    float w4=-p.x*6.34+p.y*8.92-t*6.1;
    vec2 ripples=vec2(cos(w1)*.028-cos(w2)*.037+cos(w3)*.019+cos(w4)*.013,
      cos(w1)*.086+cos(w2)*.091+cos(w3)*.041+cos(w4)*.034);
    vec3 normal=normalize(vec3(-ripples.x,1.0,-ripples.y));
    vec3 view=normalize(cameraPosition-world);
    float reflectionWeight=pow(1.0-max(dot(view,normal),0.0),3.55);
    vec2 image=mirrorUV.xy/max(.01,mirrorUV.w)*.5+.5+ripples*.039;
    vec3 reflected=texture2D(reflection,clamp(image,vec2(.005),vec2(.995))).rgb;
    float shore=min(min(bankUV.x,1.0-bankUV.x),min(bankUV.y*3.0,(1.0-bankUV.y)*2.0));
    float depth=smoothstep(.015,.21,shore);
    vec2 bed=p+vec2(sin(w1),cos(w2))*.12;
    vec2 cell=floor(bed*5.5);
    float gravel=pebble(cell)*.32+pebble(floor(bed*1.65))*.22;
    vec3 shallows=mix(vec3(.18,.26,.18),vec3(.42,.46,.27),gravel);
    float caustic=pow(max(0.0,cos(bed.x*5.2+sin(bed.y*4.1-t*1.5))*cos(bed.y*6.3-t*2.2)),6.0);
    shallows+=vec3(.17,.20,.11)*caustic;
    float shade=sin(w1)*.033+sin(w2)*.022+sin(w3)*.018;
    vec3 deep=mix(vec3(.049,.188,.173),vec3(.049,.135,.161),bankUV.y);
    vec3 base=mix(shallows,deep,depth)+shade*vec3(.22,.52,.43);
    vec3 color=mix(base,reflected,clamp(.065+reflectionWeight*.84,0.0,.88));
    vec3 sun=normalize(vec3(-.44,.84,.28));
    float glint=pow(max(dot(reflect(-sun,normal),view),0.0),105.0);
    color+=vec3(.84,.77,.52)*glint*.28;
    float line=1.0-smoothstep(.002,.013,abs(shore-.009+sin(w1)*.003));
    color=mix(color,vec3(.72,.76,.62),line*(.08+.20*max(0.0,sin(w2+w3*.2))));
    float distanceToCamera=length(cameraPosition-world);
    float fog=1.0-exp(-pow(distanceToCamera*.0088,2.0));
    color=mix(color,vec3(.55,.69,.65),fog*.56);
    gl_FragColor=vec4(color,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 });
 const water=new T.Mesh(indexedMesh(vertices,null,uvs,indices),material);
 root.add(water);
 let drawnAt=-1;
 function resize(width,height){
  target.setSize(Math.max(1,Math.round(width*.5)),Math.max(1,Math.round(height*.5)));
  drawnAt=-1;
 }
 function update(camera,time){
  uniforms.riverTime.value=time;
  const moving=camera.position.distanceToSquared(lastEye)>.0016||Math.abs(camera.quaternion.dot(lastAim))<.9999;
  if(drawnAt>=0&&time-drawnAt<(moving?.10:.42))return;
  drawnAt=time;
  lastEye.copy(camera.position);lastAim.copy(camera.quaternion);
  mirror.copy(camera,false);
  camera.getWorldDirection(direction);direction.y=-direction.y;
  mirror.position.y=2*WATER_LEVEL-camera.position.y;
  mirror.lookAt(aim.copy(mirror.position).add(direction));
  mirror.updateMatrixWorld(true);
  matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  const before=renderer.getRenderTarget(),clipping=renderer.clippingPlanes;
  water.visible=false;
  renderer.clippingPlanes=[plane];
  try{renderer.setRenderTarget(target);renderer.render(scene,mirror);}
  finally{
   renderer.setRenderTarget(before);renderer.clippingPlanes=clipping;water.visible=true;
  }
 }
 return {resize,update};
}
