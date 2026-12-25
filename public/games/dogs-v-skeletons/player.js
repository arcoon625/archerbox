import {ranger} from './models.js?v=pack2';
import {avatarSlot,readSavedLook} from '../../avatar/world-avatar.js?v=playavatar1';

export function makePlayer(look=readSavedLook()){
 const {hero,body,blaster}=ranger();
 const avatar=avatarSlot(hero,{scale:.89,pets:false,hide:[body]});
 const model=avatar.setLook(look);
 if(model)blaster.position.y=1.18;
 function animate(t,moving,shot){
  hero.userData.tick(t,moving,shot);
  avatar.animate(t,moving);
  if(model)for(const arm of model.userData.arms)arm.rotation.x=-1.14+shot*.16;
 }
 return {hero,animate};
}
