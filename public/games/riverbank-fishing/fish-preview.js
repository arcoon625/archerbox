import * as T from '../../vendor/three.module.js';
import {makeFish} from './fish.js?v=waters1';

export function fishPortrait(species){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 const scene=new T.Scene();
 const camera=new T.PerspectiveCamera(32,2,.04,35);
 const fish=makeFish(species);
 try{
  renderer.setSize(580,290,false);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.21;
  scene.background=new T.Color(0x263e42);
  scene.add(new T.HemisphereLight(0xe9faff,0x595b49,2.25),fish.root);
  const light=new T.DirectionalLight(0xffebc6,2.04),fill=new T.DirectionalLight(0x9edded,1.28);
  light.position.set(2.1,5.0,3.2);fill.position.set(-2,2,-3.1);scene.add(light,fill);
  const size=new T.Box3().setFromObject(fish.root).getSize(new T.Vector3());
  const distance=Math.max(2.3,size.x*1.15);
  camera.position.set(.43,.36,distance);camera.lookAt(-.12,.027,0);
  renderer.render(scene,camera);
  return renderer.domElement.toDataURL('image/jpeg',.93);
 }finally{
  fish.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
 }
}
