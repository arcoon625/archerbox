import {ABILITIES,abilityById,CHESTS} from './abilities.js?v=taglobby1';

// Wallet progress survives writes from older game tabs and resets with the shared wallet.
const key=(kind,id)=>'breakaway-tag:locker/'+kind+'/'+id;
export const ownsAbility=(wallet,id)=>wallet.progress[key('owned',id)]===1;
export const openedChest=(wallet,id)=>wallet.progress[key('chest',id)]===1;
export const totalCrossings=wallet=>wallet.milestones['breakaway-tag/cross']||0;
export const equippedAbility=wallet=>ABILITIES.find(a=>ownsAbility(wallet,a.id)&&wallet.progress[key('active',a.id)]===1)||null;

export function equipAbility(wallet,id){
 if(id!==null&&(!abilityById(id)||!ownsAbility(wallet,id)))return {ok:false,reason:'unowned'};
 for(const {id:ability} of ABILITIES)delete wallet.progress[key('active',ability)];
 if(id!==null)wallet.progress[key('active',id)]=1;
 return {ok:true,id};
}

export function buyAbility(wallet,id){
 const ability=abilityById(id);
 if(!ability)return {ok:false,reason:'unknown'};
 if(ownsAbility(wallet,id))return equipAbility(wallet,id);
 if(wallet.balance<ability.price)return {ok:false,reason:'insufficient',needed:ability.price-wallet.balance};
 wallet.balance-=ability.price;
 wallet.spent+=ability.price;
 wallet.progress[key('owned',id)]=1;
 return equipAbility(wallet,id);
}

export function openChest(wallet,id,random=Math.random){
 const chest=CHESTS.find(chest=>chest.id===id);
 if(!chest)return {ok:false,reason:'unknown'};
 if(openedChest(wallet,id))return {ok:false,reason:'opened'};
 if(totalCrossings(wallet)<chest.crossings)return {ok:false,reason:'locked'};
 const options=ABILITIES.filter(a=>a.tier===chest.tier&&!ownsAbility(wallet,a.id));
 if(!options.length&&!Number.isSafeInteger(wallet.earned+chest.coins))return {ok:false,reason:'limit'};
 wallet.progress[key('chest',id)]=1;
 if(!options.length){
  wallet.earned+=chest.coins;
  wallet.balance+=chest.coins;
  return {ok:true,coins:chest.coins};
 }
 const reward=options[Math.min(options.length-1,Math.floor(random()*options.length))];
 wallet.progress[key('owned',reward.id)]=1;
 if(!equippedAbility(wallet))equipAbility(wallet,reward.id);
 return {ok:true,ability:reward};
}
