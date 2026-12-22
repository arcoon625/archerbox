import {botAvatar} from './bot.js'
import {readSavedLook} from './catalog.js?v=emotes1';
import {buildAvatar,disposeAvatar} from './models.js?v=gameemotes1';

export {readSavedLook};

// The game owns movement and collision. The avatar follows its existing visual rig.
export function avatarSlot(parent,{scale=1,y=0,z=0,turn=0,pets=true,headOnly=false,hide=parent.children}={}){
 const originals=hide.map(part=>[part,part.visible]);
 let avatar,key=null;
 function setLook(look){
  const next=look?JSON.stringify(look):null;
  if(next===key)return avatar;
  let model=null;
  if(look){
   try{model=look.cpuId!=null?botAvatar(look.cpuId,look.team,headOnly):buildAvatar(look,{pets:!headOnly&&pets});}
   catch{return avatar;}
   model.name='Archerbox avatar';
   model.position.set(0,y,z);
   model.rotation.y=turn;
   model.scale.setScalar(scale);
   model.userData.shadow.visible=false;
   if(headOnly)for(const part of model.userData.rig.children)part.visible=part===model.userData.headRig;
  }
  if(avatar){parent.remove(avatar);disposeAvatar(avatar);}
  avatar=model;key=next;
  for(const [part,visible] of originals)part.visible=!avatar&&visible;
  if(avatar)parent.add(avatar);
  return avatar;
 }
 function animate(time,moving,pose){
  if(!avatar)return;
  avatar.userData.animate(time,moving);
  if(!pose)return;
  for(const part of ['arms','legs','elbows'])if(pose[part]){
   const joints=avatar.userData[part];
   for(let i=0;i<joints.length;i++){
    const source=pose[part][turn?joints.length-1-i:i]?.rotation;
    if(source)joints[i].rotation.set(turn?-source.x:source.x,source.y,turn?-source.z:source.z);
   }
  }
 }
 return {setLook,animate,get equipped(){return !!avatar;}};
}
