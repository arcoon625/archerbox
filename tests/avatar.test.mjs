import assert from 'node:assert/strict';
import {CATEGORIES,ITEMS,ALL_ITEMS,DEFAULT_LOOK,SKIN_TONES,validateLook,itemById,readSavedLook,readOutfits,saveWardrobe,randomLook,findItems,STORAGE_KEY} from '../public/avatar/catalog.js';
import * as THREE from '../public/vendor/three.module.js';
import {buildAvatar,itemPreview,disposeAvatar} from '../public/avatar/models.js';
// Canvas drawing itself is checked in-browser; this small canvas stand-in lets the
// same Three.js builders prove every catalog recipe creates finite geometry.
const context=new Proxy({}, {get(target,property){if(property==='createImageData')return(w,h)=>({data:new Uint8ClampedArray(w*h*4)});if(property==='measureText')return text=>({width:text.length*12});return target[property]??(()=>{})},set(target,p,v){target[p]=v;return true}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return{width:256,height:256,getContext(){return context}}}};
assert.equal(CATEGORIES.length,8);assert.equal(ALL_ITEMS.length,336);assert.equal(new Set(ALL_ITEMS.map(x=>x.id)).size,336);assert.equal(new Set(ALL_ITEMS.map(x=>x.name)).size,336);
for(const c of CATEGORIES){assert.equal(ITEMS[c.id].length,({head:56,face:53,pet:54,back:12,neck:5,shirt:52,shoes:53,bottom:51}[c.id]));for(const item of ITEMS[c.id]){assert.equal(itemById(item.id).category,c.id);const root=itemPreview(item);root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root);assert(!bounds.isEmpty());for(const v of [bounds.min,bounds.max])for(const axis of ['x','y','z'])assert(Number.isFinite(v[axis]),item.id+' has invalid bounds');let count=0;root.traverse(o=>{if(!o.geometry)return;count++;const position=o.geometry.getAttribute('position');for(const v of position.array)assert(Number.isFinite(v),item.id+' has invalid vertices')});assert(count>3,item.id+' has no recognizable model');disposeAvatar(root)}console.log(c.name+': '+ITEMS[c.id].length+' unique items with valid 3D previews.');}
for(let i=0;i<50;i++){const look=Object.fromEntries(CATEGORIES.map(c=>[c.id,ITEMS[c.id][i%ITEMS[c.id].length].id]));const root=buildAvatar(look);assert.equal(root.userData.arms.length,2);assert.equal(root.userData.legs.length,2);assert(root.userData.pet);assert.equal(root.userData.backGear.userData.item,look.back);root.userData.animate(1.5,true);disposeAvatar(root)}
assert.deepEqual(validateLook({head:'shirt-01',skin:'red',expression:'broken'}),DEFAULT_LOOK);assert.equal(validateLook({face:null,head:'head-03'}).head,'head-03');assert.equal(findItems('face',' SCUBA ')[0].name,'Scuba Gear');assert.equal(findItems('head','helmet').length,7);assert.equal(findItems('pet','raccoon').length,1);for(const c of CATEGORIES)assert.equal(itemById(randomLook(()=>.5)[c.id]).category,c.id);
const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};assert.equal(readSavedLook(storage),null);const look={...DEFAULT_LOOK,pet:'pet-01',face:'face-03',back:'back-04',shirt:'shirt-51',neck:'neck-01'};assert(saveWardrobe(look,[{name:'Ocean Explorer',look}],storage));assert.deepEqual(readSavedLook(storage),look);assert.equal(readOutfits(storage)[0].name,'Ocean Explorer');memory.set(STORAGE_KEY,'broken');assert.equal(readSavedLook(storage),null);memory.set(STORAGE_KEY,JSON.stringify({look:{head:'not-an-item'},outfits:[null,{name:'  Test  ',look:{pet:'shirt-02'}}]}));assert.equal(readOutfits(storage)[0].look.pet,null);assert.equal(readOutfits(storage)[0].name,'Test');assert(!saveWardrobe(look,[],{setItem(){throw Error('quota')}}));assert(SKIN_TONES.includes(randomLook(()=>.999).skin));
console.log('All 336 item models, 50 complete outfits, search, invalid save recovery, outfit persistence and storage failure passed.');

const mask=findItems('face','Glitch Mask')[0],ghost=findItems('pet','Glow Ghost')[0];
const capes=findItems('back','Shadow Cape');
assert.deepEqual(capes.map(item=>item.pattern),['ghost','moon','bolt']);
const dropLook={...DEFAULT_LOOK,face:mask.id,back:capes[0].id,pet:ghost.id};
assert(saveWardrobe(dropLook,[{name:'Shadow',look:dropLook}],storage));
assert.deepEqual(readSavedLook(storage),dropLook);
assert.deepEqual(readOutfits(storage)[0].look,dropLook);
const drop=buildAvatar(dropLook);
const faces=['eyes','grin','404'].map(name=>drop.getObjectByName('Glitch display '+name));
const cape=drop.getObjectByName('Torn cape cloth');
assert(cape.material.map&&cape.material.bumpMap,'the cape has a stitched design and a cloth texture');
const smoke=drop.getObjectByName('Cape smoke'),mote=drop.getObjectByName('Ghost light');
const idleHem=cape.geometry.attributes.position.getZ(cape.geometry.attributes.position.count-1);
const idleMote=mote.position.clone();
assert.deepEqual(faces.map(face=>face.visible),[true,false,false]);
assert.equal(smoke.visible,false);
drop.userData.animate(2.5,true);
assert.deepEqual(faces.map(face=>face.visible),[false,true,false]);
assert.equal(smoke.visible,true);
assert(cape.geometry.attributes.position.getZ(cape.geometry.attributes.position.count-1)<idleHem-.2);
assert(mote.position.distanceTo(idleMote)>.05);
drop.userData.animate(5,false);
assert.deepEqual(faces.map(face=>face.visible),[false,false,true]);
assert.equal(smoke.visible,false);
disposeAvatar(drop);
console.log('Glitch Mask cycles faces, Shadow Cape animates while moving, and Glow Ghost keeps orbiting lights.');

// Rounded geometry normals remain finite; material samples cover every surface family.
const {surface,roundedBox}=await import('../public/avatar/surfaces.js');
for(const type of ['cotton','denim','knit','leather','fur','skin','metal','rubber','polymer','scale']){const m=surface('#809a86',type);assert(m.isMeshPhysicalMaterial);assert(m.bumpMap);assert(m.bumpScale>0);assert(m.roughness>=0&&m.roughness<=1);m.bumpMap.dispose();m.dispose()}
const rounded=roundedBox(.5,.3,.2);for(const n of rounded.attributes.normal.array)assert(Number.isFinite(n));rounded.dispose();
const body=buildAvatar({...DEFAULT_LOOK,head:null,face:null,pet:null});const torso=body.userData.rig.children.find(o=>o.geometry?.type==='BufferGeometry');assert(torso);assert(torso.geometry.attributes.normal.getZ(0)>0,'shirt front faces outward');disposeAvatar(body);
console.log('Physical surface materials, rounded normals, and outward-facing torso passed.');

// A limb must begin inside the solid torso, even when its animation rotates it.
const legCounts={raccoon:4,cat:4,fox:4,dog:4,rabbit:4,unicorn:4,dragon:4,dino:2,stego:4,triceratops:4,penguin:2,owl:2,parrot:2,duck:2};
for(const item of ITEMS.pet.filter(item=>Object.hasOwn(legCounts,item.kind))){
 const model=itemPreview(item),torso=model.getObjectByName('Torso');
 const legs=[],joints=[];
 model.traverse(part=>{
  if(['Foreleg','Hind leg','Bird leg'].includes(part.name))legs.push(part);
  if(['Dragon wing','Tail','Dinosaur arm'].includes(part.name))joints.push(part);
 });
 assert.equal(legs.length,legCounts[item.kind],item.name);
 for(const time of [0,.3,1.7,3.1]){
  model.userData.petAnimate?.(time);
  model.updateMatrixWorld(true);
  for(const part of [...legs,...joints]){
   const root=new THREE.Vector3();
   if(part.isMesh){
    const positions=part.geometry.getAttribute('position');
    for(let i=0;i<12;i++)root.add(new THREE.Vector3().fromBufferAttribute(positions,i));
    root.divideScalar(12);
   }
   part.localToWorld(root);
   torso.worldToLocal(root);
   assert(root.length()<.95,item.name+' '+part.name+' needs to start inside its torso');
  }
 }
 disposeAvatar(model);
}

const lightUp=buildAvatar({...DEFAULT_LOOK,shoes:'shoes-51'});
const diodes=[];
lightUp.traverse(part=>{
 if(part.material?.emissiveIntensity===.34)diodes.push(part.material);
});
assert.equal(diodes.length,28,'both sneakers have LEDs on both sides');
lightUp.userData.animate(Math.PI/20,true);
assert(diodes.some(led=>led.emissiveIntensity>2),'a step lights the sole');
lightUp.userData.animate(2,false);
assert(diodes.every(led=>led.emissiveIntensity===.34),'standing keeps a soft glow');
disposeAvatar(lightUp);
