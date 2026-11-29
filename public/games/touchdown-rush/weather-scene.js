import * as T from '../../vendor/three.module.js';
const skies=[
 {zenith:0x679dc3,horizon:0xc5ddea,sun:0xffefcc,ambient:0xddecff,ground:0x677d52,cloud:.54,key:2.46,fill:.26},
 {zenith:0x081225,horizon:0x30435a,sun:0xe5eeff,ambient:0xc2d8fa,ground:0x52695d,cloud:0,key:2.02,fill:.73},
 {zenith:0x67aeca,horizon:0xc2dedf,sun:0xfff0dc,ambient:0xd6f1fa,ground:0x658675,cloud:.65,key:2.27,fill:.37}
];
function atmosphere(){
 const uniforms={zenith:{value:new T.Color()},horizon:{value:new T.Color()},clouds:{value:0},sunDirection:{value:new T.Vector3(-.47,.72,.48)},daylight:{value:0}};
 const material=new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,toneMapped:false,fog:false,
  vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
   }`,
  fragmentShader:`
   varying vec3 direction;
   uniform vec3 zenith,horizon,sunDirection;
   uniform float clouds,daylight;
   float hash(vec2 v){return fract(sin(dot(v,vec2(137.1,241.7)))*43158.14);}
   float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
   }
   void main(){
    vec3 ray=normalize(direction);
    float elevation=max(0.0,ray.y);
    vec3 color=mix(horizon,zenith,pow(elevation,.57));
    float sunArc=max(0.0,dot(ray,sunDirection));
    color+=daylight*vec3(.32,.25,.155)*pow(sunArc,7.0);
    if(clouds>0.01 && elevation>.005){
     vec2 p=ray.xz/(.51+elevation)*3.8+vec2(4.1,1.6);
     float detail=noise(p)*.60+noise(p*2.3)*.26+noise(p*5.0)*.14;
     float coverage=smoothstep(.49,.73,detail)*smoothstep(.015,.18,elevation)*clouds;
     color=mix(color,mix(vec3(.67,.75,.81),vec3(1.,.97,.89),sunArc),coverage);
    }
    gl_FragColor=vec4(color,1.0);
    #include <colorspace_fragment>
   }`
 });
 const dome=new T.Mesh(new T.SphereGeometry(210,26,16),material);
 dome.name='Stadium sky';dome.frustumCulled=false;dome.renderOrder=-5;
 return {dome,uniforms};
}

export function makeWeatherScene(scene,renderer,ambient,sun,bounce) {
 const sky=atmosphere();scene.add(sky.dome);
 const root=new T.Group();scene.add(root);
 const count=420,rainPositions=new Float32Array(count*6),snowPositions=new Float32Array(count*3);
 const rainGeometry=new T.BufferGeometry(),snowGeometry=new T.BufferGeometry();
 rainGeometry.setAttribute('position',new T.BufferAttribute(rainPositions,3));snowGeometry.setAttribute('position',new T.BufferAttribute(snowPositions,3));
 const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xcbdde8,transparent:true,opacity:.5,depthWrite:false}));
 const snow=new T.Points(snowGeometry,new T.PointsMaterial({color:0xffffff,size:.15,transparent:true,opacity:.88,depthWrite:false}));
 rain.frustumCulled=snow.frustumCulled=false;root.add(rain,snow);
 const dust=new T.Mesh(new T.PlaneGeometry(53.3,120),new T.MeshBasicMaterial({color:0xe4edf1,transparent:true,opacity:.2,depthWrite:false}));dust.rotation.x=-Math.PI/2;dust.position.y=.065;scene.add(dust);
 let lastKey='';
 function update(weather,time,camera,park,{active=true,reducedMotion=false}={}) {
  const kind=active?weather?.kind||'clear':'clear',key=kind+'/'+park;
  if(key!==lastKey){
   lastKey=key;
   const look=skies[park],night=park===1,snow=kind==='snow',rain=kind==='rain',overcast=snow||rain;
   const haze=snow?(night?0x687a8c:0xc4d2da):rain?(night?0x354958:0x879eac):look.horizon;
   renderer.setClearColor(haze);
   scene.fog=new T.Fog(haze,snow?10:rain?55:123,snow?66:rain?190:310);
   sky.uniforms.zenith.value.setHex(snow?(night?0x2b3c52:0x8e9da7):rain?(night?0x14283b:0x59717f):look.zenith);
   sky.uniforms.horizon.value.setHex(haze);
   sky.uniforms.clouds.value=overcast?0:look.cloud;
   sky.uniforms.daylight.value=night||overcast?0:.72;
   ambient.color.setHex(look.ambient);ambient.groundColor.setHex(look.ground);
   ambient.intensity=night?.97:overcast?1.46:1.12;
   sun.color.setHex(overcast&&!night?0xe6eff6:look.sun);
   sun.intensity=night?look.key:rain?1.10:snow?1.49:look.key;
   bounce.color.setHex(night?0xb1cef8:0xdce9ff);bounce.intensity=look.fill;
  }
  sky.dome.position.copy(camera.position);
  rain.visible=kind==='rain';snow.visible=dust.visible=kind==='snow';root.position.set(camera.position.x,0,camera.position.z);
  if(!rain.visible&&!snow.visible)return;
  const phase=reducedMotion?0:time;
  for(let i=0;i<count;i++){
   const x=((i*17.311)%72)-36,z=((i*29.731)%86)-43;
   if(rain.visible){const y=34-((i*3.73+phase*27)%34),o=i*6;rainPositions.set([x,y,z,x-.25,y-1.15,z+.12],o);}
   else{const y=32-((i*3.73+phase*2.8)%32),o=i*3;snowPositions.set([x+Math.sin(phase*.7+i)*.7,y,z+Math.cos(phase*.5+i)*.6],o);}
  }
  (rain.visible?rainGeometry:snowGeometry).attributes.position.needsUpdate=true;
 }
 return {update};
}
